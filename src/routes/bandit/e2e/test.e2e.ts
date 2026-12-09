import { expect, test, type Page } from '@playwright/test';

/** Waits for the page and the layout's top bar to hydrate, so clicks aren't lost. */
async function open(page: Page, query = '') {
	await page.goto(`/bandit${query}`);
	await expect(page.getByRole('main').locator('[data-hydrated]')).toBeVisible();
	await expect(page.getByRole('navigation', { name: 'Site' })).toHaveAttribute('data-hydrated');
}

test('play a whole game, then see the arms and the algorithms on the same pulls', async ({
	page
}) => {
	await open(page, '?s=7&k=3&n=10');
	await expect(page.getByTestId('arms').getByRole('button')).toHaveCount(3);
	await expect(page.getByTestId('status')).toHaveText('No pulls yet.');
	for (let i = 0; i < 10; i++) await page.getByTestId(`arm-${i % 3}`).click();
	await expect(page.getByTestId('game-answer')).toContainText(/Regret \d+\.\d/);
	await expect(page.getByTestId('arm-0')).toBeDisabled();
	await expect(page.getByTestId('arm-0')).toHaveAccessibleName(/true chance 0\.\d\d/);
	const rows = page.getByTestId('scores').getByRole('row');
	await expect(rows).toHaveCount(6);
	await expect(rows.nth(1)).toContainText('You');
	await expect(page.getByTestId('scores')).toContainText('Thompson sampling');
	await page.getByTestId('restart').click();
	await expect(page.getByTestId('status')).toHaveText('No pulls yet.');
});

test('the same seed gives the same rewards; a new game changes the seed in the link', async ({
	page
}) => {
	await open(page, '?s=11&k=2&n=10');
	await page.getByTestId('arm-1').click();
	const first = await page.getByTestId('status').textContent();
	await page.getByTestId('restart').click();
	await page.getByTestId('arm-1').click();
	await expect(page.getByTestId('status')).toHaveText(first ?? '');
	await page.getByTestId('new-game').click();
	await expect(page).not.toHaveURL(/[?&]s=11(&|$)/);
	await expect(page.getByTestId('status')).toHaveText('No pulls yet.');
});

test('chances by hand show in the link, and a bad count of them is flagged', async ({ page }) => {
	await open(page, '?s=1&k=2&n=10');
	await page.getByText('Game settings').click();
	await page.getByTestId('means').fill('0.2, 0.9');
	await expect(page).toHaveURL(/m=0\.2_0\.9/);
	await page.getByTestId('means').fill('0.2');
	await expect(page.getByText('Give one mean per arm (2).')).toBeVisible();
	await expect(page.getByTestId('arms').getByRole('button')).toHaveCount(2);
});

test('the race ranks Thompson sampling first and draws regret curves', async ({ page }) => {
	await open(page, '?s=3&k=2&m=0.3_0.7&t=500&r=40&v=race');
	await page.getByTestId('run').click();
	await expect(page.getByTestId('race-status')).toContainText('40 runs done', { timeout: 20_000 });
	await expect(page.getByTestId('race-answer')).toContainText(
		'Thompson sampling has the least regret'
	);
	const charts = page.getByTestId('race-results').getByRole('img');
	await expect(charts).toHaveCount(2);
	await expect(charts.first()).toHaveAccessibleName(/Lai–Robbins bound reaches/);
	await page.getByText('Log', { exact: true }).click();
	await expect(page).toHaveURL(/x=log/);
	await page.getByText('Advanced', { exact: true }).click();
	await page.getByLabel('Runs', { exact: true }).fill('20');
	await expect(page.getByText('Out of date, run again.')).toBeVisible();
});

test('the race flags too much work', async ({ page }) => {
	await open(page, '?s=3&v=race&t=10000&r=1000');
	await expect(page.getByText('Keep runs × horizon at 1,000,000 or less.')).toBeVisible();
	await expect(page.getByTestId('run')).toBeDisabled();
});

test('a huge arm count in the link is flagged, not drawn', async ({ page }) => {
	await open(page, '?s=1&k=100000000&v=race');
	await expect(page.getByText('Use 2 to 10 arms.')).toBeVisible({ timeout: 5_000 });
	await expect(page.getByTestId('run')).toBeDisabled();
});

test('stepping one run shows each algorithm’s decision values', async ({ page }) => {
	await open(page, '?s=5&k=3&v=race');
	await expect(page.getByTestId('story')).toContainText('No pulls yet');
	await page.getByTestId('step').click();
	await expect(page.getByTestId('story')).toContainText(/Pull 1: picked arm [ABC]/);
	await page.getByTestId('step-100').click();
	await expect(page.getByTestId('story')).toContainText('Pull 101');
	await expect(page.getByTestId('posterior-table')).toContainText('sampled chance');
	await page.getByText('UCB1', { exact: true }).click();
	await expect(page).toHaveURL(/w=ucb/);
	await expect(page.getByTestId('story')).toContainText('No pulls yet');
	await page.getByTestId('step-100').click();
	await expect(page.getByTestId('posterior-table')).toContainText('upper bound');
});

test('the state survives a reload through the link', async ({ page }) => {
	await open(page, '?s=42&k=5&n=20&v=race&e=0.2');
	await page.reload();
	await expect(page.getByRole('main').locator('[data-hydrated]')).toBeVisible();
	await expect(page).toHaveURL(/s=42/);
	await expect(page).toHaveURL(/e=0\.2/);
	await expect(page.getByTestId('posterior-table').getByRole('row')).toHaveCount(6);
});
