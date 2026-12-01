/** Scales, ticks and per-pixel envelopes for the AtLAST Sensitivity plots. */

/** A log₁₀ map from [d0, d1] onto [r0, r1]. */
export function logScale(d0: number, d1: number, r0: number, r1: number): (v: number) => number {
	const l0 = Math.log10(d0);
	const k = (r1 - r0) / (Math.log10(d1) - l0 || 1);
	return (v) => r0 + (Math.log10(v) - l0) * k;
}

/** Powers of ten in [lo, hi]; when fewer than two, the 1-2-5 steps too. */
export function decadeTicks(lo: number, hi: number): number[] {
	const out: number[] = [];
	for (let e = Math.ceil(Math.log10(lo)); e <= Math.floor(Math.log10(hi)); e++) out.push(10 ** e);
	if (out.length >= 2) return out;
	const fine: number[] = [];
	for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++)
		for (const m of [1, 2, 5]) {
			const t = m * 10 ** e;
			if (t >= lo && t <= hi) fine.push(t);
		}
	return fine;
}

const MIN = 60;
const HOUR = 3600;
const DAY = 86400;
const YEAR = 365.25 * DAY;
/** Durations people read at a glance. */
const TIME_STEPS = [
	1e-3,
	1e-2,
	0.1,
	1,
	10,
	MIN,
	10 * MIN,
	HOUR,
	10 * HOUR,
	DAY,
	10 * DAY,
	100 * DAY,
	YEAR,
	10 * YEAR,
	100 * YEAR,
	1000 * YEAR
];

/** Readable duration ticks in [lo, hi] seconds, at most `max` of them. */
export function timeTicks(lo: number, hi: number, max = 6): number[] {
	const all = TIME_STEPS.filter((t) => t >= lo && t <= hi);
	if (all.length < 2) return decadeTicks(lo, hi);
	const step = Math.ceil(all.length / max);
	return all.filter((_, i) => i % step === 0);
}

/** Lowest and highest value of the points in each pixel column, with the column's x. */
export interface Column {
	x: number;
	lo: number;
	hi: number;
}

/**
 * One column per pixel the points fall in, keeping the extremes, so features narrower than a
 * pixel (absorption lines) still show. Non-finite values count as `cap`.
 */
export function envelope(
	xs: ArrayLike<number>,
	value: (i: number) => number,
	sx: (x: number) => number,
	cap: number
): Column[] {
	const out: Column[] = [];
	let last: Column | undefined;
	for (let i = 0; i < xs.length; i++) {
		const px = Math.round(sx(xs[i]));
		let v = value(i);
		if (!Number.isFinite(v) || v > cap) v = cap;
		if (last && last.x === px) {
			if (v < last.lo) last.lo = v;
			if (v > last.hi) last.hi = v;
		} else {
			last = { x: px, lo: v, hi: v };
			out.push(last);
		}
	}
	return out;
}

/** An SVG area from the columns' highs left to right, back along their lows. */
export function bandPath(cols: readonly Column[], sy: (v: number) => number): string {
	if (!cols.length) return '';
	const top = cols.map((c) => `${c.x},${sy(c.hi).toFixed(1)}`);
	const bottom = cols.map((c) => `${c.x},${sy(c.lo).toFixed(1)}`).reverse();
	// A single column still needs width to show.
	if (cols.length === 1) top.push(`${cols[0].x + 1},${sy(cols[0].hi).toFixed(1)}`);
	return `M${top.join('L')}L${bottom.join('L')}Z`;
}
