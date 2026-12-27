import { expect, test, type Page } from '@playwright/test';
import { answer, answerFromRecording, QLEVER, RECORDED } from './recorded';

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
/** How often the page has asked the server since this call. */
function countAsks(page: Page) {
	const asks = { n: 0, last: '' };
	page.on('request', (r) => {
		if (!r.url().startsWith('https://qlever.dev/')) return;
		asks.n++;
		asks.last = r.postData() ?? '';
	});
	return asks;
}
const BUSY = JSON.stringify({
	exception:
		'The query was rejected because the queries from 192.0.2.7 have used up their budget of 30s of query time per 60s. Please retry in 2s'
});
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
	const asks = countAsks(page);
	await open(page);
	await expect(page.getByTestId('answer')).toBeVisible();
	expect(asks.n).toBe(1);
	await age(page, 6);
	await open(page);
	await expect(page.getByTestId('answer')).toBeVisible();
	expect(asks.n).toBe(1);
	await age(page, 8);
	await open(page);
	await expect.poll(() => asks.n).toBe(2);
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
	await answer(page, 429, BUSY);
	await open(page);
	await expect(page.getByTestId('status')).toContainText('limits how much one visitor may ask');
	await expect(page.getByTestId('status')).toContainText(/Asking again in [12] s/);
	await expect(page.locator('body')).not.toContainText('192.0.2.7');
	await page.unroute(QLEVER);
	await answerFromRecording(page);
	await expect(page.getByTestId('answer')).toBeVisible();
});

test('Restaurants - after two waits the page leaves asking again to the reader', async ({
	page
}) => {
	await answer(page, 429, BUSY);
	const asks = countAsks(page);
	await open(page);
	await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible({ timeout: 15_000 });
	expect(asks.n).toBe(3);
});

test('Restaurants - the server’s own timeout is not asked again', async ({ page }) => {
	await answer(page, 429, '{"exception":"Operation timed out. Last operation: Join on ?s"}');
	const asks = countAsks(page);
	await open(page);
	await expect(page.getByRole('alert')).toContainText('took too long');
	expect(asks.n).toBe(1);
});

test('Restaurants - asks for restaurants and fast food, with their cuisine and brand', async ({
	page
}) => {
	await answerFromRecording(page);
	const asks = countAsks(page);
	await open(page);
	await expect.poll(() => asks.n).toBe(1);
	const query = new URLSearchParams(asks.last).get('query');
	expect(query).toContain('VALUES ?a { "restaurant" "fast_food" }');
	expect(query).toContain('?s osmkey:amenity ?a');
	expect(query).toContain('OPTIONAL { ?s osmkey:cuisine ?c }');
	expect(query).toContain('Key:brand:wikidata> ?br');
});

test('Restaurants - Refresh now asks once and keeps the focus', async ({ page }) => {
	await answerFromRecording(page);
	const asks = countAsks(page);
	await open(page);
	await expect(page.getByTestId('answer')).toBeVisible();
	await page.unroute(QLEVER);
	let release = () => {};
	const held = new Promise<void>((done) => (release = done));
	await page.route(QLEVER, async (route) => {
		await held;
		await route.fulfill({ body: RECORDED, headers: { 'Access-Control-Allow-Origin': '*' } });
	});
	const refresh = page.getByRole('button', { name: 'Refresh now' });
	await refresh.press('Enter');
	await expect(page.getByTestId('status')).toContainText('Refreshing');
	await expect(refresh).toBeFocused();
	await expect(refresh).toHaveAttribute('aria-disabled', 'true');
	await refresh.press('Enter');
	expect(asks.n).toBe(2);
	release();
	await expect(page.getByTestId('status')).toHaveCount(0);
});

test('Restaurants - leaving the page stops the question', async ({ page }) => {
	await page.route(QLEVER, () => {});
	const asks = countAsks(page);
	await open(page);
	await expect.poll(() => asks.n).toBe(1);
	const stopped = page.waitForEvent('requestfailed', (r) => r.url().startsWith('https://qlever'));
	await page.getByRole('link', { name: 'Tools', exact: true }).first().click();
	await expect(page).toHaveURL(/\/$/);
	expect((await stopped).failure()?.errorText).toContain('ERR_ABORTED');
});

test('Restaurants - an odd cuisine in the link does not break a saved answer', async ({ page }) => {
	await answerFromRecording(page);
	await open(page);
	await expect(page.getByTestId('answer')).toBeVisible();
	await open(page, '?c=DE&cuisine=constructor');
	await expect(page.getByTestId('map-answer')).toContainText('Constructor: not found');
	await page.getByTestId('common').getByRole('button').first().click();
	await expect(page.getByTestId('map-answer')).toContainText('most common in');
});

test('Restaurants - a country missing from the answer is not called empty', async ({ page }) => {
	await answerFromRecording(page);
	await open(page, '?c=PS');
	await expect(page.getByTestId('answer')).toContainText('The data server has no figures for it');
	await expect(page.getByTestId('answer')).not.toContainText('say what they serve');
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
