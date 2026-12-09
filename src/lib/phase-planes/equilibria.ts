/**
 * Equilibria of a planar field: seeds from a grid over the view (cells where
 * both components change sign, plus a coarse lattice), damped Newton with the
 * exact Jacobian (Levenberg–Marquardt when it is singular), then deduplication.
 */
import { classify, NUMERIC_TOL, type Classification, type Mat2 } from './linear';
import type { Box, Field } from './ode';

export interface Equilibrium {
	x: number;
	y: number;
	jacobian: Mat2;
	type: Classification;
}

export interface EquilibriaResult {
	points: Equilibrium[];
	/** Many non-isolated equilibria were found: they fill a curve, shown by one representative. */
	curve: boolean;
	/** More than `cap` isolated equilibria; the rest are dropped. */
	truncated: boolean;
}

export interface FindOptions {
	/** Grid cells per side for sign-change seeds. */
	cells?: number;
	/** Classification tolerance (exact for affine systems). */
	tol?: number;
	cap?: number;
}

/** Refine one seed; null when Newton does not converge to a zero. */
export function newton(
	field: Field,
	jacobian: (x: number, y: number) => Mat2,
	x0: number,
	y0: number,
	scale: number
): [number, number] | null {
	const F = new Float64Array(2);
	let x = x0;
	let y = y0;
	field(x, y, F);
	let r = Math.hypot(F[0], F[1]);
	for (let it = 0; it < 80; it++) {
		if (!Number.isFinite(r)) return null;
		const [a, b, c, d] = jacobian(x, y);
		if (![a, b, c, d].every(Number.isFinite)) return null;
		const det = a * d - b * c;
		const jn = a * a + b * b + c * c + d * d;
		let dx: number;
		let dy: number;
		if (Math.abs(det) > 1e-10 * jn) {
			dx = -(d * F[0] - b * F[1]) / det;
			dy = -(-c * F[0] + a * F[1]) / det;
		} else {
			// Levenberg–Marquardt: (JᵀJ + μI) δ = −JᵀF.
			const mu = 1e-8 * jn + 1e-300;
			const p = a * a + c * c + mu;
			const q = a * b + c * d;
			const s = b * b + d * d + mu;
			const u = -(a * F[0] + c * F[1]);
			const v = -(b * F[0] + d * F[1]);
			const dd = p * s - q * q;
			if (!(Math.abs(dd) > 0)) return null;
			dx = (s * u - q * v) / dd;
			dy = (p * v - q * u) / dd;
		}
		// Backtrack until the residual falls.
		let lambda = 1;
		let nx = x + dx;
		let ny = y + dy;
		field(nx, ny, F);
		let nr = Math.hypot(F[0], F[1]);
		while (!(nr < r) && lambda > 1e-4) {
			lambda /= 2;
			nx = x + lambda * dx;
			ny = y + lambda * dy;
			field(nx, ny, F);
			nr = Math.hypot(F[0], F[1]);
		}
		const step = Math.hypot(nx - x, ny - y);
		if (!(nr <= r)) {
			// No progress: accept if already a zero to rounding.
			field(x, y, F);
			return r <= 1e-9 * scale ? [x, y] : null;
		}
		x = nx;
		y = ny;
		r = nr;
		if (r === 0 || step <= 1e-15 * Math.max(scale, Math.abs(x), Math.abs(y))) break;
		if (Math.abs(x) > 1e6 || Math.abs(y) > 1e6) return null;
	}
	return r <= 1e-8 * scale ? [x, y] : null;
}

/** Every equilibrium found in `box`, sorted by x then y. */
export function findEquilibria(
	field: Field,
	jacobian: (x: number, y: number) => Mat2,
	box: Box,
	opts: FindOptions = {}
): EquilibriaResult {
	const cells = opts.cells ?? 24;
	const tol = opts.tol ?? NUMERIC_TOL;
	const cap = opts.cap ?? 50;
	const w = box.maxX - box.minX;
	const h = box.maxY - box.minY;
	const size = Math.max(w, h);
	const nx = cells;
	const ny = Math.max(2, Math.round((cells * h) / w));
	const F = new Float64Array(2);
	const fv = new Float64Array((nx + 1) * (ny + 1));
	const gv = new Float64Array((nx + 1) * (ny + 1));
	let speed = 0;
	for (let j = 0; j <= ny; j++)
		for (let i = 0; i <= nx; i++) {
			field(box.minX + (i * w) / nx, box.minY + (j * h) / ny, F);
			fv[j * (nx + 1) + i] = F[0];
			gv[j * (nx + 1) + i] = F[1];
			const sp = Math.hypot(F[0], F[1]);
			if (Number.isFinite(sp)) speed = Math.max(speed, sp);
		}
	// Residuals are judged against the field's typical size over the view.
	const scale = Math.max(1, speed);
	const changes = (v: Float64Array, k: number[]) => {
		let lo = Infinity;
		let hi = -Infinity;
		for (const i of k) {
			lo = Math.min(lo, v[i]);
			hi = Math.max(hi, v[i]);
		}
		return lo <= 0 && hi >= 0;
	};
	const seeds: [number, number][] = [];
	for (let j = 0; j < ny; j++)
		for (let i = 0; i < nx; i++) {
			const k = [
				j * (nx + 1) + i,
				j * (nx + 1) + i + 1,
				(j + 1) * (nx + 1) + i,
				(j + 1) * (nx + 1) + i + 1
			];
			if (changes(fv, k) && changes(gv, k))
				seeds.push([box.minX + ((i + 0.5) * w) / nx, box.minY + ((j + 0.5) * h) / ny]);
		}
	for (let j = 0; j <= 6; j++)
		for (let i = 0; i <= 6; i++) seeds.push([box.minX + (i * w) / 6, box.minY + (j * h) / 6]);

	const found: [number, number][] = [];
	const margin = 0.02 * size;
	for (const [sx, sy] of seeds) {
		const z = newton(field, jacobian, sx, sy, scale);
		if (!z) continue;
		const [x, y] = z;
		if (
			x < box.minX - margin ||
			x > box.maxX + margin ||
			y < box.minY - margin ||
			y > box.maxY + margin
		)
			continue;
		if (found.some(([u, v]) => Math.hypot(u - x, v - y) < 1e-6 * size)) continue;
		found.push([clean(x, size), clean(y, size)]);
	}

	const all = found.map(([x, y]) => {
		const J = jacobian(x, y);
		return { x, y, jacobian: J, type: classify(J, tol) };
	});
	const isolated = all.filter(
		(e) => e.type.kind !== 'line' && e.type.kind !== 'shear' && e.type.kind !== 'zero'
	);
	const loose = all.filter((e) => !isolated.includes(e));
	let curve = false;
	let points: Equilibrium[];
	if (loose.length > 3) {
		curve = true;
		const cx = (box.minX + box.maxX) / 2;
		const cy = (box.minY + box.maxY) / 2;
		loose.sort((p, q) => Math.hypot(p.x - cx, p.y - cy) - Math.hypot(q.x - cx, q.y - cy));
		points = [...isolated, loose[0]];
	} else points = all;
	points.sort((p, q) => p.x - q.x || p.y - q.y);
	const truncated = points.length > cap;
	return { points: points.slice(0, cap), curve, truncated };
}

/** Snap values that are zero to rounding, so (1e-17, 1) prints as (0, 1). */
function clean(v: number, size: number): number {
	return Math.abs(v) < 1e-12 * size ? 0 : v;
}
