import { describe, expect, it } from 'vitest';
import { oneIn, percent, ratio } from './format';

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
