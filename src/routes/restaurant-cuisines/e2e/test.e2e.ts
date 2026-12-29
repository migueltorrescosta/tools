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
	await expect(page.getByTestId('answer')).toContainText(
		'Stands out besides home cuisine: Greek, Bavarian'
	);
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
	// Its share stays in words, and the headline no longer has to step around it.
	await expect(page.getByTestId('home')).toContainText(/Home cuisine: German\s+1\d%/);
	await expect(page.getByTestId('answer')).toContainText('Stands out in Germany: ');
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
	for (const name of ['OpenStreetMap', 'QLever', 'osm2rdf', 'Wikidata', 'Admin 0'])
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
	await expect(page.getByTestId('common')).toContainText('Most common in Germany');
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
	[1920, 950, 10, 500]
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
			await expect(
				page.getByTestId(list).getByRole('listitem').filter({ visible: true })
			).toHaveCount(rows);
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
	await page.setViewportSize({ width: 1920, height: 950 });
	await answerFromRecording(page);
	await open(page, '?c=NL');
	await expect(page.getByTestId('answer')).toBeVisible();
	let tenfolds = 0;
	for (const cc of ['NL', 'PT', 'DE']) {
		await country(page).selectOption(cc);
		const { bars, dots, ticks, same, tenfold } = await page.evaluate(() => {
			const shares = (text: string) =>
				[...text.matchAll(/(<?)([\d.]+)%/g)].map((m) => Number(m[2]));
			const middle = (el: Element) => {
				const { x, y, width, height } = el.getBoundingClientRect();
				return { x: x + width / 2, y: y + height / 2 };
			};
			const line = (id: string) => {
				const el = document.querySelector(`[data-testid="${id}"]`);
				if (!el) return null;
				const plot = el.closest('svg')!.getBoundingClientRect();
				const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map((k) => Number(el.getAttribute(k)));
				return { x: plot.x + x1, y: plot.y + y1, slope: (y2 - y1) / (x2 - x1) };
			};
			return {
				same: line('same')!,
				tenfold: line('tenfold'),
				bars: [...document.querySelectorAll('[data-testid="common"] .row')]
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
		expect(bars).toHaveLength(10);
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
		// Where the average is 1%, ten times it is the 10% line.
		const [one, ten] = [
			ticks.find((t) => t.down && t.at === 1)!,
			ticks.find((t) => !t.down && t.at === 10)!
		];
		// It is left out where its words have no room.
		if (tenfold) {
			tenfolds++;
			expect(tenfold.y + tenfold.slope * (one.x - tenfold.x), cc).toBeCloseTo(ten.y, 0);
		}
		// Above the line exactly when the share is over the average.
		for (const d of dots.filter((d) => Math.abs(d.share - d.average) > 0.15 * d.average + 0.1))
			expect(d.y < same.y + same.slope * (d.x - same.x), d.label).toBe(d.share > d.average);
	}
	expect(tenfolds).toBeGreaterThan(0);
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
	await expect(readout).toContainText('Above the dashed line');
	const at = (await dot('Greek').locator('circle').boundingBox())!;
	// Beside the dot: the nearest one is meant.
	await page.mouse.move(at.x + at.width / 2, at.y - 3);
	await expect(readout).toHaveText(/^Greek: .*% in Germany, .*% in the average country$/);
	await page.mouse.click(at.x + at.width / 2, at.y - 3);
	await expect(page.getByLabel('Cuisine on the map')).toHaveValue('greek');
	await expect(dot('Greek')).toBeChecked();
	await expect(dot('Greek')).toBeFocused();
	await page.mouse.move(5, 5);
	await expect(readout).toContainText('Above the dashed line');

	await dot('Greek').focus();
	// Going back in the browser is not for the plot.
	for (const key of ['Alt', 'Control', 'Meta', 'Shift'])
		expect(
			await dot('Greek').evaluate(
				(el, prop) =>
					el.dispatchEvent(
						new KeyboardEvent('keydown', {
							key: 'ArrowLeft',
							[prop]: true,
							bubbles: true,
							cancelable: true
						})
					),
				key === 'Control' ? 'ctrlKey' : `${key.toLowerCase()}Key`
			),
			key
		).toBe(true);
	await expect(dot('Greek')).toBeChecked();
	await page.keyboard.press('ArrowRight');
	await expect(dot('Greek')).not.toBeChecked();
	const next = page.getByTestId('scatter').getByRole('radio', { checked: true });
	await expect(next).toBeFocused();
	await expect(readout).toHaveText((await next.getAttribute('aria-label'))!);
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

test('Restaurants - the map names the country under the pointer, and the picked one for all', async ({
	page
}) => {
	await answerFromRecording(page);
	await open(page);
	const [tip, readout] = [page.getByTestId('map-tip'), page.getByTestId('readout')];
	await expect(readout).toContainText('Germany');
	const italy = page.locator('path[data-cc="IT"]');
	await italy.hover();
	await expect(tip).toHaveText(/^\s*Italy \d+%\s*$/);
	await expect(page.locator('path.pointed')).toHaveAttribute('d', (await italy.getAttribute('d'))!);
	// Beside the pointer, on the side towards the middle of the map.
	for (const [cc, right, below] of [
		['CA', true, true],
		['CN', false, true],
		['AU', false, false],
		['AR', true, false]
	] as const) {
		const land = (await page.locator(`path[data-cc="${cc}"]`).boundingBox())!;
		const [x, y] = [land.x + land.width / 2, land.y + land.height / 2];
		await page.mouse.move(x, y);
		await expect(tip).not.toContainText('Italy');
		const at = (await tip.boundingBox())!;
		const aside = right ? at.x - x : x - at.x - at.width;
		const away = below ? at.y - y : y - at.y - at.height;
		for (const gap of [aside, away]) {
			expect(gap, cc).toBeGreaterThan(4);
			expect(gap, cc).toBeLessThan(20);
		}
	}
	await expect(readout).toContainText('Germany');
	await page.getByRole('heading', { name: /Most common/ }).hover();
	await expect(tip).toHaveCount(0);
	// The same facts without a pointer.
	await country(page).selectOption('IT');
	await expect(readout).toHaveText(/Italy: \d+%/);
});

test('Restaurants - the picked cuisine and the headline’s always have their label', async ({
	page
}) => {
	await answerFromRecording(page);
	await open(page);
	await expect(page.getByTestId('home')).toBeVisible();
	for (const [width, height] of [
		[1280, 720],
		[1920, 950],
		// The narrowest plot is the most crowded one.
		[360, 740]
	]) {
		await page.setViewportSize({ width, height });
		for (const cuisine of ['pizza', 'greek'])
			for (const scope of ['All', 'Independent only']) {
				await page.getByLabel('Cuisine on the map').selectOption(cuisine);
				await page.getByRole('radio', { name: scope }).check();
				const shown = await country(page)
					.locator('option')
					.evaluateAll((all) =>
						all
							.filter((o) => !o.textContent!.includes('not enough data'))
							.map((o) => (o as HTMLOptionElement).value)
					);
				for (const cc of shown) {
					await country(page).selectOption(cc);
					const { due, labels, clash } = await page.evaluate(() => {
						const plot = document.querySelector('[data-testid="scatter"]')!;
						const texts = [...plot.querySelectorAll('[role="radio"] > text')];
						const boxes = texts.map((el) => el.getBoundingClientRect());
						const headline = plot.querySelector('h2')!.textContent!;
						const picked = plot.querySelector('[aria-checked="true"] > text');
						return {
							due: headline.split(': ')[1].split(', '),
							labels: texts.map((el) => el.textContent!.trim()),
							// A picked cuisine that has no dot is one the country does not serve.
							clash:
								(!!plot.querySelector('[aria-checked="true"]') && !picked) ||
								boxes.some((a, i) =>
									boxes.some(
										(b, j) =>
											j > i &&
											Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 &&
											Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 5
									)
								)
						};
					});
					const what = `${cc}, ${cuisine}, ${scope}, ${width}`;
					expect(labels, what).toEqual(expect.arrayContaining(due));
					expect(clash, what).toBe(false);
				}
			}
	}
});

test('Restaurants - no label reads as another dot’s, but for a picked or headline one with no other room', async ({
	page
}) => {
	await answerFromRecording(page);
	await open(page);
	await expect(page.getByTestId('home')).toBeVisible();
	for (const [width, height] of [
		[1280, 720],
		[1920, 950]
	]) {
		await page.setViewportSize({ width, height });
		const shown = await country(page)
			.locator('option')
			.evaluateAll((all) =>
				all
					.filter((o) => !o.textContent!.includes('not enough data'))
					.map((o) => (o as HTMLOptionElement).value)
			);
		for (const cc of shown) {
			await country(page).selectOption(cc);
			const wrong = await page.evaluate(() => {
				const plot = document.querySelector('[data-testid="scatter"]')!;
				const due = plot.querySelector('h2')!.textContent!.split(': ')[1].split(', ');
				const dots = [...plot.querySelectorAll('[role="radio"]')].map((el) => {
					const { x, y, width, height } = el.querySelector('circle')!.getBoundingClientRect();
					const label = el.querySelector('text');
					return {
						x: x + width / 2,
						y: y + height / 2,
						text: label?.textContent!.trim() ?? '',
						box: label?.getBoundingClientRect(),
						picked: el.getAttribute('aria-checked') === 'true'
					};
				});
				return dots
					.filter(({ box, picked, text }) => box && !picked && !due.includes(text))
					.filter(({ box, x, y }) => {
						// Level with another dot that sits just past the end of the words.
						const middle = (box!.top + box!.bottom) / 2;
						return dots.some(
							(d) =>
								(d.x !== x || d.y !== y) &&
								Math.abs(d.y - middle) <= 5 &&
								Math.max(box!.left - d.x, d.x - box!.right) <= 9
						);
					})
					.map((d) => d.text);
			});
			expect(wrong, `${cc}, ${width}`).toEqual([]);
		}
	}
});

test('Restaurants - small countries are round dots in their place, and can be picked', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 720 });
	await answerFromRecording(page);
	await open(page);
	const dot = page.locator('ellipse[data-cc="HK"]');
	const [at, map] = [
		(await dot.boundingBox())!,
		(await page.locator('[data-testid="world-map"] svg').boundingBox())!
	];
	expect(at.width).toBeGreaterThan(7);
	expect(Math.abs(at.width - at.height)).toBeLessThan(0.5);
	// 114.2° E and 22.3° N on a map from 169° W to 180° E and from 72.5° N to 54.5° S.
	expect((at.x + at.width / 2 - map.x) / map.width).toBeCloseTo((114.2 + 169) / 349, 2);
	expect((at.y + at.height / 2 - map.y) / map.height).toBeCloseTo((72.5 - 22.3) / 127, 2);
	await dot.click();
	await expect(country(page)).toHaveValue('HK');
});

test('Restaurants - countries without enough data are hatched, on the map and in the legend', async ({
	page
}) => {
	await answerFromRecording(page);
	await open(page);
	const fill = (cc: string) =>
		page.locator(`path[data-cc="${cc}"]`).evaluate((el) => getComputedStyle(el).fill);
	await expect(page.getByTestId('home')).toBeVisible();
	const hatch = /url\("#(.+)"\)/.exec(await fill('NG'))?.[1];
	expect(hatch).toBeTruthy();
	const [ground, stripe] = await page
		.locator(`pattern[id="${hatch}"] rect`)
		.evaluateAll((all) => all.map((el) => getComputedStyle(el).fill));
	expect(stripe).toBeTruthy();
	expect(stripe).not.toBe(ground);
	expect(await fill('DE')).not.toContain('url');
	await expect(
		page.getByRole('listitem').filter({ hasText: 'Not enough data' }).locator('.swatch')
	).toHaveCSS('background-image', /repeating-linear-gradient/);
});

test('Restaurants - the average country is the mean of the shares shown', async ({ page }) => {
	await answerFromRecording(page);
	await open(page, '?c=DE&cuisine=sushi');
	const value = (term: string | null) => (term === null ? '' : /^"(.*?)"/s.exec(term)![1]);
	const count = new Map<string, { tagged: number; sushi: number }>();
	for (const [cc, raw, n] of JSON.parse(RECORDED).res as (string | null)[][]) {
		if (raw === null) continue;
		const c = count.get(cc!) ?? { tagged: 0, sushi: 0 };
		c.tagged += Number(value(n));
		if (
			value(raw)
				.split(';')
				.map((v) => v.trim().toLowerCase())
				.includes('sushi')
		)
			c.sushi += Number(value(n));
		count.set(cc!, c);
	}
	const shares = [...count.values()].filter((c) => c.tagged >= 300).map((c) => c.sushi / c.tagged);
	const mean = `${((100 * shares.reduce((a, b) => a + b)) / shares.length).toFixed(1)}%`;
	await expect(page.getByTestId('map-answer')).toContainText(`; ${mean} in the average country`);
	await expect(page.getByTestId('top-countries')).toContainText(`Average country: ${mean}`);
	await expect(
		page.getByTestId('scatter').getByRole('radio', { checked: true })
	).toHaveAccessibleName(new RegExp(`, ${mean.replace('.', '\\.')} in the average country$`));
});

for (const reducedMotion of ['reduce', 'no-preference'] as const)
	test(`Restaurants - a long wait says it is still going (motion: ${reducedMotion})`, async ({
		page
	}) => {
		await page.emulateMedia({ reducedMotion });
		await page.clock.install();
		await page.route(QLEVER, () => {});
		await open(page);
		const status = page.getByTestId('status');
		await expect(status).toContainText('Counting restaurants');
		await page.clock.runFor(13_000);
		await expect(status).not.toContainText('Still going');
		await page.clock.runFor(3_000);
		await expect(status).toContainText('Still going');
		await expect(status.locator('.ui-waiting-line span')).toHaveCSS(
			'animation-name',
			reducedMotion === 'reduce' ? 'none' : /drift/
		);
	});

test('Restaurants - regional and local are a grey bar that cannot be picked', async ({ page }) => {
	await answerFromRecording(page);
	await open(page, '?c=BA&cuisine=pizza');
	const row = page.getByTestId('common').getByRole('listitem').first();
	await expect(row).toHaveText(/Regional or local\s*\d+%/);
	await expect(row.getByRole('button')).toHaveCount(0);
	await expect(page.getByTestId('scatter').getByRole('radio', { name: /^Regional/ })).toHaveCount(
		0
	);
});

test('Restaurants - the map opens on what stands out in the country, unless the link says else', async ({
	page
}) => {
	await answerFromRecording(page);
	const cuisine = page.getByLabel('Cuisine on the map');
	// Brazilian leads in Portugal, but hardly any other recorded country serves it.
	await open(page, '?c=PT');
	await expect(page.getByTestId('answer')).toHaveText(/: Brazilian, Sushi$/);
	await expect(cuisine).toHaveValue('sushi');
	await expect(page).toHaveURL(/cuisine=sushi/);
	// Only the opening follows the country.
	await country(page).selectOption('IT');
	await expect(cuisine).toHaveValue('sushi');
	await open(page, '?c=PT&cuisine=greek');
	await expect(cuisine).toHaveValue('greek');
});

test('Restaurants - after a failure no rows promise more', async ({ page }) => {
	await answer(page, 503, '');
	await open(page);
	await expect(page.getByRole('alert')).toBeVisible();
	await expect(page.locator('.charts .rows').first()).toBeHidden();
	await expect(page.locator('.charts .axes')).toBeHidden();
});

test('Restaurants - on a phone, picking from the last list shows that country’s charts', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await answerFromRecording(page);
	await open(page);
	await page.getByTestId('top-countries').getByRole('button').nth(1).click();
	await expect(page.getByRole('heading', { name: /^Most common in/ })).toBeInViewport();
	await expect
		.poll(async () => (await page.getByTestId('common').boundingBox())!.y)
		.toBeLessThan(120);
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
