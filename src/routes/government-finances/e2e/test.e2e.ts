import { expect, test, type Page } from '@playwright/test';

/** Load the page and wait until it has hydrated, so clicks and inputs are not lost. */
async function open(page: Page, query = '') {
	await page.goto(`/government-finances${query}`);
	await expect(page.locator('.container[data-hydrated]')).toBeVisible();
}

test('Government finances - homepage card links to the tool', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	await page.getByRole('link', { name: /Government Finances/ }).click();
	await expect(page).toHaveURL(/\/government-finances/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Government Finances');
});

test.describe('in Portuguese', () => {
	test.use({ locale: 'pt-PT' });

	test('Government finances - opens on the reader’s country and its latest full year', async ({
		page
	}) => {
		await open(page);
		await expect(page.getByLabel('Country', { exact: true })).toHaveValue('PT');
		await expect(page.getByLabel('Year', { exact: true })).toHaveValue('2024');
		await expect(page.getByTestId('answer')).toContainText('spent per household');
		await expect(page).toHaveURL(/\?c=PT&y=2024&u=household$/);
	});
});

test('Government finances - the URL sets country, year and unit', async ({ page }) => {
	await open(page, '?c=DE&y=2020&u=gdp');
	await expect(page.getByLabel('Country', { exact: true })).toHaveValue('DE');
	await expect(page.getByLabel('Year', { exact: true })).toHaveValue('2020');
	await expect(page.getByRole('radio', { name: '% of GDP' })).toBeChecked();
	await expect(page.getByTestId('answer')).toContainText('% spent as a share of GDP');
});

test('Government finances - picking a country keeps the year when it has data', async ({
	page
}) => {
	await open(page, '?c=PT&y=2015&u=person');
	await page.getByLabel('Country', { exact: true }).selectOption('FR');
	await expect(page).toHaveURL(/c=FR&y=2015&u=person/);
	await page.getByLabel('Country', { exact: true }).selectOption('AD');
	await expect(page.getByLabel('Year', { exact: true })).not.toHaveValue('2015');
});

test('Government finances - a Sankey node picks the category below', async ({ page }) => {
	await open(page, '?c=PT&y=2024&u=person');
	const node = page
		.getByTestId('sankey')
		.getByRole('button', { name: /^Health:/ })
		.first();
	// Click its label: the node's box also spans the gap down to its bar.
	await node.locator('text').click();
	await expect(node).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByLabel('Spending category')).toHaveValue('GF07');
	await expect(page).toHaveURL(/s=GF07/);
	await expect(page.getByTestId('sub-functions').getByRole('listitem')).not.toHaveCount(0);
	await node.press('Enter');
	await expect(page.getByLabel('Spending category')).toHaveValue('total');
});

test('Government finances - the chosen country is highlighted in the ranking', async ({ page }) => {
	await open(page, '?c=SE&y=2023&u=gdp');
	const chosen = page.getByTestId('rank-chart').first().getByTestId('rank-chosen');
	await expect(chosen).toContainText('Sweden');
	await expect(page.getByText(/^EU average/).first()).toBeVisible();
});

test('Government finances - without household counts it shows per person', async ({ page }) => {
	await open(page, '?c=GE&y=2024&u=household');
	await expect(page.getByRole('radio', { name: 'Per household' })).toBeDisabled();
	await expect(page.getByRole('radio', { name: 'Per person', exact: true })).toBeChecked();
	await expect(page.getByTestId('answer')).toContainText('spent per person');
	await expect(page.getByTestId('answer')).toContainText(
		'no figure per household for Georgia in 2024, so amounts are per person'
	);
	// The choice is kept: Portugal has households, so it shows them.
	await page.getByLabel('Country', { exact: true }).selectOption('PT');
	await expect(page.getByRole('radio', { name: 'Per household' })).toBeChecked();
});

test('Government finances - every chart names its sources with a query link', async ({ page }) => {
	await open(page, '?c=UK&y=2023&u=person');
	const sources = page.getByTestId('source');
	await expect(sources).toHaveCount(3);
	await expect(sources.first()).toContainText('OECD');
	const query = sources
		.first()
		.getByRole('link', { name: /^Query for/ })
		.first();
	await expect(query).toHaveAttribute('href', /GBR/);
});

test('Government finances - downloads the year as CSV', async ({ page }) => {
	await open(page, '?c=PT&y=2024&u=person');
	await page.getByText('Data table').click();
	const [download] = await Promise.all([
		page.waitForEvent('download'),
		page.getByRole('button', { name: 'Download CSV' }).click()
	]);
	expect(download.suggestedFilename()).toBe('government-finances-PT-2024.csv');
});

test.describe('on a phone', () => {
	test.use({ viewport: { width: 390, height: 844 } });

	test('Government finances - the flows become two lists', async ({ page }) => {
		await open(page, '?c=PT&y=2024&u=household');
		await expect(page.getByRole('heading', { name: 'Where it comes from' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Where it goes' })).toBeVisible();
		await page.getByRole('button', { name: /Education/ }).click();
		await expect(page.getByLabel('Spending category')).toHaveValue('GF09');
	});
});
