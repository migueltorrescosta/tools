import { describe, expect, it } from 'vitest';
import type { CuisineRow, Profile } from './data.js';
import { axisFor, isFree, logScale, placeLabels, readsAsAnother, scatterRows } from './scatter.js';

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
	const ids = (home: boolean, ...named: string[]) =>
		scatterRows(profile, { home, named }).map((r) => r.id);

	it('draws what stands out, then the commonest, each once', () => {
		expect(ids(false)).toEqual(['tibetan', ...many.slice(0, 8).map((r) => r.id)]);
	});
	it('adds home cuisine only when asked', () => {
		expect(ids(true)).toContain('german');
		expect(ids(false)).not.toContain('german');
	});
	it('always draws the named cuisines, first', () => {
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
	it('always labels the named dots, apart from each other, moving away if it must', () => {
		const heap = [
			{ x: 100, y: 50, width: 90 },
			{ x: 103, y: 52, width: 90 },
			{ x: 106, y: 48, width: 90 },
			...Array.from({ length: 9 }, (_, i) => ({ x: 60 + 10 * i, y: 50, width: 60 }))
		];
		const labels = placeLabels(heap, plot, 3).slice(0, 3);
		expect(labels.every(Boolean)).toBe(true);
		const tops = labels.map((l) => l!.y).sort((a, b) => a - b);
		for (const l of labels) expect(l!.y).toBeGreaterThan(0);
		expect(
			new Set(tops.map(Math.round)).size + new Set(labels.map((l) => l!.x)).size
		).toBeGreaterThan(3);
	});
	it('knows when a label reads as another dot’s', () => {
		const own = { x: 100, y: 50, width: 40 };
		const beside = { left: 108, right: 148, top: 44, bottom: 57 };
		const reads = (x: number, y: number) => readsAsAnother(beside, own, [own, { x, y, width: 40 }]);
		// Just past its end, level with it; further off; above it; nearer than its own.
		expect(reads(157, 50)).toBe(true);
		expect(reads(160, 50)).toBe(false);
		expect(reads(157, 30)).toBe(false);
		expect(reads(130, 38)).toBe(true);
		expect(reads(130, 34)).toBe(false);
	});
	it('puts no label where it reads as another dot’s', () => {
		const dots = [
			{ x: 60, y: 50, width: 40 },
			{ x: 116, y: 50, width: 40 }
		];
		const [a] = placeLabels(dots, plot);
		expect(a?.anchor).toBe('end');
	});
	it('finds free room for words, clear of dots and labels', () => {
		const dots = [{ x: 100, y: 50, width: 40 }];
		const labels = placeLabels(dots, plot);
		const words = (x: number, y: number) => isFree({ x, y, turn: 0 }, 60, dots, labels, plot);
		expect(words(100, 53)).toBe(false);
		expect(words(130, 54)).toBe(false);
		expect(words(100, 90)).toBe(true);
		expect(words(20, 90)).toBe(false);
	});
});
