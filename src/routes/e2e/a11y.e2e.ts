import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { routes } from '../../lib/routes';
import { pageIndex } from './search';
import { answerRecorded, stubMap } from '../near-everything/e2e/recorded';
import { answerFromRecording } from '../restaurant-cuisines/e2e/recorded';

// Every route, scanned in both themes. Add new tools here.
const ROUTES = [
	'/',
	'/jwt',
	'/format',
	'/cipher',
	'/two-faced-font',
	'/wordle',
	'/split',
	'/simplify-debts',
	'/decision-tree',
	'/symbolic-regression',
	'/ancilla-mzi',
	'/information-pricing',
	'/fines-vs-inspections',
	'/deconvolution',
	'/scientific-derivations',
	'/institutions',
	'/chaos-game',
	'/atlast-sensitivity',
	'/rank-vote',
	'/implicit-association',
	'/verb-conjugator',
	// A fixed timeline: without ?t the page picks one at random.
	'/timelines?t=llm-breakthroughs',
	'/volt',
	'/company-trends',
	'/government-finances',
	'/restaurant-cuisines',
	// A searched area: without one there is no shading to scan.
	'/near-everything?city=Aveiro&area=-8.6645,40.6325,-8.6285,40.6505&near=500:cafe&near=500:library',
	'/liars-game',
	'/test-results',
	'/bandit',
	'/phase-planes',
	'/model-comparison'
];

// Two tools ask public servers; the tests answer for them.
test.beforeEach(async ({ page }, { title }) => {
	if (title.includes('/near-everything')) await answerRecorded(page);
	else await answerFromRecording(page);
	await stubMap(page);
});

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const colorScheme of ['light', 'dark'] as const) {
	for (const path of ROUTES) {
		test(`a11y - ${path} has no WCAG 2.2 AA violations in ${colorScheme}`, async ({ page }) => {
			await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
			await page.goto(path, { waitUntil: 'networkidle' });
			const { violations } = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
			expect(violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
		});
	}
}

// WCAG 1.4.10 Reflow: no page scrolls sideways on a 390px phone (wide charts scroll inside their own box).
// The same load checks the page breaks none of its Content-Security-Policy (vite.config.ts).
for (const path of ROUTES) {
	test(`a11y - ${path} fits a 390px screen without horizontal scrolling`, async ({ page }) => {
		const refused: string[] = [];
		page.on('console', (m) => {
			if (m.type() === 'error' && m.text().includes('Content Security Policy'))
				refused.push(m.text());
		});
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(path, { waitUntil: 'networkidle' });
		const width = await page.evaluate(() => document.documentElement.scrollWidth);
		expect(width).toBeLessThanOrEqual(390);
		expect(refused).toEqual([]);
	});
}

test('a11y - every tool in routes.ts is scanned', () => {
	const scanned = ROUTES.map((path) => path.split('?')[0]).sort();
	expect(scanned).toEqual(['/', ...routes.map((route) => route.path)].sort());
});

// The top-bar search's open results, with a page-text snippet, in both themes and on a phone.
for (const colorScheme of ['light', 'dark'] as const) {
	test(`a11y - open search results have no WCAG 2.2 AA violations in ${colorScheme}`, async ({
		page
	}) => {
		await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
		await page.goto('/jwt', { waitUntil: 'networkidle' });
		await page.locator('nav[data-hydrated]').waitFor();
		const loaded = pageIndex(page);
		await page.getByRole('searchbox', { name: 'Search tools' }).fill('mammogram');
		await loaded;
		await expect(page.locator('#tool-search-results mark')).toBeVisible();
		const { violations } = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
		expect(violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
	});
}

test('a11y - the open search fits a 390px screen', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/jwt', { waitUntil: 'networkidle' });
	await page.locator('nav[data-hydrated]').waitFor();
	await page.getByRole('button', { name: 'Search tools' }).click();
	await page.getByRole('searchbox', { name: 'Search tools' }).fill('test');
	await expect(page.locator('#tool-search-results')).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
	const box = await page.locator('#tool-search-results').boundingBox();
	expect(box && box.x >= 0 && box.x + box.width <= 390).toBe(true);
});
