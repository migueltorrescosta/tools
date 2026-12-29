import type { CuisineRow, Profile } from './data.js';

/** The plot's geometry, apart from the drawing so that it can be tested. */

/** How many of the commonest cuisines get a dot, besides those that stand out. */
const COMMON = 16;
/** A dot needs this many places, as standing out does; the picked cuisine is always there. */
const MIN_PLACES = 10;

/** The cuisines to draw: what stands out first, then the commonest. The order also sets which
 * labels win a place. */
export function scatterRows(
	{ cuisines, distinctive }: Profile,
	{ home, chosen }: { home: boolean; chosen: string }
): CuisineRow[] {
	const own = cuisines.filter((r) => r.home && r.places >= MIN_PLACES);
	const others = cuisines.filter((r) => !r.home && r.places >= MIN_PLACES);
	return [
		...new Set([
			...cuisines.filter((r) => r.id === chosen),
			...(home ? own : []),
			...distinctive,
			...others.slice(0, COMMON)
		])
	];
}

/** Log scales: equal steps are equal multiples, so the distance above the diagonal is how many
 * times the average a share is. A share under the lowest tick sits on the edge. */
export interface Axis {
	lo: number;
	hi: number;
	ticks: number[];
}
const NICE = [0.0001, 0.0002, 0.0005, 0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1];

export function axisFor(values: readonly number[]): Axis {
	const [min, max] = [Math.min(...values), Math.max(...values)];
	const lo = NICE.findLast((n) => n <= min) ?? NICE[0];
	const hi = NICE.find((n) => n >= max && n > lo) ?? 1;
	return { lo, hi, ticks: [0.0001, 0.001, 0.01, 0.1].filter((t) => t >= lo && t <= hi) };
}

/** The axis's map onto pixels from `from` to `to`. */
export const logScale =
	({ lo, hi }: Axis, from: number, to: number) =>
	(share: number): number =>
		from + ((to - from) * Math.log(Math.max(share, lo) / lo)) / Math.log(hi / lo);

export interface Box {
	left: number;
	top: number;
	right: number;
	bottom: number;
}
const overlap = (a: Box, b: Box) =>
	a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

export interface Dot {
	x: number;
	y: number;
	/** The label's width in px. */
	width: number;
}
export interface Label {
	x: number;
	y: number;
	anchor: 'start' | 'end' | 'middle';
}

/**
 * A place for each dot's label, in the order given: beside, above or below its dot, inside the
 * plot, over no other dot, label or `taken` box. null where there is none; the readout names
 * those dots.
 */
export function placeLabels(
	dots: readonly Dot[],
	plot: Box,
	taken: readonly Box[] = [],
	size = 12,
	radius = 5
): (Label | null)[] {
	const boxes: Box[] = [...taken];
	const marks = dots.map(({ x, y }) => ({
		left: x - radius,
		right: x + radius,
		top: y - radius,
		bottom: y + radius
	}));
	return dots.map(({ x, y, width }, i) => {
		const gap = radius + 3;
		const places: Label[] = [
			{ x: x + gap, y: y + size * 0.35, anchor: 'start' },
			{ x: x - gap, y: y + size * 0.35, anchor: 'end' },
			{ x, y: y - gap, anchor: 'middle' },
			{ x, y: y + gap + size * 0.75, anchor: 'middle' },
			// Then the corners.
			{ x: x + radius, y: y - radius - 1, anchor: 'start' },
			{ x: x + radius, y: y + radius + size * 0.8, anchor: 'start' },
			{ x: x - radius, y: y - radius - 1, anchor: 'end' },
			{ x: x - radius, y: y + radius + size * 0.8, anchor: 'end' }
		];
		for (const p of places) {
			const left = p.anchor === 'start' ? p.x : p.anchor === 'end' ? p.x - width : p.x - width / 2;
			const box = { left, right: left + width, top: p.y - size * 0.8, bottom: p.y + size * 0.25 };
			if (box.left < plot.left || box.right > plot.right) continue;
			if (box.top < plot.top || box.bottom > plot.bottom) continue;
			if (boxes.some((b) => overlap(b, box))) continue;
			if (marks.some((m, j) => j !== i && overlap(m, box))) continue;
			boxes.push(box);
			return p;
		}
		return null;
	});
}
