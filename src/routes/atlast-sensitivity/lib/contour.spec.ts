import { describe, expect, it } from 'vitest';
import { contourSegments, durationLevels, niceLevels } from './contour.js';

describe('contourSegments', () => {
	it('draws a straight line through a plane', () => {
		// z = column index, 3 rows × 4 columns: the 1.5 level is the line x = 1.5.
		const z = [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3];
		const segs = contourSegments(z, 3, 4, 1.5);
		expect(segs).toHaveLength(2);
		for (const s of segs) {
			expect(s.x1).toBeCloseTo(1.5, 12);
			expect(s.x2).toBeCloseTo(1.5, 12);
		}
		expect(segs.flatMap((s) => [s.y1, s.y2]).sort()).toEqual([0, 1, 1, 2]);
	});

	it('returns nothing for a level outside the values', () => {
		expect(contourSegments([0, 1, 2, 3], 2, 2, 5)).toEqual([]);
	});

	it('splits a saddle by the cell mean', () => {
		// Top-left and bottom-right high: mean 0.5 is below 0.6, so the lines cut those corners off.
		const segs = contourSegments([1, 0, 0, 1], 2, 2, 0.6);
		expect(segs).toHaveLength(2);
		const corners = segs.map((s) => Math.round((s.x1 + s.x2 + s.y1 + s.y2) / 2));
		expect(corners.sort()).toEqual([0, 2]);
	});
});

describe('niceLevels', () => {
	it('uses 1-2-5 steps, then coarser ones', () => {
		expect(niceLevels(0.8, 30)).toEqual([1, 2, 5, 10, 20]);
		expect(niceLevels(1, 1e6).every((v) => Math.log10(v) % 1 === 0 || v % 3 === 0)).toBe(true);
		expect(niceLevels(1, 1e12).length).toBeLessThanOrEqual(7);
		expect(niceLevels(5, 5)).toEqual([]);
	});
});

describe('durationLevels', () => {
	it('picks round durations, thinned to at most max', () => {
		expect(durationLevels(50, 4000)).toEqual([60, 120, 300, 600, 1200, 1800, 3600]);
		expect(durationLevels(50, 1e6, 4).length).toBeLessThanOrEqual(4);
		expect(durationLevels(1.1, 1.9)).toEqual(niceLevels(1.1, 1.9));
	});
});
