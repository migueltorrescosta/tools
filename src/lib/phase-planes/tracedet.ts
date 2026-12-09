/**
 * Moving a matrix to a new point (τ, Δ) of the trace–determinant plane while
 * keeping its shape. Write A = (τ/2) I + M with M traceless, and
 * M = [[p, q + r], [q − r, −p]], so det M = r² − p² − q² and Δ = τ²/4 + det M.
 */
import type { Mat2 } from './linear';

/**
 * The matrix at trace `trace` and determinant `det` closest in shape to `A`.
 * On the same side of the parabola Δ = τ²/4 as `A`, its traceless part is
 * scaled, which keeps every eigenvector. Across or onto the parabola, the
 * symmetric part (p, q) is kept and the rotation r changes; when even r = 0 is
 * not enough, (p, q) is scaled up.
 */
export function retarget(A: Mat2, trace: number, det: number): Mat2 {
	const [a, b, c, d] = A;
	const half = trace / 2;
	const target = det - half * half; // det M wanted
	let p = (a - d) / 2;
	let q = (b + c) / 2;
	let r = (b - c) / 2;
	const current = r * r - p * p - q * q;
	if (current !== 0 && target !== 0 && Math.sign(current) === Math.sign(target)) {
		const k = Math.sqrt(target / current);
		p *= k;
		q *= k;
		r *= k;
	} else {
		const r2 = target + p * p + q * q;
		if (r2 >= 0) {
			r = (r < 0 ? -1 : 1) * Math.sqrt(r2);
		} else {
			// Need det M below −(p² + q²): stretch the symmetric part, no rotation.
			const s = Math.hypot(p, q);
			const want = Math.sqrt(-target);
			if (s > 0) {
				p *= want / s;
				q *= want / s;
			} else p = want;
			r = 0;
		}
	}
	return [half + p, q + r, q - r, half - p];
}
