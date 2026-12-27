import { afterEach, describe, expect, it, vi } from 'vitest';
import { queryQlever, type QleverError } from './qlever.js';

const respond = (body: unknown, init?: ResponseInit) =>
	vi.stubGlobal(
		'fetch',
		vi.fn(async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), init))
	);
const failure = (options?: Parameters<typeof queryQlever>[1]) =>
	queryQlever('SELECT', options).then(
		() => null,
		(e: QleverError) => e
	);
afterEach(() => vi.unstubAllGlobals());

describe('queryQlever', () => {
	it('posts the query and returns plain values', async () => {
		respond({
			status: 'OK',
			resultsize: 2,
			res: [
				['"DE"', null, '"12"^^<http://www.w3.org/2001/XMLSchema#int>', '<https://x.org/1>'],
				['"a "quoted" \\ word"@en', '""', '"0"^^<http://www.w3.org/2001/XMLSchema#int>', null]
			]
		});
		expect(await queryQlever('SELECT ?x')).toEqual([
			['DE', null, '12', 'https://x.org/1'],
			['a "quoted" \\ word', '', '0', null]
		]);
		const [url, init] = vi.mocked(fetch).mock.calls[0];
		expect(url).toBe('https://qlever.dev/api/osm-planet');
		expect(String(init?.body)).toBe('query=SELECT+%3Fx');
	});

	it.each([
		['17', 17],
		[new Date(Date.now() + 30_000).toUTCString(), 30],
		['soon', 60],
		[null, 60]
	])('on a 429 waits as long as Retry-After %s says', async (header, seconds) => {
		respond('', { status: 429, headers: header ? { 'Retry-After': header } : {} });
		const e = await failure();
		expect(e).toMatchObject({ kind: 'busy' });
		expect(Math.abs(e!.retryAfter! - seconds)).toBeLessThanOrEqual(1);
	});

	it('reads the wait from a spent budget’s text, and keeps the visitor’s address out of it', async () => {
		respond(
			{
				exception:
					'The query was rejected because the queries from 192.0.2.7 have used up their budget of 30s of query time per 60s (31.2s used). Please retry in 23s'
			},
			{ status: 429 }
		);
		const e = await failure();
		expect(e).toMatchObject({ kind: 'busy', retryAfter: 23 });
		expect(String(e)).not.toContain('192.0.2.7');
	});

	it('knows QLever’s own timeout, which also comes as a 429', async () => {
		respond(
			{ exception: 'Operation timed out. Last operation: Join on ?s', resultsize: 0 },
			{ status: 429 }
		);
		expect(await failure()).toMatchObject({ kind: 'timeout' });
	});

	it.each([
		['a server error page', '<html>', 502, 'outage'],
		['a gateway timeout', '<html>', 504, 'timeout'],
		[
			'QLever’s own timeout',
			{ exception: 'Operation timed out.', status: 'ERROR' },
			500,
			'timeout'
		],
		['a refused query', { exception: 'Invalid SPARQL query', status: 'ERROR' }, 400, 'bad-answer'],
		['a page that is not JSON', '<html>', 200, 'bad-answer'],
		['a cut-off answer', '{"status":"OK","res":[["\\"DE', 200, 'bad-answer'],
		['missing rows', { status: 'OK', resultsize: 2, res: [['"DE"']] }, 200, 'bad-answer']
	])('tells %s apart', async (_, body, status, kind) => {
		respond(body, { status });
		expect(await failure()).toMatchObject({ kind });
	});

	it('reports an unreachable server as an outage', async () => {
		vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
		expect(await failure()).toMatchObject({ kind: 'outage' });
	});

	describe('with a server that never answers', () => {
		const hang = () =>
			vi.stubGlobal(
				'fetch',
				(_: string, { signal }: RequestInit) =>
					new Promise((_, reject) => {
						if (signal!.aborted) reject(signal!.reason);
						signal!.addEventListener('abort', () => reject(signal!.reason));
					})
			);
		it('times out', async () => {
			hang();
			expect(await failure({ timeoutMs: 5 })).toMatchObject({ kind: 'timeout' });
		});
		it('passes the caller’s own abort through', async () => {
			hang();
			expect(await failure({ signal: AbortSignal.abort() })).toMatchObject({ name: 'AbortError' });
		});
	});
});
