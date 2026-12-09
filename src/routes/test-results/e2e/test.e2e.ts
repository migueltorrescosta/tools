import { expect, test, type Page } from '@playwright/test';

const PREFIX = 'test-results:';

async function open(page: Page, search = '') {
	await page.goto(`/test-results${search}`);
	await expect(page.getByRole('main').locator('[data-hydrated]')).toBeVisible();
	await expect(page.getByRole('navigation', { name: 'Site' })).toHaveAttribute('data-hydrated');
}

function trackErrors(page: Page): string[] {
	const errors: string[] = [];
	page.on('console', (msg) => {
		if (msg.type() === 'error') errors.push(msg.text());
	});
	page.on('pageerror', (err) => errors.push(err.message));
	return errors;
}

test.beforeEach(async ({ page }) => {
	await page.addInitScript((prefix) => {
		if (sessionStorage.getItem('e2e-cleared')) return;
		for (const k of Object.keys(localStorage)) if (k.startsWith(prefix)) localStorage.removeItem(k);
		sessionStorage.setItem('e2e-cleared', '1');
	}, PREFIX);
});

test.describe('test-results', () => {
	test('opens on the mammogram preset with its published 4.4 % PPV', async ({ page }) => {
		const errors = trackErrors(page);
		await open(page);
		await expect(page.getByTestId('preset')).toHaveValue('mammo');
		await expect(page.getByTestId('answer')).toContainText('Only 5 of 115 positives have it');
		await expect(page.getByTestId('answer')).toContainText('Of 1,000 people like you');
		await expect(page.getByTestId('ppv')).toContainText('4.4%');
		await expect(page.getByTestId('ppv')).toContainText('1 in 23');
		await expect(page.getByTestId('tree')).toBeVisible();
		await expect(page.getByTestId('icon-array')).toHaveAttribute('data-total', '1000');
		await expect(page.getByTestId('ppv-map')).toBeVisible();
		expect(errors).toEqual([]);
	});

	test('typing numbers updates the result and the share link', async ({ page }) => {
		await open(page);
		await page.getByTestId('prevalence').fill('1 in 1000');
		await page.getByTestId('sensitivity').fill('99');
		await page.getByTestId('specificity').fill('99');
		// 99 true vs 999 false positives per 100,000: PPV 9.0 %
		await expect(page.getByTestId('ppv')).toContainText('9%');
		await expect(page.getByTestId('preset')).toHaveValue('custom');
		await expect(page.getByTestId('copy-link')).toHaveAttribute(
			'data-url',
			/p=0\.001&se=0\.99&sp=0\.99/
		);
	});

	test('a preset without a prevalence keeps the one set', async ({ page }) => {
		await open(page);
		await page.getByTestId('prevalence').fill('10');
		await page.getByTestId('preset').selectOption('psa');
		await expect(page.getByTestId('prevalence')).toHaveValue('10');
		await expect(page.getByTestId('sensitivity')).toHaveValue('20.5');
		await expect(page.getByTestId('specificity')).toHaveValue('93.8');
		await expect(page.getByTestId('preset-note')).toContainText('Thompson et al. 2005');
	});

	test('positives only redraws just those who test positive', async ({ page }) => {
		await open(page);
		await page.getByRole('radio', { name: 'Only those who test positive' }).check();
		await expect(page.getByTestId('icon-array')).toHaveAttribute('data-total', '115');
		await expect(page).toHaveURL(/pos=1/);
	});

	test('a share link restores the state, and it survives a reload', async ({ page }) => {
		await open(page, '?p=0.001&se=1&sp=0.95&n=10000');
		await expect(page.getByTestId('preset')).toHaveValue('casscells');
		await expect(page.getByTestId('ppv')).toContainText('2%');
		await expect(page.getByTestId('answer')).toContainText('Of 10,000 people');
		await page.goto('/test-results');
		await expect(page.getByRole('main').locator('[data-hydrated]')).toBeVisible();
		await expect(page.getByTestId('preset')).toHaveValue('casscells');
	});

	test('extreme numbers read plainly', async ({ page }) => {
		// PPV 98.8 %: no "1 in N", which would round to "all"
		await open(page, '?p=0.5&se=0.73&sp=0.991');
		await expect(page.getByTestId('ppv')).toHaveText(/^\s*98\.8% chance you have it\s*$/);
		// NPV 1 − 1e-9 at 1 in a million: no "1.0e+2%"
		await open(page, '?p=0.000001&se=0.999&sp=0.99');
		await expect(page.getByTestId('npv')).toContainText('>99.999999%');
		await open(page, '?p=0.001&se=0&sp=1');
		await expect(page.getByTestId('answer')).toContainText(
			'None of the 10,000 people test positive'
		);
	});

	test('says when rounded counts mislead', async ({ page }) => {
		await open(page);
		await expect(page.getByTestId('rounding')).toHaveCount(0);
		// 1 of 2 positives have it, but the exact PPV is 35 %
		await open(page, '?p=0.000001&se=0.55&sp=0.999999');
		await expect(page.getByTestId('answer')).toContainText('1 of 2 positives');
		await expect(page.getByTestId('rounding')).toHaveText(
			'Counts are rounded to whole people: if you test positive, the exact chance you have it is 35%.'
		);
		// 0 of 40 positives have it, but the exact PPV is 0.13 %
		await open(page, '?p=0.000001&se=0.05&sp=0.99996');
		await expect(page.getByTestId('answer')).toContainText('0 of 40 positives');
		await expect(page.getByTestId('rounding')).toContainText(
			'if you test positive, the exact chance you have it is 0.12%'
		);
		// 0 of 9,890 negatives missed, but the exact NPV is 99.999 %
		await open(page, '?p=0.001&se=0.99&sp=0.99');
		await expect(page.getByTestId('rounding')).toContainText(
			"if you test negative, the exact chance you don't have it is 99.999%"
		);
	});

	test('the clinicians fold shows likelihood ratios', async ({ page }) => {
		await open(page);
		await page.getByTestId('clinicians').locator('summary').click();
		// LR+ = 0.869 / 0.111
		await expect(page.getByTestId('lr')).toContainText('7.83');
		await expect(page.locator('.katex').first()).toBeVisible();
	});
});
