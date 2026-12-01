import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { atmosphereAt, formatPwv, gunzip, pwvAt } from './atmosphere.js';
import { testAtmosphere } from './test-atmosphere.js';

// Rows of upstream's am_ACT_tau_annual.txt and am_ACT_T_annual.txt (percentiles 5, 25, 50, 75, 95).
const ROWS = {
	30: {
		tau: [8.900896e-3, 8.995259e-3, 9.362324e-3, 1.06253e-2, 1.507677e-2],
		tRj: [2.108448, 2.16204, 2.27805, 2.627231, 3.814726]
	},
	430: {
		tau: [0.2759434, 0.3700515, 0.5485295, 1.053587, 2.677591],
		tRj: [55.85888, 73.96107, 103.8145, 164.6352, 241.4131]
	},
	1000: {
		tau: [2.793067, 6.253044, 12.44553, 29.35604, 81.31059],
		tRj: [221.5137, 242.6204, 246.7646, 249.1045, 251.5251]
	}
} as const;

describe('atmosphere table', () => {
	const atm = testAtmosphere();

	it('spans 30 to 1000 GHz every 10 MHz at five percentiles', () => {
		expect(atm.n).toBe(97001);
		expect(atm.f0).toBe(30);
		expect(atm.df).toBeCloseTo(0.01, 12);
		expect(atm.percentiles).toEqual([5, 25, 50, 75, 95]);
	});

	it('decodes upstream rows within 2e-4, with T_atm = T_rj / (1 − e^−τ)', () => {
		for (const [f, row] of Object.entries(ROWS)) {
			const i = Math.round((Number(f) - 30) / 0.01);
			row.tau.forEach((tau, j) => {
				expect(Math.abs(atm.tau[j][i] / tau - 1)).toBeLessThan(2e-4);
				const tAtm = row.tRj[j] / -Math.expm1(-tau);
				expect(Math.abs(atm.tAtm[j][i] / tAtm - 1)).toBeLessThan(4e-4);
			});
		}
	});

	it('interpolates linearly in frequency and percentile', () => {
		const i = Math.round((430 - 30) / 0.01);
		const mid = atmosphereAt(atm, 430.005, 15);
		const corners = [atm.tau[0][i], atm.tau[0][i + 1], atm.tau[1][i], atm.tau[1][i + 1]];
		expect(mid.tauZ).toBeCloseTo(corners.reduce((a, b) => a + b) / 4, 12);
		expect(atmosphereAt(atm, 430, 25).tauZ).toBeCloseTo(atm.tau[1][i], 12);
	});

	it('clamps outside the grid', () => {
		expect(atmosphereAt(atm, 10, 1)).toEqual(atmosphereAt(atm, 30, 5));
		expect(atmosphereAt(atm, 2000, 99)).toEqual(atmosphereAt(atm, 1000, 95));
	});

	it('gunzips in the browser path too', async () => {
		const raw = new Uint8Array(
			readFileSync(new URL('../data/atlast-atmosphere.bin', import.meta.url))
		);
		const bytes = await gunzip(raw);
		expect(String.fromCharCode(...bytes.subarray(0, 4))).toBe('ATM1');
		expect(await gunzip(bytes)).toBe(bytes);
	});
});

describe('pwvAt', () => {
	it('matches the profiles and interpolates between them', () => {
		expect(pwvAt(5)).toBeCloseTo(0.16, 10);
		expect(pwvAt(95)).toBeCloseTo(5.21, 10);
		expect(pwvAt(15)).toBeCloseTo(Math.sqrt(0.16 * 0.38), 10);
		expect(pwvAt(0)).toBeCloseTo(0.16, 10);
	});

	it('formats tabulated values exactly and interpolated ones as approximate', () => {
		expect(formatPwv(25)).toBe('0.38 mm');
		expect(formatPwv(15)).toBe('≈0.25 mm');
	});
});
