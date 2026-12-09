/** Trajectories and saddle separatrices for the current view: the integration settings in one place. */
import type { Equilibrium } from './equilibria';
import { integrate, type Box, type Field, type IntegrateOptions, type Orbit } from './ode';
import type { View } from './presets';
import type { Direction } from './state';

export const viewBox = (v: View): Box => ({
	minX: v.cx - v.r,
	maxX: v.cx + v.r,
	minY: v.cy - v.r,
	maxY: v.cy + v.r
});

export interface Accuracy {
	rtol: number;
	tMax: number;
}

/** Integration options for a view: stop 3 view-widths out, steps of at most 1/150 of the view. */
export function options(
	view: View,
	acc: Accuracy,
	speedScale: number,
	direction: 1 | -1
): IntegrateOptions {
	const w = 2 * view.r;
	return {
		direction,
		tMax: acc.tMax,
		rtol: acc.rtol,
		atol: Math.min(1e-9 * w, acc.rtol * w),
		bounds: {
			minX: view.cx - 3 * w,
			maxX: view.cx + 3 * w,
			minY: view.cy - 3 * w,
			maxY: view.cy + 3 * w
		},
		maxStepLength: w / 150,
		restSpeed: 1e-7 * Math.max(speedScale, 1e-12),
		closeDistance: w / 400,
		maxSteps: 20_000
	};
}

/** One trajectory: time from its start, which is t = 0; backward parts have t < 0. */
export interface Trajectory {
	seed: [number, number];
	t: number[];
	x: number[];
	y: number[];
	/** Why each part stopped. */
	stops: { forward?: Orbit['stop']; backward?: Orbit['stop'] };
}

export function trajectory(
	field: Field,
	seed: [number, number],
	direction: Direction,
	view: View,
	acc: Accuracy,
	speedScale: number
): Trajectory {
	const out: Trajectory = { seed, t: [], x: [], y: [], stops: {} };
	if (direction !== 'forward') {
		const b = integrate(field, seed[0], seed[1], options(view, acc, speedScale, -1));
		out.stops.backward = b.stop;
		for (let i = b.t.length - 1; i > 0; i--) {
			out.t.push(b.t[i]);
			out.x.push(b.x[i]);
			out.y.push(b.y[i]);
		}
	}
	out.t.push(0);
	out.x.push(seed[0]);
	out.y.push(seed[1]);
	if (direction !== 'backward') {
		const f = integrate(field, seed[0], seed[1], options(view, acc, speedScale, 1));
		out.stops.forward = f.stop;
		for (let i = 1; i < f.t.length; i++) {
			out.t.push(f.t[i]);
			out.x.push(f.x[i]);
			out.y.push(f.y[i]);
		}
	}
	return out;
}

export interface Separatrix {
	kind: 'stable' | 'unstable';
	x: number[];
	y: number[];
}

/** The four separatrices of a saddle: unstable ones forward from p ± δ v_u, stable ones backward from p ± δ v_s. */
export function separatrices(
	field: Field,
	eq: Equilibrium,
	view: View,
	acc: Accuracy,
	speedScale: number
): Separatrix[] {
	const t = eq.type;
	if (t.kind !== 'saddle' || t.vectors.length < 2) return [];
	const delta = 1e-4 * view.r;
	const out: Separatrix[] = [];
	const parts: ['unstable' | 'stable', 1 | -1, readonly [number, number], number][] = [
		['unstable', 1, t.vectors[0], t.re[0]],
		['stable', -1, t.vectors[1], t.re[1]]
	];
	for (const [kind, dir, v, lambda] of parts) {
		const tMax = Math.min(1000, Math.max(acc.tMax, 15 / Math.abs(lambda)));
		const o = options(view, { rtol: acc.rtol, tMax }, speedScale, dir);
		o.restSpeed = Math.min(o.restSpeed, 1e-3 * Math.abs(lambda) * delta);
		o.closeDistance = 0;
		for (const sign of [1, -1]) {
			const orbit = integrate(field, eq.x + sign * delta * v[0], eq.y + sign * delta * v[1], o);
			out.push({ kind, x: [eq.x, ...orbit.x], y: [eq.y, ...orbit.y] });
		}
	}
	return out;
}
