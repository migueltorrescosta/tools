import type { Row } from '../qlever.js';
import type { Box } from './geometry.js';
import { isPublic, type Way } from './network.js';

/** One OpenStreetMap tag. */
export interface Tag {
	key: string;
	value: string;
}

const PREFIXES = `PREFIX osmkey: <https://www.openstreetmap.org/wiki/Key:>
PREFIX geo: <http://www.opengis.net/ont/geosparql#>
PREFIX geof: <http://www.opengis.net/def/function/geosparql/>`;

/** A SPARQL string. Everything that could end it or start an escape is escaped. */
export function literal(text: string): string {
	const escapes: Record<string, string> = { '\\': '\\\\', '"': '\\"', '\n': '\\n', '\r': '\\r' };
	return `"${text.replace(/[\\"\n\r]/g, (c) => escapes[c])}"`;
}

/** Keys go into an IRI, which takes no spaces, quotes or brackets, so only these are let through. */
const KEY = /^[A-Za-z0-9_][A-Za-z0-9_:.-]{0,254}$/;

export type TypedTag = { tag: Tag } | { problem: string };

/** Reads `key=value`; null for text that isn't one, such as a word to look up. */
export function readTag(text: string): TypedTag | null {
	const cut = text.indexOf('=');
	if (cut < 0) return null;
	const key = text.slice(0, cut).trim();
	const value = text.slice(cut + 1).trim();
	if (!key || !value) return { problem: 'Write the tag as key=value, such as shop=bakery.' };
	if (!KEY.test(key)) return { problem: 'A key has letters, digits and _ : . - only.' };
	if (value === '*') return { problem: 'Name one value: key=* would ask for too much.' };
	// eslint-disable-next-line no-control-regex
	if (value.length > 255 || /[\u0000-\u001f\u007f]/.test(value))
		return { problem: 'This value can’t be a tag.' };
	return { tag: { key, value } };
}

export const writeTag = ({ key, value }: Tag) => `${key}=${value}`;

const at = (x: number) => x.toFixed(6);

function inBox({ west, south, east, north }: Box): string {
	const [w, s, e, n] = [west, south, east, north].map(at);
	return `FILTER geof:sfIntersects(?g, "POLYGON((${w} ${s},${e} ${s},${e} ${n},${w} ${n},${w} ${s}))"^^geo:wktLiteral)`;
}

/**
 * Every street in a box. The kinds to skip are named rather than those to keep: a VALUES list
 * makes the server sort all streets of the planet, which took up to 23 s against 1 to 4 s.
 */
export const streetsQuery = (box: Box) => `${PREFIXES}
SELECT ?h ?foot ?access ?motorroad ?sidewalk ?g WHERE {
  ?s osmkey:highway ?h ; geo:hasGeometry/geo:asWKT ?g .
  OPTIONAL { ?s osmkey:foot ?foot }
  OPTIONAL { ?s osmkey:access ?access }
  OPTIONAL { ?s osmkey:motorroad ?motorroad }
  OPTIONAL { ?s osmkey:sidewalk ?sidewalk }
  FILTER (?h NOT IN ("motorway", "motorway_link", "construction", "proposed", "raceway", "bus_stop", "crossing", "street_lamp", "traffic_signals", "give_way", "stop", "turning_circle", "milestone", "elevator"))
  ${inBox(box)}
}`;

export const toWay = ([highway, foot, access, motorroad, sidewalk, wkt]: Row): Way => ({
	highway,
	foot,
	access,
	motorroad,
	sidewalk,
	wkt: wkt ?? ''
});

/** The server keeps admin_level as a number, so a whole number is asked for both ways. */
const values = (value: string) =>
	/^-?(0|[1-9]\d{0,8})$/.test(value) ? [literal(value), value] : [literal(value)];

/** Every place in a box with any of the tags; one with two of them comes twice. */
export const placesQuery = (box: Box, tags: readonly Tag[]) => `${PREFIXES}
SELECT ?s ?access ?g WHERE {
  ${tags
		.flatMap(({ key, value }) =>
			values(value).map((v) => `{ ?s <https://www.openstreetmap.org/wiki/Key:${key}> ${v} }`)
		)
		.join(' UNION ')}
  ?s geo:hasGeometry/geo:asWKT ?g .
  OPTIONAL { ?s osmkey:access ?access }
  ${inBox(box)}
}`;

/** The places of an answer that the public may enter, once each, as WKT. */
export const readPlaces = (rows: readonly Row[]): string[] => [
	...new Map(
		rows.flatMap(([id, access, wkt]) => (id && wkt && isPublic(access) ? [[id, wkt]] : []))
	).values()
];

export { PREFIXES };
