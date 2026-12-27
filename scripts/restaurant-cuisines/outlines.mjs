/**
 * Builds src/lib/restaurant-cuisines/outlines.json, the country shapes of the world map, from
 * Natural Earth (public domain, https://www.naturalearthdata.com/about/terms-of-use/).
 *
 *   curl -o ne.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_10m_admin_0_countries_iso.geojson
 *   node scripts/restaurant-cuisines/outlines.mjs ne.geojson [ne_10m_admin_0_countries.geojson]
 *
 * The "iso" file draws borders as the ISO country list does, which is also the code the food
 * counts use. ISO has no Kosovo, so the second file (Natural Earth's own view, same commit)
 * supplies it, on top of Serbia.
 *
 * Shapes are projected (Equal Earth) and rounded to a grid. Rounding keeps shared borders
 * shared, which simplifying each shape alone would not.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const [isoFile, ownFile] = process.argv.slice(2);
const read = (f) => JSON.parse(readFileSync(f, 'utf8')).features;

/** Places OpenStreetMap counts inside another country: they take that country's colour. */
const PARENT = {
	PR: 'US', GU: 'US', VI: 'US', AS: 'US', MP: 'US', UM: 'US', AX: 'FI', SJ: 'NO', BV: 'NO',
	NC: 'FR', PF: 'FR', PM: 'FR', WF: 'FR', BL: 'FR', MF: 'FR', TF: 'FR', GP: 'FR', MQ: 'FR',
	GF: 'FR', RE: 'FR', YT: 'FR', AW: 'NL', CW: 'NL', SX: 'NL', BQ: 'NL', HM: 'AU', NF: 'AU',
	CC: 'AU', CX: 'AU'
}; // prettier-ignore
/** Shapes without an ISO code. */
const NO_CODE = { 'Northern Cyprus': 'CY', Somaliland: 'SO', Kosovo: 'XK' };

const WIDTH = 2000;
const [A1, A2, A3, A4] = [1.340264, -0.081106, 0.000893, 0.003796];
const M = Math.sqrt(3) / 2;
/** Equal Earth (Šavrič, Patterson and Jenny, 2018), unscaled. */
function project([lon, lat]) {
	const t = Math.asin(M * Math.sin((lat * Math.PI) / 180));
	const t2 = t * t;
	const t6 = t2 ** 3;
	const x =
		((lon * Math.PI) / 180) *
		(Math.cos(t) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))));
	return [x, t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))];
}
const xMax = project([180, 0])[0];
const scale = WIDTH / (2 * xMax);
const TOP = project([0, 84])[1];
const BOTTOM = project([0, -56])[1];
const grid = (p) => {
	const [x, y] = project(p);
	return [Math.round((x + xMax) * scale), Math.round((TOP - y) * scale)];
};

const area = (r) =>
	Math.abs(r.reduce((s, [x, y], i) => {
		const [u, v] = r[(i + 1) % r.length];
		return s + x * v - u * y;
	}, 0)) / 2; // prettier-ignore

/** The ring on the grid, without repeated points or points on a straight line. */
function simplify(ring) {
	const out = [];
	for (const p of ring.map(grid)) {
		const [a, b] = out.slice(-2);
		if (out.length && out.at(-1)[0] === p[0] && out.at(-1)[1] === p[1]) continue;
		if (b && (b[0] - a[0]) * (p[1] - b[1]) === (b[1] - a[1]) * (p[0] - b[0])) out.pop();
		out.push(p);
	}
	return out;
}
const path = (r) => {
	let [x, y] = r[0];
	let d = `M${x} ${y}l`;
	r.slice(1, -1).forEach(([u, v], i) => {
		const dx = u - x;
		const dy = v - y;
		d += `${i && dx >= 0 ? ' ' : ''}${dx}${dy >= 0 ? ' ' : ''}${dy}`;
		[x, y] = [u, v];
	});
	return d + 'z';
};

const rings = new Map();
const features = read(isoFile);
if (ownFile) features.push(...read(ownFile).filter((f) => f.properties.ADMIN === 'Kosovo'));
for (const { properties: p, geometry } of features) {
	const own = /^[A-Z]{2}$/.test(p.ISO_A2_EH) ? p.ISO_A2_EH : NO_CODE[p.ADMIN];
	if (!own || own === 'AQ') {
		console.log('left out:', p.ADMIN);
		continue;
	}
	const cc = PARENT[own] ?? own;
	if (!rings.has(cc)) rings.set(cc, []);
	const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
	for (const polygon of polygons)
		for (const ring of polygon) rings.get(cc).push({ ring: simplify(ring), raw: ring });
}

/** Countries too small to see or tap also get a dot at [x, y]. */
const DOT_BELOW = 60;
const shapes = {};
for (const [cc, list] of [...rings].sort(([a], [b]) => (a < b ? -1 : 1))) {
	const kept = list.filter(({ ring }) => ring.length > 3 && area(ring) >= 6);
	const total = kept.reduce((s, { ring }) => s + area(ring), 0);
	const shape = { d: kept.map(({ ring }) => path(ring)).join('') };
	if (total < DOT_BELOW) {
		const biggest = list.reduce((a, b) => (area(b.raw) > area(a.raw) ? b : a)).raw;
		const n = biggest.length;
		shape.dot = grid([0, 1].map((k) => biggest.reduce((s, q) => s + q[k], 0) / n));
	}
	shapes[cc] = shape;
}
const height = Math.round((TOP - BOTTOM) * scale);
const out = {
	source: 'Made with Natural Earth 10m (public domain), naturalearthdata.com',
	width: WIDTH,
	height,
	shapes
};
writeFileSync(
	new URL('../../src/lib/restaurant-cuisines/outlines.json', import.meta.url),
	JSON.stringify(out) + '\n'
);
console.log(rings.size, 'countries', JSON.stringify(out).length, 'bytes', WIDTH, 'x', height);
