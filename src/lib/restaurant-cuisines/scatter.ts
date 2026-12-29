import type { CuisineRow, Profile } from './data.js';

/** The plot's geometry, apart from the drawing so that it can be tested. */

/** How many of the commonest cuisines get a dot, besides those that stand out. */
const COMMON = 8;
/** A dot needs this many places, as standing out does; the picked cuisine is always there. */
const MIN_PLACES = 10;

/** The cuisines to draw. First those in `named`, whose labels always show; then the country's own,
 * what stands out and the commonest. The order also sets which labels win a place. */
export function scatterRows(
	{ cuisines, distinctive }: Profile,
	{ home, named }: { home: boolean; named: readonly string[] }
): CuisineRow[] {
	const own = cuisines.filter((r) => r.home && r.places >= MIN_PLACES);
	const others = cuisines.filter((r) => !r.home && r.places >= MIN_PLACES);
	return [
		...new Set([
			...named.flatMap((id) => cuisines.filter((r) => r.id === id)),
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
	/** Too far from its dot to belong to it without a line. */
	away: boolean;
}

/** How far a label can be from its dot, nearest first: beside, above, below, then the corners. */
function spots({ x, y, width }: Dot, size: number, radius: number, away: number): (Label & Box)[] {
	const gap = radius + 3 + away;
	const near = radius + away;
	const places: Omit<Label, 'away'>[] = [
		{ x: x + gap, y: y + size * 0.35, anchor: 'start' },
		{ x: x - gap, y: y + size * 0.35, anchor: 'end' },
		{ x, y: y - gap, anchor: 'middle' },
		{ x, y: y + gap + size * 0.75, anchor: 'middle' },
		{ x: x + near, y: y - near - 1, anchor: 'start' },
		{ x: x + near, y: y + near + size * 0.8, anchor: 'start' },
		{ x: x - near, y: y - near - 1, anchor: 'end' },
		{ x: x - near, y: y + near + size * 0.8, anchor: 'end' }
	];
	return places.map((p) => {
		const left = p.anchor === 'start' ? p.x : p.anchor === 'end' ? p.x - width : p.x - width / 2;
		return {
			...p,
			away: away > 0,
			left,
			right: left + width,
			top: p.y - size * 0.8,
			bottom: p.y + size * 0.25
		};
	});
}

const LEVEL = { height: 6, gap: 10 };
/**
 * Whether a label reads as belonging to another dot than its own: one nearer to its words, or one
 * level with them just past an end.
 */
export function readsAsAnother(label: Box, own: Dot, dots: readonly Dot[]): boolean {
	const across = ({ x }: Dot) => Math.max(label.left - x, 0, x - label.right);
	const far = (d: Dot) => Math.hypot(across(d), Math.max(label.top - d.y, 0, d.y - label.bottom));
	const middle = (label.top + label.bottom) / 2;
	return dots.some(
		(d) =>
			d !== own &&
			(far(d) < far(own) || (Math.abs(d.y - middle) <= LEVEL.height && across(d) <= LEVEL.gap))
	);
}

/**
 * A place for each dot's label, in the order given, inside the plot, over no other label and not
 * to be taken for another dot's. The
 * first `named` labels always get one: together they take the places that cover the fewest dots and are
 * least mistaken for another's, a little away from their own if need be. The others are left out where nothing is free (null);
 * pointing at their dot names them.
 */
export function placeLabels(
	dots: readonly Dot[],
	plot: Box,
	named = 0,
	size = 12,
	radius = 5
): (Label | null)[] {
	const marks = dots.map(({ x, y }) => ({
		left: x - radius,
		right: x + radius,
		top: y - radius,
		bottom: y + radius
	}));
	const inside = (b: Box) =>
		b.left >= plot.left && b.right <= plot.right && b.top >= plot.top && b.bottom <= plot.bottom;
	const covered = (b: Box, own: number) =>
		marks.filter((m, j) => j !== own && overlap(m, b)).map((m) => marks.indexOf(m));

	const choices = dots.slice(0, named).map((dot, i) =>
		[0, 8, 18]
			.flatMap((away, far) => spots(dot, size, radius, away).map((b) => ({ ...b, far })))
			.filter(inside)
			.map((b) => ({
				...b,
				// Another named dot must stay visible; any other may be covered at a price.
				cost:
					covered(b, i).reduce((n, j) => n + (j < named ? 100 : 4), 3 * b.far) +
					(readsAsAnother(b, dot, dots) ? 12 : 0)
			}))
			.sort((a, b) => a.cost - b.cost)
	);
	let best: { cost: number; places: (Label & Box)[] } = { cost: Infinity, places: [] };
	const search = (i: number, cost: number, places: (Label & Box)[]) => {
		if (cost >= best.cost) return;
		if (i === choices.length) {
			best = { cost, places };
			return;
		}
		for (const c of choices[i])
			if (!places.some((p) => overlap(p, c))) search(i + 1, cost + c.cost, [...places, c]);
	};
	search(0, 0, []);

	const taken: Box[] = [...best.places];
	return dots.map((dot, i) => {
		if (i < named) return best.places[i] ?? null;
		const place = spots(dot, size, radius, 0).find(
			(b) =>
				inside(b) &&
				!taken.some((t) => overlap(t, b)) &&
				!covered(b, i).length &&
				!readsAsAnother(b, dot, dots)
		);
		if (place) taken.push(place);
		return place ?? null;
	});
}

/** Whether words centred on (x, y) and turned by `turn` degrees stay clear of dots and labels. */
export function isFree(
	{ x, y, turn }: { x: number; y: number; turn: number },
	width: number,
	dots: readonly Dot[],
	labels: readonly (Label | null)[],
	plot: Box,
	size = 12,
	radius = 5
): boolean {
	const [cos, sin] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
	// Points along the words, each standing for a letter's box.
	const letters = Array.from({ length: Math.ceil(width / 8) + 1 }, (_, i) => {
		const along = -width / 2 + (i * width) / Math.ceil(width / 8);
		const [cx, cy] = [x + along * cos + 4 * sin, y + along * sin - 4 * cos];
		return { left: cx - 5, right: cx + 5, top: cy - size / 2, bottom: cy + size / 2 };
	});
	const others: Box[] = [
		...dots.map((d) => ({
			left: d.x - radius,
			right: d.x + radius,
			top: d.y - radius,
			bottom: d.y + radius
		})),
		...labels.flatMap((l, i) => {
			if (!l) return [];
			const w = dots[i].width;
			const left = l.anchor === 'start' ? l.x : l.anchor === 'end' ? l.x - w : l.x - w / 2;
			return [{ left, right: left + w, top: l.y - size * 0.8, bottom: l.y + size * 0.25 }];
		})
	];
	return letters.every(
		(b) =>
			b.left >= plot.left &&
			b.right <= plot.right &&
			b.top >= plot.top &&
			b.bottom <= plot.bottom &&
			!others.some((o) => overlap(o, b))
	);
}
