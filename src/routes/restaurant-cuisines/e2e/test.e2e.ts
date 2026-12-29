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

test('Restaurants - the switch puts home cuisine in the bars and the plot, or leaves it out', async ({
	page
}) => {
	await answerFromRecording(page);
	await open(page);
	await expect(page.getByTestId('answer')).toContainText('stand out in Germany');
	const common = page.getByTestId('common');
	const german = [
		common.getByRole('button', { name: /^German/ }),
		page.getByTestId('scatter').getByRole('radio', { name: /^German:/ })
	];
	const home = page.getByRole('switch', { name: 'Show home cuisine' });
	await expect(home).toBeChecked();
	for (const mark of german) await expect(mark).toHaveCount(1);
	await home.press('Space');
	for (const mark of german) await expect(mark).toHaveCount(0);
	await expect(page).toHaveURL(/home=out/);
	// Its share stays in words, as does that of places tagged only regional or local.
	await expect(page.getByTestId('home')).toContainText(/Home cuisine: German\s+1\d%/);
	await expect(page.getByTestId('unnamed')).toHaveText(/^Tagged regional or local: 1\d%$/);
	await expect(common.getByRole('button', { name: /Regional|Local/ })).toHaveCount(0);
	await page.reload();
	await expect(home).not.toBeChecked();
	await expect(german[0]).toHaveCount(0);
});

test('Restaurants - credits what it uses', async ({ page }) => {
	await answerFromRecording(page);
	await page.setViewportSize({ width: 1280, height: 720 });
	await open(page);
	await expect(page.getByRole('link', { name: '© OpenStreetMap contributors' })).toHaveAttribute(
		'href',
		'https://www.openstreetmap.org/copyright'
	);
	await expect(page.getByRole('link', { name: '© OpenStreetMap contributors' })).toBeInViewport({
		ratio: 1
	});
	const references = page.getByRole('region', { name: 'References' });
	for (const name of ['OpenStreetMap', 'QLever', 'osm2rdf', 'Admin 0'])
		await expect(references.getByRole('link', { name })).toBeVisible();
	await expect(page.getByText('University of Freiburg').first()).toBeVisible();
});

test('Restaurants - the lists and the map drive each other', async ({ page }) => {
	await answerFromRecording(page);
	await open(page);
	await page
		.getByTestId('common')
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
	await expect(page.getByTestId('tagged')).toHaveText(
		'73% of places in the United Kingdom say what they serve; shares are of those 57,627.'
	);
	await page.getByRole('radio', { name: 'Independent only' }).check();
	await expect(page.getByTestId('tagged')).toHaveText(
		'67% of independents in the United Kingdom say what they serve; shares are of those 42,743.'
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
	await expect(page.getByTestId('status')).toContainText('Counting the restaurants again');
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
		const all = [document.querySelector('.screen .ui-panel')!];
		return {
			end: Math.max(...all.map((box) => box.getBoundingClientRect().bottom)),
			spill: all.some((box) => {
				const { bottom, right } = box.getBoundingClientRect();
				return [...box.querySelectorAll('button, p, h2, select, .plot text, svg')].some((el) => {
					if (!el.checkVisibility()) return false; // Inside the closed How it works.
					const r = el.getBoundingClientRect();
					return r.bottom > bottom + 1 || r.right > right + 1;
				});
			}),
			/** The drawn map, not its box. */
			map: document.querySelector('[data-testid="world-map"] svg')!.getBoundingClientRect(),
			sideways: document.documentElement.scrollWidth > window.innerWidth
		};
	});

for (const [width, height, rows, mapHeight] of [
	[1280, 720, 7, 320],
	[1920, 950, 8, 520]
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
		// Here for their long names and many lines.
		expect(shown).toEqual(expect.arrayContaining(['AT', 'BA', 'BD', 'DE', 'GB', 'HK', 'TZ']));
		for (const scope of ['All', 'Independent only']) {
			await page.getByRole('radio', { name: scope }).check();
			for (const cc of shown) {
				await country(page).selectOption(cc);
				const { end, spill, sideways, map } = await boxes(page);
				expect(end, `${cc}, ${scope}`).toBeLessThanOrEqual(height);
				expect(map.height, `${cc}, ${scope}`).toBeGreaterThanOrEqual(mapHeight);
				// The window, less its margins and the box's.
				expect(map.width, `${cc}, ${scope}`).toBeGreaterThanOrEqual(width - 80);
				expect([spill, sideways], `${cc}, ${scope}`).toEqual([false, false]);
			}
		}
		await page.getByLabel('Cuisine on the map').selectOption('pizza');
		for (const list of ['common', 'top-countries'])
			await expect(page.getByTestId(list).getByRole('button', { name: /%/ })).toHaveCount(rows);
	});

test('Restaurants - the land spans the map from edge to edge', async ({ page }) => {
	await page.setViewportSize({ width: 1920, height: 950 });
	await answerFromRecording(page);
	await open(page);
	const map = (await page.getByTestId('world-map').boundingBox())!;
	const [usa, nz] = [
		(await page.locator('path[data-cc="US"]').boundingBox())!,
		(await page.locator('path[data-cc="NZ"]').boundingBox())!
	];
	expect(usa.x - map.x).toBeLessThan(0.02 * map.width);
	expect(map.x + map.width - (nz.x + nz.width)).toBeLessThan(0.02 * map.width);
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
	});

test('Restaurants - bars and dots match their numbers', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 720 });
	await answerFromRecording(page);
	await open(page, '?c=NL');
	await expect(page.getByTestId('answer')).toBeVisible();
	for (const cc of ['NL', 'PT', 'DE']) {
		await country(page).selectOption(cc);
		const { bars, dots, ticks } = await page.evaluate(() => {
			const shares = (text: string) =>
				[...text.matchAll(/(<?)([\d.]+)%/g)].map((m) => Number(m[2]));
			const middle = (el: Element) => {
				const { x, y, width, height } = el.getBoundingClientRect();
				return { x: x + width / 2, y: y + height / 2 };
			};
			return {
				bars: [...document.querySelectorAll('[data-testid="common"] button[aria-pressed]')]
					.filter((b) => b.checkVisibility())
					.map((b) => ({
						name: b.textContent!,
						share: shares(b.textContent!)[0],
						part:
							b.querySelector('.bar')!.getBoundingClientRect().width /
							b.querySelector('.track')!.getBoundingClientRect().width
					})),
				dots: [...document.querySelectorAll('[data-testid="scatter"] [role="radio"]')].map((d) => {
					const label = d.getAttribute('aria-label')!;
					const [share, average] = shares(label);
					return { label, share, average, ...middle(d.querySelector('circle')!) };
				}),
				ticks: [...document.querySelectorAll('[data-testid="scatter"] .grid')].map((l) => {
					const { width, height } = l.getBoundingClientRect();
					return { ...middle(l), down: height > width, at: shares(l.getAttribute('data-at')!)[0] };
				})
			};
		});
		expect(bars).toHaveLength(7);
		for (const { name, share, part } of bars)
			// Both numbers are rounded.
			expect(Math.abs(part * bars[0].share - share), name).toBeLessThan(0.6 + 0.04 * share);

		expect(dots.length).toBeGreaterThan(12);
		for (const [axis, value] of [
			['x', 'average'],
			['y', 'share']
		] as const) {
			// Two grid lines fix a log scale; every dot has to follow it.
			const [a, b] = ticks.filter((t) => t.down === (axis === 'x')).slice(-2);
			const perDecade = (b[axis] - a[axis]) / Math.log10(b.at / a.at);
			for (const dot of dots.filter((d) => d[value] >= 1)) {
				const due = a[axis] + perDecade * Math.log10(dot[value] / a.at);
				expect(Math.abs(dot[axis] - due), `${cc}, ${axis}, ${dot.label}`).toBeLessThan(5);
			}
		}
		// Above the line exactly when the share is over the average.
		const same = await page.getByTestId('same').evaluate((l) => {
			const at = l.closest('svg')!.getBoundingClientRect();
			const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map((k) => Number(l.getAttribute(k)));
			return { x: at.x + x1, y: at.y + y1, slope: (y2 - y1) / (x2 - x1) };
		});
		for (const d of dots.filter((d) => Math.abs(d.share - d.average) > 0.15 * d.average + 0.1))
			expect(d.y < same.y + same.slope * (d.x - same.x), d.label).toBe(d.share > d.average);
	}
});

test('Restaurants - a dot is picked by pointer and by keyboard, and says its numbers', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 720 });
	await answerFromRecording(page);
	await open(page);
	const dot = (name: string) =>
		page.getByTestId('scatter').getByRole('radio', { name: new RegExp(`^${name}:`) });
	const readout = page.getByTestId('scatter-readout');
	await expect(readout).toContainText(/^Pizza: .*% in Germany, .*% in the average country$/);
	const at = (await dot('Greek').locator('circle').boundingBox())!;
	// Beside the dot: the nearest one is meant.
	await page.mouse.move(at.x + at.width / 2, at.y - 3);
	await expect(readout).toContainText('Greek:');
	await page.mouse.click(at.x + at.width / 2, at.y - 3);
	await expect(page.getByLabel('Cuisine on the map')).toHaveValue('greek');
	await expect(dot('Greek')).toBeChecked();
	await page.mouse.move(5, 5);

	await dot('Greek').focus();
	await page.keyboard.press('ArrowRight');
	await expect(dot('Greek')).not.toBeChecked();
	const next = page.getByTestId('scatter').getByRole('radio', { checked: true });
	await expect(next).toBeFocused();
	await expect(page.getByLabel('Cuisine on the map')).not.toHaveValue('greek');
	await page.keyboard.press('ArrowLeft');
	await expect(dot('Greek')).toBeFocused();
	expect(await page.getByTestId('scatter').locator('[role="radio"][tabindex="0"]').count()).toBe(1);
});

test('Restaurants - nothing moves when the data arrives', async ({ page }) => {
	for (const [width, height] of [
		[1280, 720],
		[1920, 950],
		[390, 844]
	]) {
		await page.setViewportSize({ width, height });
		await page.evaluate(() => localStorage.clear()).catch(() => {});
		let release = () => {};
		const held = new Promise<void>((done) => (release = done));
		await page.unroute(QLEVER);
		await page.route(QLEVER, async (route) => {
			await held;
			await route.fulfill({ body: RECORDED, headers: { 'Access-Control-Allow-Origin': '*' } });
		});
		await open(page);
		await expect(page.getByTestId('status')).toContainText('Counting restaurants');
		const places = () =>
			page.evaluate(() =>
				['.settings', '[data-testid="world-map"]', '[data-testid="common"] h2'].map((s) => {
					const { x, y, width, height } = document.querySelector(s)!.getBoundingClientRect();
					return [x, y, s.endsWith('h2') ? 0 : width, s.endsWith('h2') ? 0 : height];
				})
			);
		const before = await places();
		release();
		await expect(page.getByTestId('status')).toHaveCount(0);
		const after = await places();
		// The map gives up a line or takes one when a heading below it wraps.
		after.flat().forEach((v, i) => expect(Math.abs(v - before.flat()[i])).toBeLessThanOrEqual(2));
	}
});

test('Restaurants - the ten highest shares are ten countries, highest first', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 1100 });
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

for (const width of [1024, 1280, 1920])
	test(`Restaurants - at ${width}px wide the words on the map cover no country with data`, async ({
		page
	}) => {
		await page.setViewportSize({ width, height: 720 });
		await answerFromRecording(page);
		await open(page, '?c=BA&cuisine=buschenschank');
		await expect(page.getByTestId('readout')).toContainText('Bosnia');
		const under = await page.locator('.words, .legend').evaluateAll((all) => {
			const hit = new Set<string>();
			for (const part of all.flatMap((el) => [...el.querySelectorAll('h2, p, li')])) {
				const text = document.createRange();
				text.selectNodeContents(part);
				for (const { left, right, top, bottom } of text.getClientRects())
					for (let x = left; x <= right; x += 3)
						for (let y = top; y <= bottom; y += 3)
							for (const el of document.elementsFromPoint(x, y))
								// France's far southern islands, Chile's tip and the Falklands are specks there.
								if (
									el instanceof SVGElement &&
									el.dataset.cc &&
									!/^(FR|FK|CL|AR)$/.test(el.dataset.cc)
								)
									hit.add(el.dataset.cc);
			}
			return [...hit];
		});
		expect(under).toEqual([]);
	});

test('Restaurants - a failed refresh keeps the map, the charts and one screen', async ({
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
	expect((await boxes(page)).end).toBeLessThanOrEqual(720);
	// The message has the sea to itself, and its button works there.
	const message = (await page.getByTestId('status').boundingBox())!;
	const brazil = (await page.locator('path[data-cc="BR"]').boundingBox())!;
	expect(message.x + message.width).toBeLessThan(brazil.x);
	await page.unroute(QLEVER);
	await answerFromRecording(page);
	await page.getByRole('button', { name: 'Try again' }).click();
	await expect(page.getByRole('alert')).toHaveCount(0);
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
