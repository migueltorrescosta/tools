import { expect, test, type Page } from '@playwright/test';

const PREFIX = 'liars-game:';

async function open(page: Page, search = '') {
	await page.goto(`/liars-game${search}`);
	await expect(page.getByRole('main').locator('[data-hydrated]')).toBeVisible();
	await expect(page.getByRole('navigation', { name: 'Site' })).toHaveAttribute('data-hydrated');
}

test.beforeEach(async ({ page }) => {
	await page.addInitScript((prefix) => {
		if (sessionStorage.getItem('e2e-cleared')) return;
		for (const k of Object.keys(localStorage)) if (k.startsWith(prefix)) localStorage.removeItem(k);
		sessionStorage.setItem('e2e-cleared', '1');
	}, PREFIX);
});

test.describe("liar's game", () => {
	test('a round reveals every gift, who is out and the pot', async ({ page }) => {
		await open(page);
		await expect(page.getByTestId('my-wealth')).toHaveText('¥100.00');
		// Everyone starts equal, so no gift is safe in round 1
		await expect(page.getByTestId('play')).toContainText('no gift is safe');
		await page.getByTestId('give').click();
		const reveal = page.getByTestId('reveal');
		await expect(reveal.getByRole('listitem')).toHaveCount(6);
		await expect(page.getByTestId('pot')).toContainText('joins the pot');
		await expect(page.getByTestId('order').getByRole('listitem')).toHaveCount(1);
		await expect(page.getByRole('img', { name: /wealth after each round/ })).toBeVisible();
	});

	test('the safe gift always survives the round', async ({ page }) => {
		// Two bots give half and three give 90%: giving ¥60 knocks out a half bot
		await open(page, '?m=p&s=3&b=fixed_2_0.5*fixed_3_0.9');
		await page.getByRole('textbox', { name: 'Your gift (¥)' }).fill('60');
		await page.getByTestId('give').click();
		await expect(page.getByTestId('order')).toContainText('Round 1: Half');
		let safeRounds = 0;
		while (await page.getByTestId('use-safe').isVisible()) {
			await page.getByTestId('use-safe').click();
			await page.getByTestId('give').click();
			await expect(page.getByTestId('order')).not.toContainText('You');
			safeRounds++;
		}
		expect(safeRounds).toBeGreaterThan(0);
	});

	test('a game ends with a placement and the full elimination order', async ({ page }) => {
		await open(page);
		for (let i = 0; i < 6; i++) {
			if (await page.getByTestId('give').isVisible()) await page.getByTestId('give').click();
		}
		if (await page.getByTestId('play-out').isVisible()) await page.getByTestId('play-out').click();
		await expect(page.getByTestId('new-game')).toBeVisible();
		await expect(page.getByTestId('outcome')).toContainText(/You (won|came \d\w\w of 6)/);
		await expect(page.getByTestId('order').getByRole('listitem')).toHaveCount(6);
	});

	test('seed and roster live in the link and survive a reload', async ({ page }) => {
		await open(page, '?m=p&s=7&b=fixed_3_0.25');
		await expect(page.getByTestId('bots-fold')).toContainText('3 bots');
		await page.getByTestId('bots-fold').locator('summary').click();
		await expect(page.getByTestId('bot-row')).toHaveCount(1);
		await page.getByRole('textbox', { name: 'Copies of bot 1' }).fill('4');
		await expect(page).toHaveURL(/b=fixed_4_0.25/);
		await expect(page).toHaveURL(/s=7/);
		await page.reload();
		await expect(page.getByRole('main').locator('[data-hydrated]')).toBeVisible();
		await expect(page.getByTestId('bots-fold')).toContainText('4 bots');
	});

	test('a tournament runs in a worker and ranks by win rate', async ({ page }) => {
		await open(page, '?m=t&s=1&g=500&b=fixed_5_0.5');
		await page.getByTestId('run').click();
		const board = page.getByTestId('leaderboard');
		await expect(board.getByRole('row')).toHaveCount(2);
		// Five identical copies: each wins exactly one game in five
		await expect(board).toContainText('20.0%');
		await expect(page.getByRole('img', { name: /still in after each round/ })).toBeVisible();
	});

	test('the notebook demo runs its tournament', async ({ page }) => {
		await open(page);
		await page.getByTestId('try-notebook').click();
		await expect(page.getByTestId('field')).toHaveValue('notebook');
		await expect(page.getByTestId('leaderboard').getByRole('row')).toHaveCount(12, {
			timeout: 30_000
		});
		await expect(page.getByTestId('results')).toContainText('wins most');
	});

	test('the reveal says who gets a leftover cent', async ({ page }) => {
		// You give ¥50.01 against two half bots: one half bot is out and the pot is ¥200.01: ¥100.00 each plus 1¢ to one
		await open(page, '?m=p&s=1&b=fixed_2_0.5');
		await page.getByRole('textbox', { name: 'Your gift (¥)' }).fill('50.01');
		await page.getByTestId('give').click();
		await expect(page.getByTestId('pot')).toContainText(
			'¥200.01, or ¥100.00 to each of 2, plus 1¢'
		);
	});
});
