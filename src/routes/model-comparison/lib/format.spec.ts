import { describe, expect, it } from 'vitest';
import { fixed, num, prob, times } from './format';

describe('format', () => {
	it('num keeps integers whole and years ungrouped', () => {
		expect(num(1950)).toBe('1950');
		expect(num(197.04)).toBe('197');
		expect(num(123456)).toBe('123,456');
		expect(num(0.0123456)).toBe('0.0123');
		expect(num(2.5e-5)).toBe('2.50e-5');
		expect(num(NaN)).toBe('–');
	});
	it('fixed, prob and times', () => {
		expect(fixed(-1.25, 1)).toBe('−1.3');
		expect(prob(0.0001)).toBe('< 0.001');
		expect(prob(0.9999)).toBe('> 0.999');
		expect(prob(0.5)).toBe('0.500');
		expect(times(3.42)).toBe('3.4 times');
		expect(times(957430)).toBe('957,430 times');
		expect(times(2e6)).toBe('more than a million times');
	});
});
