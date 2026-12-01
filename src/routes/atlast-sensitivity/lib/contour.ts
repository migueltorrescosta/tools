/** Contour lines over a grid by marching squares, and readable levels for them. */

/** A piece of a contour line, in grid coordinates (column, row), fractional. */
export interface Segment {
	x1: number;
	y1: number;
	x2: number;
	y2: number;
}

/**
 * Segments of the level-`level` contour of `z` (row-major, `rows` × `cols`). Saddles are split
 * by the cell's mean, so lines never cross.
 */
export function contourSegments(
	z: ArrayLike<number>,
	rows: number,
	cols: number,
	level: number
): Segment[] {
	const out: Segment[] = [];
	const at = (r: number, c: number) => z[r * cols + c];
	// Where along an edge from value p to value q the level falls (0..1).
	const t = (p: number, q: number) => (level - p) / (q - p);
	for (let r = 0; r < rows - 1; r++)
		for (let c = 0; c < cols - 1; c++) {
			const a = at(r, c); // top left
			const b = at(r, c + 1); // top right
			const d = at(r + 1, c); // bottom left
			const e = at(r + 1, c + 1); // bottom right
			const top = a > level !== b > level ? { x: c + t(a, b), y: r } : null;
			const right = b > level !== e > level ? { x: c + 1, y: r + t(b, e) } : null;
			const bottom = d > level !== e > level ? { x: c + t(d, e), y: r + 1 } : null;
			const left = a > level !== d > level ? { x: c, y: r + t(a, d) } : null;
			const seg = (p: { x: number; y: number }, q: { x: number; y: number }) =>
				out.push({ x1: p.x, y1: p.y, x2: q.x, y2: q.y });
			const crossings = [top, right, bottom, left].filter((p) => p !== null);
			if (crossings.length === 2) seg(crossings[0], crossings[1]);
			else if (crossings.length === 4) {
				// Saddle: the corners above the level are diagonal. If the middle is above too, they
				// join through it and the lines cut off the two corners below.
				const aAbove = a > level;
				const middleAbove = (a + b + d + e) / 4 > level;
				if (aAbove === middleAbove) {
					seg(top!, right!); // around the top-right corner
					seg(bottom!, left!); // around the bottom-left corner
				} else {
					seg(top!, left!); // around the top-left corner
					seg(right!, bottom!); // around the bottom-right corner
				}
			}
		}
	return out;
}

/** Contour levels in [lo, hi] on the 1-2-5 sequence; decades only when that gives too many. */
export function niceLevels(lo: number, hi: number, max = 7): number[] {
	if (!(hi > lo) || lo <= 0) return [];
	const pick = (mantissas: number[]) => {
		const out: number[] = [];
		for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++)
			for (const m of mantissas) {
				const v = m * 10 ** e;
				if (v > lo && v < hi) out.push(v);
			}
		return out;
	};
	const fine = pick([1, 2, 5]);
	if (fine.length <= max) return fine;
	const coarse = pick([1, 3]);
	if (coarse.length <= max) return coarse;
	const decades = pick([1]);
	const step = Math.ceil(decades.length / max);
	return decades.filter((_, i) => i % step === 0);
}

const MIN = 60;
const HOUR = 3600;
const DAY = 86400;
/** Round durations, seconds. */
const DURATIONS = [
	1,
	2,
	5,
	10,
	20,
	30,
	MIN,
	2 * MIN,
	5 * MIN,
	10 * MIN,
	20 * MIN,
	30 * MIN,
	HOUR,
	2 * HOUR,
	5 * HOUR,
	10 * HOUR,
	DAY,
	2 * DAY,
	5 * DAY,
	10 * DAY,
	30 * DAY,
	100 * DAY,
	365.25 * DAY,
	3652.5 * DAY
];

/** Contour levels in [lo, hi] seconds on round durations, thinned evenly to at most `max`. */
export function durationLevels(lo: number, hi: number, max = 7): number[] {
	const inside = DURATIONS.filter((t) => t > lo && t < hi);
	if (inside.length === 0) return niceLevels(lo, hi, max);
	const step = Math.ceil(inside.length / max);
	return inside.filter((_, i) => i % step === 0);
}
