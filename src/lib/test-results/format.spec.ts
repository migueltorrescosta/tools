import { describe, expect, it } from 'vitest';
import { counts } from './bayes';
import { oneIn, percent, ratio, roundingNote } from './format';

describe('formats', () => {
	it('percent keeps two significant figures near 0 and 100', () => {
		expect(percent(0.04437)).toBe('4.4%');
		expect(percent(0.00059)).toBe('0.059%');
		expect(percent(0.9997)).toBe('99.97%');
		expect(percent(0.653)).toBe('65%');
		expect(percent(1)).toBe('100%');
		expect(percent(NaN)).toBe('–');
		// NPV at 1 in a million with a 99.9 % sensitive test: 1 − 1e-9
		expect(percent(1 - 1e-9)).toBe('>99.999999%');
		expect(percent(1e-9)).toBe('<0.000001%');
	});

	it('one in N', () => {
		expect(oneIn(0.0444)).toBe('1 in 23');
		expect(oneIn(0.001)).toBe('1 in 1,000');
		expect(oneIn(0.5)).toBe('1 in 2');
		expect(oneIn(0)).toBe('none');
	});

	it('ratios', () => {
		expect(ratio(7.828828)).toBe('7.83');
		expect(ratio(Infinity)).toBe('∞');
	});
});

describe('rounding note', () => {
	const t = (prevalence: number, sensitivity: number, specificity: number) => ({
		prevalence,
		sensitivity,
		specificity
	});
	it('names the positive result when its counts mislead', () => {
		// 0 of 40 positives have it, exact PPV 0.12 %
		const x = t(1e-6, 0.05, 0.99996);
		expect(roundingNote(x, counts(x, 1_000_000))).toBe(
			'Counts are rounded to whole people: if you test positive, the exact chance you have it is 0.12%.'
		);
	});
	it('names the negative result when only its counts mislead', () => {
		// 10 of 110 positives (9.02 % exact), 0 of 9,890 negatives missed (NPV 99.999 %)
		const x = t(0.001, 0.99, 0.99);
		const c = counts(x, 10_000);
		expect(c).toMatchObject({ tp: 10, fp: 100, fn: 0 });
		expect(roundingNote(x, c)).toBe(
			"Counts are rounded to whole people: if you test negative, the exact chance you don't have it is 99.999%."
		);
	});
	it('is null when the counts read true', () => {
		const x = t(0.0059, 0.869, 0.889);
		expect(roundingNote(x, counts(x, 1000))).toBeNull();
	});
});
