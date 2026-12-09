import { describe, expect, it } from 'vitest';
import { integrate, type IntegrateOptions } from './ode';

const base: IntegrateOptions = {
	direction: 1,
	tMax: 10,
	rtol: 1e-9,
	atol: 1e-12,
	bounds: { minX: -1e6, maxX: 1e6, minY: -1e6, maxY: 1e6 },
	maxStepLength: 0.1,
	restSpeed: 1e-14,
	closeDistance: 0,
	maxSteps: 100_000
};

describe('Dormand–Prince 5(4)', () => {
	it('matches exponential decay and its reverse', () => {
		const field = (x: number, y: number, out: Float64Array) => {
			out[0] = -x;
			out[1] = -2 * y;
		};
		const o = integrate(field, 1, 1, { ...base, tMax: 3 });
		expect(o.stop).toBe('time');
		const n = o.t.length - 1;
		expect(o.t[n]).toBeCloseTo(3, 12);
		expect(o.x[n]).toBeCloseTo(Math.exp(-3), 8);
		expect(o.y[n]).toBeCloseTo(Math.exp(-6), 8);
		const b = integrate(field, 1, 1, { ...base, tMax: 1, direction: -1 });
		expect(b.t[b.t.length - 1]).toBeCloseTo(-1, 12);
		expect(b.x[b.x.length - 1]).toBeCloseTo(Math.E, 7);
	});

	it('keeps a centre closed and stops after one turn', () => {
		const field = (x: number, y: number, out: Float64Array) => {
			out[0] = y;
			out[1] = -x;
		};
		const o = integrate(field, 1, 0, { ...base, tMax: 100, closeDistance: 1e-3 });
		expect(o.stop).toBe('closed');
		expect(o.t[o.t.length - 1]).toBeCloseTo(2 * Math.PI, 1);
		for (let i = 0; i < o.x.length; i++) expect(Math.hypot(o.x[i], o.y[i])).toBeCloseTo(1, 7);
	});

	it('stops on finite-time blow-up of ẏ = y² (t* = 1/y₀) by leaving the box', () => {
		const field = (_x: number, y: number, out: Float64Array) => {
			out[0] = 0;
			out[1] = y * y;
		};
		const o = integrate(field, 1, 0.5, {
			...base,
			tMax: 100,
			bounds: { minX: -10, maxX: 10, minY: -1e3, maxY: 1e3 },
			maxStepLength: 1e9
		});
		expect(o.stop).toBe('escape');
		expect(o.t[o.t.length - 1]).toBeLessThan(2);
		expect(o.t[o.t.length - 1]).toBeGreaterThan(1.99);
	});

	it('stops on reaching an equilibrium, on a non-finite field and on the step cap', () => {
		const decay = (x: number, y: number, out: Float64Array) => {
			out[0] = -x;
			out[1] = -y;
		};
		expect(integrate(decay, 1, 0, { ...base, tMax: 1e3, restSpeed: 1e-6 }).stop).toBe(
			'equilibrium'
		);
		expect(integrate(decay, 0, 0, base).stop).toBe('equilibrium');
		const pole = (x: number, y: number, out: Float64Array) => {
			out[0] = 1;
			out[1] = 1 / (1 - x);
		};
		expect(['blowup', 'nonfinite', 'escape']).toContain(
			integrate(pole, 0, 0, { ...base, bounds: { minX: -5, maxX: 5, minY: -1e9, maxY: 1e9 } }).stop
		);
		expect(integrate(decay, 1, 0, { ...base, maxSteps: 5 }).stop).toBe('steps');
	});

	it('uses the Hairer–Wanner PI controller, so few steps are rejected', () => {
		// Rejected steps = (field evaluations − 1) / 6 − accepted steps (FSAL).
		let evals = 0;
		const field = (x: number, y: number, out: Float64Array) => {
			evals++;
			out[0] = -y;
			out[1] = x;
		};
		const o = integrate(field, 1, 0, {
			...base,
			tMax: 100,
			rtol: 1e-10,
			atol: 1e-12,
			maxStepLength: 1e9
		});
		const accepted = o.t.length - 1;
		expect(o.stop).toBe('time');
		expect(Math.hypot(o.x[accepted] - Math.cos(100), o.y[accepted] - Math.sin(100))).toBeLessThan(
			2e-9
		);
		expect((evals - 1) / 6 - accepted).toBeLessThan(35);
	});
});
