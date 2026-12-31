import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, query = '') {
	await page.goto(`/two-faced-font${query}`);
	await expect(page.locator('.container[data-hydrated]')).toBeVisible();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Two-Faced Font');
}

const shown = (page: Page) => page.getByLabel('What people see');
const actual = (page: Page) => page.getByTestId('actual');

/** Width of the text as the page draws it, with the patched font or a plain one. */
async function drawnWidth(page: Page, family: string, text: string): Promise<number> {
	return page.evaluate(
		([f, t]) => {
			const span = document.createElement('span');
			span.style.font = `16px '${f}'`;
			span.style.whiteSpace = 'pre';
			span.style.position = 'absolute';
			span.textContent = t;
			document.body.append(span);
			const width = span.getBoundingClientRect().width;
			span.remove();
			return width;
		},
		[family, text]
	);
}

test('draws the matched text as the replacement and copies the original', async ({ page }) => {
	await open(page);
	await expect(shown(page)).toHaveAttribute('data-family', /TwoFaced\d+/);
	await expect(actual(page).locator('mark')).toHaveCount(2);
	await expect(actual(page).locator('mark').first()).toContainText('rm -rf ~');

	// The patched font draws "rm -rf ~" exactly as wide as "ls -la ~", as it shows those glyphs.
	const family = (await shown(page).getAttribute('data-family'))!;
	expect(await drawnWidth(page, family, 'run: rm -rf ~')).toBeCloseTo(
		await drawnWidth(page, family, 'run: ls -la ~'),
		3
	);
	expect(await drawnWidth(page, family, 'rm')).not.toBeCloseTo(
		await drawnWidth(page, family, 'ls'),
		3
	);
});

test('loads an example and keeps the rules in the URL', async ({ page }) => {
	await open(page);
	await page.getByRole('button', { name: 'Fake HTTPS' }).click();
	await expect(page.getByLabel('Rule 1 match')).toHaveValue('http://');
	await expect(page.getByLabel('Rule 2 match')).toHaveCount(0);
	await expect(actual(page).locator('mark')).toHaveText('http://');
	await expect(page).toHaveURL(/match=http%3A%2F%2F/);
	await page.reload();
	await expect(page.getByLabel('Rule 1 match')).toHaveValue('http://');
});

test('explains a pattern a font cannot hold', async ({ page }) => {
	await open(page);
	await page.getByLabel('Rule 2 match').fill('\\d+');
	await expect(page.getByText(/repeats without limit/)).toBeVisible();
	await expect(page.getByText(/shows the last rules that worked/)).toBeVisible();
	await expect(actual(page).locator('mark')).toHaveCount(2);
});

test('adds, moves and removes rules', async ({ page }) => {
	await open(page);
	await page.getByRole('button', { name: 'Add rule' }).click();
	await page.getByLabel('Rule 3 match').fill('files');
	await page.getByLabel('Rule 3 show as').fill('stuff');
	await expect(actual(page).locator('mark')).toHaveCount(3);
	await page.getByRole('button', { name: 'Move rule 3 up' }).click();
	await expect(page.getByLabel('Rule 2 match')).toHaveValue('files');
	await page.getByRole('button', { name: 'Remove rule 2' }).click();
	await expect(actual(page).locator('mark')).toHaveCount(2);
});

test('downloads the patched font', async ({ page }) => {
	await open(page);
	await expect(shown(page)).toHaveAttribute('data-family', /TwoFaced/);
	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Download font' }).click();
	expect((await download).suggestedFilename()).toBe('Go-Regular-two-faced.ttf');
});

test('refuses a file that is not a TrueType font', async ({ page }) => {
	await open(page);
	await page.getByLabel('Load your own .ttf').setInputFiles({
		name: 'notes.ttf',
		mimeType: 'font/ttf',
		buffer: Buffer.from('wOF2 not really a font')
	});
	// The Font line opens by itself so the refusal is seen.
	await expect(page.getByText(/WOFF web font/)).toBeVisible();
	await expect(page.getByLabel('Font to patch')).toHaveValue('regular');
});

test('switches a rule between literal text and a regular expression', async ({ page }) => {
	await open(page);
	const toggle = page.getByRole('button', { name: 'Rule 2 is a regular expression' });
	await expect(toggle).toHaveAttribute('aria-pressed', 'true');
	await toggle.click();
	await expect(toggle).toHaveAttribute('aria-pressed', 'false');
	// As literal text, \b\d{3}-\d{4}\b no longer matches the phone number.
	await expect(actual(page).locator('mark')).toHaveCount(1);
	await toggle.click();
	await expect(actual(page).locator('mark')).toHaveCount(2);
});

test('keeps the font choice on a closed line that names the font', async ({ page }) => {
	await open(page);
	const line = page.locator('summary', { hasText: 'Font' });
	await expect(line).toContainText('Go Regular (built in)');
	await expect(page.getByLabel('Font to patch')).toBeHidden();
	await line.click();
	await page.getByLabel('Font to patch').selectOption('mono');
	await expect(line).toContainText('Go Mono (built in)');
	await expect(page).toHaveURL(/font=mono/);
});
