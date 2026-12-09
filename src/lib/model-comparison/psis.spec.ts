import { describe, expect, it } from 'vitest';
import { Prng } from '#lib/prng.js';
import { gpdFit, logSumExp, psis } from './psis';

/** Draws from a generalized Pareto distribution with shape k, scale 1. */
function gpdDraws(k: number, n: number, seed: number): number[] {
	const prng = new Prng(seed);
	return Array.from({ length: n }, () => ((1 - prng.next()) ** -k - 1) / k);
}

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

describe('logSumExp', () => {
	it('matches the direct sum and survives large values', () => {
		expect(logSumExp([0, Math.log(3)])).toBeCloseTo(Math.log(4), 12);
		expect(logSumExp([1000, 1000])).toBeCloseTo(1000 + Math.log(2), 10);
		expect(logSumExp([-Infinity, -Infinity])).toBe(-Infinity);
	});
});

describe('gpdFit', () => {
	it.each([0.2, 0.5, 0.9])('recovers shape %s from GPD draws', (k) => {
		const ks = [1, 2, 3, 4, 5].map((s) => gpdFit(gpdDraws(k, 2000, s).sort((a, b) => a - b)).k);
		// The fit shrinks towards 0.5 as if from 10 extra points: negligible at n = 2000.
		expect(mean(ks)).toBeCloseTo(k, 1);
	});
});

describe('psis', () => {
	it('k̂ of Pareto ratios with tail index 1/k is k', () => {
		for (const k of [0.3, 0.8]) {
			const ks = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => {
				const prng = new Prng(seed);
				return psis(Array.from({ length: 4000 }, () => -k * Math.log(1 - prng.next()))).k;
			});
			// A 190-point tail, shrunk towards 0.5 as if from 10 more points.
			expect(Math.abs(mean(ks) - k)).toBeLessThan(0.1);
		}
	});

	it('normal target, narrow normal proposal: k = 3/4', () => {
		// Target N(0, 1), proposal N(0, 0.5²): w ∝ exp(1.5 x²), so P(w > t) ∝ t^(−4/3) and k = 3/4.
		const ks = [1, 2, 3, 4].map((seed) => {
			const prng = new Prng(seed);
			const lr = Array.from({ length: 4000 }, () => {
				const x = 0.5 * prng.normal();
				return -0.5 * x * x + (0.5 * x * x) / 0.25;
			});
			return psis(lr).k;
		});
		expect(mean(ks)).toBeGreaterThan(0.6);
		expect(mean(ks)).toBeLessThan(0.9);
	});

	it('a wider proposal gives bounded weights and a small k̂', () => {
		const prng = new Prng(3);
		const lr = Array.from({ length: 4000 }, () => {
			const x = 2 * prng.normal();
			return -0.5 * x * x + (0.5 * x * x) / 4;
		});
		expect(psis(lr).k).toBeLessThan(0.5);
	});

	it('never raises a weight above the largest raw ratio', () => {
		const prng = new Prng(5);
		const lr = Array.from({ length: 1000 }, () => -0.9 * Math.log(1 - prng.next()));
		const s = psis(lr);
		expect(Math.max(...s.logWeights)).toBeLessThanOrEqual(0);
	});
});
