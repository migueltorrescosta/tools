import { expect, test, type Page } from '@playwright/test';

/** Waits for the page and the layout's top bar to hydrate, so clicks aren't lost. */
async function open(page: Page) {
	await page.goto('/fines-vs-inspections');
	await expect(page.getByRole('main').locator('[data-hydrated]')).toBeVisible();
	await expect(page.getByRole('navigation', { name: 'Site' })).toHaveAttribute('data-hydrated');
}

async function simulate(page: Page) {
	await page.getByTestId('run').click();
	await expect(page.getByTestId('sim-answer')).toBeVisible();
}

/** Opens the Advanced line of the run box and sets one of its numbers. */
async function setAdvanced(page: Page, label: string, value: string) {
	const fold = page.locator('details.ui-run-advanced');
	if ((await fold.getAttribute('open')) === null) await fold.locator('summary').click();
	await page.getByLabel(label, { exact: true }).fill(value);
}

test('simulates the ladder and offers the trials as CSV', async ({ page }) => {
	await open(page);
	await expect(page.getByTestId('preset')).toHaveValue('ladder');
	await simulate(page);
	await expect(page.getByTestId('sim-answer')).toContainText(/Lying is lowest at q \d+%/);
	await expect(page.getByTestId('sim-status')).toContainText('28,800 trials simulated');
	const download = page.waitForEvent('download');
	await page.getByTestId('download-csv').click();
	const csv = await (await (await download).createReadStream()).toArray();
	const text = Buffer.concat(csv).toString();
	expect(text.split('\n')[0]).toBe(
		'participant,game,q,F,R,trial,profit_side,correct_side,guess,inspected'
	);
	expect(text.split('\n')).toHaveLength(28_802);
});

test('editing a set makes the sets custom, updates its value and flags bad input', async ({
	page
}) => {
	await open(page);
	await page.getByLabel('Fine of q 6%').fill('10');
	await expect(page.getByTestId('preset')).toHaveValue('custom');
	await expect(page.getByTestId('sets').getByRole('row').nth(1)).toContainText('8.8');
	await page.getByLabel('q of q 6%').fill('1.5');
	await expect(page.getByText('Use q above 0 and at most 1.')).toBeVisible();
	await expect(page.getByTestId('run')).toBeDisabled();
	await page.getByLabel('q of q 6%').fill('0.06');
	await page.getByLabel('Fine of q 6%').fill('155');
	await expect(page.getByTestId('preset')).toHaveValue('ladder');
	await page.getByTestId('add-set').click();
	await expect(page.getByTestId('sets').getByRole('row')).toHaveCount(8);
});

test('the learner hides the weighting columns', async ({ page }) => {
	await open(page);
	await expect(page.getByRole('columnheader', { name: 'γ' })).toBeVisible();
	await page.getByText('Learner', { exact: true }).click();
	await expect(page.getByRole('columnheader', { name: 'γ' })).toHaveCount(0);
	await simulate(page);
});

test('fits a simulated run and answers the queries', async ({ page }) => {
	await open(page);
	await setAdvanced(page, 'Participants', '60');
	await simulate(page);
	await page.getByTestId('fit-this-run').click();
	await expect(page.getByTestId('fit-answer')).toContainText('deters most', { timeout: 60_000 });
	await expect(page.getByTestId('diagnostics')).toBeVisible();
	const count = page.getByTestId('count-answer');
	await expect(count).toContainText('of 60');
	const before = await count.innerText();
	await page.getByLabel('κ above (%)').fill('60');
	await expect(count).not.toHaveText(before);
	await page.getByLabel('Set B').selectOption({ label: 'q 94%' });
	await expect(page.getByTestId('compare-answer')).toContainText(
		'% chance that q 6% lowers lying more than q 94%'
	);
	await page.getByText("How it's computed").first().click();
	await expect(page.locator('.katex').first()).toBeVisible();
});

test('fits a pasted CSV and reports problems in it', async ({ page }) => {
	await open(page);
	await page.getByRole('button', { name: /Estimate/ }).click();
	await page.getByText('My CSV', { exact: true }).click();
	await page.getByTestId('csv').fill('participant,game\np1,x');
	await page.getByTestId('csv').blur();
	await expect(page.getByText(/Missing columns: q/)).toBeVisible();
	await expect(page.getByTestId('run')).toBeDisabled();
	const head = 'participant,game,q,F,R,trial,profit_side,correct_side,guess,inspected';
	const rows: string[] = [];
	for (let p = 1; p <= 4; p++)
		for (const [game, q, F] of [
			['baseline', 0, 0],
			['S', 0.5, 20]
		] as const)
			for (let t = 1; t <= 30; t++) {
				const tempting = t % 3 !== 0;
				const correct = tempting ? 'right' : 'left';
				const guess = tempting && t % (game === 'baseline' ? 2 : 5) === 0 ? 'left' : correct;
				rows.push(
					`p${p},${game},${q},${F},10,${t},left,${correct},${guess},${t % 2 && q ? 'inspected' : 'trusted'}`
				);
			}
	await page.getByTestId('csv').fill([head, ...rows].join('\n'));
	await page.getByTestId('csv').blur();
	await page.getByTestId('run').click();
	await expect(page.getByTestId('fit-answer')).toContainText('S deters most', { timeout: 60_000 });
});

test('optimal play: loss aversion stops lying from paying in the ladder', async ({ page }) => {
	await open(page);
	await page.getByRole('button', { name: /Optimal play/ }).click();
	await expect(page.getByTestId('optimal-answer')).toContainText('Lying pays in 6 of 6 sets');
	await page.getByLabel('Loss aversion λ').fill('2.25');
	await expect(page.getByTestId('optimal-answer')).toContainText('Lying pays in 0 of 6 sets');
});
