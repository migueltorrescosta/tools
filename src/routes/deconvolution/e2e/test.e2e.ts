import { expect, test, type Page } from '@playwright/test';

const PREFIX = 'deconvolution:';

/**
 * Waits until both the page container and the layout's top bar set data-hydrated:
 * a select changed before the layout hydrates can lose its change.
 */
async function ready(page: Page) {
	await expect(page.getByRole('main').locator('[data-hydrated]')).toBeVisible();
	await expect(page.getByRole('navigation', { name: 'Site' })).toHaveAttribute('data-hydrated');
}

async function open(page: Page, hash = '') {
	await page.goto(`/deconvolution${hash}`);
	await ready(page);
}

async function run(page: Page) {
	await page.getByTestId('run').click();
	await expect(page.getByTestId('run-status')).toBeVisible({ timeout: 60_000 });
}

/** Opens one of the page's closed lines (methods, noise assumption, seed, fit tables). */
async function unfold(page: Page, id: string) {
	const fold = page.getByTestId(id);
	if ((await fold.getAttribute('open')) === null) await fold.locator('summary').first().click();
	await expect(fold).toHaveAttribute('open');
}

/** Fitted value of a parameter in the parametric fit table, by its row text. */
async function fitted(page: Page, of: string, param: string): Promise<number> {
	await unfold(page, 'fit-tables');
	const row = page
		.getByRole('table', { name: 'Parametric fit' })
		.getByRole('row')
		.filter({ has: page.getByRole('cell', { name: of, exact: true }) })
		.filter({ has: page.getByRole('cell', { name: param, exact: true }) });
	return Number((await row.getByRole('cell').nth(2).innerText()).replace(/,/g, ''));
}

test.beforeEach(async ({ page }) => {
	await page.addInitScript((prefix) => {
		if (sessionStorage.getItem('e2e-cleared')) return;
		for (const k of Object.keys(localStorage)) if (k.startsWith(prefix)) localStorage.removeItem(k);
		sessionStorage.setItem('e2e-cleared', '1');
	}, PREFIX);
});

/** Each named ⓘ opens a popover titled by its topic, and Escape closes it. */
async function checkInfos(page: Page, titles: string[]) {
	for (const title of titles) {
		const button = page.getByRole('button', { name: `About ${title}`, exact: true });
		await button.click();
		const pop = page.getByRole('dialog', { name: title, exact: true });
		await expect(pop).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(pop).toHaveCount(0);
		await expect(button).toBeFocused();
	}
}

test('each ⓘ opens its help', async ({ page }) => {
	test.setTimeout(90_000);
	await open(page);
	await unfold(page, 'noise-fold');
	await unfold(page, 'methods-fold');
	await page.getByTestId('method-gmodel').check();
	await checkInfos(page, [
		'Model',
		'Noise Y',
		'Noise assumption',
		'Parametric MLE',
		'NPMLE',
		'g-modeling',
		'Kernel deconvolution',
		'Fitting the noise'
	]);
	await run(page);
	await checkInfos(page, [
		'Bayesian fit',
		'NPMLE posterior',
		'Compare signal families',
		'Bootstrap bands'
	]);
	await page.getByTestId('noise-regime').selectOption('symmetric');
	await checkInfos(page, ['Phase']);
	await page.getByTestId('noise-regime').selectOption('replicates');
	await checkInfos(page, ['Kotlarski']);
});

test('shows the signal, the noise and what we observe', async ({ page }) => {
	await open(page);
	const chart = page.getByTestId('model-chart');
	await expect(chart.getByTestId('curve-x')).toBeVisible();
	await expect(chart.getByTestId('curve-y')).toBeVisible();
	await expect(chart.getByTestId('curve-z')).toBeVisible();
	expect(await chart.locator('rect.bar:not([height="0"])').count()).toBeGreaterThan(10);
});

test('a discrete signal is drawn as point masses', async ({ page }) => {
	await open(page);
	await page.getByTestId('preset').selectOption('counts');
	await expect(page.getByTestId('model-chart').getByTestId('stems-x')).toBeVisible();
});

test('invalid parameters show an inline error and hide the chart', async ({ page }) => {
	await open(page);
	await page.getByTestId('y-family').selectOption('normal');
	await page.getByTestId('y-sigma').fill('-1');
	await expect(page.getByText('σ must be positive.')).toBeVisible();
	await expect(page.getByTestId('model-chart')).toHaveCount(0);
	await expect(page.getByTestId('run')).toBeDisabled();
});

test('the noise hides its location parameter', async ({ page }) => {
	await open(page);
	await page.getByTestId('y-family').selectOption('normal');
	await expect(page.getByTestId('y-sigma')).toBeVisible();
	await expect(page.getByTestId('y-mu')).toHaveCount(0);
});

test('the parametric fit recovers a simulated model', async ({ page }) => {
	await open(page);
	await unfold(page, 'methods-fold');
	await page.getByTestId('method-npmle').uncheck();
	await run(page);
	// The answer comes first, in one sentence; the tables wait behind their closed line.
	await expect(page.getByTestId('answer')).toContainText(
		/Signal X looks like Gamma \(k ≈ [\d.]+, θ ≈ [\d.]+\)\s*Noise Y looks like\s+Laplace \(b ≈ [\d.]+\)\./
	);
	await expect(page.getByTestId('fit-tables')).not.toHaveAttribute('open');
	expect(Math.abs((await fitted(page, 'X', 'k')) - 3)).toBeLessThan(0.8);
	expect(Math.abs((await fitted(page, 'Y', 'b')) - 0.5)).toBeLessThan(0.25);
	await expect(page.getByTestId('estimate-chart').getByTestId('curve-mle')).toBeVisible();
	await expect(page.getByTestId('identifiability')).toHaveCount(0);
});

test('normal signal plus normal noise is flagged as not identifiable', async ({ page }) => {
	await open(page);
	await page.getByTestId('x-family').selectOption('normal');
	await page.getByTestId('y-family').selectOption('normal');
	await unfold(page, 'methods-fold');
	await page.getByTestId('method-npmle').uncheck();
	await run(page);
	await expect(page.getByTestId('identifiability')).toContainText('σ of X and σ of Y');
});

test('the methods line names the picked methods and opens onto them', async ({ page }) => {
	await open(page);
	const fold = page.getByTestId('methods-fold');
	await expect(fold.locator('summary')).toHaveText('Methods · Parametric MLE and NPMLE (grid)');
	await expect(page.getByTestId('method-gmodel')).toBeHidden();
	await unfold(page, 'methods-fold');
	await page.getByTestId('method-gmodel').check();
	await expect(fold.locator('summary')).toContainText(
		'Parametric MLE, NPMLE (grid) and g-modeling'
	);
});

test('methods that need another noise are hidden', async ({ page }) => {
	await open(page);
	await unfold(page, 'methods-fold');
	await page.getByTestId('y-family').selectOption('normal');
	await expect(page.getByTestId('method-gmm')).toBeVisible();
	await page.getByTestId('y-family').selectOption('laplace');
	await expect(page.getByTestId('method-gmm')).toHaveCount(0);
	await page.getByTestId('y-family').selectOption('uniform');
	await expect(page.getByTestId('method-kernel')).toHaveCount(0);
	await page.getByTestId('y-family').selectOption('poisson');
	await expect(page.getByTestId('method-npmle')).toHaveCount(0);
	await expect(page.getByTestId('method-mle')).toBeVisible();
});

test('every method runs on two peaks in white noise and reports distances to the truth', async ({
	page
}) => {
	test.setTimeout(120_000);
	await open(page);
	// Two normal peaks in normal noise: identifiable only with the noise as entered,
	// which the preset sets.
	await page.getByTestId('preset').selectOption('two-peaks');
	await unfold(page, 'methods-fold');
	await expect(page.getByTestId('fit-noise')).not.toBeChecked();
	for (const m of ['gmodel', 'kernel', 'gmm']) await page.getByTestId(`method-${m}`).check();
	await run(page);
	await expect(page.getByTestId('answer')).toContainText('Signal X looks like a mix of');
	await unfold(page, 'fit-tables');
	const table = page.getByRole('table', { name: 'Fits' });
	for (const name of [
		'Parametric MLE',
		'NPMLE (grid)',
		'g-modeling',
		'Kernel deconvolution',
		'Gaussian mixture'
	])
		await expect(table.getByRole('cell', { name, exact: true })).toBeVisible();
	const chart = page.getByTestId('estimate-chart');
	await expect(chart.getByTestId('stems-npmle')).toBeVisible();
	await expect(chart.getByTestId('curve-truth')).toBeVisible();
	const w1 = await table.getByRole('row').nth(1).getByRole('cell').nth(5).innerText();
	expect(Number(w1)).toBeLessThan(0.5);
});

test('pasted data is parsed, bad lines reported, and estimated', async ({ page }) => {
	await open(page);
	await page.getByRole('radio', { name: 'Your data' }).check();
	const values = Array.from({ length: 200 }, (_, i) => ((i * 7919) % 200) / 40 - 2.5);
	await page.getByTestId('paste').fill(['z', ...values.map(String), 'oops'].join('\n'));
	await expect(page.getByTestId('upload-status')).toContainText('200 numbers, header skipped');
	await expect(page.getByText('Skipped 1 line')).toBeVisible();
	await run(page);
	await expect(page.getByTestId('fit-tables').locator('summary')).not.toContainText('truth');
	await unfold(page, 'fit-tables');
	await expect(page.getByRole('table', { name: 'Fits' })).toBeVisible();
	await expect(page.getByText('W₁ and L₁ need the true signal')).toBeVisible();
});

test('bootstrap can be stopped, and shades a band when it finishes', async ({ page }) => {
	test.setTimeout(120_000);
	await open(page);
	await page.getByTestId('preset').selectOption('two-peaks');
	await unfold(page, 'methods-fold');
	await page.getByTestId('method-mle').uncheck();
	await page.getByTestId('method-npmle').uncheck();
	await page.getByTestId('method-gmodel').check();
	await run(page);
	const results = page.getByTestId('results');
	await page.getByLabel('Resamples B').fill('2000');
	await page.getByTestId('bootstrap').click();
	await results.getByRole('button', { name: 'Stop' }).click();
	await expect(page.getByText('Bootstrap stopped.')).toBeVisible();
	await expect(page.getByTestId('estimate-chart').locator('path.band')).toHaveCount(0);
	await page.getByLabel('Resamples B').fill('20');
	await page.getByTestId('bootstrap').click();
	await expect(page.getByTestId('estimate-chart').locator('path.band')).toBeVisible({
		timeout: 60_000
	});
});

test('the Bayesian fit can be stopped, and adds credible intervals next to the MLE', async ({
	page
}) => {
	test.setTimeout(120_000);
	await open(page);
	await unfold(page, 'methods-fold');
	await page.getByTestId('method-npmle').uncheck();
	await run(page);
	const results = page.getByTestId('results');
	await page.getByTestId('bayes-draws').fill('20000');
	await page.getByTestId('bayes').click();
	await results.getByRole('button', { name: 'Stop' }).first().click();
	await expect(page.getByText('Bayesian fit stopped.')).toBeVisible();
	await page.getByTestId('bayes-draws').fill('200');
	await page.getByTestId('bayes').click();
	// The fit tables open themselves to show the credible intervals.
	const table = page.getByRole('table', { name: 'Parametric fit' });
	await expect(table.getByRole('columnheader', { name: 'Posterior median' })).toBeVisible({
		timeout: 60_000
	});
	const row = table
		.getByRole('row')
		.filter({ has: page.getByRole('cell', { name: 'k', exact: true }) });
	const median = Number(await row.getByRole('cell').nth(4).innerText());
	expect(Math.abs(median - 3)).toBeLessThan(1);
});

test('mixtures get no Bayesian fit', async ({ page }) => {
	await open(page);
	await page.getByTestId('preset').selectOption('two-peaks');
	await unfold(page, 'methods-fold');
	await page.getByTestId('method-npmle').uncheck();
	await run(page);
	await expect(page.getByTestId('bayes-blocked')).toContainText('Not offered for mixtures');
	await expect(page.getByTestId('bayes')).toHaveCount(0);
});

test('the NPMLE posterior draws its mean and a credible band', async ({ page }) => {
	test.setTimeout(120_000);
	await open(page);
	await unfold(page, 'methods-fold');
	await page.getByTestId('method-mle').uncheck();
	await run(page);
	await page.getByTestId('npmle-posterior').click();
	const chart = page.getByTestId('estimate-chart');
	await expect(chart.getByTestId('curve-npmle-post')).toBeVisible({ timeout: 60_000 });
	await expect(chart.locator('path.band')).toBeVisible();
});

test('the page is two boxes: setup with Run, then results ending in How it works and the references', async ({
	page
}) => {
	await open(page);
	const boxes = page.getByRole('main').locator('.ui-panel');
	await expect(boxes).toHaveCount(2);
	const [setup, results] = [boxes.nth(0), boxes.nth(1)];
	await expect(setup.getByRole('heading', { name: 'Estimate' })).toBeVisible();
	await expect(setup.getByTestId('noise-fold')).toBeVisible();
	await expect(setup.getByTestId('methods-fold')).toBeVisible();
	await expect(setup.getByTestId('run')).toBeVisible();
	await expect(results.getByText('Press Run to estimate the signal from the data.')).toBeVisible();
	await expect(results.getByTestId('how')).toBeVisible();
	await expect(results.getByRole('heading', { name: 'References' })).toBeVisible();
	await run(page);
	await expect(boxes).toHaveCount(2);
	await expect(results.getByTestId('results')).toBeVisible();
	await page.getByRole('button', { name: 'Switch to a 2D model' }).click();
	await expect(page.getByTestId('map-z')).toBeVisible();
	await expect(boxes).toHaveCount(2);
	await expect(boxes.nth(0).getByTestId('run')).toBeVisible();
	await expect(boxes.nth(1).getByTestId('how')).toBeVisible();
});

test('Run turns into Stop while fitting', async ({ page }) => {
	test.setTimeout(120_000);
	await open(page);
	await page.getByTestId('n').fill('100000');
	await unfold(page, 'methods-fold');
	await page.getByTestId('method-gmodel').check();
	await page.getByTestId('run').click();
	await expect(page.getByTestId('stop')).toBeVisible();
	await expect(page.getByTestId('run')).toHaveCount(0);
	await page.getByTestId('stop').click();
	await expect(page.getByText('Stopped.')).toBeVisible();
	await expect(page.getByTestId('run')).toBeVisible();
	await expect(page.getByTestId('stop')).toHaveCount(0);
});

test('settings survive a reload and travel in the share link', async ({ page }) => {
	await open(page);
	await page.getByTestId('n').fill('500');
	await expect(page.getByTestId('seed')).toBeHidden();
	await unfold(page, 'sample-fold');
	await page.getByTestId('seed').fill('42');
	await page.reload();
	await ready(page);
	await expect(page.getByTestId('n')).toHaveValue('500');
	await unfold(page, 'sample-fold');
	await expect(page.getByTestId('seed')).toHaveValue('42');
	await expect(page.getByTestId('export')).toBeVisible();
});

test('a damaged share link falls back to the defaults with a warning', async ({ page }) => {
	await open(page, '#s=not-a-real-link');
	await expect(page.getByText('This link is damaged')).toBeVisible();
	await expect(page.getByTestId('model-chart')).toBeVisible();
});

test.describe('2D', () => {
	async function open2d(page: Page) {
		await open(page);
		await page.getByRole('button', { name: 'Switch to a 2D model' }).click();
		await expect(page.getByTestId('map-z')).toBeVisible();
	}

	test('each 2D ⓘ opens its help', async ({ page }) => {
		await open2d(page);
		await unfold(page, 'noise-fold');
		await unfold(page, 'methods-fold');
		await checkInfos(page, [
			'Model',
			'Noise Y',
			'Noise assumption',
			'Parametric MLE',
			'NPMLE',
			'Gaussian mixture',
			'Fitting the noise'
		]);
	});

	test('the Model title switches between 1D and 2D', async ({ page }) => {
		await open2d(page);
		await expect(page.getByTestId('model-chart')).toHaveCount(0);
		await page.getByRole('button', { name: 'Switch to a 1D model' }).click();
		await expect(page.getByTestId('model-chart')).toBeVisible();
		await expect(page.getByTestId('map-z')).toHaveCount(0);
	});

	test('shows heatmaps of X, Y and Z and the marginals', async ({ page }) => {
		await open2d(page);
		for (const id of ['map-x', 'map-y', 'map-z'])
			await expect(page.getByTestId(id).locator('rect.cell').first()).toBeVisible();
		await expect(page.getByTestId('map-z').locator('circle.dot').first()).toBeVisible();
		await expect(page.getByTestId('model-marginal-x').getByTestId('curve-x')).toBeVisible();
		await expect(page.getByTestId('model-marginal-y').getByTestId('curve-z')).toBeVisible();
	});

	test('the default 2D preset holds the noise fixed and the fit recovers the peaks', async ({
		page
	}) => {
		test.setTimeout(120_000);
		await open2d(page);
		await unfold(page, 'methods-fold');
		await expect(page.getByTestId('fit-noise2')).not.toBeChecked();
		await page.getByTestId('method2-gmm').check();
		await run(page);
		for (const id of ['map-truth', 'map-mle', 'map-npmle', 'map-gmm'])
			await expect(page.getByTestId(id)).toBeVisible();
		await expect(page.getByTestId('answer')).toContainText('Signal X looks like');
		await unfold(page, 'fit-tables');
		const table = page.getByRole('table', { name: 'Fits' });
		const w1 = await table
			.getByRole('row')
			.filter({ hasText: 'Gaussian mixture' })
			.getByRole('cell')
			.nth(5)
			.innerText();
		expect(Number(w1)).toBeLessThan(0.15);
		await expect(page.getByTestId('identifiability')).toHaveCount(0);
	});

	test('Gaussian noise is needed for the mixture; the noise must be continuous', async ({
		page
	}) => {
		await open2d(page);
		await unfold(page, 'methods-fold');
		await expect(page.getByTestId('method2-gmm')).toBeVisible();
		await page.getByTestId('y2-family').selectOption('product');
		await expect(page.getByTestId('method2-gmm')).toHaveCount(0);
		// Discrete families aren't offered for a 2D noise's axes.
		await expect(page.getByTestId('y2-x-family').locator('option[value="poisson"]')).toHaveCount(0);
	});

	test('two pasted columns switch to 2D and run', async ({ page }) => {
		test.setTimeout(120_000);
		await open(page);
		await page.getByRole('radio', { name: 'Your data' }).check();
		const lines = Array.from({ length: 300 }, (_, i) => `${Math.sin(i) * 2},${Math.cos(i * 1.3)}`);
		await page.getByTestId('paste').fill(['x,y', ...lines].join('\n'));
		await expect(page.getByTestId('upload-status')).toContainText('300 points (2 columns)');
		await expect(page.getByRole('button', { name: 'Switch to a 1D model' })).toBeVisible();
		await unfold(page, 'methods-fold');
		await page.getByTestId('method2-mle').uncheck();
		await run(page);
		await expect(page.getByTestId('map-npmle')).toBeVisible();
		await expect(page.getByTestId('answer')).toContainText(
			/Signal X has its mean at \(-?[\d.]+, -?[\d.]+\)\s*Estimated by NPMLE \(64 × 64 grid\)\./
		);
		await unfold(page, 'fit-tables');
		await expect(page.getByText('Sliced W₁ and L₁ need the true signal')).toBeVisible();
	});

	test('the 2D model survives a reload', async ({ page }) => {
		await open2d(page);
		await page.getByTestId('x2-family').selectOption('gauss2');
		await page.getByTestId('x2-rho').fill('0.7');
		await page.reload();
		await ready(page);
		await expect(page.getByRole('button', { name: 'Switch to a 1D model' })).toBeVisible();
		await expect(page.getByTestId('x2-rho')).toHaveValue('0.7');
	});

	test('bootstrap shades bands on the 2D marginals', async ({ page }) => {
		test.setTimeout(180_000);
		await open2d(page);
		await unfold(page, 'methods-fold');
		await page.getByTestId('method2-mle').uncheck();
		await page.getByTestId('method2-npmle').uncheck();
		await page.getByTestId('method2-gmm').check();
		await run(page);
		await page.getByLabel('Resamples B').fill('10');
		await page.getByTestId('bootstrap2').click();
		await expect(page.getByTestId('estimate-marginal-x').locator('path.band')).toBeVisible({
			timeout: 120_000
		});
	});

	test('the 2D Bayesian fit adds credible intervals', async ({ page }) => {
		test.setTimeout(120_000);
		await open2d(page);
		await page.getByTestId('x2-family').selectOption('gauss2');
		await unfold(page, 'methods-fold');
		await page.getByTestId('method2-npmle').uncheck();
		await run(page);
		await page.getByTestId('bayes2-draws').fill('200');
		await page.getByTestId('bayes2').click();
		await expect(
			page
				.getByRole('table', { name: 'Parametric fit' })
				.getByRole('columnheader', { name: 'Posterior median' })
		).toBeVisible({
			timeout: 90_000
		});
	});

	test('the 2D NPMLE posterior shades credible bands', async ({ page }) => {
		test.setTimeout(120_000);
		await open2d(page);
		await unfold(page, 'methods-fold');
		await page.getByTestId('method2-mle').uncheck();
		await page.getByTestId('method2-npmle').check();
		await run(page);
		await page.getByTestId('npmle2-posterior').click();
		await expect(page.getByTestId('estimate-marginal-x').locator('path.band')).toBeVisible({
			timeout: 90_000
		});
		await expect(page.getByTestId('curve-npmle-post').first()).toBeVisible();
	});
});

test.describe('Noise regimes', () => {
	test('the noise assumption sits under Estimate and says what it is', async ({ page }) => {
		await open(page);
		const summary = page.getByTestId('noise-fold').locator('summary');
		await expect(summary).toHaveText('Noise assumption · known family, as in the model above');
		await expect(page.getByTestId('noise-regime')).toBeHidden();
		await unfold(page, 'noise-fold');
		await page.getByTestId('noise-regime').selectOption('replicates');
		await expect(summary).toHaveText('Noise assumption · repeated measurements');
	});

	test('per-point errors run the NPMLE and the Gaussian mixture', async ({ page }) => {
		test.setTimeout(120_000);
		await open(page);
		await unfold(page, 'noise-fold');
		await page.getByTestId('noise-regime').selectOption('perPoint');
		await unfold(page, 'methods-fold');
		await page.getByTestId('method-gmm').check();
		await run(page);
		await unfold(page, 'fit-tables');
		const table = page.getByRole('table', { name: 'Fits' });
		await expect(table.getByRole('cell', { name: 'NPMLE (grid)', exact: true })).toBeVisible();
		await expect(table.getByRole('cell', { name: 'Gaussian mixture', exact: true })).toBeVisible();
	});

	test('symmetric unknown noise runs the phase estimator', async ({ page }) => {
		test.setTimeout(120_000);
		await open(page);
		await unfold(page, 'noise-fold');
		await page.getByTestId('noise-regime').selectOption('symmetric');
		await run(page);
		// Without a parametric fit, the answer reads the estimate's mean and spread.
		await expect(page.getByTestId('answer')).toContainText(
			/Signal X has mean ≈ [\d.]+\s*By Phase \(symmetric noise\), with standard deviation ≈ [\d.]+\./
		);
		await unfold(page, 'fit-tables');
		const table = page.getByRole('table', { name: 'Fits' });
		await expect(
			table.getByRole('cell', { name: 'Phase (symmetric noise)', exact: true })
		).toBeVisible();
		// The entered noise played no part, and comparing families needs a known one.
		await expect(page.getByTestId('estimate-chart').getByTestId('curve-noise')).toHaveCount(0);
		await expect(page.getByTestId('compare')).toHaveCount(0);
	});

	test('repeated measurements recover the signal and the noise', async ({ page }) => {
		test.setTimeout(120_000);
		await open(page);
		await unfold(page, 'noise-fold');
		await page.getByTestId('noise-regime').selectOption('replicates');
		await page.getByTestId('replicates').fill('3');
		await run(page);
		await unfold(page, 'fit-tables');
		const chart = page.getByTestId('estimate-chart');
		await expect(chart.getByTestId('curve-kotlarski')).toBeVisible();
		await expect(chart.getByTestId('curve-kotlarski-noise')).toBeVisible();
		await expect(chart.getByTestId('curve-noise-truth')).toBeVisible();
		// The default preset borrows the noise from the parametric fit, which only known noise has.
		await expect(page.getByRole('table', { name: 'Parametric fit' })).toHaveCount(0);
	});

	test('per-point errors need two columns when uploaded', async ({ page }) => {
		await open(page);
		await unfold(page, 'noise-fold');
		await page.getByTestId('noise-regime').selectOption('perPoint');
		await page.getByRole('radio', { name: 'Your data' }).check();
		const lines = Array.from({ length: 20 }, (_, i) => `${i},${i * 0.1},${i * 0.2}`);
		await page.getByTestId('paste').fill(lines.join('\n'));
		await expect(page.getByText('Per-point errors need two columns')).toBeVisible();
	});

	test('2D per-point errors run the NPMLE and the mixture', async ({ page }) => {
		test.setTimeout(120_000);
		await open(page);
		await page.getByRole('button', { name: 'Switch to a 2D model' }).click();
		await unfold(page, 'noise-fold');
		await page.getByTestId('noise2-regime').selectOption('perPoint');
		await unfold(page, 'methods-fold');
		await expect(page.getByTestId('method2-mle')).toHaveCount(0);
		await page.getByTestId('method2-gmm').check();
		await run(page);
		await unfold(page, 'fit-tables');
		const table = page.getByRole('table', { name: 'Fits' });
		await expect(table.getByRole('cell', { name: 'NPMLE (64 × 64 grid)' })).toBeVisible();
		await expect(table.getByRole('cell', { name: 'Gaussian mixture', exact: true })).toBeVisible();
	});
});
