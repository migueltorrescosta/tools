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
	await expect(page.getByTestId('unnamed')).toContainText(/^Tagged regional or local: 1\d%$/);
	for (const list of ['common', 'distinctive'])
		await expect(
			page.getByTestId(list).getByRole('button', { name: /Regional|Local/ })
		).toHaveCount(0);
	await expect(
		page.getByRole('link', { name: '© OpenStreetMap contributors' }).first()
	).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright');
	await expect(page.getByText('University of Freiburg').first()).toBeVisible();
});

test('Restaurants - the lists and the map drive each other', async ({ page }) => {
	await answerFromRecording(page);
	await open(page);
	await page
		.getByTestId('distinctive')
		.getByRole('button', { name: /^Greek/ })
		.click();
	await expect(page.getByLabel('Cuisine on the map')).toHaveValue('greek');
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
	await expect(page.getByTestId('answer')).toContainText(
		'73% of places say what they serve; shares are of those 57,627.'
	);
	await page.getByRole('radio', { name: 'Independent only' }).check();
	await expect(page.getByTestId('answer')).toContainText(
		'67% of independents say what they serve; shares are of those 42,743.'
	);
	await expect(page).toHaveURL(/places=independent/);
});

test('Restaurants - a country with few tagged places is grey and says so', async ({ page }) => {
	await answerFromRecording(page);
	await open(page, '?c=NG');
	await expect(page.getByTestId('answer')).toContainText('Not enough data for Nigeria');
	await expect(page.getByTestId('readout')).toHaveText(/Nigeria.*not enough data/);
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
	// "Try again" goes away: the focus moves to the message, then to what it was waiting for.
	await page.getByRole('button', { name: 'Try again' }).press('Enter');
	await expect(page.getByTestId('status')).toHaveCount(0);
	expect(await page.evaluate(() => document.activeElement?.textContent)).toContain('Germany');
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

test('Restaurants - Refresh asks once and keeps the focus', async ({ page }) => {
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
	const refresh = page.getByRole('button', { name: 'Refresh' });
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
	await page.getByTestId('common').getByRole('button', { name: /%/ }).first().click();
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
	await page.unroute(QLEVER);
	await page.route(QLEVER, () => {});
	await page.getByRole('button', { name: 'Try again' }).press('Enter');
	await expect(page.getByTestId('status')).toContainText('Counting restaurants');
	await expect(page.getByTestId('status')).toBeFocused();
});

/** Where the lowest box ends, and whether anything in a box runs out of it or off the page. */
const boxes = (page: Page) =>
	page.evaluate(() => {
		const all = [...document.querySelectorAll('.ui-panel')];
		return {
			end: Math.max(...all.map((box) => box.getBoundingClientRect().bottom)),
			spill: all.some((box) => {
				const { bottom, right } = box.getBoundingClientRect();
				return [...box.querySelectorAll('button, p, h2, h3, select, summary, svg')].some((el) => {
					if (!el.checkVisibility()) return false; // Inside the closed How it works.
					const r = el.getBoundingClientRect();
					return r.bottom > bottom + 1 || r.right > right + 1;
				});
			}),
			/** The drawn map, not its box. */
			map: document.querySelector('[data-testid="world-map"] svg')!.getBoundingClientRect().height,
			sideways: document.documentElement.scrollWidth > window.innerWidth
		};
	});

for (const [width, height, row] of [
	[1280, 720, 24],
	// Either side of the step to roomier rows.
	[1280, 895, 24],
	[1280, 896, 30],
	[1920, 950, 30]
])
	test(`Restaurants - every country fits one ${width}×${height} screen`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await answerFromRecording(page);
		await open(page, '?c=AT&cuisine=buschenschank');
		await expect(page.getByTestId('answer')).toBeVisible();
		await expect(page.getByLabel('Cuisine on the map')).toHaveValue('buschenschank');
		const shown = await country(page)
			.locator('option')
			.evaluateAll((all) =>
				all
					.filter((o) => !o.textContent!.includes('not enough data'))
					.map((o) => (o as HTMLOptionElement).value)
			);
		// Bosnia and Herzegovina and Austria are here for their long names: of all countries in the
		// live answer, none needed more height.
		expect(shown).toEqual(expect.arrayContaining(['AT', 'BA', 'BD', 'DE', 'GB', 'HK', 'TZ']));
		for (const scope of ['All', 'Independent only']) {
			await page.getByRole('radio', { name: scope }).check();
			for (const cc of shown) {
				await country(page).selectOption(cc);
				const { end, spill, sideways, map } = await boxes(page);
				expect(end, `${cc}, ${scope}`).toBeLessThanOrEqual(height);
				expect(map, `${cc}, ${scope}`).toBeGreaterThanOrEqual(260);
				expect([spill, sideways], `${cc}, ${scope}`).toEqual([false, false]);
			}
		}
		await country(page).selectOption('DE');
		await page.getByRole('radio', { name: 'All', exact: true }).check();
		for (const [list, rows] of [
			['common', 8],
			['distinctive', 8]
		] as const) {
			const buttons = page.getByTestId(list).getByRole('button', { name: /%/ });
			await expect(buttons).toHaveCount(rows);
			expect((await buttons.first().boundingBox())!.height).toBe(row);
		}
	});

for (const [what, width, height] of [
	['at 200% zoom', 640, 360],
	['on a short window', 1280, 480],
	['on a phone', 390, 844]
] as const)
	test(`Restaurants - ${what} the page scrolls and cuts nothing off`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await answerFromRecording(page);
		await open(page, '?c=AT&cuisine=buschenschank');
		await expect(page.getByTestId('answer')).toBeVisible();
		const { end, spill, sideways } = await boxes(page);
		expect(end).toBeGreaterThan(height);
		expect([spill, sideways]).toEqual([false, false]);
		await page.getByText('How it works').click();
		await expect(page.getByText('Overseas territories count')).toBeVisible();
		await page.getByTestId('how').scrollIntoViewIfNeeded();
		expect((await boxes(page)).spill).toBe(false);
	});

test('Restaurants - bars and marks match their numbers, on one scale across both lists', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 720 });
	await answerFromRecording(page);
	await open(page, '?c=NL');
	await expect(page.getByTestId('answer')).toBeVisible();
	for (const cc of ['NL', 'PT', 'DE']) {
		await country(page).selectOption(cc);
		const rows = await page
			.locator('[data-testid="common"] li, [data-testid="distinctive"] li')
			.evaluateAll((all) =>
				all.map((li) => {
					const track = li.querySelector('.track')!.getBoundingClientRect();
					const at = (x: number) => (x - track.left) / track.width;
					const [share, average] = [...li.querySelectorAll('.num')].map((n) =>
						Number(/([\d.]+)%/.exec(n.textContent!)![1])
					);
					return {
						name: li.querySelector('.name')!.textContent,
						edges: [track.left, track.right].map(Math.round),
						share,
						average,
						bar: at(li.querySelector('.bar')!.getBoundingClientRect().right),
						mark: average && at(li.querySelector('.mark')!.getBoundingClientRect().left)
					};
				})
			);
		expect(rows).toHaveLength(16);
		const full = Math.max(...rows.map((r) => r.share));
		for (const { name, edges, share, average, bar, mark } of rows) {
			const what = `${cc}, ${name}`;
			expect(edges, what).toEqual(rows[0].edges);
			// The numbers are rounded, the longest bar's too, and no bar is shorter than 2px.
			const slack = (shown: number) => 0.15 + 0.04 * shown + (shown >= 10 ? 0.5 : 0);
			expect(Math.abs(bar * full - share), what).toBeLessThan(slack(share));
			if (average) expect(Math.abs(mark! * full - average), what).toBeLessThan(slack(average));
		}
		expect(rows.filter((r) => r.average !== undefined)).toHaveLength(8);
	}
});

test('Restaurants - the ten highest shares are ten countries, highest first', async ({ page }) => {
	await answerFromRecording(page);
	await open(page);
	const rows = page.getByTestId('top-countries').getByRole('button');
	await expect(rows).toHaveCount(10);
	const texts = await rows.allTextContents();
	expect(new Set(texts.map((x) => x.replace(/[\d.<]+%.*/s, '').trim())).size).toBe(10);
	const shares = texts.map((x) => Number(/([\d.]+)%/.exec(x)![1]));
	expect(shares).toEqual([...shares].sort((a, b) => b - a));
});

test('Restaurants - the map reads out the country under the pointer', async ({ page }) => {
	await answerFromRecording(page);
	await open(page);
	const readout = page.getByTestId('readout');
	await expect(readout).toContainText('Germany');
	await page.locator('path[data-cc="US"]').hover();
	await expect(readout).toContainText(/United States.*\d%/);
	await page.getByRole('heading', { name: /stand out/ }).hover();
	await expect(readout).toContainText('Germany');
});

for (const width of [1024, 1100, 1199, 1200, 1280])
	test(`Restaurants - at ${width}px wide the map's readout covers no country`, async ({ page }) => {
		await page.setViewportSize({ width, height: 720 });
		await answerFromRecording(page);
		await open(page, '?c=BA');
		await expect(page.getByTestId('readout')).toContainText('Bosnia');
		const under = await page.getByTestId('readout').evaluate((p) => {
			const hit = new Set<string>();
			for (const part of p.querySelectorAll('span:not(.sr-only), strong')) {
				const text = document.createRange();
				text.selectNodeContents(part);
				for (const { left, right, top, bottom } of text.getClientRects())
					for (let x = left; x <= right; x += 3)
						for (let y = top; y <= bottom; y += 3)
							for (const el of document.elementsFromPoint(x, y))
								if (el instanceof SVGElement && el.dataset.cc) hit.add(el.dataset.cc);
			}
			return [...hit];
		});
		expect(under).toEqual([]);
	});

test('Restaurants - a failed refresh sits over the map and still fits one screen', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 720 });
	await answerFromRecording(page);
	await open(page);
	await expect(page.getByTestId('answer')).toBeVisible();
	await page.unroute(QLEVER);
	await answer(page, 503, '');
	await page.getByRole('button', { name: 'Refresh' }).click();
	await expect(page.getByRole('alert')).toBeVisible();
	const box = (id: string) =>
		page.locator('.ui-panel', { has: page.getByTestId(id) }).boundingBox();
	const [message, lists, map] = [await box('status'), await box('common'), await box('world-map')];
	expect(message!.x).toBeCloseTo(map!.x, 0);
	expect(message!.y).toBeCloseTo(lists!.y, 0);
	expect(message!.y + message!.height).toBeLessThan(map!.y);
	expect(lists!.x + lists!.width).toBeLessThan(map!.x);
	expect((await boxes(page)).end).toBeLessThanOrEqual(720);
});

for (const reducedMotion of ['reduce', 'no-preference'] as const)
	test(`Restaurants - on a phone Refresh brings its message into view (${reducedMotion})`, async ({
		page
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.emulateMedia({ reducedMotion });
		await answerFromRecording(page);
		await open(page);
		await expect(page.getByTestId('answer')).toBeVisible();
		await page.unroute(QLEVER);
		await page.route(QLEVER, () => {});
		await page.getByRole('button', { name: 'Refresh' }).click();
		await expect(page.getByTestId('status')).toBeInViewport({ ratio: 1 });
	});

test('Restaurants - at 200% text a phone does not scroll sideways', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await answerFromRecording(page);
	await open(page, '?c=AT&cuisine=buschenschank');
	await expect(page.getByTestId('map-answer')).toContainText('(Buschenschank)');
	await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
	expect((await boxes(page)).sideways).toBe(false);
});
