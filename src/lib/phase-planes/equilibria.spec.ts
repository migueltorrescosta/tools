import { describe, expect, it } from 'vitest';
import { findEquilibria } from './equilibria';
import { EXACT_TOL, typeName } from './linear';
import { PRESETS } from './presets';
import { bind, parseSystem, type Parsed } from './system';

function system(f: string, g: string, values: Record<string, number> = {}) {
	const p = parseSystem(f, g);
	if (!p.ok) throw new Error(JSON.stringify(p));
	return { parsed: p as Parsed, ...bind(p as Parsed, values) };
}

const box = (r: number, cx = 0, cy = 0) => ({
	minX: cx - r,
	maxX: cx + r,
	minY: cy - r,
	maxY: cy + r
});

describe('parseSystem', () => {
	it('finds parameters in order and flags affine systems', () => {
		const p = parseSystem('alpha*x - beta*x*y', 'delta*x*y - gamma*y + 0*pi*e');
		expect(p.ok && p.params).toEqual(['alpha', 'beta', 'delta', 'gamma']);
		expect(p.ok && p.affine).toBe(false);
		const q = parseSystem('2*x + y', '-x');
		expect(q.ok && q.affine).toBe(true);
	});

	it('points errors into the right equation', () => {
		const p = parseSystem('x + ', 'sin + y');
		expect(p.ok).toBe(false);
		if (p.ok) return;
		expect(p.f?.start).toBe(4);
		expect(p.g).toMatchObject({ message: '"sin" is a function: write sin(…)', start: 0, end: 3 });
		const t = parseSystem('t*x', 'y');
		expect(!t.ok && t.f?.message).toBe('The system must not depend on time t');
	});

	it('binds parameter values and the exact Jacobian', () => {
		const s = system('a*x^2*y', 'sin(x*y)', { a: 3 });
		const out = new Float64Array(2);
		s.field(2, 0.5, out);
		expect([...out]).toEqual([6, Math.sin(1)]);
		const [fx, fy, gx, gy] = s.jacobian(2, 0.5);
		expect(fx).toBe(6);
		expect(fy).toBe(12);
		expect(gx).toBeCloseTo(0.5 * Math.cos(1), 15);
		expect(gy).toBeCloseTo(2 * Math.cos(1), 15);
	});
});

describe('findEquilibria', () => {
	it("classifies the notebook's part-3 system, with (1, 0) non-hyperbolic", () => {
		// x' = (1 − x²)(x + y), y' = x² + y² − 1.
		const s = system('(1 - x^2)*(x + y)', 'x^2 + y^2 - 1');
		const { points, curve } = findEquilibria(s.field, s.jacobian, box(2));
		expect(curve).toBe(false);
		expect(points).toHaveLength(4);
		const at = (x: number, y: number) => {
			const p = points.find((q) => Math.hypot(q.x - x, q.y - y) < 1e-6);
			expect(p, `equilibrium at (${x}, ${y})`).toBeDefined();
			return p!;
		};
		const r = Math.SQRT1_2;
		// J(1, 0) = [[−2, 0], [2, 0]]: λ = 0 and −2, so Hartman–Grobman does not apply.
		const one = at(1, 0);
		expect(one.type).toMatchObject({ kind: 'line', hyperbolic: false });
		expect(one.type.re[0]).toBeCloseTo(0, 6);
		expect(one.type.re[1]).toBeCloseTo(-2, 6);
		expect(at(-1, 0).type).toMatchObject({ kind: 'line', hyperbolic: false });
		const saddle = at(r, -r).type;
		expect(saddle.kind).toBe('saddle');
		expect(saddle.trace).toBeCloseTo(-0.914, 3);
		expect(saddle.det).toBeCloseTo(-1.414, 3);
		expect(saddle.re[0]).toBeCloseTo(0.817, 3);
		expect(saddle.re[1]).toBeCloseTo(-1.731, 3);
		const spiral = at(-r, r).type;
		expect(typeName(spiral)).toBe('unstable spiral');
		expect(spiral.re[0]).toBeCloseTo(0.957, 3);
		expect(spiral.im[0]).toBeCloseTo(0.706, 3);
	});

	it('finds the pendulum equilibria at multiples of π', () => {
		const s = system('y', '-sin(x) - b*y', { b: 0.25 });
		const { points } = findEquilibria(s.field, s.jacobian, box(7));
		expect(points.map((p) => Math.round(p.x / Math.PI))).toEqual([-2, -1, 0, 1, 2]);
		expect(points.map((p) => typeName(p.type))).toEqual([
			'stable spiral',
			'saddle',
			'stable spiral',
			'saddle',
			'stable spiral'
		]);
	});

	it('reports a curve of equilibria once instead of many points', () => {
		const s = system('-x + y', 'x - y');
		const r = findEquilibria(s.field, s.jacobian, box(3), { tol: EXACT_TOL });
		expect(r.curve).toBe(true);
		expect(r.points).toHaveLength(1);
		expect(r.points[0].type.kind).toBe('line');
		expect(r.points[0].x).toBeCloseTo(r.points[0].y, 12);
	});

	it('Lotka–Volterra has a saddle and a centre that the linearisation cannot settle', () => {
		const s = system('x - 0.5*x*y', '0.5*x*y - y');
		const { points } = findEquilibria(s.field, s.jacobian, box(3, 2.5, 2.5));
		expect(points.map((p) => [p.x, p.y])).toEqual([
			[0, 0],
			[2, 2]
		]);
		expect(points[1].type).toMatchObject({ kind: 'centre', hyperbolic: false });
	});

	it('every preset parses and finds at least one equilibrium in its view', () => {
		for (const p of PRESETS) {
			const s = system(p.f, p.g, Object.fromEntries(p.params.map((q) => [q.name, q.value])));
			expect(s.parsed.params, p.id).toEqual(p.params.map((q) => q.name));
			const { points } = findEquilibria(s.field, s.jacobian, box(p.view.r, p.view.cx, p.view.cy));
			expect(points.length, p.id).toBeGreaterThan(0);
		}
	});
});
