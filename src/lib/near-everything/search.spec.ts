import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Ask, Reply } from './area.worker';
import { kindOf } from './kinds';
import { AreaSearch } from './search.svelte';

const box = { west: 0, south: 0, east: 1, north: 1 };
const other = { west: 2, south: 0, east: 3, north: 1 };
const [cafe, bar, pub] = ['cafe', 'bar', 'pub'].map((id) => kindOf(id)!);

/** A worker whose answers the test gives. */
function setup() {
	const asked: Ask[] = [];
	let worker!: {
		onmessage: ((e: MessageEvent<Reply>) => void) | null;
		onerror: (() => void) | null;
	};
	let started = 0;
	const search = new AreaSearch(
		() => (
			started++,
			(worker = {
				onmessage: null,
				onerror: null,
				postMessage: (ask: Ask) => asked.push(ask),
				terminate: () => {}
			} as never)
		)
	);
	const last = () => asked.filter((a) => a.type !== 'stop').at(-1)!;
	const reply = async (r: object, id = last().id) => {
		worker.onmessage!({ data: { id, ...r } } as MessageEvent<Reply>);
		await vi.advanceTimersByTimeAsync(0);
	};
	return {
		search,
		asked,
		what: () => asked.map((a) => (a.type === 'places' ? a.tags[0].value : a.type)),
		started: () => started,
		crash: async () => {
			worker.onerror!();
			await vi.advanceTimersByTimeAsync(0);
		},
		streets: (id?: number, judged = 1) =>
			reply({ ok: true, answer: { judged: new Uint8Array([judged]) } }, id),
		places: () => reply({ ok: true, answer: { found: 1, distances: new Uint16Array([9]) } }),
		fail: (why: string, retryAfter?: number) => reply({ ok: false, why, retryAfter })
	};
}

describe('AreaSearch', () => {
	beforeEach(() => void vi.useFakeTimers());
	afterEach(() => void vi.useRealTimers());

	it('asks for the streets, then for one kind at a time', async () => {
		const t = setup();
		t.search.search(box, [cafe, bar]);
		expect(t.what()).toEqual(['streets']);
		expect(t.search.status).toMatchObject({ kind: 'asking', what: 'the streets' });
		await t.streets();
		expect(t.what()).toEqual(['streets', 'cafe']);
		await t.places();
		await t.places();
		expect(t.what()).toEqual(['streets', 'cafe', 'bar']);
		expect(t.search.status.kind).toBe('idle');
		expect(Object.keys(t.search.places)).toEqual(['cafe', 'bar']);
	});

	it('asks nothing twice: not a kind that comes back, nor an area', async () => {
		const t = setup();
		t.search.search(box, [cafe]);
		await t.streets();
		await t.places();
		t.search.want([]);
		t.search.want([cafe]);
		t.search.search(other, [cafe]);
		await t.streets();
		await t.places();
		t.search.search(box, [cafe]);
		expect(t.what()).toEqual(['streets', 'cafe', 'streets', 'cafe']);
		expect(t.search.places.cafe.found).toBe(1);
	});

	it('stops the question whose kind was removed, and goes on with the rest', async () => {
		const t = setup();
		t.search.search(box, [cafe, bar]);
		await t.streets();
		const id = t.asked.at(-1)!.id;
		t.search.want([bar]);
		expect(t.asked[2]).toEqual({ type: 'stop', id });
		expect(t.what()).toEqual(['streets', 'cafe', 'stop', 'bar']);
	});

	it('drops a late answer for the area before', async () => {
		const t = setup();
		t.search.search(box, [cafe]);
		t.search.search(other, [cafe]);
		expect(t.what()).toEqual(['streets', 'stop', 'streets']);
		// The first question's answer comes after all, then the second's.
		await t.streets(t.asked[0].id, 0);
		expect(t.search.judged).toBeNull();
		expect(t.what()).toEqual(['streets', 'stop', 'streets']);
		await t.streets();
		expect([...t.search.judged!]).toEqual([1]);
		expect(t.search.area).toEqual(other);
		// Nor is it kept for the area it was for.
		t.search.search(box, [cafe]);
		expect(t.search.judged).toBeNull();
	});

	it('says so when the worker does not load, and starts another to try again', async () => {
		const t = setup();
		t.search.search(box, [cafe]);
		await t.crash();
		expect(t.search.status).toEqual({ kind: 'failed', what: 'the streets', why: 'outage' });
		t.search.retry();
		expect(t.started()).toBe(2);
		await t.streets();
		await t.places();
		expect(t.search.status.kind).toBe('idle');
		expect(t.search.places.cafe.found).toBe(1);
	});

	it('goes back to no area', async () => {
		const t = setup();
		t.search.search(box, [cafe]);
		await t.streets();
		t.search.clear();
		expect([t.search.area, t.search.judged, t.search.status.kind]).toEqual([null, null, 'idle']);
		expect(t.asked.at(-1)!.type).toBe('stop');
	});

	it('loads the streets again when the worker dropped them', async () => {
		const t = setup();
		t.search.search(box, [cafe]);
		await t.streets();
		await t.places();
		t.search.want([cafe, pub]);
		await t.fail('gone');
		await t.streets();
		await t.places();
		expect(t.what()).toEqual(['streets', 'cafe', 'pub', 'streets', 'pub']);
	});

	it('waits as told after a 429, twice, then leaves it to the visitor', async () => {
		const t = setup();
		t.search.search(box, [cafe]);
		for (let i = 0; i < 2; i++) {
			await t.fail('busy', 5);
			expect(t.search.status).toEqual({ kind: 'waiting', seconds: 5 });
			await vi.advanceTimersByTimeAsync(6000);
		}
		await t.fail('busy', 5);
		expect(t.search.status).toMatchObject({ kind: 'failed', why: 'busy' });
		expect(t.what()).toEqual(['streets', 'streets', 'streets']);
		t.search.retry();
		expect(t.search.status.kind).toBe('asking');
	});

	it('names what failed, and goes on once it is removed', async () => {
		const t = setup();
		t.search.search(box, [cafe, bar]);
		await t.streets();
		await t.fail('timeout');
		expect(t.search.status).toEqual({ kind: 'failed', what: 'Café', why: 'timeout' });
		t.search.want([bar]);
		await t.places();
		expect(t.search.status.kind).toBe('idle');
	});
});
