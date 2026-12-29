import { countryName } from '../restaurant-cuisines/vocabulary.js';

/** The country shapes of What Restaurants Serve: SVG paths on a grid of about 20 km. */
export interface Outlines {
	scale: number;
	north: number;
	shapes: Record<string, { d: string; dot?: number[] }>;
}

/** Grid steps around a point that must agree: the outlines are only right to about one. */
const DOUBT = 2;

interface Shape {
	code: string;
	/** Closed rings as x, y, x, y … */
	rings: number[][];
	west: number;
	east: number;
	top: number;
	bottom: number;
	dot?: number[];
}

/** Reads the paths, rings of `M x y l dx dy …`, once. */
const read = new WeakMap<Outlines, Shape[]>();
function shapesOf(outlines: Outlines): Shape[] {
	const known = read.get(outlines);
	if (known) return known;
	const shapes = Object.entries(outlines.shapes).map(([code, { d, dot }]): Shape => {
		const rings = d
			.split('M')
			.slice(1)
			.map((ring) => {
				const at = ring.match(/-?\d+/g)!.map(Number);
				for (let i = 2; i < at.length; i++) at[i] += at[i - 2];
				return [...at, at[0], at[1]];
			});
		let [west, east, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
		for (const ring of rings)
			for (let i = 0; i < ring.length; i += 2) {
				[west, east] = [Math.min(west, ring[i]), Math.max(east, ring[i])];
				[top, bottom] = [Math.min(top, ring[i + 1]), Math.max(bottom, ring[i + 1])];
			}
		return { code, rings, west, east, top, bottom, dot };
	});
	read.set(outlines, shapes);
	return shapes;
}

/** Whether a point is inside a shape, holes left out. */
function inside({ rings, west, east, top, bottom }: Shape, x: number, y: number): boolean {
	if (x < west || x > east || y < top || y > bottom) return false;
	let odd = false;
	for (const r of rings)
		for (let i = 0; i + 3 < r.length; i += 2)
			if (
				r[i + 1] > y !== r[i + 3] > y &&
				x < r[i] + ((y - r[i + 1]) / (r[i + 3] - r[i + 1])) * (r[i + 2] - r[i])
			)
				odd = !odd;
	return odd;
}

/**
 * The country around a point, or undefined near a border or a small country, where the coarse
 * outlines could name the wrong one. A point just off the coast has its coast's country.
 */
export function countryAt(
	outlines: Outlines,
	{ lon, lat }: { lon: number; lat: number }
): string | undefined {
	const { scale, north } = outlines;
	const x = (lon + 180) * scale;
	const y = (north - lat) * scale;
	let found: string | undefined;
	for (const shape of shapesOf(outlines)) {
		const { code, dot } = shape;
		let near = !!dot && Math.hypot(dot[0] - x, dot[1] - y) < 2 * DOUBT;
		for (let i = -1; i <= 1 && !near; i++)
			for (let j = -1; j <= 1 && !near; j++) near = inside(shape, x + i * DOUBT, y + j * DOUBT);
		if (!near) continue;
		if (found) return undefined;
		found = code;
	}
	return found && countryName(found);
}
