import { expect, test, type Page } from '@playwright/test';

const PREFIX = 'phase-planes:';

async function ready(page: Page) {
	await expect(page.getByRole('main').locator('[data-hydrated]')).toBeVisible();
	await expect(page.getByRole('navigation', { name: 'Site' })).toHaveAttribute('data-hydrated');
}

async function open(page: Page, query = '') {
	await page.goto(`/phase-planes${query}`);
	await ready(page);
}

test.beforeEach(async ({ page }) => {
	await page.addInitScript((prefix) => {
		if (sessionStorage.getItem('e2e-cleared')) return;
		for (const k of Object.keys(localStorage)) if (k.startsWith(prefix)) localStorage.removeItem(k);
		sessionStorage.setItem('e2e-cleared', '1');
	}, PREFIX);
});

test.describe('phase planes', () => {
	test('the pendulum loads with five equilibria, nullclines and separatrices', async ({ page }) => {
		await open(page);
		await expect(page.getByTestId('answer')).toContainText('5 equilibria in view');
		await expect(page.getByTestId('answer')).toContainText('3 stable spirals and 2 saddles');
		await expect(page.getByTestId('equilibrium')).toHaveCount(5);
		await expect(page.getByTestId('separatrix')).toHaveCount(8);
		await expect(page.getByTestId('nullcline-x')).toHaveAttribute('d', /M/);
		await page.getByTestId('separatrices-toggle').uncheck();
		await expect(page.getByTestId('separatrix')).toHaveCount(0);
	});

	test('the semi-stable preset reports (1, 0) as non-hyperbolic', async ({ page }) => {
		await open(page);
		await page.getByLabel('Preset').selectOption('semi-stable');
		await expect(page.getByTestId('answer')).toContainText('4 equilibria in view');
		await page.getByRole('button', { name: /^\(1, 0\)/ }).click();
		await expect(page.getByTestId('eq-detail')).toContainText('in the linearisation');
		await expect(page.getByTestId('eq-note')).toContainText('Linearisation inconclusive');
		await page.getByRole('button', { name: /^\(−0\.707, 0\.707\)/ }).click();
		await expect(page.getByTestId('eq-detail')).toContainText('unstable spiral');
	});

	test('a click draws a trajectory and its time plot; undo removes it', async ({ page }) => {
		await open(page);
		await page.getByTestId('clear-trajectories').click();
		await expect(page.getByTestId('trajectory')).toHaveCount(0);
		const plot = page.getByTestId('portrait');
		const box = (await plot.boundingBox())!;
		await plot.click({ position: { x: box.width * 0.4, y: box.height * 0.3 } });
		await expect(page.getByTestId('trajectory')).toHaveCount(1);
		await expect(page.getByTestId('timeplot')).toBeVisible();
		await expect(page.getByTestId('stop-text')).toContainText('Forwards it');
		await page.getByTestId('undo').click();
		await expect(page.getByTestId('trajectory')).toHaveCount(0);
	});

	test('the keyboard pans, zooms and starts a trajectory at the centre', async ({ page }) => {
		await open(page);
		await page.getByTestId('clear-trajectories').click();
		const plot = page.getByTestId('portrait');
		await plot.focus();
		await page.keyboard.press('ArrowRight');
		await page.keyboard.press('+');
		await page.keyboard.press('Enter');
		await expect(page.getByTestId('trajectory')).toHaveCount(1);
		await expect(page.getByTestId('stop-text')).toContainText('From (0.7, 0)');
	});

	test('typing a system shows its parameters, TeX and parse errors', async ({ page }) => {
		await open(page);
		const f = page.getByTestId('f');
		await f.fill('y');
		await page.getByTestId('g').fill('-k*x');
		await expect(page.getByTestId('param-k')).toHaveValue('1');
		await expect(page.getByTestId('system-tex')).toBeVisible();
		await expect(page.getByTestId('eq-detail')).toContainText('centre');
		await f.fill('2x');
		await expect(page.getByText('Malformed number "2x" (write 2*x)')).toBeVisible();
		await expect(f).toHaveAttribute('aria-invalid', 'true');
		await expect(f).toBeFocused();
	});

	test('matrix mode classifies A and the trace–determinant dot moves it', async ({ page }) => {
		await open(page);
		await page.getByRole('radio', { name: 'Matrix' }).check();
		await expect(page.getByTestId('answer')).toContainText('Unstable spiral');
		const dot = page.getByTestId('tracedet-dot');
		await dot.focus();
		// τ from 2 to 0 keeps Δ = 4: a centre.
		for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowLeft');
		await expect(page.getByTestId('answer')).toContainText('Centre');
		for (let i = 0; i < 50; i++) await page.keyboard.press('ArrowDown');
		await expect(page.getByTestId('answer')).toContainText('Saddle');
		await page.getByTestId('entry-a').fill('1');
		await page.getByTestId('entry-a').press('Tab');
		await expect(page.getByTestId('entry-a')).toHaveValue('1');
	});

	test('the share link restores the system, view and trajectories', async ({ page }) => {
		await open(page);
		await page.getByLabel('Preset').selectOption('van-der-pol');
		await page.getByTestId('param-mu').fill('2');
		await expect(page).toHaveURL(/m=e/);
		const url = page.url();
		await page.goto('about:blank');
		await page.goto(url);
		await ready(page);
		await expect(page.getByTestId('param-mu')).toHaveValue('2');
		await expect(page.getByTestId('f')).toHaveValue('y');
		await expect(page.getByTestId('trajectory')).toHaveCount(1);
	});

	test('the Jacobian fold renders on opening and refuses a huge one', async ({ page }) => {
		await open(page);
		const fold = page.locator('summary', { hasText: 'Jacobian' });
		await fold.click();
		await expect(fold.locator('xpath=..').locator('.katex').first()).toBeVisible();
		const f = encodeURIComponent(Array.from({ length: 120 }, () => 'x').join('*'));
		await open(page, `?m=e&f=${f}&g=y`);
		await page.locator('summary', { hasText: 'Jacobian' }).click();
		await expect(page.getByTestId('jacobian-too-long')).toHaveText('Too long to show.');
	});
});
