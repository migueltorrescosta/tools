import { describe, expect, it } from 'vitest';
import {
	autoPopulation,
	counts,
	fromNines,
	lrNegative,
	lrPositive,
	nines,
	npv,
	odds,
	ppv,
	shares,
	specificityFor
} from './bayes';
import { PRESETS } from './presets';

const t = (prevalence: number, sensitivity: number, specificity: number) => ({
	prevalence,
	sensitivity,
	specificity
});

describe('predictive values', () => {
	it('gives 9.02 % for a 99 %/99 % test at 1 in 1,000 (99 true vs 999 false per 100,000)', () => {
		// 0.001·0.99 / (0.001·0.99 + 0.999·0.01) = 0.00099 / 0.01098
		expect(ppv(t(0.001, 0.99, 0.99))).toBeCloseTo(0.00099 / 0.01098, 12);
		expect(ppv(t(0.001, 0.99, 0.99))).toBeCloseTo(0.0902, 4);
	});

	it('reproduces the published PPV1 of 4.4 % for US screening mammography (Lehman 2017)', () => {
		const mammo = PRESETS.find((p) => p.id === 'mammo')!;
		const value = ppv(t(mammo.prevalence!, mammo.sensitivity, mammo.specificity));
		expect(Number((value * 100).toFixed(1))).toBe(4.4);
	});

	it('gives the Casscells answer of about 2 % (1 / 50.95)', () => {
		expect(ppv(t(0.001, 1, 0.95))).toBeCloseTo(0.001 / (0.001 + 0.999 * 0.05), 12);
		expect(ppv(t(0.001, 1, 0.95))).toBeCloseTo(0.0196, 4);
	});

	it('gives the Gigerenzer & Hoffrage answer of 7.8 % (8 of 103)', () => {
		expect(ppv(t(0.01, 0.8, 0.904))).toBeCloseTo(0.008 / (0.008 + 0.99 * 0.096), 12);
		expect(ppv(t(0.01, 0.8, 0.904))).toBeCloseTo(0.0776, 4);
	});

	it('is exactly 50 % when sensitivity = specificity = 1 − prevalence', () => {
		for (const p of [0.1, 0.3, 0.5, 0.9, 1e-6]) expect(ppv(t(p, 1 - p, 1 - p))).toBeCloseTo(0.5, 9);
	});

	it('gives the NPV from the negatives', () => {
		// 0.99·0.99 / (0.99·0.99 + 0.01·0.01)
		expect(npv(t(0.01, 0.99, 0.99))).toBeCloseTo(0.9801 / 0.9802, 12);
	});

	it('handles edge cases without dividing by zero', () => {
		expect(ppv(t(0, 0.9, 0.9))).toBe(0);
		expect(ppv(t(1, 0.9, 0.9))).toBe(1);
		expect(ppv(t(0.01, 0.9, 1))).toBe(1);
		expect(ppv(t(0, 0.9, 1))).toBeNaN();
		expect(npv(t(1, 1, 0.9))).toBeNaN();
	});

	it('shares add up to 1', () => {
		const s = shares(t(0.03, 0.7, 0.85));
		expect(s.tp + s.fp + s.fn + s.tn).toBeCloseTo(1, 12);
	});
});

describe('likelihood ratios', () => {
	it('LR+ = sens / (1 − spec), LR− = (1 − sens) / spec', () => {
		expect(lrPositive(t(0.1, 0.9, 0.8))).toBeCloseTo(4.5, 12);
		expect(lrNegative(t(0.1, 0.9, 0.8))).toBeCloseTo(0.125, 12);
		expect(lrPositive(t(0.1, 0.9, 1))).toBe(Infinity);
	});

	it('post-test odds = pre-test odds × LR+ give the PPV', () => {
		const x = t(0.02, 0.85, 0.93);
		const post = odds(x.prevalence) * lrPositive(x);
		expect(post / (1 + post)).toBeCloseTo(ppv(x), 12);
	});
});

describe('counts', () => {
	it('rounds to whole people that add up to the population', () => {
		const c = counts(t(0.0059, 0.869, 0.889), 1000);
		expect(c.tp + c.fp + c.fn + c.tn).toBe(1000);
		// 5.127 TP, 0.773 FN, 110.35 FP, 883.75 TN
		expect(c).toEqual({ n: 1000, tp: 5, fn: 1, fp: 110, tn: 884 });
	});

	it('picks the smallest population with at least 5 people with the condition', () => {
		expect(autoPopulation(0.0059)).toBe(1000);
		expect(autoPopulation(0.001)).toBe(10_000);
		expect(autoPopulation(1e-6)).toBe(1_000_000);
	});
});

describe('specificity for a target PPV', () => {
	it('solves PPV(p, se, sp) = target', () => {
		const sp = specificityFor(0.5, 1e-6, 0.5);
		// 1 − spec = 1e-6 · 0.5 / (1 − 1e-6): about 5e-7, the notebook's break-even
		expect(1 - sp).toBeCloseTo(5e-7 / (1 - 1e-6), 15);
		expect(ppv(t(1e-6, 0.5, sp))).toBeCloseTo(0.5, 9);
	});

	it('nines round-trip', () => {
		expect(nines(0.999)).toBeCloseTo(3, 9);
		expect(fromNines(2)).toBeCloseTo(0.99, 12);
	});
});
