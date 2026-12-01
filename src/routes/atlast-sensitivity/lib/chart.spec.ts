import { describe, expect, it } from 'vitest';
import { bandPath, decadeTicks, envelope, logScale, timeTicks } from './chart.js';

describe('chart helpers', () => {
	it('logScale maps decades evenly', () => {
		const s = logScale(1, 1000, 0, 300);
		expect(s(1)).toBe(0);
		expect(s(10)).toBeCloseTo(100, 9);
		expect(s(1000)).toBeCloseTo(300, 9);
	});

	it('decadeTicks falls back to 1-2-5 inside one decade', () => {
		expect(decadeTicks(0.5, 2000)).toEqual([1, 10, 100, 1000]);
		expect(decadeTicks(1.5, 9)).toEqual([2, 5]);
	});

	it('timeTicks picks readable durations', () => {
		expect(timeTicks(1, 4000)).toEqual([1, 10, 60, 600, 3600]);
		expect(timeTicks(1, 1e9, 4).length).toBeLessThanOrEqual(4);
	});

	it('envelope keeps the extremes of each pixel column and caps non-finite values', () => {
		const xs = [0, 0.2, 0.4, 1, 1.2];
		const vs = [5, 1, 9, Infinity, 2];
		const cols = envelope(
			xs,
			(i) => vs[i],
			(x) => x,
			100
		);
		expect(cols).toEqual([
			{ x: 0, lo: 1, hi: 9 },
			{ x: 1, lo: 2, hi: 100 }
		]);
		expect(bandPath(cols, (v) => v)).toBe('M0,9.0L1,100.0L1,2.0L0,1.0Z');
	});
});
