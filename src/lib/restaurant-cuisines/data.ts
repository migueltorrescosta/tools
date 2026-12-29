import { cuisineLabel, homeCuisines, splitCuisines, UNNAMED } from './vocabulary.js';
import type { Row } from '#lib/qlever.js';

/** How many places, and how many of those belong to a chain. */
export type Count = [all: number, chains: number];

export interface Country {
	/** Restaurants and fast-food places, tagged with a cuisine or not. */
	places: Count;
	tagged: Count;
	/** Places serving the country's own cuisine, each counted once. */
	home: Count;
	/** Places tagged `regional`, `local` or both, each counted once. */
	unnamed: Count;
	cuisines: Record<string, Count>;
}
/** By ISO alpha-2 code. */
export type Dataset = Record<string, Country>;

/** all: every branch of a chain counts; independent: chains left out. */
export type Scope = 'all' | 'independent';
const pick = ([all, chains]: Count, scope: Scope) => (scope === 'all' ? all : all - chains);

/** Tagged places a country needs before its shares are shown. */
export const MIN_TAGGED = 300;
/** Places a cuisine needs in a country before it can count as distinctive there. */
const MIN_PLACES = 10;
/** Places a cuisine needs worldwide to be offered in the map's list. */
const MIN_WORLD = 100;

/** A cuisine's count; the id can come from the page's link, so it may name anything. */
const countOf = ({ cuisines }: Country, id: string): Count =>
	Object.hasOwn(cuisines, id) ? cuisines[id] : [0, 0];

const zero = (): Count => [0, 0];
const add = (to: Count, n: number, chains: number) => {
	to[0] += n;
	to[1] += chains;
};

/** Fold the answer's rows (country, raw cuisine or null, places, chain places) into counts. */
export function foldRows(rows: Row[]): Dataset {
	const data: Dataset = {};
	const world = new Map<string, number>();
	for (const [cc, raw, n, chains] of rows) {
		const [all, branded] = [Number(n), Number(chains)];
		if (
			!cc ||
			n === null ||
			chains === null ||
			!Number.isInteger(all) ||
			!Number.isInteger(branded)
		)
			throw new Error('Unexpected row');
		const country = (data[cc] ??= {
			places: zero(),
			tagged: zero(),
			home: zero(),
			unnamed: zero(),
			cuisines: Object.create(null)
		});
		add(country.places, all, branded);
		const ids = raw === null ? [] : splitCuisines(raw);
		if (!ids.length) continue;
		add(country.tagged, all, branded);
		for (const id of ids) {
			add((country.cuisines[id] ??= zero()), all, branded);
			world.set(id, (world.get(id) ?? 0) + all);
		}
		const home = homeCuisines(cc);
		if (ids.some((id) => home.includes(id))) add(country.home, all, branded);
		if (ids.some((id) => UNNAMED.has(id))) add(country.unnamed, all, branded);
	}
	// Thousands of one-off values would fill the browser's storage and never show.
	const keep = new Set([...world].filter(([, n]) => n >= MIN_WORLD).map(([id]) => id));
	for (const { cuisines } of Object.values(data))
		for (const id in cuisines) if (cuisines[id][0] >= MIN_PLACES) keep.add(id);
	for (const { cuisines } of Object.values(data))
		for (const id in cuisines) if (!keep.has(id)) delete cuisines[id];
	return data;
}

/** Countries with enough tagged places, by code. */
export const shownCountries = (data: Dataset, scope: Scope): string[] =>
	Object.keys(data).filter((cc) => pick(data[cc].tagged, scope) >= MIN_TAGGED);

const shareOf = (country: Country, id: string, scope: Scope) =>
	pick(countOf(country, id), scope) / pick(country.tagged, scope);

/** Each cuisine's average share over the shown countries, every country weighing the same. */
export function averageShares(data: Dataset, scope: Scope): Map<string, number> {
	const shown = shownCountries(data, scope);
	const sum = new Map<string, number>();
	for (const cc of shown)
		for (const id in data[cc].cuisines)
			sum.set(id, (sum.get(id) ?? 0) + shareOf(data[cc], id, scope) / shown.length);
	return sum;
}

export interface CuisineRow {
	id: string;
	label: string;
	places: number;
	/** Of the country's tagged places in the scope. */
	share: number;
	/** The average share over the shown countries. */
	average: number;
	/** One of the country's own cuisines. */
	home: boolean;
}

export interface Profile {
	places: number;
	tagged: number;
	/** The country's own cuisine; null where we know no name for it. */
	home: { label: string; places: number; share: number } | null;
	/** Places tagged `regional` or `local`, which name no cuisine. */
	unnamed: { places: number; share: number };
	/** Every named cuisine, commonest first. */
	cuisines: CuisineRow[];
	/** The cuisines furthest above their average, furthest first; the country's own left out. */
	distinctive: CuisineRow[];
}

/** What a country's places serve, or null when too few of them are tagged. */
export function profileOf(
	data: Dataset,
	averages: ReadonlyMap<string, number>,
	cc: string,
	scope: Scope,
	size = 12
): Profile | null {
	const country = data[cc];
	const tagged = country ? pick(country.tagged, scope) : 0;
	if (tagged < MIN_TAGGED) return null;
	const own = homeCuisines(cc);
	const rows = Object.keys(country.cuisines)
		.filter((id) => !UNNAMED.has(id))
		.map((id) => ({
			id,
			label: cuisineLabel(id),
			places: pick(country.cuisines[id], scope),
			share: shareOf(country, id, scope),
			average: averages.get(id) ?? 0,
			home: own.includes(id)
		}))
		.filter((r) => r.places > 0)
		.sort((a, b) => b.places - a.places || (a.id < b.id ? -1 : 1));
	// The share over the average, both pulled towards the average: as if 20 more places followed
	// it, and the average were 0.2 points higher. Otherwise a handful of rare places would win.
	const score = (r: CuisineRow) =>
		(r.places + 20 * r.average) / (tagged + 20) / (r.average + 0.002);
	const homePlaces = pick(country.home, scope);
	const unnamedPlaces = pick(country.unnamed, scope);
	return {
		places: pick(country.places, scope),
		tagged,
		home: own.length
			? {
					label: own.map(cuisineLabel).join(' or '),
					places: homePlaces,
					share: homePlaces / tagged
				}
			: null,
		unnamed: { places: unnamedPlaces, share: unnamedPlaces / tagged },
		cuisines: rows,
		distinctive: rows
			.filter((r) => !r.home && r.places >= Math.max(MIN_PLACES, 0.005 * tagged))
			.filter((r) => score(r) > 1)
			.sort((a, b) => score(b) - score(a))
			.slice(0, size)
	};
}

/** Each shown country's share of places serving a cuisine, largest first. */
export function sharesByCountry(
	data: Dataset,
	id: string,
	scope: Scope
): { cc: string; places: number; share: number }[] {
	return shownCountries(data, scope)
		.map((cc) => ({
			cc,
			places: pick(countOf(data[cc], id), scope),
			share: shareOf(data[cc], id, scope)
		}))
		.sort((a, b) => b.share - a.share || (a.cc < b.cc ? -1 : 1));
}

/** Countries a cuisine has to show up in, at 0.5% or more, for the map to open on it: as many as
 * the longest list of highest shares has rows. */
const OPENING_COUNTRIES = 10;

/**
 * The cuisine the map opens on: the first of the country's two headline stand-outs that enough
 * countries serve, else pizza, which every country does. A map of a cuisine served in one country
 * is empty.
 */
export function openingCuisine(data: Dataset, cc: string, scope: Scope): string {
	const profile = profileOf(data, averageShares(data, scope), cc, scope);
	const served = (id: string) =>
		sharesByCountry(data, id, scope).filter((r) => r.share >= SHARE_STEPS[1]).length;
	return headliners(profile).find((id) => served(id) >= OPENING_COUNTRIES) ?? 'pizza';
}

/** The cuisines the country's headline names: the two that stand out most. */
export const headliners = (profile: Profile | null): string[] =>
	(profile?.distinctive ?? []).slice(0, 2).map((r) => r.id);

/** The cuisines the map offers, by label. */
export function cuisineOptions(data: Dataset): { value: string; label: string }[] {
	const world = new Map<string, number>();
	for (const { cuisines } of Object.values(data))
		for (const id in cuisines) world.set(id, (world.get(id) ?? 0) + cuisines[id][0]);
	return [...world]
		.filter(([, n]) => n >= MIN_WORLD)
		.map(([value]) => ({ value, label: cuisineLabel(value) }))
		.sort((a, b) => a.label.localeCompare(b.label, 'en'));
}

/** The map's shades: a share falls in the last step it reaches. */
export const SHARE_STEPS = [0, 0.005, 0.01, 0.03, 0.1, 0.2, 0.3] as const;
export const stepOf = (share: number): number =>
	SHARE_STEPS.reduce<number>((step, from, i) => (share >= from ? i : step), 0);

export function formatShare(share: number): string {
	const p = share * 100;
	if (p === 0) return '0%';
	if (p < 0.1) return '<0.1%';
	return `${p.toFixed(p < 10 ? 1 : 0)}%`;
}
