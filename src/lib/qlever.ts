/**
 * Asks the public QLever server (University of Freiburg) about OpenStreetMap, from the browser.
 * The server gives each client 30 s of query time per 60 s and answers 429 once that is spent.
 * `connect-src` in vite.config.ts allows this host and no other.
 */
const ENDPOINT = 'https://qlever.dev/api/osm-planet';

/** The budget's window: how long to wait after a 429 that names no delay. */
const BUDGET_WINDOW_S = 60;

/**
 * outage: no answer, or a server error; busy: query time spent, retry after `retryAfter` seconds;
 * timeout: here or on the server; bad-answer: anything else that is not a complete result.
 */
export type QleverFailure = 'outage' | 'busy' | 'timeout' | 'bad-answer';

export class QleverError extends Error {
	constructor(
		readonly kind: QleverFailure,
		message: string,
		/** Seconds to wait before the next query; set for `busy`. */
		readonly retryAfter?: number
	) {
		super(message);
		this.name = 'QleverError';
	}
}

/** One row: each selected variable's plain value, or null where unbound. */
export type Row = (string | null)[];

/** The value of an RDF term as QLever writes it: `"x"`, `"x"@en`, `"3"^^<…int>` or `<iri>`. */
function plain(term: unknown): string | null {
	if (typeof term !== 'string') return null;
	const literal = /^"([\s\S]*)"(?:@[\w-]+|\^\^<[^>]*>)?$/.exec(term);
	if (literal) return literal[1];
	return term.startsWith('<') && term.endsWith('>') ? term.slice(1, -1) : term;
}

/**
 * Seconds to wait after a 429: as its text says ("Please retry in 30s"), else its Retry-After
 * (which the server does not let other sites read), else the whole window.
 */
function retryDelay(response: Response, said: string): number {
	const named = /retry in (\d+(?:\.\d+)?) ?s/i.exec(said);
	if (named) return Math.max(1, Math.ceil(Number(named[1])));
	const header = response.headers.get('Retry-After')?.trim();
	if (!header) return BUDGET_WINDOW_S;
	const seconds = /^\d+$/.test(header) ? Number(header) : (Date.parse(header) - Date.now()) / 1000;
	return Number.isFinite(seconds) ? Math.max(1, Math.ceil(seconds)) : BUDGET_WINDOW_S;
}

const isTimeout = (e: unknown) => e instanceof DOMException && e.name === 'TimeoutError';

/**
 * Run a SPARQL SELECT and return its rows. Throws a `QleverError`, or the signal's own
 * AbortError when the caller stops it.
 */
export async function queryQlever(
	sparql: string,
	{ signal, timeoutMs = 60_000 }: { signal?: AbortSignal; timeoutMs?: number } = {}
): Promise<Row[]> {
	const limit = AbortSignal.timeout(timeoutMs);
	let response: Response;
	let text: string;
	try {
		response = await fetch(ENDPOINT, {
			method: 'POST',
			headers: { Accept: 'application/qlever-results+json' },
			body: new URLSearchParams({ query: sparql }),
			signal: signal ? AbortSignal.any([signal, limit]) : limit
		});
		text = await response.text();
	} catch (e) {
		if (signal?.aborted) throw e;
		if (isTimeout(e)) throw new QleverError('timeout', `No answer within ${timeoutMs / 1000} s`);
		throw new QleverError('outage', String(e));
	}
	let answer: { status?: string; exception?: string; res?: unknown; resultsize?: number } | null;
	try {
		answer = JSON.parse(text);
	} catch {
		answer = null;
	}
	const said = answer?.exception ?? `HTTP ${response.status}`;
	// Before the 429: QLever answers its own timeout with that status too.
	if (response.status === 504 || /timed? ?out/i.test(answer?.exception ?? ''))
		throw new QleverError('timeout', said);
	// Its text names the visitor's IP address, so it goes no further.
	if (response.status === 429)
		throw new QleverError('busy', 'Query time spent', retryDelay(response, said));
	if (response.status >= 500) throw new QleverError('outage', said);
	if (!response.ok || answer?.status !== 'OK' || !Array.isArray(answer.res))
		throw new QleverError('bad-answer', said);
	if (answer.resultsize !== undefined && answer.resultsize !== answer.res.length)
		throw new QleverError('bad-answer', 'Incomplete answer');
	return answer.res.map((row: unknown[]) => row.map(plain));
}
