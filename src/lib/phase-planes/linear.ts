/**
 * Eigenvalues, eigenvectors and the trace–determinant classification of a real
 * 2×2 matrix (Strogatz §5.2, Hirsch–Smale–Devaney ch. 4). Pure functions.
 */

/** Row-major [[a, b], [c, d]]. */
export type Mat2 = readonly [number, number, number, number];
export type Vec2 = readonly [number, number];

export type Kind =
	'saddle' | 'node' | 'spiral' | 'centre' | 'star' | 'degenerate-node' | 'line' | 'shear' | 'zero';

export type Stability = 'stable' | 'unstable' | 'neutral' | 'none';

export interface Eigen {
	/** Real parts, and imaginary parts (0 for real eigenvalues); λ₁ ≥ λ₂ when real. */
	re: [number, number];
	im: [number, number];
	/** Unit eigenvectors for real eigenvalues: one per eigenvalue, or one for a defective pair, none for complex ones; every direction is an eigenvector of a multiple of I. */
	vectors: Vec2[];
}

export interface Classification extends Eigen {
	trace: number;
	det: number;
	/** τ² − 4Δ. */
	disc: number;
	kind: Kind;
	stability: Stability;
	/** No eigenvalue on the imaginary axis, so Hartman–Grobman applies. */
	hyperbolic: boolean;
	/** Rotation sense of spirals and centres: +1 anticlockwise, −1 clockwise, 0 otherwise. */
	rotation: -1 | 0 | 1;
}

/** Relative tolerance for an exact (constant) matrix; equilibria found numerically use a looser one. */
export const EXACT_TOL = 1e-9;
export const NUMERIC_TOL = 1e-6;

/** Unit length, first non-zero component positive. */
const norm = (v: Vec2): Vec2 => {
	const n = Math.hypot(v[0], v[1]);
	if (!(n > 0)) return [1, 0];
	const s = v[0] < 0 || (v[0] === 0 && v[1] < 0) ? -n : n;
	return [v[0] / s + 0, v[1] / s + 0];
};

/** An eigenvector of A for the real eigenvalue λ, or null when A − λI vanishes. */
function eigenvector(A: Mat2, lambda: number, eps: number): Vec2 | null {
	const [a, b, c, d] = A;
	// Each row of A − λI is orthogonal to v; use the larger row.
	const r1: Vec2 = [a - lambda, b];
	const r2: Vec2 = [c, d - lambda];
	const n1 = Math.hypot(...r1);
	const n2 = Math.hypot(...r2);
	if (Math.max(n1, n2) <= eps) return null;
	const r = n1 >= n2 ? r1 : r2;
	return norm([-r[1], r[0]]);
}

/** Classify `A` by trace τ, determinant Δ and discriminant D = τ² − 4Δ, with tolerance `tol` relative to ‖A‖. */
export function classify(A: Mat2, tol = EXACT_TOL): Classification {
	const [a, b, c, d] = A;
	const scale = Math.max(1, Math.hypot(a, b, c, d));
	const eps1 = tol * scale;
	const eps2 = tol * scale * scale;
	const trace = a + d;
	const det = a * d - b * c;
	const disc = trace * trace - 4 * det;
	const zeroT = Math.abs(trace) <= eps1;
	const zeroDet = Math.abs(det) <= eps2;
	const zeroDisc = Math.abs(disc) <= eps2;
	const sgn = (v: number): Stability => (v < 0 ? 'stable' : 'unstable');

	let kind: Kind;
	let stability: Stability;
	let re: [number, number];
	let im: [number, number] = [0, 0];
	let vectors: Vec2[] = [];
	let rotation: -1 | 0 | 1 = 0;

	if (zeroDet) {
		// One eigenvalue is 0, the other is τ.
		re = trace >= 0 ? [zeroT ? 0 : trace, 0] : [0, trace];
		if (Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)) <= eps1) {
			kind = 'zero';
			stability = 'neutral';
		} else if (zeroT) {
			kind = 'shear';
			stability = 'unstable';
			re = [0, 0];
			const v = eigenvector(A, 0, eps1);
			if (v) vectors = [v];
		} else {
			kind = 'line';
			stability = trace < 0 ? 'stable' : 'unstable';
			for (const l of re) {
				const v = eigenvector(A, l, eps1);
				if (v) vectors.push(v);
			}
		}
	} else if (det < 0) {
		kind = 'saddle';
		stability = 'unstable';
		const s = Math.sqrt(Math.max(disc, 0));
		// Stable form: q has the sign of τ, so no cancellation.
		const q = (trace + (trace >= 0 ? s : -s)) / 2;
		const l1 = q;
		const l2 = det / q;
		re = l1 >= l2 ? [l1, l2] : [l2, l1];
		vectors = re.map((l) => eigenvector(A, l, eps1) ?? ([1, 0] as Vec2));
	} else if (zeroT) {
		kind = 'centre';
		stability = 'neutral';
		const w = Math.sqrt(Math.max(det, 0));
		re = [0, 0];
		im = [w, -w];
		rotation = c > 0 ? 1 : -1;
	} else if (zeroDisc) {
		const l = trace / 2;
		re = [l, l];
		stability = sgn(trace);
		const v = eigenvector(A, l, eps1);
		if (v === null || Math.max(Math.abs(b), Math.abs(c), Math.abs(a - d)) <= eps1) {
			kind = 'star';
		} else {
			kind = 'degenerate-node';
			vectors = [v];
		}
	} else if (disc > 0) {
		kind = 'node';
		stability = sgn(trace);
		const s = Math.sqrt(disc);
		const q = (trace + (trace >= 0 ? s : -s)) / 2;
		const l1 = q;
		const l2 = det / q;
		re = l1 >= l2 ? [l1, l2] : [l2, l1];
		vectors = re.map((l) => eigenvector(A, l, eps1) ?? ([1, 0] as Vec2));
	} else {
		kind = 'spiral';
		stability = sgn(trace);
		const w = Math.sqrt(-disc) / 2;
		re = [trace / 2, trace / 2];
		im = [w, -w];
		rotation = c > 0 ? 1 : -1;
	}

	const hyperbolic = !['centre', 'line', 'shear', 'zero'].includes(kind);
	return { trace, det, disc, kind, stability, hyperbolic, rotation, re, im, vectors };
}

const KIND_NAME: Record<Kind, string> = {
	saddle: 'saddle',
	node: 'node',
	spiral: 'spiral',
	centre: 'centre',
	star: 'star node',
	'degenerate-node': 'degenerate node',
	line: 'line of equilibria',
	shear: 'shear flow',
	zero: 'zero matrix'
};

/** Short name of the linear type: "stable spiral", "saddle", "centre". */
export function typeName(c: Classification): string {
	const base = KIND_NAME[c.kind];
	if (c.kind === 'line')
		return c.stability === 'stable'
			? 'attracting line of equilibria'
			: 'repelling line of equilibria';
	if (c.kind === 'node' || c.kind === 'spiral' || c.kind === 'star' || c.kind === 'degenerate-node')
		return `${c.stability} ${base}`;
	return base;
}
