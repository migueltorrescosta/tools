import { expect, test, type Page } from '@playwright/test';

/** Load the page (optionally with a link fragment) and wait until it has hydrated. */
async function open(page: Page, hash = '') {
	await page.goto(`/simplify-debts${hash}`);
	await expect(page.locator('.container[data-hydrated]')).toBeVisible();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Simplify Debts');
}

function trackErrors(page: Page): string[] {
	const errors: string[] = [];
	page.on('console', (msg) => {
		if (msg.type() === 'error') errors.push(msg.text());
	});
	page.on('pageerror', (err) => errors.push(err.message));
	return errors;
}

const payments = (page: Page) => page.getByTestId('payment');

test('the example group settles in 4 payments, one fewer than largest-to-largest', async ({
	page
}) => {
	const errors = trackErrors(page);
	await open(page);
	await expect(page.getByRole('heading', { name: '4 payments' })).toBeVisible();
	await expect(payments(page)).toHaveCount(4);
	await expect(payments(page).first()).toHaveText(/Ana\s*pays\s*Eli\s*40/);
	await expect(page.getByRole('img', { name: /Payments: people who pay/ })).toBeVisible();
	expect(errors).toEqual([]);
});

test('balances that do not add up to 0 hold the payments back and say by how much', async ({
	page
}) => {
	await open(page);
	await page.getByLabel('Balance of Fay').fill('45');
	await expect(
		page.getByText('Balances add up to +5. Change them until they add up to 0.')
	).toBeVisible();
	await expect(payments(page)).toHaveCount(0);
	await page.getByLabel('Balance of Ana').fill('-75');
	await expect(payments(page)).toHaveCount(4);
});

test('a bad amount names the person', async ({ page }) => {
	await open(page);
	await page.getByLabel('Balance of Ben').fill('2O');
	await expect(page.getByText('Fix the amount for Ben.')).toBeVisible();
	await expect(page.getByLabel('Balance of Ben')).toHaveAttribute('aria-invalid', 'true');
});

test('a pasted list replaces the table', async ({ page }) => {
	await open(page);
	await page.getByRole('button', { name: 'Paste a list' }).click();
	await page
		.getByLabel('List of people, one per line: name, amount')
		.fill('Zoe, 12.50\nYan\t-12.50');
	await page.getByRole('button', { name: 'Use 2 people' }).click();
	await expect(page.getByLabel('Name 1')).toHaveValue('Zoe');
	await expect(payments(page)).toHaveCount(1);
	await expect(payments(page).first()).toHaveText(/Yan\s*pays\s*Zoe\s*12.50/);
});

test('a link fragment opens the same group, and editing drops it from the address', async ({
	page
}) => {
	await open(page, '#Kim=10&Lee=-4&Max=-6');
	await expect(page.getByLabel('Name 3')).toHaveValue('Max');
	await expect(payments(page)).toHaveCount(2);
	await page.getByLabel('Balance of Kim').fill('11');
	await expect(page).not.toHaveURL(/#/);
});

test('Copy puts the payments on the clipboard as text', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await open(page, '#Kim=10&Lee=-4&Max=-6');
	await page.getByRole('button', { name: 'Copy', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
	const text = await page.evaluate(() => navigator.clipboard.readText());
	expect(text).toBe('Max pays Kim 6\nLee pays Kim 4');
});

test('a large group settles in the worker and is marked as maybe not the fewest', async ({
	page
}) => {
	const errors = trackErrors(page);
	// 30 people with distinct cent amounts: too many for the exact search.
	const rows = Array.from({ length: 29 }, (_, i) => (i % 2 ? -1 : 1) * (1000 + i * 37));
	rows.push(-rows.reduce((a, b) => a + b, 0));
	const hash = rows.map((c, i) => `P${i + 1}=${(c / 100).toFixed(2)}`).join('&');
	await open(page, `#${hash}`);
	await expect(page.getByText(/may not be the\s+fewest/)).toBeVisible();
	expect(await payments(page).count()).toBeLessThan(30);
	expect(errors).toEqual([]);
});

/** A link fragment for these cent balances, named P1, P2, … */
const fragment = (cents: number[]) =>
	'#' + cents.map((c, i) => `P${i + 1}=${(c / 100).toFixed(2)}`).join('&');

test('18 people get the exact search in the worker, with no warning', async ({ page }) => {
	const errors = trackErrors(page);
	const cents = Array.from({ length: 17 }, (_, i) => (i % 2 ? -1 : 1) * (1000 + i * 37));
	cents.push(-cents.reduce((a, b) => a + b, 0));
	await open(page, fragment(cents));
	await expect(payments(page).first()).toBeVisible();
	expect(await payments(page).count()).toBeLessThanOrEqual(17);
	await expect(page.getByText(/may not be the\s+fewest/)).toHaveCount(0);
	expect(errors).toEqual([]);
});

test('shrinking a group during a search shows the new answer, not the old one', async ({
	page
}) => {
	// 16 people, plus 4 whose balances add up to 0: removing those 4 keeps the sum at 0.
	const cents = Array.from({ length: 15 }, (_, i) => (i % 2 ? -1 : 1) * (1000 + i * 37));
	cents.push(-cents.reduce((a, b) => a + b, 0), 100, 200, 400, -700);
	await open(page, fragment(cents));
	for (const n of [20, 19, 18, 17])
		await page.getByRole('button', { name: `Remove P${n}` }).click();
	await expect(payments(page).first()).toBeVisible();
	await expect(page.getByText('Finding the fewest payments…')).toHaveCount(0);
	expect(await payments(page).count()).toBeLessThanOrEqual(15);
});

test('an anchor in the address keeps the example group', async ({ page }) => {
	await open(page, '#top');
	await expect(payments(page)).toHaveCount(4);
});
