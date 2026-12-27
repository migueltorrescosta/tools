import { expect, test, type Page } from '@playwright/test';
import { answer, answerFromRecording, QLEVER } from './recorded';

const KEY = 'restaurant-cuisines-v1';
const DAY = 24 * 60 * 60 * 1000;

async function open(page: Page, query = '?c=DE&cuisine=pizza') {
	await page.goto(`/restaurant-cuisines${query}`);
	await expect(page.locator('.container[data-hydrated]')).toBeVisible();
}
/** Make the saved answer `days` old. */
const age = (page: Page, days: number) =>
	page.evaluate(
		([key, ms]) => {
			const saved = JSON.parse(localStorage.getItem(key)!);
			localStorage.setItem(key, JSON.stringify({ ...saved, at: Date.now() - ms }));
		},
		[KEY, days * DAY] as const
	);
const country = (page: Page) => page.getByLabel('Country', { exact: true });

test('Restaurants - a country’s common and distinctive cuisines, home cuisine apart', async ({
	page
}) => {
	await answerFromRecording(page);
	await open(page);
	await expect(page.getByTestId('answer')).toContainText('stand out in Germany');
	await expect(page.getByTestId('home')).toContainText('Home cuisine: German');
	const common = page.getByTestId('common');
	await expect(common).toContainText('Pizza');
	await expect(common.getByRole('button', { name: /^German/ })).toHaveCount(0);
	await expect(page.getByTestId('distinctive')).toContainText('Greek');
	await expect(page.getByTestId('distinctive')).not.toContainText('Regional');
	await expect(
		page.getByRole('link', { name: '© OpenStreetMap contributors' }).first()
	).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright');
	await expect(page.getByText('University of Freiburg')).toBeVisible();
});

test('Restaurants - the lists and the map drive each other', async ({ page }) => {
	await answerFromRecording(page);
	await open(page);
	await page
		.getByTestId('distinctive')
		.getByRole('button', { name: /^Greek/ })
		.click();
	await expect(page.getByLabel('Cuisine', { exact: true })).toHaveValue('greek');
	await expect(page.getByTestId('map-answer')).toContainText('Greek: most common in Germany');
	await page.locator('[data-cc="US"]').first().click();
	await expect(country(page)).toHaveValue('US');
	await expect(page).toHaveURL(/\?c=US&cuisine=greek$/);
	await page.getByTestId('top-countries').getByRole('button').first().click();
	await expect(country(page)).toHaveValue('DE');
});

test('Restaurants - independents change the count and what it is a share of', async ({ page }) => {
	await answerFromRecording(page);
	await open(page, '?c=GB');
	await expect(page.getByTestId('answer')).toContainText('79,290 places');
	await page.getByRole('radio', { name: 'Independent only' }).check();
	await expect(page.getByTestId('answer')).toContainText('64,237 independent places');
	await expect(page).toHaveURL(/places=independent/);
});

test('Restaurants - a country with few tagged places is grey and says so', async ({ page }) => {
	await answerFromRecording(page);
	await open(page, '?c=NG');
	await expect(page.getByTestId('answer')).toContainText('Not enough data for Nigeria');
	await expect(page.getByTestId('readout')).toHaveText('Nigeria: not enough data');
	await expect(page.locator('path[data-cc="NG"]')).toHaveClass(/none/);
	await expect(page.locator('path[data-cc="DE"]')).not.toHaveClass(/none/);
});

test('Restaurants - an answer is kept for a week', async ({ page }) => {
	await answerFromRecording(page);
	let asked = 0;
	page.on('request', (r) => {
		if (r.url().startsWith('https://qlever.dev/')) asked++;
	});
	await open(page);
	await expect(page.getByTestId('answer')).toBeVisible();
	expect(asked).toBe(1);
	await age(page, 6);
	await open(page);
	await expect(page.getByTestId('answer')).toBeVisible();
	expect(asked).toBe(1);
	await age(page, 8);
	await open(page);
	await expect.poll(() => asked).toBe(2);
});

test('Restaurants - an old answer stays when refreshing it fails', async ({ page }) => {
	await answerFromRecording(page);
	await open(page);
	await expect(page.getByTestId('answer')).toBeVisible();
	await age(page, 8);
	await page.unroute(QLEVER);
	await answer(page, 502, 'Bad gateway');
	await open(page);
	await expect(page.getByRole('alert')).toContainText('does not answer');
	await expect(page.getByTestId('status')).toContainText('Showing the data saved on');
	await expect(page.getByTestId('answer')).toContainText('Germany');
	await page.unroute(QLEVER);
	await answerFromRecording(page);
	await page.getByRole('button', { name: 'Try again' }).click();
	await expect(page.getByTestId('status')).toHaveCount(0);
});

test('Restaurants - a 429 waits as told, then asks again', async ({ page }) => {
	await answer(page, 429, '', {
		'Retry-After': '3',
		'Access-Control-Expose-Headers': 'Retry-After'
	});
	await open(page);
	await expect(page.getByTestId('status')).toContainText('limits how much one visitor may ask');
	await expect(page.getByTestId('status')).toContainText(/Asking again in [123] s/);
	await page.unroute(QLEVER);
	await answerFromRecording(page);
	await expect(page.getByTestId('answer')).toBeVisible();
});

test('Restaurants - outage, timeout and a bad answer each say what happened', async ({ page }) => {
	const cases = [
		[504, '', 'took too long'],
		[200, '{"status":"OK","res":[]}', 'can’t use'],
		[503, '', 'does not answer']
	] as const;
	for (const [status, body, text] of cases) {
		await page.unroute(QLEVER);
		await answer(page, status, body);
		await open(page);
		await expect(page.getByRole('alert')).toContainText(text);
		await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
	}
});
