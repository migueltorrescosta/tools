import { areaKm2, metresPerDegree, sizeOf, type Box } from './geometry.js';
import { kindOf, type Kind } from './kinds.js';
import { MAX_WALK } from './distance.js';

/** The largest area searched, in km². Measured; see docs/near-everything.md. */
export const LIMIT = { desktop: 150, phone: 50 } as const;
/** The longest side, in km. A strip can be long and still small: 150 km² reach round the planet. */
export const MAX_SIDE = 30;
/** Kinds at once: they fit one row with their names readable, and each costs the server a query. */
export const MAX_KINDS = 6;
export const MIN_WALK = 100;
export const WALK_STEP = 50;
export const DEFAULT_WALK = 500;

export interface Pick extends Kind {
	within: number;
}

/** A box of a given area around a point, as wide for its height as the map. */
export function boxAround(
	{ lon, lat }: { lon: number; lat: number },
	km2: number,
	{ width, height }: { width: number; height: number }
): Box {
	const m = metresPerDegree(lat);
	const metres = Math.sqrt((km2 * 1e6) / (width * height));
	const dx = (width * metres) / 2 / m.x;
	const dy = (height * metres) / 2 / m.y;
	return { west: lon - dx, east: lon + dx, south: lat - dy, north: lat + dy };
}

/** How much to show of a city at first: a large one up to the limit, a town less. */
export const firstArea = (population: number | undefined, limit: number): number =>
	Math.min(
		0.95 * limit,
		!population || population < 100_000 ? 30 : population < 500_000 ? 80 : Infinity
	);

/** The longer side of a box in km. */
export function sideOf(box: Box): number {
	const { width, height } = sizeOf(box);
	return Math.max(width, height) / 1000;
}

export const fits = (box: Box, limit: number): boolean =>
	areaKm2(box) <= limit && sideOf(box) <= MAX_SIDE;

/** The box, or its middle when it is over the limit or too long. */
export function within(box: Box, limit: number): Box {
	if (fits(box, limit)) return box;
	const centre = { lon: (box.west + box.east) / 2, lat: (box.south + box.north) / 2 };
	const { width, height } = sizeOf(box);
	const most = 990 * MAX_SIDE;
	const shape = { width: Math.min(width, most), height: Math.min(height, most) };
	return boxAround(centre, Math.min(0.95 * limit, (shape.width * shape.height) / 1e6), shape);
}

export interface Link {
	place: string;
	area: Box | null;
	picks: Pick[] | null;
}

const rounded = (metres: number) =>
	Math.min(MAX_WALK, Math.max(MIN_WALK, Math.round(metres / WALK_STEP) * WALK_STEP));

/** The page's state as link parameters. */
export function writeLink({ place, area, picks }: Link): URLSearchParams {
	const q = new URLSearchParams();
	if (area) {
		if (place) q.set('city', place);
		q.set(
			'area',
			[area.west, area.south, area.east, area.north].map((x) => +x.toFixed(5)).join(',')
		);
	}
	for (const p of picks ?? []) q.append('near', `${p.within}:${p.id}`);
	return q;
}

/** Reads a link; whatever makes no sense is left out. `picks` is null when the link names none. */
export function readLink(q: URLSearchParams): Link {
	const [west, south, east, north] = (q.get('area') ?? '').split(',').map(Number);
	const good =
		[west, south, east, north].every(Number.isFinite) &&
		west < east &&
		south < north &&
		west >= -180 &&
		east <= 180 &&
		south >= -85 &&
		north <= 85;
	const picks = new Map<string, Pick>();
	for (const text of q.getAll('near')) {
		const cut = text.indexOf(':');
		const metres = Number(text.slice(0, cut));
		const kind = kindOf(text.slice(cut + 1));
		if (cut > 0 && metres > 0 && kind && picks.size < MAX_KINDS)
			picks.set(kind.id, { ...kind, within: rounded(metres) });
	}
	return {
		place: (q.get('city') ?? '').slice(0, 100),
		area: good ? { west, south, east, north } : null,
		picks: picks.size ? [...picks.values()] : null
	};
}

/** "96 km²", "4.2 km²", "under 0.1 km²". */
export function formatArea(km2: number): string {
	if (km2 < 0.1) return 'under 0.1 km²';
	const shown = km2 < 9.95 ? +km2.toFixed(1) : Math.round(km2);
	return `${shown.toLocaleString('en-GB')} km²`;
}

/** "350 m", "1.0 km", "1.05 km". */
export const formatWalk = (metres: number): string => {
	const shown = Math.round(metres / 10) * 10;
	return shown < 1000 ? `${shown} m` : `${(shown / 1000).toFixed(2).replace(/0$/, '')} km`;
};

/** A measured walk to 10 m, rounded up when it is over the longest one, so 503 m never reads 500 m. */
export const formatMeasured = (metres: number, longest: number): string =>
	formatWalk(metres > longest ? Math.ceil(metres / 10) * 10 : metres);
