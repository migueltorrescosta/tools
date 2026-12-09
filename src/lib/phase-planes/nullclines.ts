/**
 * Zero contours of a scalar function on a grid by marching squares (the 2D case
 * of Lorensen and Cline 1987), each edge crossing refined by bisection.
 * A sign change across a pole (−x/y at y = 0) is not a crossing: bisection along
 * the edge must find |f| shrinking.
 */
import type { Box } from './ode';

/** Segments as flat [x1, y1, x2, y2, …]. */
export function contour(fn: (x: number, y: number) => number, box: Box, n = 160): number[] {
	const w = box.maxX - box.minX;
	const h = box.maxY - box.minY;
	const nx = n;
	const ny = Math.max(2, Math.round((n * h) / w));
	const dx = w / nx;
	const dy = h / ny;
	const v = new Float64Array((nx + 1) * (ny + 1));
	for (let j = 0; j <= ny; j++)
		for (let i = 0; i <= nx; i++) v[j * (nx + 1) + i] = fn(box.minX + i * dx, box.minY + j * dy);
	const out: number[] = [];

	/**
	 * The crossing on the edge from (x1, y1, a) to (x2, y2, b), or null. Bisection homes in
	 * on a root, where |f| shrinks, or on a pole, where it grows: only the first counts.
	 */
	const cross = (
		x1: number,
		y1: number,
		a: number,
		x2: number,
		y2: number,
		b: number
	): [number, number] | null => {
		if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
		let lo = 0;
		let hi = 1;
		let flo = a;
		let fhi = b;
		let fm = a;
		for (let k = 0; k < 10; k++) {
			const mid = (lo + hi) / 2;
			fm = fn(x1 + mid * (x2 - x1), y1 + mid * (y2 - y1));
			if (!Number.isFinite(fm)) return null;
			if (fm >= 0 === flo >= 0) {
				lo = mid;
				flo = fm;
			} else {
				hi = mid;
				fhi = fm;
			}
		}
		if (!(Math.abs(fm) <= 0.05 * Math.max(Math.abs(a), Math.abs(b)))) return null;
		const u = flo === fhi ? (lo + hi) / 2 : lo + ((hi - lo) * flo) / (flo - fhi);
		return [x1 + u * (x2 - x1), y1 + u * (y2 - y1)];
	};

	for (let j = 0; j < ny; j++)
		for (let i = 0; i < nx; i++) {
			const x0 = box.minX + i * dx;
			const y0 = box.minY + j * dy;
			const x1 = x0 + dx;
			const y1 = y0 + dy;
			const a = v[j * (nx + 1) + i];
			const b = v[j * (nx + 1) + i + 1];
			const c = v[(j + 1) * (nx + 1) + i + 1];
			const d = v[(j + 1) * (nx + 1) + i];
			// Edges in order: bottom, right, top, left. A zero corner counts as positive, so each
			// crossing is found on exactly one of its two edges.
			const pa = a >= 0;
			const pb = b >= 0;
			const pc = c >= 0;
			const pd = d >= 0;
			if (pa === pb && pb === pc && pc === pd) continue;
			const pts: [number, number][] = [];
			const edge = (
				p: boolean,
				q: boolean,
				ax: number,
				ay: number,
				av: number,
				bx: number,
				by: number,
				bv: number
			) => {
				if (p === q) return;
				const z = cross(ax, ay, av, bx, by, bv);
				if (z) pts.push(z);
			};
			edge(pa, pb, x0, y0, a, x1, y0, b);
			edge(pb, pc, x1, y0, b, x1, y1, c);
			edge(pc, pd, x1, y1, c, x0, y1, d);
			edge(pd, pa, x0, y1, d, x0, y0, a);
			if (pts.length === 2) out.push(...pts[0], ...pts[1]);
			else if (pts.length === 4) {
				// Saddle cell: join by the sign at the centre.
				const centre = fn(x0 + dx / 2, y0 + dy / 2) >= 0;
				if (centre === pa) out.push(...pts[0], ...pts[1], ...pts[2], ...pts[3]);
				else out.push(...pts[0], ...pts[3], ...pts[1], ...pts[2]);
			}
		}
	return out;
}
