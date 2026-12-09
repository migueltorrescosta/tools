import { expect, test, type Page } from '@playwright/test';

/** Waits for the page and the layout's top bar to hydrate, so clicks aren't lost. */
async function open(page: Page, query = '') {
	await page.goto(`/model-comparison${query}`);
	await expect(page.getByRole('main').locator('[data-hydrated]')).toBeVisible();
	await expect(page.getByRole('navigation', { name: 'Site' })).toHaveAttribute('data-hydrated');
}

const answer = (page: Page) => page.getByTestId('answer');

test('fits the generated logistic and names it the most probable model', async ({ page }) => {
	test.setTimeout(120_000);
	await open(page);
	await expect(answer(page)).toContainText('Logistic is the most probable model', {
		timeout: 30_000
	});
	const rows = page.getByTestId('metrics').locator('tbody tr');
	await expect(rows).toHaveCount(4);
	await expect(rows.first()).toContainText('Logistic');
	await expect(page.getByRole('img', { name: /41 data points/ })).toBeVisible();
	// The sweep finishes and the cut-off slider moves the fit.
	await expect(page.getByTestId('status')).not.toContainText('Fitted', { timeout: 90_000 });
	await page.getByTestId('cut').focus();
	await page.keyboard.press('Home');
	await expect(page.getByTestId('cut-value')).toHaveText('first 9 of 41 points, up to x = 2');
	await expect(page.getByRole('img', { name: /\(9 fitted\)/ })).toBeVisible();
	await expect(page.getByTestId('copy-link')).toHaveAttribute('data-url', /[?&]c=9(&|$)/);
});

test('the census example leads with leave-one-out prediction', async ({ page }) => {
	await open(page);
	await page.getByTestId('source').selectOption('census');
	await expect(page.getByRole('link', { name: /Decennial Census Historical Facts/ })).toBeVisible();
	await expect(page.getByTestId('model-logistic')).toBeChecked();
	await expect(page.getByTestId('model-linear')).not.toBeChecked();
	await page.getByTestId('run').click();
	await expect(answer(page)).toContainText('Logistic predicts best', { timeout: 30_000 });
	await expect(page.getByTestId('params')).toContainText('Logistic');
});

test('pasted data is read, checked and fitted', async ({ page }) => {
	await open(page);
	await page.getByTestId('source').selectOption('paste');
	await page.getByTestId('paste').fill('x,y\n1,2');
	await expect(page.getByText('Give at least 6 rows with numbers in both columns.')).toBeVisible();
	await expect(page.getByTestId('run')).toBeDisabled();
	const rows = Array.from(
		{ length: 12 },
		(_, i) => `${i + 1},${(2 + 3 * (i + 1) + (i % 3) * 0.4).toFixed(2)}`
	);
	await page.getByTestId('paste').fill(['x,y', ...rows, 'n/a,5'].join('\n'));
	await expect(page.getByTestId('parsed')).toHaveText(
		'12 points; 1 rows without two numbers skipped.'
	);
	await page.getByTestId('run').click();
	await expect(answer(page)).toContainText('Linear', { timeout: 30_000 });
});

test('a share link restores the settings', async ({ page }) => {
	await open(page);
	await page.locator('details.ui-run-advanced summary').click();
	await page.getByLabel('Prior width ×').fill('2');
	await page.getByTestId('model-quadratic').check();
	await expect(page.getByTestId('copy-link')).toHaveAttribute('data-url', /[?&]k=2(&|$)/);
	const url = await page.getByTestId('copy-link').getAttribute('data-url');
	await open(page, new URL(url!).search);
	await expect(page.getByTestId('model-quadratic')).toBeChecked();
	await page.locator('details.ui-run-advanced summary').click();
	await expect(page.getByLabel('Prior width ×')).toHaveValue('2');
	await expect(answer(page)).toBeVisible({ timeout: 30_000 });
});

test('generated data whose true model is not compared leads with leave-one-out', async ({
	page
}) => {
	test.setTimeout(120_000);
	await open(page);
	await page.getByTestId('model-logistic').uncheck();
	await page.getByTestId('run').click();
	await expect(page.getByTestId('metrics')).toBeVisible({ timeout: 30_000 });
	await expect(page.getByText(/its true model is not compared/)).toBeVisible();
	await expect(page.getByText(/one of the models made it/)).toHaveCount(0);
});
