import { describe, expect, it } from 'vitest';
import { Prng } from '#lib/prng.js';
import { betaDraw, betaPdf, gaps, kl, laiRobbins, mix, rewardTable, seededMeans } from './instance';

describe('mix', () => {
	it('is deterministic and separates streams', () => {
		expect(mix(1, 2, 3)).toBe(mix(1, 2, 3));
		expect(mix(1, 2, 3)).not.toBe(mix(1, 3, 2));
		expect(mix(1, 2)).not.toBe(mix(2, 2));
	});
});

describe('seededMeans', () => {
	it('draws 2-decimal means in [0.1, 0.9], the same for the same seed', () => {
		const m = seededMeans(42, 6);
		expect(m).toHaveLength(6);
		expect(seededMeans(42, 6)).toEqual(m);
		for (const x of m) {
			expect(x).toBeGreaterThanOrEqual(0.1);
			expect(x).toBeLessThanOrEqual(0.9);
			expect(Math.round(x * 100) / 100).toBe(x);
		}
		expect(seededMeans(43, 6)).not.toEqual(m);
	});
});

describe('rewardTable', () => {
	it('pays at each arm’s rate, and a longer table extends a shorter one', () => {
		const means = [0.2, 0.7];
		const long = rewardTable(5, 0, means, 20_000);
		const short = rewardTable(5, 0, means, 100);
		expect(Array.from(long[1].slice(0, 100))).toEqual(Array.from(short[1]));
		const rate = (row: Uint8Array) => row.reduce((a, b) => a + b, 0) / row.length;
		expect(rate(long[0])).toBeCloseTo(0.2, 1);
		expect(rate(long[1])).toBeCloseTo(0.7, 1);
		expect(rewardTable(5, 1, means, 100)[1]).not.toEqual(short[1]);
	});
});

describe('betaDraw', () => {
	it('matches the Beta mean a/(a+b) and variance ab/((a+b)²(a+b+1))', () => {
		const prng = new Prng(9);
		const [a, b] = [3, 7];
		const xs = Array.from({ length: 40_000 }, () => betaDraw(prng, a, b));
		const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
		const v = xs.reduce((s, x) => s + (x - mean) ** 2, 0) / xs.length;
		expect(mean).toBeCloseTo(0.3, 2);
		expect(v).toBeCloseTo((a * b) / ((a + b) ** 2 * (a + b + 1)), 3);
	});
	it('stays finite for huge parameters', () => {
		const x = betaDraw(new Prng(1), 5e5, 5e5);
		expect(x).toBeGreaterThan(0.49);
		expect(x).toBeLessThan(0.51);
	});
});

describe('kl and Lai–Robbins', () => {
	it('kl(0.4, 0.6) = 0.4 ln(2/3) + 0.6 ln(3/2)', () => {
		expect(kl(0.4, 0.6)).toBeCloseTo(0.2 * Math.log(1.5), 12);
		expect(kl(0.5, 0.5)).toBe(0);
	});
	it('sums Δ/kl over the worse arms', () => {
		expect(laiRobbins([0.6, 0.4])).toBeCloseTo(0.2 / (0.2 * Math.log(1.5)), 9);
		expect(laiRobbins([0.5, 0.5])).toBe(0);
		expect(gaps([0.3, 0.5]).gaps).toEqual([0.2, 0]);
	});
});

describe('betaPdf', () => {
	it('matches closed forms: Beta(1, 1) is 1, Beta(2, 3) is 12x(1-x)²', () => {
		expect(betaPdf(0.3, 1, 1)).toBeCloseTo(1, 12);
		expect(betaPdf(0.3, 2, 3)).toBeCloseTo(12 * 0.3 * 0.49, 10);
		expect(betaPdf(0, 2, 3)).toBe(0);
	});
	it('stays finite for counts in the thousands', () => {
		expect(betaPdf(0.5, 5001, 5001)).toBeCloseTo(Math.sqrt(10002 / (2 * Math.PI)) * 2, 0);
	});
});
