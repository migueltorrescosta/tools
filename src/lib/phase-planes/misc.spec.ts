import { describe, expect, it } from 'vitest';
import { arrowGrid, speedLevel } from './arrows';
import { classify, type Mat2 } from './linear';
import { contour } from './nullclines';
import { matrixSystem, PRESETS } from './presets';
import { decodeShareParams, encodeShareParams, type ShareState } from './state';
import { retarget } from './tracedet';
import { separatrices, trajectory } from './portrait';
import { bind, parseSystem, type Parsed } from './system';
import { findEquilibria } from './equilibria';

describe('contour', () => {
	it('traces the unit circle', () => {
		const seg = contour((x, y) => x * x + y * y - 1, { minX: -2, maxX: 2, minY: -2, maxY: 2 }, 80);
		expect(seg.length).toBeGreaterThan(4 * 100);
		for (let i = 0; i < seg.length; i += 2)
			expect(Math.hypot(seg[i], seg[i + 1])).toBeCloseTo(1, 2);
	});

	it('skips the pole of −x/y at y = 0 but keeps the zero at x = 0', () => {
		const seg = contour((x, y) => -x / y, { minX: -1, maxX: 1.1, minY: -1.05, maxY: 1 }, 40);
		expect(seg.length).toBeGreaterThan(0);
		for (let i = 0; i < seg.length; i += 2) expect(Math.abs(seg[i])).toBeLessThan(1e-9);
	});
});

describe('arrowGrid', () => {
	it('gives unit arrows and the speed range', () => {
		const g = arrowGrid(
			(x, y, out) => {
				out[0] = x;
				out[1] = 2 * y;
			},
			{ minX: -1, maxX: 1, minY: -1, maxY: 1 },
			4
		);
		expect(g.arrows).toHaveLength(16);
		for (const a of g.arrows) expect(Math.hypot(a.ux, a.uy)).toBeCloseTo(1, 14);
		expect(g.min).toBeCloseTo(Math.hypot(0.25, 0.5), 14);
		expect(speedLevel(g.min, g.min, g.max)).toBe(0);
		expect(speedLevel(g.max, g.min, g.max)).toBe(1);
	});
});

describe('retarget', () => {
	const shape = (A: Mat2) => classify(A);
	it.each([
		[[1, 1, 4, -2], -1, -10],
		[[0, -2, 2, 2], 1, 3],
		[[-1, 1, 0, -1], 0, 2],
		[[-1, 2, -2, -1], -3, 1],
		[[2, 0, 0, 2], 0, -4],
		[[1, 0, 0, 1], 2, 1]
	] as [Mat2, number, number][])('moves %j to τ = %d, Δ = %d', (A, trace, det) => {
		const B = retarget(A, trace, det);
		expect(B[0] + B[3]).toBeCloseTo(trace, 12);
		expect(B[0] * B[3] - B[1] * B[2]).toBeCloseTo(det, 12);
	});

	it('keeps the eigenvectors on the same side of the parabola', () => {
		const A: Mat2 = [1, 1, 4, -2];
		const B = retarget(A, 1, -3);
		const a = shape(A).vectors;
		const b = shape(B).vectors;
		for (let i = 0; i < 2; i++)
			expect(Math.abs(a[i][0] * b[i][1] - a[i][1] * b[i][0])).toBeLessThan(1e-12);
	});
});

describe('matrixSystem', () => {
	it('writes the right-hand sides without zero or unit coefficients', () => {
		expect(matrixSystem([1, 1, 4, -2])).toEqual(['x + y', '4*x - 2*y']);
		expect(matrixSystem([0, -1, 0, 0])).toEqual(['-y', '0']);
		expect(matrixSystem([-0.5, 0, 2.5, 1])).toEqual(['-0.5*x', '2.5*x + y']);
	});
});

describe('share state', () => {
	const s: ShareState = {
		mode: 'equations',
		f: 'mu*(1 - x^2)*y - x',
		g: 'y*k_2',
		params: [
			{ name: 'mu', value: 1.5, min: 0, max: 10 },
			{ name: 'k_2', value: -1, min: -5, max: 5 }
		],
		matrix: [1, 0, 0, 1],
		view: { cx: 0.5, cy: -1, r: 4 },
		seeds: [
			[0.1, 0],
			[-2, 3.5]
		],
		direction: 'forward',
		layers: { arrows: true, nullclines: false, separatrices: true },
		rtol: 1e-6,
		tMax: 50
	};

	it('round-trips', () => {
		const back = decodeShareParams(new URLSearchParams(encodeShareParams(s).toString()));
		const { matrix: _matrix, ...rest } = s;
		expect(back).toEqual(rest);
		const m = { ...s, mode: 'matrix' as const, matrix: [0, -2, 2, 2] as Mat2 };
		const mb = decodeShareParams(new URLSearchParams(encodeShareParams(m).toString()));
		expect(mb).toMatchObject({ mode: 'matrix', matrix: [0, -2, 2, 2] });
	});

	it('drops invalid parts', () => {
		const d = decodeShareParams(
			new URLSearchParams('m=x&v=0_0_-1&s=1_a&p=1bad_1_0_2&rt=5&tm=0&l=zz&d=q')
		);
		expect(d).toEqual({});
	});

	it('drops a view radius outside the zoom range', () => {
		for (const r of ['1e308', '1e-300', '2e4', '5e-4'])
			expect(decodeShareParams(new URLSearchParams(`v=0_0_${r}`)).view).toBeUndefined();
		expect(decodeShareParams(new URLSearchParams('v=1_2_1e4')).view).toEqual({
			cx: 1,
			cy: 2,
			r: 1e4
		});
	});
});

describe('trajectories and separatrices', () => {
	const sys = (f: string, g: string) => bind(parseSystem(f, g) as Parsed, {});
	const view = { cx: 0, cy: 0, r: 2 };
	const acc = { rtol: 1e-6, tMax: 50 };

	it('runs both ways from the seed, with t = 0 at the seed', () => {
		const s = sys('-x', 'y');
		const t = trajectory(s.field, [1, 0.1], 'both', view, acc, 2);
		const i = t.t.indexOf(0);
		expect([t.x[i], t.y[i]]).toEqual([1, 0.1]);
		expect(t.t[0]).toBeLessThan(0);
		expect(t.stops).toEqual({ backward: 'escape', forward: 'escape' });
		for (let k = 1; k < t.t.length; k++) expect(t.t[k]).toBeGreaterThan(t.t[k - 1]);
	});

	it("from (1, 0.05) the notebook's semi-stable point lets orbits escape: ẏ = y² on x = 1", () => {
		const s = sys('(1 - x^2)*(x + y)', 'x^2 + y^2 - 1');
		const up = trajectory(s.field, [1, 0.05], 'forward', view, { rtol: 1e-8, tMax: 100 }, 1);
		expect(up.stops.forward).toBe('escape');
		expect(up.t[up.t.length - 1]).toBeLessThan(20);
	});

	it('draws the saddle separatrices along the eigenvectors', () => {
		const s = sys('x', '-y');
		const { points } = findEquilibria(s.field, s.jacobian, {
			minX: -2,
			maxX: 2,
			minY: -2,
			maxY: 2
		});
		const sep = separatrices(s.field, points[0], view, acc, 2);
		expect(sep.map((q) => q.kind)).toEqual(['unstable', 'unstable', 'stable', 'stable']);
		for (const q of sep.slice(0, 2)) for (const y of q.y) expect(Math.abs(y)).toBeLessThan(1e-12);
		for (const q of sep.slice(2)) for (const x of q.x) expect(Math.abs(x)).toBeLessThan(1e-12);
		expect(Math.max(...sep[0].x.map(Math.abs))).toBeGreaterThan(2);
	});
});

describe('presets', () => {
	it('have unique ids and matrix presets match their text', () => {
		expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
		for (const p of PRESETS.filter((q) => q.mode === 'matrix'))
			expect(matrixSystem(p.matrix!)).toEqual([p.f, p.g]);
	});
});
