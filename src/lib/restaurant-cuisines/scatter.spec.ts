import { describe, expect, it } from 'vitest';
import type { CuisineRow, Profile } from './data.js';
import { axisFor, logScale, placeLabels, scatterRows } from './scatter.js';

const row = (id: string, places: number, home = false): CuisineRow => ({
	id,
	label: id,
	places,
	share: places / 1000,
	average: 0.01,
	home
});

describe('scatterRows', () => {
	const own = row('german', 300, true);
	const many = Array.from({ length: 30 }, (_, i) => row(`c${i}`, 200 - i));
	const [rare, tiny] = [row('tibetan', 12), row('odd', 3)];
	const profile = { cuisines: [own, ...many, rare, tiny], distinctive: [rare] } as Profile;
	const ids = (home: boolean, chosen = '') =>
		scatterRows(profile, { home, chosen }).map((r) => r.id);

	it('draws what stands out, then the commonest, each once', () => {
		expect(ids(false)).toEqual(['tibetan', ...many.slice(0, 16).map((r) => r.id)]);
	});
	it('adds home cuisine only when asked', () => {
		expect(ids(true)).toContain('german');
		expect(ids(false)).not.toContain('german');
	});
	it('always draws the picked cuisine, first', () => {
		expect(ids(false, 'odd')[0]).toBe('odd');
		expect(ids(false, 'german')[0]).toBe('german');
		expect(ids(false, 'c1').filter((id) => id === 'c1')).toHaveLength(1);
	});
});

describe('the log scale', () => {
	it('holds every value, and puts equal multiples at equal steps', () => {
		const axis = axisFor([0.003, 0.3]);
		expect(axis).toEqual({ lo: 0.002, hi: 0.5, ticks: [0.01, 0.1] });
		const x = logScale(axis, 100, 200);
		expect([x(0.002), x(0.5)]).toEqual([100, 200]);
		expect(x(0.04) - x(0.02)).toBeCloseTo(x(0.4) - x(0.2));
	});
	it('puts what is below the scale on its edge', () => {
		const axis = axisFor([0, 0.1]);
		expect(axis.lo).toBe(0.0001);
		expect(logScale(axis, 0, 100)(0)).toBe(0);
	});
	it('copes with one value', () => {
		const { lo, hi } = axisFor([0.05]);
		expect(lo).toBeLessThan(hi);
	});
});

describe('placeLabels', () => {
	const plot = { left: 0, top: 0, right: 200, bottom: 100 };
	it('keeps labels in the plot, off the dots and off each other', () => {
		const dots = [
			{ x: 100, y: 50, width: 50 },
			{ x: 112, y: 50, width: 50 },
			{ x: 190, y: 80, width: 60 }
		];
		const [a, b, c] = placeLabels(dots, plot);
		expect(a?.anchor).toBe('end');
		expect(b?.anchor).toBe('start');
		expect(c).not.toBeNull();
		expect(c?.anchor).not.toBe('start');
	});
	it('leaves out a label with no room, the later one first', () => {
		const heap = Array.from({ length: 12 }, () => ({ x: 100, y: 50, width: 90 }));
		const labels = placeLabels(heap, plot);
		expect(labels.at(-1)).toBeNull();
	});
	it('stays off what is already written', () => {
		const [label] = placeLabels([{ x: 100, y: 50, width: 40 }], plot, [
			{ left: 105, right: 160, top: 40, bottom: 60 }
		]);
		expect(label?.anchor).toBe('end');
	});
});
