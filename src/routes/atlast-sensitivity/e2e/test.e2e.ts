import { expect, test, type Page } from '@playwright/test';

async function ready(page: Page) {
	await expect(page.locator('[data-ready]')).toBeVisible();
	await expect(page.getByRole('navigation', { name: 'Site' })).toHaveAttribute('data-hydrated');
}

async function open(page: Page, query = '') {
	await page.goto(`/atlast-sensitivity${query}`);
	await ready(page);
}

test.describe('atlast sensitivity', () => {
	test('loads with default setup and answer', async ({ page }) => {
		await open(page);
		await expect(page.getByTestId('frequency')).toHaveValue('406');
		await expect(page.getByTestId('bandwidth')).toHaveValue('100');
		await expect(page.getByTestId('weather')).toHaveValue('25');
		await expect(page.getByTestId('elevation')).toHaveValue('45');
		await expect(page.getByTestId('instrument')).toHaveValue('Default');
		await expect(page.getByTestId('target')).toHaveValue('3');
		await expect(page.getByTestId('answer')).toContainText('2.25 min on the source');
	});

	test('mode switch to Sensitivity reached shows noise at 1σ', async ({ page }) => {
		await open(page);
		await page.getByRole('radio', { name: 'Sensitivity reached' }).check();
		await expect(page.getByTestId('answer')).toContainText(/3\.4\d mJy at 1σ/);
	});

	test('show the noise in Brightness (K) switches the answer to kelvin', async ({ page }) => {
		await open(page);
		await page.getByRole('radio', { name: 'Sensitivity reached' }).check();
		await page.getByRole('radio', { name: 'Brightness (K)' }).check();
		await expect(page.getByTestId('answer')).toContainText(/\d (mK|µK) at 1σ/);
		await expect(page).toHaveURL(/in=K/);
	});

	test('window preset button sets frequency and bandwidth', async ({ page }) => {
		await open(page);
		await page.getByRole('button', { name: '654 GHz with 118 GHz of bandwidth' }).click();
		await expect(page.getByTestId('frequency')).toHaveValue('654');
		await expect(page.getByTestId('bandwidth')).toHaveValue('118');
		await expect(page.locator('select[aria-label="Bandwidth unit"]')).toHaveValue('GHz');
	});

	test('instrument select lists applicable instruments at 406 GHz 100 MHz', async ({ page }) => {
		await open(page);
		const select = page.getByTestId('instrument');
		await expect(select.locator('option')).toHaveCount(3);
		const labels = await select.locator('option').allTextContents();
		expect(labels).toEqual(['Generic receiver', 'ALMA', 'ALMA WSU']);
	});

	test('wider bandwidth narrows instrument list, ALMA absent but WSU remains', async ({ page }) => {
		await open(page);
		await page.getByTestId('bandwidth').fill('30');
		await page.locator('select[aria-label="Bandwidth unit"]').selectOption('GHz');
		const select = page.getByTestId('instrument');
		await expect(select.locator('option')).toHaveCount(2);
		await expect(select).toHaveValue('Default');
		const labels = await select.locator('option').allTextContents();
		expect(labels).toEqual(['Generic receiver', 'ALMA WSU']);
	});

	test('ALMA stays picked when the band outgrows it, with the reason', async ({ page }) => {
		await open(page);
		const select = page.getByTestId('instrument');
		await select.selectOption('Alma');
		await expect(page.getByText(/ALMA takes bandwidths/)).toHaveCount(0);

		await page.getByTestId('bandwidth').fill('10');
		await page.locator('select[aria-label="Bandwidth unit"]').selectOption('GHz');
		await expect(
			page.getByRole('status').filter({ hasText: 'ALMA takes bandwidths from' })
		).toBeVisible();
		await expect(select).toHaveValue('Alma');
		await expect(page.getByTestId('answer')).toContainText('ALMA takes bandwidths from');

		await page.getByTestId('bandwidth').fill('100');
		await page.locator('select[aria-label="Bandwidth unit"]').selectOption('MHz');
		await expect(select).toHaveValue('Alma');
		await expect(page.getByText(/ALMA takes bandwidths/)).toHaveCount(0);
		await expect(page.getByTestId('answer')).toContainText('on the source');
	});

	test('a band past the edge of ALMA band 3 names the coverage', async ({ page }) => {
		await open(page, '?inst=Alma&f=115&bw=4GHz');
		await expect(page.getByTestId('answer')).toContainText('ALMA covers 35–52, 67–116');
	});

	test('frequency below range shows validation message', async ({ page }) => {
		await open(page);
		await page.getByTestId('frequency').fill('20');
		await expect(page.getByTestId('answer')).toContainText('Pick a frequency from 30 to 950 GHz.');
	});

	test('band exceeding range shows validation message', async ({ page }) => {
		await open(page);
		await page.getByTestId('frequency').fill('945');
		await page.getByTestId('bandwidth').fill('20');
		await page.locator('select[aria-label="Bandwidth unit"]').selectOption('GHz');
		await expect(page.getByTestId('answer')).toContainText(/The band runs from/);
	});

	test('changing frequency updates the address bar', async ({ page }) => {
		await open(page);
		await page.getByTestId('frequency').fill('345');
		await expect.poll(() => page.url(), { timeout: 10_000 }).toContain('f=345');
	});

	test('share link restores inputs including mode and units', async ({ page }) => {
		await open(page, '?f=345&bw=2GHz&mode=sensitivity&t=1h');
		await expect(page.getByTestId('frequency')).toHaveValue('345');
		await expect(page.getByTestId('bandwidth')).toHaveValue('2');
		await expect(page.locator('select[aria-label="Bandwidth unit"]')).toHaveValue('GHz');
		await expect(page.getByRole('radio', { name: 'Sensitivity reached' })).toBeChecked();
		await expect(page.getByTestId('time')).toHaveValue('1');
		await expect(page.locator('select[aria-label="Time unit"]')).toHaveValue('h');
	});

	test('plot slider arrow keys change frequency', async ({ page }) => {
		await open(page);
		const slider = page.locator('svg[role="slider"]').first();
		await expect(slider).toBeVisible();
		await slider.focus();
		const initialFreq = await page.getByTestId('frequency').inputValue();
		await slider.press('ArrowRight');
		await expect(page.getByTestId('frequency')).toHaveValue(String(Number(initialFreq) + 1));
		await slider.press('Shift+ArrowRight');
		await expect(page.getByTestId('frequency')).toHaveValue(String(Number(initialFreq) + 11));
	});

	test('weather and elevation contours appear once the worker answers', async ({ page }) => {
		await open(page);
		const plot = page.getByRole('img', { name: /by weather and elevation/ });
		await expect(plot).toBeVisible({ timeout: 15_000 });
		await expect(plot.locator('path.line').first()).toBeVisible();
	});

	test('facts list shows Sky lets through and System temperature', async ({ page }) => {
		await open(page);
		await expect(page.getByTestId('facts')).toContainText('Sky lets through');
		await expect(page.getByTestId('facts')).toContainText('System temperature');
	});

	test('noise budget for generic receiver lists four components', async ({ page }) => {
		await open(page);
		await expect(page.getByTestId('noise-budget')).toContainText('Receiver');
		await expect(page.getByTestId('noise-budget')).toContainText('Atmosphere');
		await expect(page.getByTestId('noise-budget')).toContainText('Warm spillover');
		await expect(page.getByTestId('noise-budget')).toContainText('Cosmic background');
	});

	test('noise budget for MUSCAT shows Photon arrival', async ({ page }) => {
		await open(page);
		await page.getByTestId('frequency').fill('277.5');
		await page.getByTestId('bandwidth').fill('45');
		await page.locator('select[aria-label="Bandwidth unit"]').selectOption('GHz');
		await page.getByTestId('instrument').selectOption('Muscat');
		await expect(page.getByTestId('noise-budget')).toContainText('Photon arrival');
	});

	test('sentence structure switches between modes', async ({ page }) => {
		await open(page);
		await expect(page.getByTestId('sentence')).toContainText('To reach a noise of');
		await expect(page.getByTestId('sentence')).toContainText('you need');
		await page.getByRole('radio', { name: 'Sensitivity reached' }).check();
		await expect(page.getByTestId('sentence')).toContainText('After');
		await expect(page.getByTestId('sentence')).toContainText('on the source, the noise is');
	});

	test('reload keeps state', async ({ page }) => {
		await open(page);
		await page.getByTestId('frequency').fill('345');
		await page.getByTestId('frequency').press('Tab');
		await page.reload();
		await ready(page);
		await expect(page.getByTestId('frequency')).toHaveValue('345');
	});
	test('each ⓘ opens its help', async ({ page }) => {
		await open(page);
		for (const title of [
			'Atmospheric windows',
			'Polarisations',
			'Weather',
			'Elevation',
			'Instrument',
			'Result',
			'Noise sources',
			'Across frequencies',
			'Weather and elevation',
			'Time and noise'
		]) {
			const button = page.getByRole('button', { name: `About ${title}`, exact: true });
			await button.click();
			const dialog = page.getByRole('dialog', { name: title, exact: true });
			await expect(dialog).toBeVisible();
			await page.keyboard.press('Escape');
			await expect(dialog).toHaveCount(0);
		}
	});

	test('the Result ⓘ links to How it works', async ({ page }) => {
		await open(page);
		await page.getByRole('button', { name: 'About Result', exact: true }).click();
		await page.getByRole('link', { name: 'More in How it works' }).click();
		await expect(page.getByTestId('how')).toHaveAttribute('open', '');
	});
});
