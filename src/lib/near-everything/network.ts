import { eachPart, type Box, type Frame, frameOf, sizeOf } from './geometry.js';

/** One way as the server sends it. */
export interface Way {
	highway: string | null;
	foot: string | null;
	access: string | null;
	motorroad: string | null;
	sidewalk: string | null;
	wkt: string;
}

export const ROADS = new Set(
	[
		'trunk primary secondary tertiary unclassified residential living_street pedestrian road',
		'trunk_link primary_link secondary_link tertiary_link'
	].flatMap((s) => s.split(' '))
);
export const PATHS = new Set(
	'service track footway steps path bridleway cycleway corridor platform busway'.split(' ')
);
/** Values of foot= and access= that keep the public out. */
const CLOSED = new Set(
	[
		'no private use_sidepath permit residents military emergency',
		'delivery agricultural forestry restricted construction psv service'
	].flatMap((s) => s.split(' '))
);

/** Whether a foot= or access= value lets a walker in; undefined when it says nothing. */
function lets(value: string | null): boolean | undefined {
	if (!value || value === 'unknown') return undefined;
	return value.split(';').some((v) => !CLOSED.has(v.trim()));
}

/** Whether the public may enter a place, by its access= tag. */
export const isPublic = (access: string | null): boolean => lets(access) ?? true;

/** Open to walkers only where the map says so: mostly urban motorways by another name, and bus lanes. */
const FAST = new Set(['trunk', 'trunk_link', 'busway']);
const PAVEMENT = new Set(['both', 'left', 'right', 'yes']);

/** Whether someone may walk along a way. foot= is more specific than access=, so it decides first. */
export function isWalkable(way: Omit<Way, 'wkt'>): boolean {
	const { highway, foot, access, motorroad, sidewalk } = way;
	if (!highway || !(ROADS.has(highway) || PATHS.has(highway))) return false;
	const onFoot = lets(foot);
	if (onFoot !== undefined) return onFoot;
	if (motorroad === 'yes' || (FAST.has(highway) && !PAVEMENT.has(sidewalk ?? ''))) return false;
	return lets(access) ?? true;
}

/** A growing typed array: a big city has a million points, too many for plain arrays on a phone. */
class Ints {
	data: Int32Array;
	length = 0;
	constructor(size = 1024) {
		this.data = new Int32Array(size);
	}
	push(value: number) {
		if (this.length === this.data.length) {
			const more = new Int32Array(this.data.length * 2);
			more.set(this.data);
			this.data = more;
		}
		this.data[this.length++] = value;
	}
}

/** Where a spot meets the streets: `t` of the way along `edge`, `off` metres away from it. */
export interface Snap {
	edge: number;
	t: number;
	off: number;
}

const PATH = 0;
const ROAD = 1;
/** A corridor: walked through, but no spot or place is taken to open onto one. */
const INDOORS = 2;

/** Side of the squares that streets are looked up by, in metres. */
const BUCKET = 100;

/**
 * Streets joined into a network. Two ways meet only where they share a point, as OpenStreetMap
 * maps a junction, so a bridge does not touch the street under it.
 */
export class Network {
	private lon = new Ints();
	private lat = new Ints();
	private from = new Ints();
	private to = new Ints();
	/** What each edge is: PATH, ROAD or INDOORS. */
	private sort = new Ints();
	/** Points by coordinate: an open-addressing table of node + 1. */
	private table = new Int32Array(4096);

	readonly frame: Frame;
	private readonly cols: number;
	private readonly rows: number;

	x = new Float32Array(0);
	y = new Float32Array(0);
	length = new Float32Array(0);
	/** Edges of node n: `edges[first[n]] … edges[first[n + 1] - 1]`. */
	private first = new Int32Array(0);
	private edges = new Int32Array(0);
	private bucketFirst = new Int32Array(0);
	private bucketEdges = new Int32Array(0);

	constructor(readonly box: Box) {
		this.frame = frameOf(box);
		const { width, height } = sizeOf(box);
		this.cols = Math.max(1, Math.ceil(width / BUCKET));
		this.rows = Math.max(1, Math.ceil(height / BUCKET));
	}

	get nodeCount() {
		return this.lon.length;
	}
	get edgeCount() {
		return this.from.length;
	}

	private slot(lon: number, lat: number): number {
		const mask = this.table.length - 1;
		let i = (Math.imul(lon, 0x9e3779b1) ^ Math.imul(lat, 0x85ebca6b)) >>> 0;
		i = (i ^ (i >>> 15)) & mask;
		for (;;) {
			const n = this.table[i] - 1;
			if (n < 0 || (this.lon.data[n] === lon && this.lat.data[n] === lat)) return i;
			i = (i + 1) & mask;
		}
	}

	private node(lon: number, lat: number): number {
		let at = this.slot(lon, lat);
		if (this.table[at]) return this.table[at] - 1;
		if (this.nodeCount * 2 >= this.table.length) {
			this.table = new Int32Array(this.table.length * 2);
			for (let n = 0; n < this.nodeCount; n++)
				this.table[this.slot(this.lon.data[n], this.lat.data[n])] = n + 1;
			at = this.slot(lon, lat);
		}
		this.lon.push(lon);
		this.lat.push(lat);
		this.table[at] = this.nodeCount;
		return this.nodeCount - 1;
	}

	/** Add a way if one may walk it. Call `finish` after the last. */
	add(way: Way): void {
		if (!isWalkable(way)) return;
		const sort = ROADS.has(way.highway!) ? ROAD : way.highway === 'corridor' ? INDOORS : PATH;
		eachPart(way.wkt, (kind, at) => {
			if (kind === 'point') return;
			let last = -1;
			for (let i = 0; i < at.length; i += 2) {
				const n = this.node(at[i], at[i + 1]);
				if (last >= 0 && last !== n) {
					this.from.push(last);
					this.to.push(n);
					this.sort.push(sort);
				}
				last = n;
			}
		});
	}

	/**
	 * Measure and index the streets. Pieces under `minPiece` metres that join nothing else, such as
	 * the paths of a closed estate, are left out: a spot near one would seem cut off.
	 */
	finish(minPiece = 5000): this {
		const nodes = this.nodeCount;
		const edges = this.edgeCount;
		const { lon, lat, kx, ky } = this.frame;
		this.table = new Int32Array(0);
		this.x = new Float32Array(nodes);
		this.y = new Float32Array(nodes);
		for (let n = 0; n < nodes; n++) {
			this.x[n] = (this.lon.data[n] - lon) * kx;
			this.y[n] = (this.lat.data[n] - lat) * ky;
		}
		this.lon = this.lat = new Ints(0);
		this.from.data = this.from.data.slice(0, edges);
		this.to.data = this.to.data.slice(0, edges);
		this.sort.data = this.sort.data.slice(0, edges);
		const from = this.from.data;
		const to = this.to.data;

		this.length = new Float32Array(edges);
		this.first = new Int32Array(nodes + 1);
		const parent = new Int32Array(nodes).map((_, n) => n);
		const root = (n: number) => {
			while (parent[n] !== n) n = parent[n] = parent[parent[n]];
			return n;
		};
		for (let e = 0; e < edges; e++) {
			const a = from[e];
			const b = to[e];
			this.length[e] = Math.hypot(this.x[a] - this.x[b], this.y[a] - this.y[b]);
			this.first[a + 1]++;
			this.first[b + 1]++;
			parent[root(a)] = root(b);
		}
		for (let n = 0; n < nodes; n++) this.first[n + 1] += this.first[n];
		const next = this.first.slice();
		this.edges = new Int32Array(edges * 2);
		const piece = new Float32Array(nodes);
		for (let e = 0; e < edges; e++) {
			this.edges[next[from[e]]++] = e;
			this.edges[next[to[e]]++] = e;
			piece[root(from[e])] += this.length[e];
		}

		// Two passes over the squares each edge may touch: count, then fill.
		this.bucketFirst = new Int32Array(this.cols * this.rows + 1);
		const each = (visit: (bucket: number, edge: number) => void) => {
			for (let e = 0; e < edges; e++) {
				if (piece[root(from[e])] < minPiece || this.sort.data[e] === INDOORS) continue;
				const [ax, ay, bx, by] = [this.x[from[e]], this.y[from[e]], this.x[to[e]], this.y[to[e]]];
				const east = Math.min(this.cols - 1, Math.floor(Math.max(ax, bx) / BUCKET));
				const north = Math.min(this.rows - 1, Math.floor(Math.max(ay, by) / BUCKET));
				for (let j = Math.max(0, Math.floor(Math.min(ay, by) / BUCKET)); j <= north; j++)
					for (let i = Math.max(0, Math.floor(Math.min(ax, bx) / BUCKET)); i <= east; i++)
						visit(j * this.cols + i, e);
			}
		};
		each((b) => this.bucketFirst[b + 1]++);
		for (let b = 0; b < this.cols * this.rows; b++) this.bucketFirst[b + 1] += this.bucketFirst[b];
		const fill = this.bucketFirst.slice();
		this.bucketEdges = new Int32Array(this.bucketFirst[this.cols * this.rows]);
		each((b, e) => (this.bucketEdges[fill[b]++] = e));
		return this;
	}

	/** Calls `visit` for each street in a square of buckets, with where a spot meets it. */
	private look(
		bucket: number,
		x: number,
		y: number,
		visit: (edge: number, t: number, squared: number) => void
	) {
		for (let k = this.bucketFirst[bucket]; k < this.bucketFirst[bucket + 1]; k++) {
			const e = this.bucketEdges[k];
			const a = this.from.data[e];
			const b = this.to.data[e];
			const dx = this.x[b] - this.x[a];
			const dy = this.y[b] - this.y[a];
			const along = ((x - this.x[a]) * dx + (y - this.y[a]) * dy) / (dx * dx + dy * dy || 1);
			const t = Math.min(1, Math.max(0, along));
			const ex = this.x[a] + t * dx - x;
			const ey = this.y[a] + t * dy - y;
			visit(e, t, ex * ex + ey * ey);
		}
	}

	/** The nearest street within `reach` metres of a spot, or null. */
	nearest(x: number, y: number, reach: number): Snap | null {
		const ci = Math.floor(x / BUCKET);
		const cj = Math.floor(y / BUCKET);
		let best = reach * reach;
		let edge = -1;
		let t = 0;
		const closer = (e: number, at: number, squared: number) => {
			if (squared < best) [best, edge, t] = [squared, e, at];
		};
		const rings = Math.ceil(reach / BUCKET);
		for (let ring = 0; ring <= rings; ring++) {
			// Squares this far out are at least this distance away.
			const gap = Math.min(
				x - (ci - ring + 1) * BUCKET,
				(ci + ring) * BUCKET - x,
				y - (cj - ring + 1) * BUCKET,
				(cj + ring) * BUCKET - y
			);
			if (ring && gap > 0 && gap * gap > best) break;
			for (let j = Math.max(0, cj - ring); j <= Math.min(this.rows - 1, cj + ring); j++) {
				const step = ring && Math.abs(j - cj) < ring ? 2 * ring : 1;
				for (let i = ci - ring; i <= ci + ring; i += step)
					if (i >= 0 && i < this.cols) this.look(j * this.cols + i, x, y, closer);
			}
		}
		return edge < 0 ? null : { edge, t, off: Math.sqrt(best) };
	}

	/** Calls `visit` for every street within `reach` metres of a spot; some may come twice. */
	around(
		x: number,
		y: number,
		reach: number,
		visit: (edge: number, t: number, off: number) => void
	): void {
		const bucket = (v: number, most: number) =>
			Math.min(most - 1, Math.max(0, Math.floor(v / BUCKET)));
		const east = bucket(x + reach, this.cols);
		const north = bucket(y + reach, this.rows);
		for (let j = bucket(y - reach, this.rows); j <= north; j++)
			for (let i = bucket(x - reach, this.cols); i <= east; i++)
				this.look(j * this.cols + i, x, y, (edge, t, squared) => {
					if (squared <= reach * reach) visit(edge, t, Math.sqrt(squared));
				});
	}

	/** The metres to walk from every point to the nearest of `starts`, Infinity past `max`. */
	walk(starts: readonly Snap[], max: number): Float32Array {
		const dist = new Float32Array(this.x.length).fill(Infinity);
		const heap = new Heap();
		const reach = (n: number, metres: number) => {
			// Rounded as it will be stored: unrounded, a distance could beat itself and come back forever.
			const d = Math.fround(metres);
			if (d <= max && d < dist[n]) {
				dist[n] = d;
				heap.push(d, n);
			}
		};
		const from = this.from.data;
		const to = this.to.data;
		for (const { edge, t, off } of starts) {
			reach(from[edge], off + t * this.length[edge]);
			reach(to[edge], off + (1 - t) * this.length[edge]);
		}
		while (heap.size) {
			const n = heap.pop();
			const d = heap.key;
			if (d > dist[n]) continue;
			for (let k = this.first[n]; k < this.first[n + 1]; k++) {
				const e = this.edges[k];
				reach(from[e] === n ? to[e] : from[e], d + this.length[e]);
			}
		}
		return dist;
	}

	/** The metres from a point on a street, given `walk`'s answer: by either end of the street. */
	at(edge: number, t: number, dist: Float32Array): number {
		const length = this.length[edge];
		return Math.min(
			dist[this.from.data[edge]] + t * length,
			dist[this.to.data[edge]] + (1 - t) * length
		);
	}

	/** The roads as lines of lon, lat, for a map without its background. */
	roads(): [number, number][][] {
		const { lon, lat, kx, ky } = this.frame;
		const point = (n: number): [number, number] => [
			(lon + this.x[n] / kx) / 1e7,
			(lat + this.y[n] / ky) / 1e7
		];
		const lines: [number, number][][] = [];
		let last = -1;
		for (let e = 0; e < this.length.length; e++) {
			if (this.sort.data[e] !== ROAD) continue;
			const a = this.from.data[e];
			const b = this.to.data[e];
			if (a !== last) lines.push([point(a)]);
			lines[lines.length - 1].push(point(b));
			last = b;
		}
		return lines;
	}
}

/** A binary heap of nodes by distance. */
class Heap {
	private keys = new Float32Array(1024);
	private nodes = new Int32Array(1024);
	size = 0;
	/** The distance of the node last popped. */
	key = 0;

	push(key: number, node: number) {
		if (this.size === this.keys.length) {
			const keys = new Float32Array(this.size * 2);
			const nodes = new Int32Array(this.size * 2);
			keys.set(this.keys);
			nodes.set(this.nodes);
			[this.keys, this.nodes] = [keys, nodes];
		}
		let i = this.size++;
		while (i) {
			const up = (i - 1) >> 1;
			if (this.keys[up] <= key) break;
			this.keys[i] = this.keys[up];
			this.nodes[i] = this.nodes[up];
			i = up;
		}
		this.keys[i] = key;
		this.nodes[i] = node;
	}

	pop(): number {
		const top = this.nodes[0];
		this.key = this.keys[0];
		const key = this.keys[--this.size];
		const node = this.nodes[this.size];
		let i = 0;
		for (;;) {
			let down = 2 * i + 1;
			if (down >= this.size) break;
			if (down + 1 < this.size && this.keys[down + 1] < this.keys[down]) down++;
			if (this.keys[down] >= key) break;
			this.keys[i] = this.keys[down];
			this.nodes[i] = this.nodes[down];
			i = down;
		}
		this.keys[i] = key;
		this.nodes[i] = node;
		return top;
	}
}
