import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import type { Ask, Places, Reply, Streets } from './area.worker';
import { cellAt, FAR } from './distance';
import { metresPerDegree } from './geometry';

// The worker itself, with the server's answers made here.
const m = metresPerDegree(50);
const at = (x: number, y: number) => `${(10 + x / m.x).toFixed(7)} ${(50 + y / m.y).toFixed(7)}`;
const box = { west: 10, south: 50, east: 10 + 1000 / m.x, north: 50 + 1000 / m.y };
const cell = (x: number, y: number) => cellAt(box, 10 + x / m.x, 50 + y / m.y);

const asked: string[] = [];
let handler: (e: { data: Ask }) => Promise<void>;
let last: Reply;

beforeAll(async () => {
	vi.stubGlobal('self', { postMessage: (reply: Reply) => (last = reply) });
	vi.stubGlobal('fetch', async (_: string, { body }: { body: URLSearchParams }) => {
		const query = body.get('query')!;
		asked.push(query);
		// One long street east, and a shop on it 1.9 km past the box.
		const res = query.includes('osmkey:highway ?h')
			? [['"residential"', null, null, null, null, `"LINESTRING(${at(0, 500)},${at(6000, 500)})"`]]
			: [['"n1"', null, `"POINT(${at(2900, 500)})"`]];
		return new Response(JSON.stringify({ status: 'OK', res }));
	});
	await import('./area.worker');
	handler = (self as unknown as { onmessage: typeof handler }).onmessage;
});
afterAll(() => void vi.unstubAllGlobals());

const reach = (query: string) => {
	const [, west, south] = /POLYGON\(\(([-\d.]+) ([-\d.]+)/.exec(query)!;
	return [(10 - Number(west)) * m.x, (50 - Number(south)) * m.y];
};

it('asks for streets and places 2 km past the area, and counts them', async () => {
	await handler({ data: { type: 'streets', id: 1, area: 'a', box } });
	expect(last.ok && (last.answer as Streets).judged[cell(900, 500)]).toBe(1);
	await handler({
		data: { type: 'places', id: 2, area: 'a', box, tags: [{ key: 'shop', value: 'x' }] }
	});
	const { distances } = (last as Extract<Reply, { ok: true }>).answer as Places;
	expect(Math.abs(distances[cell(950, 500)] - 1950)).toBeLessThan(30);
	expect(distances[cell(500, 500)]).toBe(FAR);
	expect(asked).toHaveLength(2);
	for (const query of asked)
		for (const metres of reach(query)) expect(Math.abs(metres - 2000)).toBeLessThan(10);
});

it('says when it no longer has the streets', async () => {
	await handler({ data: { type: 'places', id: 3, area: 'other', box, tags: [] } });
	expect(last).toEqual({ id: 3, ok: false, why: 'gone' });
});
