/** Coordinates here are whole 1e-7 degrees, OpenStreetMap's own precision, so equal points compare equal. */
export const DEGREE = 1e7;

/** A box in degrees. */
export interface Box {
	west: number;
	south: number;
	east: number;
	north: number;
}

export type PartKind = 'point' | 'line' | 'ring';

const KINDS: Record<string, PartKind> = {
	POINT: 'point',
	MULTIPOINT: 'point',
	LINESTRING: 'line',
	MULTILINESTRING: 'line',
	POLYGON: 'ring',
	MULTIPOLYGON: 'ring'
};

const isLetter = (c: number) => c >= 65 && c <= 90;
const isNumber = (c: number) => (c >= 48 && c <= 57) || c === 45 || c === 46;

/**
 * Calls `visit` for each coordinate list of a WKT geometry, collections included, with its
 * points as lon, lat, lon, lat … The array is reused: copy what must last. Read by hand, as a
 * big city has a million points.
 */
export function eachPart(wkt: string, visit: (kind: PartKind, at: number[]) => void): void {
	const at: number[] = [];
	let kind: PartKind | undefined;
	for (let i = 0; i < wkt.length;) {
		const c = wkt.charCodeAt(i);
		if (isNumber(c)) {
			const start = i;
			let whole = 0;
			let places = -1;
			for (; i < wkt.length; i++) {
				const d = wkt.charCodeAt(i);
				if (d === 46) places = 0;
				else if (d >= 48 && d <= 57) {
					// Digits past the seventh are smaller than a centimetre.
					if (places < 7) whole = whole * 10 + d - 48;
					if (places >= 0 && places < 7) places++;
				} else if (d !== 45) break;
			}
			if (wkt[i] === 'e' || wkt[i] === 'E') {
				const rest = /^[-+\d.eE]+/.exec(wkt.slice(start, start + 40))![0];
				i = start + rest.length;
				at.push(Math.round(Number(rest) * DEGREE));
			} else {
				whole *= 10 ** (7 - Math.max(places, 0));
				at.push(c === 45 ? -whole : whole);
			}
		} else if (isLetter(c)) {
			const start = i;
			while (isLetter(wkt.charCodeAt(i))) i++;
			kind = KINDS[wkt.slice(start, i)];
		} else {
			if (c === 41 && at.length) {
				if (kind) visit(kind, at);
				at.length = 0;
			}
			i++;
		}
	}
}

/** Turns coordinates into metres east and north of a corner. Flat: fine for a few tens of km. */
export interface Frame {
	lon: number;
	lat: number;
	/** Metres per 1e-7 degree. */
	kx: number;
	ky: number;
}

/** Metres per degree of longitude and latitude at a latitude (WGS 84). */
export function metresPerDegree(lat: number): { x: number; y: number } {
	const a = (lat * Math.PI) / 180;
	return {
		x: 111412.84 * Math.cos(a) - 93.5 * Math.cos(3 * a) + 0.118 * Math.cos(5 * a),
		y: 111132.92 - 559.82 * Math.cos(2 * a) + 1.175 * Math.cos(4 * a)
	};
}

export function frameOf(box: Box): Frame {
	const m = metresPerDegree((box.south + box.north) / 2);
	return {
		lon: Math.round(box.west * DEGREE),
		lat: Math.round(box.south * DEGREE),
		kx: m.x / DEGREE,
		ky: m.y / DEGREE
	};
}

/** Width and height in metres. */
export function sizeOf(box: Box): { width: number; height: number } {
	const m = metresPerDegree((box.south + box.north) / 2);
	return { width: (box.east - box.west) * m.x, height: (box.north - box.south) * m.y };
}

export function areaKm2(box: Box): number {
	const { width, height } = sizeOf(box);
	return (width * height) / 1e6;
}

/** The box with `metres` more on every side. */
export function widen(box: Box, metres: number): Box {
	const m = metresPerDegree((box.south + box.north) / 2);
	return {
		west: box.west - metres / m.x,
		east: box.east + metres / m.x,
		south: box.south - metres / m.y,
		north: box.north + metres / m.y
	};
}

export const contains = (outer: Box, inner: Box): boolean =>
	inner.west >= outer.west &&
	inner.east <= outer.east &&
	inner.south >= outer.south &&
	inner.north <= outer.north;

export const overlaps = (a: Box, b: Box): boolean =>
	a.west < b.east && b.west < a.east && a.south < b.north && b.south < a.north;
