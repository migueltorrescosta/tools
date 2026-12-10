import { expect, test, type Page } from '@playwright/test';
import { routes, TOOL_GROUPS } from '../../lib/routes';
import { pageIndex } from './search';

const hydrated = (page: Page) => page.locator('nav[data-hydrated]').waitFor();
const search = (page: Page) => page.getByRole('searchbox', { name: 'Search tools' });
const results = (page: Page) => page.locator('#tool-search-results');

test('Index - every tool is a real link to its route', async ({ page }) => {
	await page.goto('/');
	const main = page.getByRole('main');
	await expect(main.getByRole('listitem')).toHaveCount(routes.length);
	for (const route of routes) {
		await expect(
			main.getByRole('link', { name: new RegExp(`^${route.name}`) }).first()
		).toHaveAttribute('href', route.path);
	}
	await expect(main.getByRole('button')).toHaveCount(0);
});

test('Index - each group is its own box, in the order of TOOL_GROUPS', async ({ page }) => {
	await page.goto('/');
	const headings = page.getByRole('main').getByRole('heading', { level: 2 });
	await expect(headings).toHaveCount(TOOL_GROUPS.length);
	for (const [i, group] of TOOL_GROUPS.entries()) {
		await expect(headings.nth(i)).toHaveAccessibleName(group);
		const section = page.getByRole('region', { name: group });
		await expect(section).toHaveClass(/ui-panel/);
		await expect(section.getByRole('listitem')).toHaveCount(
			routes.filter((r) => r.group === group).length
		);
	}
});

test('Index - a tool is New for 30 days after it was added', async ({ page }) => {
	await page.clock.setFixedTime(new Date('2026-12-20T12:00:00Z'));
	await page.goto('/');
	await hydrated(page);
	const tool = (name: string) =>
		page.getByRole('main').getByRole('link', { name: new RegExp(`^${name}`) });
	await expect(tool('Multi-Armed Bandit')).toContainText('New'); // added 2026-12-09
	await expect(tool('JWT Parser')).not.toContainText('New'); // added 2026-04-01
});

test('Index - tapping a tool navigates to it', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	await page
		.getByRole('main')
		.getByRole('link', { name: /^JWT Parser/ })
		.click();
	await expect(page).toHaveURL(/\/jwt$/);
});

test('Search - / focuses the top-bar search on any page; Enter opens the best match', async ({
	page
}) => {
	await page.goto('/jwt', { waitUntil: 'networkidle' });
	await hydrated(page);
	await page.keyboard.press('/');
	await expect(search(page)).toBeFocused();
	await search(page).fill('vote');
	await expect(results(page).getByRole('link').first()).toHaveAccessibleName(/^Rank Vote/);
	await search(page).press('Enter');
	await expect(page).toHaveURL(/\/rank-vote$/);
	await expect(search(page)).toHaveValue('');
	await expect(results(page)).toBeHidden();
});

test('Search - finds keywords and page text, quoting where the page says it', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	await hydrated(page);
	const loaded = pageIndex(page);
	await search(page).fill('condorcet');
	await expect(results(page).getByRole('link')).toHaveCount(1);
	await expect(results(page).getByRole('link')).toHaveAccessibleName(/^Rank Vote/);

	// Only Test Results' page (a preset) mentions mammograms.
	await loaded;
	await search(page).fill('mammogram');
	const hit = results(page).getByRole('link', { name: /^Test Results/ });
	await expect(hit).toBeVisible();
	await expect(hit.locator('mark')).toHaveText(/mammogram/i);
	await expect(hit).toContainText('In the page:');
});

test('Search - arrows move through the results; Escape clears, then closes', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	await hydrated(page);
	await search(page).fill('developer');
	const links = results(page).getByRole('link');
	await expect(links).toHaveCount(3);
	await search(page).press('ArrowDown');
	await expect(links.nth(0)).toBeFocused();
	await page.keyboard.press('ArrowDown');
	await expect(links.nth(1)).toBeFocused();
	await page.keyboard.press('ArrowUp');
	await page.keyboard.press('ArrowUp');
	await expect(search(page)).toBeFocused();

	await search(page).fill('zzzz');
	await expect(results(page)).toContainText('No tool matches “zzzz”. Try a shorter word.');
	await search(page).press('Escape');
	await expect(search(page)).toHaveValue('');
	await search(page).press('Escape');
	await expect(search(page)).not.toBeFocused();
});

test('Search - the empty field lists recent tools, not the one you are on', async ({ page }) => {
	await page.goto('/jwt', { waitUntil: 'networkidle' });
	await page.goto('/bandit', { waitUntil: 'networkidle' });
	await page.goto('/format', { waitUntil: 'networkidle' });
	await hydrated(page);
	await search(page).focus();
	await expect(results(page)).toContainText('Recent');
	await expect(results(page).getByRole('link')).toHaveText([/Multi-Armed Bandit/, /JWT Parser/]);
});

test('Search - on a phone a button opens the field over the bar', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/jwt', { waitUntil: 'networkidle' });
	await hydrated(page);
	await expect(search(page)).toBeHidden();
	await page.getByRole('button', { name: 'Search tools' }).click();
	await expect(search(page)).toBeFocused();
	await search(page).fill('fractal');
	await results(page)
		.getByRole('link', { name: /^Chaos Game/ })
		.click();
	await expect(page).toHaveURL(/\/chaos-game$/);
	await expect(search(page)).toBeHidden();
	await expect(page.getByRole('button', { name: 'Search tools' })).toBeVisible();
});

test('Related - a tool page links its related tools in the footer', async ({ page }) => {
	await page.goto('/jwt');
	const related = page.getByRole('navigation', { name: 'Related tools' });
	const jwt = routes.find((r) => r.path === '/jwt')!;
	await expect(related.getByRole('link')).toHaveCount(jwt.related.length);
	for (const path of jwt.related) {
		const name = routes.find((r) => r.path === path)!.name;
		await expect(related.getByRole('link', { name })).toHaveAttribute('href', path);
	}
	await page.goto('/');
	await expect(page.getByRole('navigation', { name: 'Related tools' })).toHaveCount(0);
});
