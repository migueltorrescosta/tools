import { describe, expect, it } from 'vitest';
import {
	belief,
	expectedScore,
	lieValue,
	logit,
	optimalPlay,
	payoff,
	pPaid,
	setEffect,
	threshold,
	weight
} from './model';
import { fineForValue, ladder } from './presets';

describe('weight', () => {
	it('is q when gamma = delta = 1, and fixes 0 and 1', () => {
		for (const q of [0, 0.06, 0.5, 0.94, 1]) expect(weight(q, 1, 1)).toBeCloseTo(q, 12);
	});
	it('is linear in log-odds with slope gamma and intercept ln delta', () => {
		const [g, d] = [1.7, 0.6];
		for (const q of [0.05, 0.3, 0.8])
			expect(logit(weight(q, g, d))).toBeCloseTo(g * logit(q) + Math.log(d), 10);
	});
	it('underweights rare inspections when gamma > 1', () => {
		expect(weight(0.1, 1.5, 1)).toBeLessThan(0.1);
		expect(weight(0.9, 1.5, 1)).toBeGreaterThan(0.9);
	});
});

describe('payoff', () => {
	it('follows the owner rule: R, −F when caught on the profit side, 0 on the unpaid side', () => {
		expect(payoff(true, false, false, 10, 89)).toBe(10);
		expect(payoff(true, true, true, 10, 89)).toBe(10);
		expect(payoff(true, false, true, 10, 89)).toBe(-89);
		expect(payoff(false, false, true, 10, 89)).toBe(0);
		expect(payoff(false, true, false, 10, 89)).toBe(0);
	});
});

describe('ladder', () => {
	it('keeps a lie worth 0.1 points in every set, before rounding F', () => {
		for (const q of [0.06, 0.1, 0.33, 0.66, 0.9, 0.94])
			expect(lieValue(q, 10, fineForValue(q, 10))).toBeCloseTo(0.1, 12);
		expect(ladder(10).map((s) => s.F)).toEqual([155, 89, 20, 5, 1, 0.53]);
	});
});

describe('setEffect', () => {
	it('is beta times the change in the value of a lie from the baseline', () => {
		const [w, R, F, beta] = [0.3, 10, 20, 0.1];
		expect(setEffect(w, R, F, beta)).toBeCloseTo(beta * (lieValue(w, R, F) - R), 12);
		expect(setEffect(0, R, F, beta)).toBeCloseTo(0, 12);
	});
});

describe('pPaid', () => {
	it('mixes honest errors and lies', () => {
		expect(pPaid(true, 0.1, 0.5)).toBeCloseTo(0.95, 12);
		expect(pPaid(false, 0.1, 0.5)).toBeCloseTo(0.55, 12);
		expect(pPaid(false, 0, 0)).toBe(0);
	});
});

describe('optimal play', () => {
	it('lies exactly when q < R / (R + F) for a perfect observer', () => {
		const R = 10;
		const F = 30;
		const edge = R / (R + F);
		expect(optimalPlay({ q: edge - 0.01, F, R, eps: 0, temptingShare: 2 / 3 }).lieWhenUnpaid).toBe(
			true
		);
		expect(optimalPlay({ q: edge + 0.01, F, R, eps: 0, temptingShare: 2 / 3 }).lieWhenUnpaid).toBe(
			false
		);
	});
	it('puts the threshold where answering the profit side breaks even', () => {
		const [q, F, R, lambda] = [0.4, 20, 10, 2];
		const pi = threshold(q, F, R, lambda);
		const ev = (1 - q) * R + q * (pi * R - lambda * (1 - pi) * F);
		expect(ev).toBeCloseTo(0, 10);
	});
	it('scores the expected points of a policy by enumeration', () => {
		const o = { q: 0.3, F: 15, R: 10, eps: 0.1, temptingShare: 0.6 };
		let brute = 0;
		for (const tempting of [false, true])
			for (const seesCorrect of [false, true])
				for (const inspected of [false, true]) {
					const p = (tempting ? 0.6 : 0.4) * (seesCorrect ? 0.9 : 0.1) * (inspected ? 0.3 : 0.7);
					const seesPaid = seesCorrect !== tempting;
					const a = seesPaid ? 1 : 0.25;
					brute += p * a * payoff(true, !tempting, inspected, o.R, o.F);
				}
		expect(expectedScore(1, 0.25, o)).toBeCloseTo(brute, 12);
	});
	it('updates beliefs by Bayes rule', () => {
		expect(belief(false, 0, 0.5)).toBe(0);
		expect(belief(true, 0.2, 0.5)).toBeCloseTo(0.8, 12);
	});
});
