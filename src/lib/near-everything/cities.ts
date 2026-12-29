import type { Row } from '../qlever.js';
import { eachPart, DEGREE, metresPerDegree } from './geometry.js';
import { literal, PREFIXES } from './query.js';

export interface City {
	/** The OpenStreetMap address, such as https://www.openstreetmap.org/node/265958490. */
	id: string;
	/** English name where there is one. */
	name: string;
	/** The local name, when it differs. */
	local?: string;
	population?: number;
	lon: number;
	lat: number;
}

/** Letters people type without their accent. */
const ACCENTS: Record<string, string> = {
	a: 'aáàâãäåāăąạảấầậắằ',
	c: 'cçćč',
	d: 'dďđð',
	e: 'eéèêëēėęěếềệ',
	g: 'gğģ',
	i: 'iíìîïīįıİị',
	k: 'kķ',
	l: 'lłľĺļ',
	n: 'nñńňņ',
	o: 'oóòôõöøōőơọốồộớờ',
	r: 'rřŕ',
	s: 'sśšşșß',
	t: 'tťţț',
	u: 'uúùûüūůűųưụứừ',
	y: 'yýÿỳ',
	z: 'zźżž'
};

/** Lower case without accents, for comparing. */
export const fold = (text: string) =>
	text
		.toLowerCase()
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.replace(/ł/g, 'l')
		.replace(/ø/g, 'o')
		.replace(/đ/g, 'd')
		.replace(/ß/g, 'ss')
		.trim();

/** Lower case, with Turkish İ and ı as a plain i: lowering İ leaves its dot as a loose mark. */
const lower = (text: string) =>
	text
		.trim()
		.toLowerCase()
		.normalize('NFC')
		.replace(/i\u0307|ı/g, 'i');

/** A pattern that finds names starting with `text`, accents and hyphens aside. */
export function namePattern(text: string): string {
	return (
		'^' +
		[...lower(text)]
			.map((c) => {
				const base = c.normalize('NFD')[0];
				// An accent the visitor did type narrows the search to it.
				if (c === base && ACCENTS[c]) return `[${ACCENTS[c]}]`;
				if (/[\s-]/.test(c)) return '[ -]';
				if (/['’]/.test(c)) return `['’]`;
				// Only ASCII signs mean something in a pattern; the server refuses other escapes, such
				// as one before a Devanagari vowel sign.
				return /[!-/:-@[-`{-~]/.test(c) ? `\\${c}` : c;
			})
			.join('')
	);
}

/** Cities and towns by the start of their local or English name, the largest first. */
export function citiesQuery(text: string): string {
	const pattern = literal(namePattern(text));
	return `${PREFIXES}
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
SELECT ?s (SAMPLE(?name) AS ?n) (SAMPLE(?en) AS ?e) (MAX(xsd:integer(?pop)) AS ?size) (SAMPLE(geof:centroid(?g)) AS ?at) WHERE {
  VALUES ?p { "city" "town" }
  ?s osmkey:place ?p ; osmkey:name ?name ; geo:hasGeometry/geo:asWKT ?g .
  OPTIONAL { ?s <https://www.openstreetmap.org/wiki/Key:name:en> ?en }
  OPTIONAL { ?s osmkey:population ?pop }
  FILTER (REGEX(?name, ${pattern}, "i") || REGEX(?en, ${pattern}, "i"))
} GROUP BY ?s ORDER BY DESC(?size) LIMIT 20`;
}

const ID = /^https:\/\/www\.openstreetmap\.org\/(node|way|relation)\/\d+$/;

function km(a: City, b: City): number {
	const m = metresPerDegree((a.lat + b.lat) / 2);
	return Math.hypot((a.lon - b.lon) * m.x, (a.lat - b.lat) * m.y) / 1000;
}

/** The cities of an answer. One mapped both as a point and as an outline is listed once. */
export function readCities(rows: readonly Row[], most = 8): City[] {
	const cities: City[] = [];
	for (const [id, names, english, size, wkt] of rows) {
		if (!id || !ID.test(id) || !names) continue;
		// Some have several local names in one tag.
		const local = names.split(';')[0].trim();
		let place: number[] = [];
		eachPart(wkt ?? '', (_, at) => (place = at.map((v) => v / DEGREE)));
		if (place.length < 2) continue;
		const name = english || local;
		const city: City = {
			id,
			name,
			...(local !== name ? { local } : {}),
			...(Number(size) > 0 ? { population: Number(size) } : {}),
			lon: place[0],
			lat: place[1]
		};
		const twin = cities.find(
			(c) =>
				[c.name, c.local].some((x) => x && [name, local].some((y) => fold(x) === fold(y))) &&
				km(c, city) < 20
		);
		if (!twin) cities.push(city);
		else if (id.includes('/node/') && !twin.id.includes('/node/')) {
			// The point sits in the centre; an outline's middle can be in the fields.
			Object.assign(twin, { id, lon: city.lon, lat: city.lat });
		}
	}
	return cities.slice(0, most);
}

/** The state or region and the country around each city. Slower than the search, so asked after it. */
export const regionsQuery = (cities: readonly City[]) => `${PREFIXES}
SELECT ?s ?l ?name ?en WHERE {
  VALUES ?s { ${cities.map((c) => `<${c.id}>`).join(' ')} }
  ?s geo:hasGeometry/geo:asWKT ?g .
  BIND (geof:centroid(?g) AS ?at)
  VALUES ?l { 2 4 }
  ?r osmkey:admin_level ?l ; osmkey:boundary "administrative" ; osmkey:name ?name ; geo:hasGeometry/geo:asWKT ?rg .
  OPTIONAL { ?r <https://www.openstreetmap.org/wiki/Key:name:en> ?en }
  FILTER geof:sfContains(?rg, ?at)
}`;

export interface Region {
	country?: string;
	state?: string;
}

/** The state and country of each city id, as far as the server knows them. */
export function readRegions(rows: readonly Row[]): Map<string, Region> {
	const regions = new Map<string, Region>();
	for (const [id, level, name, english] of rows) {
		if (!id) continue;
		const found = regions.get(id) ?? {};
		found[level === '2' ? 'country' : 'state'] ??= english || name || undefined;
		regions.set(id, found);
	}
	return regions;
}

/** "Maine, United States"; empty when neither is known. */
export const writeRegion = ({ country, state }: Region): string =>
	[...new Set([state, country])].filter(Boolean).join(', ');

/** Where a city is when nothing names its country: "43.99° N, 70.06° W". */
export const coordinates = ({ lat, lon }: Pick<City, 'lat' | 'lon'>) =>
	`${Math.abs(lat).toFixed(2)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(2)}° ${lon < 0 ? 'W' : 'E'}`;
