// Fetches streets and places and measures the walks, off the main thread: a city's streets are
// tens of megabytes of text. One question is asked at a time; the page sends them in turn.
import { QleverError, queryQlever, type QleverFailure } from '../qlever.js';
import { Grid, MAX_WALK } from './distance.js';
import { widen, type Box } from './geometry.js';
import { Network } from './network.js';
import { placesQuery, readPlaces, streetsQuery, toWay, type Tag } from './query.js';

export type Ask =
	| { type: 'streets'; id: number; area: string; box: Box }
	| { type: 'places'; id: number; area: string; box: Box; tags: Tag[] }
	| { type: 'roads'; id: number; area: string }
	| { type: 'stop'; id: number };

export interface Streets {
	/** 1 for each cell with a street near it. */
	judged: Uint8Array;
}
export interface Places {
	found: number;
	distances: Uint16Array;
}
export type Roads = [number, number][][];

export type Reply =
	| { id: number; ok: true; answer: Streets | Places | Roads }
	/** `gone`: the area's streets were dropped to save memory, so ask for them again. */
	| { id: number; ok: false; why: QleverFailure | 'gone' | 'stopped'; retryAfter?: number };

/** Streets kept in memory, in pieces: about two large areas. */
const KEEP = 1_500_000;
const areas = new Map<string, Grid>();
const running = new Map<number, AbortController>();

function keep(area: string, grid: Grid) {
	areas.set(area, grid);
	let pieces = 0;
	for (const [name, g] of [...areas].reverse()) {
		pieces += g.network.edgeCount;
		if (pieces > KEEP && name !== area) areas.delete(name);
	}
}

async function answer(ask: Exclude<Ask, { type: 'stop' }>, signal: AbortSignal) {
	if (ask.type === 'streets') {
		const around = widen(ask.box, MAX_WALK);
		// Of a large answer only the network stays: the rows go as soon as they are read.
		const network = await queryQlever(streetsQuery(around), { signal }).then((rows) => {
			const built = new Network(around);
			for (const row of rows) built.add(toWay(row));
			return built.finish();
		});
		signal.throwIfAborted();
		const grid = new Grid(network, ask.box);
		keep(ask.area, grid);
		return { judged: grid.judged() } satisfies Streets;
	}
	const grid = areas.get(ask.area);
	if (!grid) return null;
	if (ask.type === 'roads') return grid.network.roads();
	const rows = await queryQlever(placesQuery(widen(ask.box, MAX_WALK), ask.tags), { signal });
	const places = readPlaces(rows);
	signal.throwIfAborted();
	return { found: places.length, distances: grid.distances(places) } satisfies Places;
}

self.onmessage = async ({ data: ask }: MessageEvent<Ask>) => {
	if (ask.type === 'stop') {
		running.get(ask.id)?.abort();
		return;
	}
	const stop = new AbortController();
	running.set(ask.id, stop);
	const send = (reply: Reply, buffers: Transferable[] = []) =>
		self.postMessage(reply, { transfer: buffers });
	try {
		const got = await answer(ask, stop.signal);
		if (got === null) send({ id: ask.id, ok: false, why: 'gone' });
		else {
			const cells = Array.isArray(got) ? null : 'judged' in got ? got.judged : got.distances;
			send({ id: ask.id, ok: true, answer: got }, cells ? [cells.buffer] : []);
		}
	} catch (e) {
		if (stop.signal.aborted) send({ id: ask.id, ok: false, why: 'stopped' });
		else if (e instanceof QleverError)
			send({ id: ask.id, ok: false, why: e.kind, retryAfter: e.retryAfter });
		else send({ id: ask.id, ok: false, why: 'bad-answer' });
	} finally {
		running.delete(ask.id);
	}
};
