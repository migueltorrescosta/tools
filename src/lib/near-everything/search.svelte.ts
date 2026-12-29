import type { WorkerLike } from '#lib/worker-pool.js';
import type { QleverFailure } from '#lib/qlever.js';
import type { Ask, Places, Reply, Roads, Streets } from './area.worker.js';
import type { Box } from './geometry.js';
import type { Kind } from './kinds.js';

export type Status =
	| { kind: 'idle' }
	| { kind: 'asking'; what: string; seconds: number }
	/** The server named a delay: the search goes on by itself when it is over. */
	| { kind: 'waiting'; seconds: number }
	| { kind: 'failed'; what: string; why: QleverFailure };

/** What a session has loaded for one area. It is small, so every area is kept. */
interface Loaded {
	judged: Uint8Array;
	places: Record<string, Places>;
}

type Outcome =
	{ ok: true; answer: Streets | Places | Roads } | Omit<Extract<Reply, { ok: false }>, 'id'>;
type Question = Ask extends infer A
	? A extends { type: 'stop' }
		? never
		: Omit<A & { id: number }, 'id'>
	: never;

/** Times the search asks again by itself after a 429, before it leaves that to the visitor. */
const MAX_WAITS = 2;
const STREETS = 'the streets';

const nameOf = (box: Box) =>
	[box.west, box.south, box.east, box.north].map((x) => x.toFixed(5)).join(',');

/**
 * Loads an area's streets, then its places kind by kind: one question to the server at a time,
 * and none twice. It drops the question it is on when the visitor no longer needs the answer.
 */
export class AreaSearch {
	/** The area of the results: only inside it are they complete. */
	area = $state.raw<Box | null>(null);
	status = $state.raw<Status>({ kind: 'idle' });
	judged = $state.raw<Uint8Array | null>(null);
	/** What is loaded for this area, by kind. */
	places = $state.raw<Record<string, Places>>({});

	private kinds: readonly Kind[] = [];
	private areas = new Map<string, Loaded>();
	private worker: WorkerLike<Ask, Reply> | null = null;
	private nextId = 1;
	private replies = new Map<number, (r: Outcome) => void>();
	/** The question under way: what for, and how to drop it. */
	private current: { kind?: string; id: number } | null = null;
	private streetsGone = false;
	private waits = 0;
	private clock: ReturnType<typeof setInterval> | undefined;

	constructor(private createWorker: () => WorkerLike<Ask, Reply>) {}

	private start(): WorkerLike<Ask, Reply> {
		const worker = this.createWorker();
		worker.onmessage = ({ data }) => {
			this.replies.get(data.id)?.(data);
			this.replies.delete(data.id);
		};
		// The worker itself did not load, most likely for want of a connection. It answers nothing
		// from now on, so the next question starts another, without the streets of this one.
		worker.onerror = () => {
			worker.terminate();
			this.worker = null;
			const waiting = [...this.replies.values()];
			this.replies.clear();
			for (const reply of waiting) reply({ ok: false, why: 'outage' });
		};
		return worker;
	}

	search(area: Box, kinds: readonly Kind[]) {
		this.drop();
		const name = nameOf(area);
		if (!this.area || nameOf(this.area) !== name) {
			this.area = area;
			this.streetsGone = false;
			const known = this.areas.get(name);
			this.judged = known?.judged ?? null;
			this.places = known?.places ?? {};
		}
		this.kinds = kinds;
		void this.next();
	}

	/** The kinds to have loaded. Dropping the one under way stops its question. */
	want(kinds: readonly Kind[]) {
		this.kinds = kinds;
		if (!this.area) return;
		if (this.current) {
			const { kind } = this.current;
			if (!kind || kinds.some((k) => k.id === kind)) return;
			this.drop();
		} else if (this.status.kind === 'waiting') return;
		void this.next();
	}

	retry() {
		this.waits = 0;
		void this.next();
	}

	/** The roads of the area, for when the map has none. */
	async roads(): Promise<Roads> {
		if (!this.area || !this.judged) return [];
		const r = await this.ask({ type: 'roads', area: nameOf(this.area) }).reply;
		return r.ok ? (r.answer as Roads) : [];
	}

	/** Back to no area. What was loaded stays known. */
	clear() {
		this.drop();
		this.area = null;
		this.judged = null;
		this.places = {};
	}

	destroy() {
		this.drop();
		this.worker?.terminate();
	}

	private drop() {
		clearInterval(this.clock);
		if (this.current) this.worker?.postMessage({ type: 'stop', id: this.current.id });
		this.current = null;
		this.waits = 0;
		this.status = { kind: 'idle' };
	}

	private ask(question: Question) {
		const id = this.nextId++;
		const reply = new Promise<Outcome>((done) => this.replies.set(id, done));
		this.worker ??= this.start();
		this.worker.postMessage({ ...question, id } as Ask);
		return { id, reply };
	}

	private async next(): Promise<void> {
		clearInterval(this.clock);
		const box = this.area!;
		const area = nameOf(box);
		const kind = this.kinds.find((k) => !this.places[k.id]);
		const streets = !this.judged || (this.streetsGone && !!kind);
		if (!streets && !kind) {
			this.status = { kind: 'idle' };
			return;
		}
		const what = streets ? STREETS : kind!.name;
		const { id, reply } = this.ask(
			streets ? { type: 'streets', area, box } : { type: 'places', area, box, tags: kind!.tags }
		);
		const mine = (this.current = { id, kind: streets ? undefined : kind!.id });
		const started = Date.now();
		const tell = () =>
			(this.status = {
				kind: 'asking',
				what,
				seconds: Math.round((Date.now() - started) / 1000)
			});
		tell();
		this.clock = setInterval(tell, 1000);

		const r = await reply;
		if (this.current !== mine) return;
		clearInterval(this.clock);
		this.current = null;
		if (r.ok) {
			this.waits = 0;
			if (streets) {
				this.streetsGone = false;
				this.judged = (r.answer as Streets).judged;
			} else this.places = { ...this.places, [kind!.id]: r.answer as Places };
			this.areas.set(area, { judged: this.judged!, places: this.places });
		} else if (r.why === 'gone') this.streetsGone = true;
		else if (r.why === 'busy' && this.waits < MAX_WAITS) {
			this.wait(r.retryAfter ?? 60);
			return;
		} else {
			this.status = { kind: 'failed', what, why: r.why === 'stopped' ? 'outage' : r.why };
			return;
		}
		return this.next();
	}

	private wait(seconds: number) {
		this.waits++;
		const until = Date.now() + seconds * 1000;
		this.status = { kind: 'waiting', seconds };
		this.clock = setInterval(() => {
			const left = Math.ceil((until - Date.now()) / 1000);
			if (left > 0) this.status = { kind: 'waiting', seconds: left };
			else void this.next();
		}, 1000);
	}
}
