import { expect, test, type Page } from '@playwright/test';
import { answer } from '../../restaurant-cuisines/e2e/recorded';
import {
	answerOf,
	answerRecorded,
	QLEVER,
	questionOf,
	recordedAnswer,
	stubMap,
	TILES
} from './recorded';

// The map needs WebGL, which a browser without a graphics card has to be told to emulate.
test.use({ launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } });

const AREA = 'area=-8.6645,40.6325,-8.6285,40.6505';
const NEAR = 'near=500:cafe&near=500:pharmacy&near=500:library';
const LINK = `?city=Aveiro&${AREA}&${NEAR}`;

async function open(page: Page, query = LINK) {
	await page.goto(`/near-everything${query}`);
	await expect(page.locator('.container[data-hydrated]')).toBeVisible({ timeout: 15_000 });
}
const result = (page: Page) => page.getByTestId('answer');
const status = (page: Page) => page.getByTestId('status');
const city = (page: Page) => page.getByRole('combobox', { name: 'City or town' });
const kinds = (page: Page) => page.getByRole('combobox', { name: 'Add a kind of place' });
/** A picked kind: a button that opens its slider. */
const chip = (page: Page, name: string) =>
	page.getByTestId('kinds').getByRole('button', { name, exact: false }).first();
const slider = (page: Page) => page.getByRole('slider');
async function remove(page: Page, name: string) {
	await page.getByRole('button', { name: `Remove ${name}` }).click();
}
async function setWalk(page: Page, name: string, metres: number) {
	await chip(page, name).click();
	await expect(slider(page)).toBeFocused();
	await slider(page).fill(String(metres));
	await slider(page).press('Escape');
	await expect(chip(page, name)).toBeFocused();
}
/** The search is over and the map is there. */
async function done(page: Page) {
	// A runner without a graphics card draws the map on the processor the search needs too.
	await expect(result(page)).toContainText(/km² near|Nowhere here/, { timeout: 20_000 });
	await expect(status(page)).not.toHaveAttribute('data-busy', /.*/, { timeout: 20_000 });
	await expect(page.getByTestId('map')).toHaveAttribute('data-drawn', 'true');
}
/** The headline's size in km². */
const size = async (page: Page) =>
	Number(/^([\d.]+) km²/.exec(await result(page).innerText())?.[1] ?? 0);
/** Width and height in km of the area in a link. */
function area(url: string) {
	const [w, s, e, n] = new URL(url).searchParams.get('area')!.split(',').map(Number);
	return (e - w) * 111.3 * Math.cos((s * Math.PI) / 180) * (n - s) * 111.1;
}

test.beforeEach(async ({ page }) => {
	await stubMap(page);
});

test('Near Everything - find a city, tell it from its namesakes, and see the shares', async ({
	page
}) => {
	const asked = await answerRecorded(page);
	await open(page, '');
	await expect(result(page)).toContainText('Find where everything is in reach');
	// A letter every 40 ms, timed in the page: there it comes before the page's own pause ends,
	// however busy the machine is. Keys sent from here can come too late.
	await city(page).focus();
	await city(page).evaluate(async (box: HTMLInputElement) => {
		for (const text of ['l', 'li', 'lis', 'lisb']) {
			box.value = text;
			box.dispatchEvent(new InputEvent('input', { bubbles: true }));
			await new Promise((next) => setTimeout(next, 40));
		}
	});
	const options = page.getByRole('listbox', { name: 'City or town' }).getByRole('option');
	await expect(options.first()).toHaveText(/Lisbon · Lisboa\s*Portugal/);
	// One line each, however narrow the box.
	for (const option of await options.all())
		expect((await option.boundingBox())!.height).toBeLessThanOrEqual(34);
	await expect(options.filter({ hasText: 'Maine, United States' })).toHaveCount(1);
	// The server has Lisboa twice, as a point and as an outline.
	await expect(options.filter({ hasText: 'Lisboa' })).toHaveCount(1);
	// Asked once the typing stopped, not at each letter.
	expect(asked.map(questionOf)).toEqual(['cities', 'regions']);

	await city(page).fill('aveiro');
	await expect(options.first()).toHaveText(/Aveiro\s*Portugal/);
	await city(page).press('Enter');
	await expect(city(page)).toHaveValue('Aveiro, Portugal');
	await done(page);
	expect(asked.slice(4).map(questionOf)).toEqual(['streets', 'places', 'places', 'places']);
	await expect(page).toHaveURL(/city=Aveiro&area=-8\.\d+/);
	expect(area(page.url())).toBeLessThan(31);
	// A large city is shown up to the limit, and not past it.
	await city(page).fill('lisb');
	await expect(options.first()).toContainText('Lisboa');
	await city(page).press('Enter');
	await expect(page).toHaveURL(/city=Lisbon/);
	expect(area(page.url())).toBeGreaterThan(130);
	expect(area(page.url())).toBeLessThan(150);
});

test('Near Everything - every city has its country, also before and without its region', async ({
	page
}) => {
	let release = () => {};
	const held = new Promise<void>((free) => (release = free));
	await page.route(QLEVER, async (route) => {
		const query = new URLSearchParams(route.request().postData()!).get('query')!;
		if (questionOf(query) === 'regions') {
			await held;
			return route.fulfill({ status: 503, body: '' }).catch(() => {});
		}
		return route.fulfill({
			body: recordedAnswer(query),
			headers: { 'Access-Control-Allow-Origin': '*' }
		});
	});
	await open(page, '');
	await city(page).fill('aveiro');
	const options = page.getByRole('option');
	const named = async () => {
		await expect(options.nth(0)).toHaveText(/Aveiro\s*Portugal · 60,058 people/);
		await expect(options.nth(1)).toHaveText(/Aveiro\s*Brazil · 18,290 people/);
		await expect(page.getByRole('listbox', { name: 'City or town' })).not.toContainText('°');
	};
	await named();
	const failed = page.waitForResponse((r) => r.status() === 503);
	release();
	await failed;
	await named();
	await city(page).press('Enter');
	await expect(city(page)).toHaveValue('Aveiro, Portugal');
});

test('Near Everything - the kinds box works by keyboard and names its options', async ({
	page
}) => {
	await answerRecorded(page);
	await open(page, '');
	const box = kinds(page);
	await box.fill('chemsit');
	// Pharmacy is picked already: it is there, but not to be picked again.
	const pharmacy = page.getByRole('option', { name: /Pharmacy/ });
	await expect(pharmacy).toHaveText(/Pharmacy\s*already added/);
	await expect(pharmacy).toHaveAttribute('aria-disabled', 'true');
	await box.press('Enter');
	await pharmacy.click({ force: true });
	await expect(page.getByTestId('kinds').getByRole('listitem')).toHaveCount(3);
	await remove(page, 'Pharmacy');
	await box.fill('chemsit');
	const options = page.getByRole('option');
	await expect(options).toHaveText(['Pharmacy']);
	await expect(box).toHaveAttribute('aria-expanded', 'true');

	await box.fill('bus');
	await expect(options.nth(1)).toBeVisible();
	const active = async () => {
		const id = await box.getAttribute('aria-activedescendant');
		return page.locator(`[id="${id}"]`);
	};
	await expect(await active()).toHaveText('Bus stop');
	await box.press('ArrowDown');
	await expect(await active()).toHaveText('Bus station');
	await expect(await active()).toHaveAttribute('aria-selected', 'true');
	await box.press('Escape');
	await expect(box).toHaveAttribute('aria-expanded', 'false');
	await box.fill('tube');
	await box.press('Enter');
	await expect(chip(page, 'Metro station')).toBeVisible();
	await expect(box).toHaveValue('');
	await expect(page).toHaveURL(/near=500%3Ametro/);
});

test('Near Everything - removing a kind keeps the list closed and the answer in view', async ({
	page
}) => {
	await answerRecorded(page);
	await open(page);
	await done(page);
	const box = kinds(page);
	const list = page.getByRole('listbox', { name: 'Add a kind of place' });
	const bin = (name: string) => page.getByRole('button', { name: `Remove ${name}` });
	// To the next one's ×; from the last, to the one before; to the box when none is left.
	await bin('Pharmacy').press('Enter');
	await expect(bin('Library')).toBeFocused();
	await expect(list).toBeHidden();
	await page.keyboard.press('Enter');
	await expect(bin('Café')).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(box).toBeFocused();
	await expect(box).toHaveAttribute('aria-expanded', 'false');
	await expect(list).toBeHidden();
	await box.press('ArrowDown');
	await expect(list).toBeVisible();
	await box.press('Escape');
	await page.keyboard.type('caf');
	await expect(list).toBeVisible();
	await page.keyboard.press('Enter');
	await expect(chip(page, 'Café')).toBeVisible();
});

test('Near Everything - any tag can be typed; a bad one says why', async ({ page }) => {
	const asked = await answerRecorded(page);
	await open(page);
	await done(page);
	const before = asked.length;
	await kinds(page).fill('shop');
	await kinds(page).fill('shop=');
	await expect(page.getByText('Write the tag as key=value').first()).toBeVisible();
	await kinds(page).fill('a b=c');
	await expect(kinds(page)).toHaveAttribute('aria-invalid', 'true');
	await kinds(page).fill('name=x" } #');
	await kinds(page).press('Enter');
	await expect(result(page)).toContainText('None found: name=x" } #.');
	await chip(page, 'name=x').click();
	await expect(page.getByTestId('found')).toHaveText('none found in or near this area');
	expect(asked).toHaveLength(before + 1);
	expect(asked.at(-1)).toContain('Key:name> "x\\" } #"');
	// Nothing has it, so it is missing everywhere.
	await expect(result(page)).toContainText('Nowhere here is near everything');
	// Little or nothing qualifies: the answer names what stands in the way.
	await expect(result(page)).toContainText(/Without name=x" } #: [\d.]+ km²/);
});

test('Near Everything - the answer gives the sizes of the recorded area', async ({ page }) => {
	await answerRecorded(page);
	// Worked out apart from the page: of 6.08 km², 5.58 are near a street. Within 500 m, 0.66 have
	// everything and 1.84 lack one thing, 1.76 of them the library.
	await open(page);
	await done(page);
	await expect(result(page).getByRole('heading')).toHaveText('0.7 km² near everything');
	await expect(result(page).locator('p')).toHaveText(
		'Out of 5.6 km² near a street in the searched area. 1.8 km² lacks one thing, most often Library.'
	);
	// Within 250 m, 0.12 have everything and 0.72 lack the library alone: 0.84 without it.
	await open(page, LINK.replaceAll('near=500', 'near=250'));
	await done(page);
	await expect(result(page).getByRole('heading')).toHaveText('0.1 km² near everything');
	await expect(result(page).locator('p')).toHaveText(
		'Without Library: 0.8 km². Out of 5.6 km² near a street in the searched area.'
	);
});

test('Near Everything - sliders shade again without asking again', async ({ page }) => {
	const asked = await answerRecorded(page);
	await open(page);
	await done(page);
	expect(asked).toHaveLength(4);
	const at500 = await size(page);
	expect(at500).toBeGreaterThan(0);
	for (const name of ['Café', 'Pharmacy', 'Library']) await setWalk(page, name, 1000);
	await expect(chip(page, 'Library')).toContainText('1.0 km');
	await chip(page, 'Library').click();
	await expect(slider(page)).toHaveAccessibleName('Longest walk: 1.0 km');
	// A press elsewhere closes it.
	await result(page).click();
	await expect(slider(page)).toHaveCount(0);
	expect(await size(page)).toBeGreaterThan(at500);
	await expect(page).toHaveURL(/near=1000%3Alibrary/);
	// Nor when a kind leaves and comes back.
	await remove(page, 'Library');
	const without = await size(page);
	expect(without).toBeGreaterThan(at500);
	await kinds(page).fill('library');
	await kinds(page).press('Enter');
	await chip(page, 'Library').click();
	await expect(page.getByTestId('found')).toHaveText('3 found');
	await done(page);
	expect(asked).toHaveLength(4);
});

test('Near Everything - a spot says what is missing there, by pointer, pick and keyboard', async ({
	page
}) => {
	// Drawing without a graphics card can crawl on a busy machine.
	test.slow();
	await answerRecorded(page);
	await open(page);
	await done(page);
	const readout = page.getByTestId('readout');
	await expect(readout).toContainText('Point at a spot');
	const canvas = page.locator('.maplibregl-canvas');
	const { width, height } = (await canvas.boundingBox())!;
	const seen = new Set<string>();
	for (let x = 0.1; x < 0.85; x += 0.06)
		for (const y of [0.3, 0.45, 0.6]) {
			await canvas.hover({ position: { x: x * width, y: y * height } });
			const text = await readout.innerText();
			// The title agrees with the walks under it.
			const walks = [...text.matchAll(/(Café|Pharmacy|Library) (over )?([\d.]+) (k?m)/g)].map(
				(m) => ({ name: m[1], metres: Number(m[3]) * (m[4] === 'km' ? 1000 : 1) })
			);
			if (!walks.length) continue;
			const far = walks.filter((w) => w.metres > 500).map((w) => w.name);
			seen.add(!far.length ? 'all' : far.length === 1 ? 'one' : 'more');
			expect(text).toContain(
				!far.length
					? 'Everything is in reach here'
					: `${far.length === 1 ? 'Only one thing is missing here' : 'Missing here'}: ${far.join(', ')}`
			);
		}
	expect([...seen].sort()).toEqual(['all', 'more', 'one']);

	await page.mouse.move(5, 5);
	await expect(readout).toContainText('Point at a spot');
	await canvas.focus();
	await page.keyboard.press('Enter');
	await expect(page.locator('.maplibregl-marker')).toHaveCount(1);
	const said = page.locator('p.sr-only[role="status"]').filter({ hasText: /here|street/ });
	await expect(said).toHaveCount(1);

	// A picked spot keeps its answer while the pointer moves on, until it is let go.
	const pinned = await readout.innerText();
	for (const [x, y] of [
		[0.2, 0.3],
		[0.7, 0.5]
	]) {
		await canvas.hover({ position: { x: x * width, y: y * height } });
		expect(await readout.innerText()).toBe(pinned);
	}
	await page.getByRole('button', { name: 'Let go of this spot' }).press('Enter');
	await expect(canvas).toBeFocused();
	await expect(page.locator('.maplibregl-marker')).toHaveCount(0);
	await canvas.focus();
	await page.keyboard.press('Enter');
	await expect(page.locator('.maplibregl-marker')).toHaveCount(1);
	await page.keyboard.press('Escape');
	await expect(page.locator('.maplibregl-marker')).toHaveCount(0);
});

test('Near Everything - the map draws full, striped and unshaded areas', async ({ page }) => {
	// Drawing without a graphics card can crawl on a busy machine.
	test.slow();
	await answerRecorded(page);
	await open(page);
	await done(page);
	await page.waitForTimeout(500);
	const shot = await page.getByTestId('map').screenshot();
	const colours = await page.evaluate(async (data) => {
		const image = new Image();
		image.src = `data:image/png;base64,${data}`;
		await image.decode();
		const canvas = document.createElement('canvas');
		[canvas.width, canvas.height] = [image.width, image.height];
		const context = canvas.getContext('2d')!;
		context.drawImage(image, 0, 0);
		const { data: px } = context.getImageData(0, 0, image.width, image.height);
		let [full, stripe, pale] = [0, 0, 0];
		for (let i = 0; i < px.length; i += 4) {
			// --data-3 on white: red falls from 255 as the shade thickens.
			if (px[i + 1] < px[i] + 5) continue;
			if (Math.abs(px[i] - 115) < 8) full++;
			else if (Math.abs(px[i] - 128) < 5) stripe++;
			else if (Math.abs(px[i] - 230) < 8) pale++;
		}
		return { full, stripe, pale };
	}, shot.toString('base64'));
	expect(colours.full).toBeGreaterThan(2000);
	expect(colours.stripe).toBeGreaterThan(1000);
	expect(colours.pale).toBeGreaterThan(colours.stripe);
});

const BUSY =
	'{"exception":"The queries from 192.0.2.7 have used up their budget of 30s of query time per 60s. Please retry in 2s"}';

test('Near Everything - outage, timeout, a spent budget and a bad answer say so', async ({
	page
}) => {
	const cases = [
		[503, '', 'does not answer'],
		[504, '', 'took too long'],
		[429, '{"exception":"Operation timed out."}', 'took too long'],
		[200, '<html>', 'can’t use']
	] as const;
	for (const [code, body, text] of cases) {
		await page.unroute(QLEVER);
		await answer(page, code, body);
		await open(page);
		await expect(page.getByRole('alert')).toContainText('Could not load the streets.');
		await expect(page.getByRole('alert')).toContainText(text);
		await expect(result(page)).toContainText('Could not look around Aveiro');
		await expect(result(page)).not.toContainText('comes when');
	}
	await page.unroute(QLEVER);
	await answer(page, 429, BUSY);
	await page.getByRole('button', { name: 'Try again' }).press('Enter');
	await expect(result(page).locator('..')).toBeFocused();
	await expect(status(page)).toContainText('limits how much one visitor may ask');
	await expect(page.locator('body')).not.toContainText('192.0.2.7');
	await page.unroute(QLEVER);
	await answerRecorded(page);
	await done(page);
});

test('Near Everything - a kind that fails is named, and the rest still counts', async ({
	page
}) => {
	await page.route(QLEVER, (route) => {
		const query = new URLSearchParams(route.request().postData()!).get('query')!;
		const down = query.includes('"library"');
		return route.fulfill({
			status: down ? 502 : 200,
			body: down ? '' : recordedAnswer(query),
			headers: { 'Access-Control-Allow-Origin': '*' }
		});
	});
	await open(page);
	await expect(page.getByRole('alert')).toContainText('Could not load Library.');
	await expect(result(page)).toContainText('Not counted yet: Library.');
	await expect(result(page)).not.toContainText('everything');
	// Nor does a spot claim more than is known.
	const canvas = page.locator('.maplibregl-canvas');
	const { width, height } = (await canvas.boundingBox())!;
	const readout = page.getByTestId('readout');
	let reached = 0;
	for (let x = 0.3; x < 0.7; x += 0.04) {
		await canvas.hover({ position: { x: x * width, y: 0.45 * height } });
		await expect(readout).toContainText('Not counted: Library');
		const text = await readout.innerText();
		expect(text).not.toMatch(/✓|Everything/);
		if (text.startsWith('In reach here: Café, Pharmacy')) reached++;
	}
	expect(reached).toBeGreaterThan(0);
	await page.unroute(QLEVER);
	await answerRecorded(page);
	await page.getByRole('button', { name: 'Try again' }).click();
	await expect(result(page)).not.toContainText('Not counted yet');
	await expect(status(page).getByRole('alert')).toHaveCount(0);
});

for (const [width, height] of [
	[1280, 720],
	[390, 844]
])
	test(`Near Everything - at ${width}×${height} an error leaves room to search elsewhere`, async ({
		page
	}) => {
		await page.setViewportSize({ width, height });
		await page.route(QLEVER, (route) => {
			const query = new URLSearchParams(route.request().postData()!).get('query')!;
			const down = query.includes('"library"');
			return route.fulfill({
				status: down ? 502 : 200,
				body: down ? '' : recordedAnswer(query),
				headers: { 'Access-Control-Allow-Origin': '*' }
			});
		});
		await open(page);
		const error = status(page).getByRole('alert');
		await expect(error).toContainText('Could not load Library.');
		const search = status(page).getByRole('button', { name: 'Search this area' });
		await expect(search).toHaveCount(0);
		const canvas = page.locator('.maplibregl-canvas');
		await canvas.scrollIntoViewIfNeeded();
		const at = (await canvas.boundingBox())!;
		await page.mouse.move(at.x + at.width * 0.7, at.y + at.height * 0.6);
		await page.mouse.down();
		await page.mouse.move(at.x + at.width * 0.3, at.y + at.height * 0.6, { steps: 5 });
		await page.mouse.up();
		await expect(search).toBeVisible();
		await expect(error).toBeVisible();
		await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
		// Under each other, on the map, clear of its buttons and of a spot's answer.
		const box = async (l: ReturnType<Page['locator']>) => (await l.boundingBox())!;
		const map = await box(page.getByTestId('map'));
		const card = await box(status(page).locator('.card'));
		const button = await box(search);
		const zoom = await box(page.locator('.maplibregl-ctrl-top-right .maplibregl-ctrl-group'));
		expect(card.y).toBeGreaterThanOrEqual(map.y);
		expect(button.y).toBeGreaterThanOrEqual(card.y + card.height);
		expect(Math.max(card.x + card.width, button.x + button.width)).toBeLessThanOrEqual(zoom.x);
		expect(button.y + button.height).toBeLessThan(map.y + map.height / 2);
		await search.click();
		await expect(error).toContainText('Could not load Library.');
		await expect(search).toHaveCount(0);
	});

test('Near Everything - a failed city search says so and looks again', async ({ page }) => {
	await answer(page, 503, '');
	await open(page, '');
	await city(page).fill('lisb');
	await expect(page.getByRole('alert')).toContainText('does not answer');
	await page.unroute(QLEVER);
	await answerRecorded(page);
	await page.getByRole('button', { name: 'Look again' }).press('Enter');
	await expect(city(page)).toBeFocused();
	await expect(page.getByRole('option').first()).toContainText('Lisboa');
	await city(page).fill('zzz');
	await expect(page.getByText('No city or town starts with that').first()).toBeVisible();
});

test('Near Everything - without the map service the shading stands on its own roads', async ({
	page
}) => {
	await page.unroute(TILES);
	await page.route(TILES, (route) => route.abort());
	await answerRecorded(page);
	await open(page);
	await done(page);
	await expect(page.getByText('The map service does not answer')).toBeVisible();
	expect(await size(page)).toBeGreaterThan(0);
	const canvas = page.locator('.maplibregl-canvas');
	await canvas.hover({ position: { x: 300, y: 200 } });
	await expect(page.getByTestId('readout')).toContainText(/Café [\d.]+ k?m/);
	await page.unroute(TILES);
	await stubMap(page);
	await page.getByRole('button', { name: 'Load the map again' }).press('Enter');
	await expect(page.locator('.maplibregl-canvas')).toBeFocused();
	await expect(page.getByText('The map service does not answer')).toHaveCount(0);
});

test('Near Everything - an area over the limit is refused in words, and a phone’s is smaller', async ({
	page,
	browser
}) => {
	test.slow();
	const asked = await answerRecorded(page);
	await open(page);
	await done(page);
	const before = asked.length;
	const out = page.getByRole('button', { name: 'Zoom out' });
	await out.click();
	await expect(status(page).getByRole('button', { name: 'Search this area' })).toBeVisible();
	for (let i = 0; i < 3; i++) {
		await out.click();
		await page.waitForTimeout(400);
	}
	await expect(status(page)).toContainText(
		/Too large to search: [\d,]+ km². Zoom in to\s+150\s+km²/
	);
	expect(asked).toHaveLength(before);

	const searched = async (p: Page) => {
		// About 390 km², far over the limit: a link is cut to its middle.
		await open(p, `?area=-8.8,40.55,-8.5,40.69&${NEAR}`);
		await done(p);
		return area(p.url());
	};
	expect(await searched(page)).toBeLessThan(151);
	const phone = await browser.newContext({
		viewport: { width: 390, height: 844 },
		hasTouch: true,
		isMobile: true
	});
	const small = await phone.newPage();
	await stubMap(small);
	await answerRecorded(small);
	expect(await searched(small)).toBeLessThan(51);
	// So is what picking a city searches there.
	await city(small).fill('lisb');
	await expect(small.getByRole('option').first()).toContainText('Lisboa');
	await small.getByRole('option').first().tap();
	await expect(small).toHaveURL(/city=Lisbon/);
	expect(area(small.url())).toBeGreaterThan(40);
	expect(area(small.url())).toBeLessThan(50);
	await phone.close();
});

test('Near Everything - "Search this area" asks for what the map shows', async ({ page }) => {
	const asked = await answerRecorded(page);
	await open(page);
	await done(page);
	await page.getByRole('button', { name: 'Zoom out' }).click();
	const before = asked.length;
	const url = page.url();
	await status(page).getByRole('button', { name: 'Search this area' }).press('Enter');
	await expect(result(page).locator('..')).toBeFocused();
	await done(page);
	expect(asked.slice(before).map(questionOf)).toEqual(['streets', 'places', 'places', 'places']);
	expect(page.url()).not.toBe(url);
	await expect(status(page).getByRole('button', { name: 'Search this area' })).toHaveCount(0);
	await expect(page).toHaveURL(/city=Aveiro/);
	// Somewhere else altogether the city's name no longer fits.
	const canvas = page.locator('.maplibregl-canvas');
	const box = (await canvas.boundingBox())!;
	for (let i = 0; i < 2; i++) {
		await page.mouse.move(box.x + box.width * 0.9, box.y + box.height / 2);
		await page.mouse.down();
		await page.mouse.move(box.x + box.width * 0.1, box.y + box.height / 2, { steps: 5 });
		await page.waitForTimeout(150);
		await page.mouse.up();
	}
	await status(page).getByRole('button', { name: 'Search this area' }).click();
	await expect(page).not.toHaveURL(/city=/);
	await expect(city(page)).toHaveValue('');
});

test('Near Everything - a new city stops the question under way', async ({ page }) => {
	let release = () => {};
	const held = new Promise<void>((free) => (release = free));
	const asked: string[] = [];
	await page.route(QLEVER, async (route) => {
		const query = new URLSearchParams(route.request().postData()!).get('query')!;
		asked.push(questionOf(query));
		if (asked.filter((q) => q === 'streets').length === 1 && questionOf(query) === 'streets')
			await held;
		await route
			.fulfill({ body: recordedAnswer(query), headers: { 'Access-Control-Allow-Origin': '*' } })
			.catch(() => {});
	});
	await open(page);
	await expect(status(page)).toContainText('Loading the streets · Aveiro');
	// The loader lies on the map: nothing has moved for it.
	const map = await page.getByTestId('map').boundingBox();
	await city(page).fill('lisb');
	await expect(page.getByRole('option').first()).toContainText('Lisboa');
	const stopped = page.waitForEvent('requestfailed', (r) => r.url().startsWith('https://qlever'));
	await city(page).press('Enter');
	expect((await stopped).failure()?.errorText).toContain('ERR_ABORTED');
	release();
	await expect(status(page)).not.toContainText('Loading');
	expect(await page.getByTestId('map').boundingBox()).toEqual(map);
	await expect(page).toHaveURL(/city=Lisbon/);
});

test('Near Everything - an area without streets says so', async ({ page }) => {
	await answer(page, 200, answerOf([]));
	await open(page);
	await expect(result(page)).toContainText('No streets here');
});

/** The kinds with the longest names, as many as the page takes. */
const FULL = `?city=Aveiro&${AREA}&${[
	'physio',
	'place-of-worship',
	'convenience',
	'community-centre',
	'second-hand',
	'fire-station',
	'cafe'
]
	.map((id) => `near=2000:${id}`)
	.join('&')}`;

for (const [width, height] of [
	[1280, 720],
	[1920, 950]
])
	for (const font of ['', 'DejaVu Sans'])
		test(`Near Everything - everything fits one ${width}×${height} screen${font && ` in ${font}`}`, async ({
			page
		}) => {
			test.slow();
			await page.setViewportSize({ width, height });
			await answerRecorded(page);
			const fits = async (state: string) => {
				if (font)
					await page.addStyleTag({ content: `:root { --font-sans: '${font}' !important; }` });
				const seen = await page.evaluate(() => ({
					end: document.querySelector('.screen')!.getBoundingClientRect().bottom,
					map: document.querySelector('[data-testid="map"]')!.getBoundingClientRect().toJSON(),
					/** The settings stand in one row: their boxes end on one line. */
					ends: new Set(
						[...document.querySelectorAll('.settings > * input, .settings .chip')].map((el) =>
							Math.round(el.getBoundingClientRect().bottom)
						)
					).size,
					/** The share of each name that shows. */
					names: [...document.querySelectorAll('.settings li .name')].map(
						(el) => el.clientWidth / el.scrollWidth
					),
					sideways: document.documentElement.scrollWidth > window.innerWidth,
					spill: [...document.querySelectorAll('.screen .ui-panel')].some((box) => {
						const { bottom, right } = box.getBoundingClientRect();
						return [...box.querySelectorAll('button, p, h2, input, a, li')].some((el) => {
							if (!el.checkVisibility() || el.closest('.sr-only')) return false;
							const r = el.getBoundingClientRect();
							return r.bottom > bottom + 1 || r.right > right + 1;
						});
					})
				}));
				expect(seen.end, state).toBeLessThanOrEqual(height);
				expect(seen.map.height, state).toBeGreaterThanOrEqual(height * 0.66);
				expect(seen.map.width, state).toBeGreaterThanOrEqual(width - 80);
				expect(seen.ends, state).toBe(1);
				// Six long names: whole or a letter short in most fonts, a few letters short in the widest.
				expect(Math.min(...seen.names), state).toBeGreaterThan(0.75);
				expect([seen.sideways, seen.spill], state).toEqual([false, false]);
				for (const id of ['legend', 'credits', 'map', 'kinds', 'answer'])
					await expect(page.getByTestId(id), state).toBeInViewport({ ratio: 1 });
			};
			await open(page, '');
			await fits('at first');
			await open(page, FULL);
			await done(page);
			await expect(page.getByTestId('kinds').getByRole('listitem')).toHaveCount(6);
			await fits('with six kinds');
			await expect(kinds(page)).toHaveAttribute('placeholder', '6 is the most at once');
			await page.locator('.maplibregl-canvas').hover({ position: { x: 300, y: 250 } });
			await fits('with a spot read out');
		});

for (const [what, width, height] of [
	['at 200% zoom', 640, 360],
	['on a short window', 1280, 480],
	['on a phone', 390, 844]
] as const)
	test(`Near Everything - ${what} the page scrolls and cuts nothing off`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await answerRecorded(page);
		await open(page, FULL);
		await done(page);
		const { scrolls, sideways } = await page.evaluate(() => ({
			scrolls: document.documentElement.scrollHeight > window.innerHeight,
			sideways: document.documentElement.scrollWidth > window.innerWidth
		}));
		expect([scrolls, sideways]).toEqual([true, false]);
		await page.getByText('How it works').click();
		await expect(page.getByText('Streets closed to walkers are not used')).toBeVisible();
		await page.getByTestId('credits').scrollIntoViewIfNeeded();
		await expect(page.getByTestId('credits')).toBeInViewport({ ratio: 1 });
	});

test('Near Everything - says what it leaves out, credits the maps and names who is asked', async ({
	page
}) => {
	await open(page, '');
	await expect(page.getByTestId('limits')).toHaveText(
		/Hills and opening times are not considered\. A place missing from OpenStreetMap can’t show\./
	);
	const asks = page.getByTestId('asks');
	await expect(asks).toContainText('Your browser asks QLever');
	await expect(asks).toContainText('OpenFreeMap for the background map');
	const credits = page.getByTestId('map').locator('..').getByTestId('credits');
	await expect(credits).toHaveText(/OpenFreeMap\s+© OpenMapTiles\s+Data from\s+OpenStreetMap/);
	const references = page.getByRole('region', { name: 'References' });
	for (const [name, href, licence] of [
		['OpenStreetMap.', 'https://www.openstreetmap.org/copyright', 'ODbL'],
		['QLever.', 'https://github.com/ad-freiburg/qlever', 'Apache License 2.0'],
		['osm2rdf.', 'https://github.com/ad-freiburg/osm2rdf', 'GPL 3.0'],
		['OpenFreeMap.', 'https://openfreemap.org', 'MIT'],
		['OpenMapTiles.', 'https://openmaptiles.org/', 'CC BY 4.0'],
		['MapLibre GL JS.', 'https://maplibre.org/', 'BSD 3-Clause']
	]) {
		await expect(references.getByRole('link', { name, exact: true })).toHaveAttribute('href', href);
		await expect(references).toContainText(licence);
	}
});

test('Near Everything - on a phone a tapped spot answers on the map, beside its marker', async ({
	browser
}) => {
	const phone = await browser.newContext({
		viewport: { width: 390, height: 844 },
		hasTouch: true,
		isMobile: true
	});
	const page = await phone.newPage();
	await stubMap(page);
	await answerRecorded(page);
	await open(page);
	await done(page);
	const map = page.getByTestId('map');
	const box = (await map.boundingBox())!;
	// The settings leave more than half of the first screen to the map.
	expect(box.y).toBeLessThan(400);
	await expect(page.getByTestId('readout')).toHaveCount(0);
	// Low on the map, where the card opens.
	await page.locator('.maplibregl-canvas').tap({ position: { x: 150, y: box.height * 0.8 } });
	const readout = page.getByTestId('readout');
	await expect(readout).toBeVisible();
	const card = (await readout.boundingBox())!;
	expect(card.y).toBeGreaterThan(box.y);
	expect(card.y + card.height).toBeLessThanOrEqual(box.y + box.height);
	await expect(async () => {
		const marker = (await page.locator('.maplibregl-marker').boundingBox())!;
		expect(marker.y + marker.height).toBeLessThanOrEqual(card.y + 4);
	}).toPass();
	const credits = (await page.getByTestId('credits').boundingBox())!;
	expect(card.y + card.height).toBeLessThanOrEqual(credits.y);
	await phone.close();
});

test('Near Everything - the bin clears the city and the kinds, and says so', async ({ page }) => {
	const asked = await answerRecorded(page);
	await open(page);
	await done(page);
	const scale = page.locator('.maplibregl-ctrl-scale');
	await expect(scale).toHaveText(/^\d+\sm$/);
	await page.getByRole('button', { name: 'Clear city and kinds' }).click();
	await page.getByRole('button', { name: 'Confirm: clear city and kinds' }).click();
	await expect(result(page)).toContainText('Pick a city. Change the kinds if you like.');
	await expect(city(page)).toHaveValue('');
	await expect(page.getByTestId('kinds').getByRole('listitem')).toHaveText([
		/Supermarket/,
		/Pharmacy/,
		/Park/
	]);
	await expect(page).not.toHaveURL(/area=/);
	// The map is back over the continent.
	await expect(scale).toHaveText(/^\d+00\skm$/);
	expect(asked).toHaveLength(4);
});

test('Near Everything - names on the dark map are light', async ({ page }) => {
	await page.unroute(TILES);
	// Signs the browser draws itself, without the service's fonts, in the dark style's own grey.
	await stubMap(page, {
		sources: {
			name: { type: 'geojson', data: { type: 'Point', coordinates: [-8.6465, 40.6415] } }
		},
		layers: [
			{
				id: 'place',
				type: 'symbol',
				source: 'name',
				layout: { 'text-field': '東京東京', 'text-size': 48, 'text-font': ['Noto Sans Regular'] },
				paint: { 'text-color': 'rgb(101,101,101)' }
			}
		]
	});
	await answerRecorded(page);
	await page.emulateMedia({ colorScheme: 'dark' });
	await open(page, `?city=Aveiro&${AREA}&near=500:shop%3Dnothing`);
	await done(page);
	await expect(async () => {
		const shot = await page.getByTestId('map').screenshot();
		const light = await page.evaluate(async (data) => {
			const image = new Image();
			image.src = `data:image/png;base64,${data}`;
			await image.decode();
			const canvas = document.createElement('canvas');
			[canvas.width, canvas.height] = [image.width, image.height];
			const context = canvas.getContext('2d')!;
			context.drawImage(image, 0, 0);
			const [w, h] = [300, 100];
			const { data: px } = context.getImageData(
				(image.width - w) / 2,
				(image.height - h) / 2,
				w,
				h
			);
			// --text in dark, #f1efec; the stub's background is pure white.
			let n = 0;
			for (let i = 0; i < px.length; i += 4)
				if (Math.abs(px[i] - 241) < 3 && Math.abs(px[i + 2] - 236) < 3) n++;
			return n;
		}, shot.toString('base64'));
		expect(light).toBeGreaterThan(300);
	}).toPass({ timeout: 15_000 });
});
