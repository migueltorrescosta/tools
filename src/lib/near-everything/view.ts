import { areaKm2, metresPerDegree, sizeOf, type Box } from './geometry.js';
import { kindOf, type Kind } from './kinds.js';
import { MAX_WALK } from './distance.js';

/** The largest area searched, in km². Measured; see docs/near-everything.md. */
export const LIMIT = { desktop: 150, phone: 50 } as const;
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

/** The box, or its middle when it is over the limit. */
export function within(box: Box, limit: number): Box {
	if (areaKm2(box) <= limit) return box;
	const centre = { lon: (box.west + box.east) / 2, lat: (box.south + box.north) / 2 };
	return boxAround(centre, 0.95 * limit, sizeOf(box));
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

/** "12%", or "under 1%" for a little and "over 99%" for nearly all. */
export function formatShare(share: number): string {
	if (share > 0 && share < 0.01) return 'under 1%';
	if (share < 1 && share > 0.99) return 'over 99%';
	return `${Math.round(share * 100)}%`;
}

/** "350 m", "1.2 km". */
export const formatWalk = (metres: number): string =>
	metres < 995 ? `${Math.round(metres / 10) * 10} m` : `${(metres / 1000).toFixed(1)} km`;
