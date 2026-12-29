import { eachPart, sizeOf, type Box } from './geometry.js';
import type { Network, Snap } from './network.js';

/** The longest walk, in metres. Distances are kept up to here, so a slider only shades again. */
export const MAX_WALK = 2000;
/** A cell further than MAX_WALK, or with no way there. */
export const FAR = 0xffff;
/** Side of a cell, in metres. */
export const CELL = 25;
/** A spot further than this from every street is not judged: open water, a field, a rail yard. */
export const SPOT_REACH = 75;
/** The same for a place, which someone mapped because people get there. */
const PLACE_REACH = 150;
/**
 * A street this much further than the nearest counts as well. The nearest alone is often a dead
 * end, or the wrong side of a wall, where the way round looks far longer than it is.
 */
const SLACK = CELL / 2;
/** Along the edge of a large place, a street this near counts as a way in. */
const EDGE_REACH = 30;
/** How far apart the edge is checked. */
const EDGE_STEP = 20;

/** The size of the grid that covers a box; cells run west to east, then south to north. */
export function gridSize(box: Box): { cols: number; rows: number } {
	const { width, height } = sizeOf(box);
	return {
		cols: Math.max(1, Math.round(width / CELL)),
		rows: Math.max(1, Math.round(height / CELL))
	};
}

/** The cell at a point in degrees, or -1 outside the box. */
export function cellAt(box: Box, lon: number, lat: number): number {
	const { cols, rows } = gridSize(box);
	const i = Math.floor(((lon - box.west) / (box.east - box.west)) * cols);
	const j = Math.floor(((lat - box.south) / (box.north - box.south)) * rows);
	return i < 0 || j < 0 || i >= cols || j >= rows ? -1 : j * cols + i;
}

/** The cells of a box, each tied to the streets nearest to it. */
export class Grid {
	readonly cols: number;
	readonly rows: number;
	/** Streets of cell c: `edge`, `t` and `off` from `first[c]` up to `first[c + 1]`. */
	private readonly first: Int32Array;
	private readonly edge: Int32Array;
	private readonly t: Float32Array;
	private readonly off: Float32Array;
	/** South-west corner and cell size in the network's metres. */
	private readonly x0: number;
	private readonly y0: number;
	private readonly dx: number;
	private readonly dy: number;

	constructor(
		readonly network: Network,
		box: Box
	) {
		const { cols, rows } = gridSize(box);
		this.cols = cols;
		this.rows = rows;
		const { lon, lat, kx, ky } = network.frame;
		this.x0 = (box.west * 1e7 - lon) * kx;
		this.y0 = (box.south * 1e7 - lat) * ky;
		this.dx = ((box.east - box.west) * 1e7 * kx) / cols;
		this.dy = ((box.north - box.south) * 1e7 * ky) / rows;
		this.first = new Int32Array(cols * rows + 1);
		const edges: number[] = [];
		const ts: number[] = [];
		const offs: number[] = [];
		for (let c = 0; c < cols * rows; c++) {
			const x = this.x0 + ((c % cols) + 0.5) * this.dx;
			const y = this.y0 + (Math.floor(c / cols) + 0.5) * this.dy;
			const snap = network.nearest(x, y, SPOT_REACH);
			if (snap)
				network.around(x, y, snap.off + SLACK, (edge, t, off) => {
					edges.push(edge);
					ts.push(t);
					offs.push(off);
				});
			this.first[c + 1] = edges.length;
		}
		this.edge = Int32Array.from(edges);
		this.t = Float32Array.from(ts);
		this.off = Float32Array.from(offs);
	}

	/** 1 for each cell with a street near it. */
	judged(): Uint8Array {
		return Uint8Array.from({ length: this.cols * this.rows }, (_, c) =>
			this.first[c + 1] > this.first[c] ? 1 : 0
		);
	}

	/** The walk from each cell to the nearest of `places` (WKT), in whole metres, or FAR. */
	distances(places: readonly string[]): Uint16Array {
		const { network } = this;
		const { lon, lat, kx, ky } = network.frame;
		const starts: Snap[] = [];
		const out = new Uint16Array(this.cols * this.rows).fill(FAR);
		for (const wkt of places) {
			const rings: number[][] = [];
			const edgeStarts: Snap[] = [];
			const nearest: Snap[] = [];
			let closest: [number, number] = [0, 0];
			const see = (x: number, y: number) => {
				const snap = network.nearest(x, y, nearest[0]?.off ?? PLACE_REACH);
				if (snap) [nearest[0], closest] = [snap, [x, y]];
			};
			eachPart(wkt, (kind, at) => {
				const m = at.map((v, i) => (i % 2 ? (v - lat) * ky : (v - lon) * kx));
				if (kind === 'point') {
					for (let i = 0; i < m.length; i += 2) see(m[i], m[i + 1]);
					return;
				}
				if (kind === 'ring') rings.push(m);
				for (let i = 0; i + 3 < m.length; i += 2) {
					const steps =
						Math.ceil(Math.hypot(m[i + 2] - m[i], m[i + 3] - m[i + 1]) / EDGE_STEP) || 1;
					for (let s = 0; s < steps; s++) {
						const x = m[i] + ((m[i + 2] - m[i]) * s) / steps;
						const y = m[i + 1] + ((m[i + 3] - m[i + 1]) * s) / steps;
						const snap = network.nearest(x, y, EDGE_REACH);
						if (snap) edgeStarts.push(snap);
						else if (!edgeStarts.length) see(x, y);
					}
				}
			});
			// No street touches the edge: the nearest one leads there.
			if (edgeStarts.length) for (const s of edgeStarts) starts.push(s);
			else if (nearest[0])
				network.around(...closest, nearest[0].off + SLACK, (edge, t, off) =>
					starts.push({ edge, t, off })
				);
			if (rings.length) this.fill(rings, out);
		}

		const dist = network.walk(starts, MAX_WALK);
		/** Places on each street, for spots on the same one: neither passes its ends. */
		const onEdge = new Map<number, Snap[]>();
		for (const s of starts) {
			const list = onEdge.get(s.edge);
			if (list) list.push(s);
			else onEdge.set(s.edge, [s]);
		}
		for (let c = 0; c < out.length; c++) {
			if (out[c] === 0) continue;
			let best = Infinity;
			for (let k = this.first[c]; k < this.first[c + 1]; k++) {
				const edge = this.edge[k];
				let d = network.at(edge, this.t[k], dist);
				for (const s of onEdge.get(edge) ?? [])
					d = Math.min(d, s.off + Math.abs(this.t[k] - s.t) * network.length[edge]);
				best = Math.min(best, d + this.off[k]);
			}
			if (best <= MAX_WALK) out[c] = Math.round(best);
		}
		return out;
	}

	/** Sets the cells inside a place's outline (holes left out) to 0. */
	private fill(rings: number[][], out: Uint16Array) {
		let low = Infinity;
		let high = -Infinity;
		for (const ring of rings)
			for (let i = 1; i < ring.length; i += 2) {
				low = Math.min(low, ring[i]);
				high = Math.max(high, ring[i]);
			}
		const last = Math.min(this.rows - 1, Math.floor((high - this.y0) / this.dy));
		for (let j = Math.max(0, Math.floor((low - this.y0) / this.dy)); j <= last; j++) {
			const y = this.y0 + (j + 0.5) * this.dy;
			const cuts: number[] = [];
			for (const r of rings)
				for (let i = 0; i + 3 < r.length; i += 2)
					if (r[i + 1] > y !== r[i + 3] > y)
						cuts.push(r[i] + ((y - r[i + 1]) / (r[i + 3] - r[i + 1])) * (r[i + 2] - r[i]));
			cuts.sort((a, b) => a - b);
			for (let k = 0; k + 1 < cuts.length; k += 2) {
				const west = Math.max(0, Math.ceil((cuts[k] - this.x0) / this.dx - 0.5));
				const east = Math.min(this.cols - 1, Math.floor((cuts[k + 1] - this.x0) / this.dx - 0.5));
				for (let i = west; i <= east; i++) out[j * this.cols + i] = 0;
			}
		}
	}
}
