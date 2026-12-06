// Check that every URL in the Institutions contexts still resolves.
//
// Reads src/lib/institutions/contexts/*.ts as text, collects each https URL with the
// institution or relation it belongs to, and fetches it with GET (HEAD is unreliable on
// many official sites). Requests are polite: one at a time per domain with a pause
// between them, a few domains in parallel, retries with exponential backoff on 429, 5xx
// and network errors (honouring Retry-After), and a generic User-Agent.
//
// Results are cached as JSON keyed by URL, so a rerun only fetches what is new or, with
// --recheck, what did not come back ok. Statuses:
//   ok       2xx after redirects (`movedTo` set when it landed on a site root: maybe a soft 404)
//   blocked  401, 403, 429, 451, 999: a bot wall, not proof the page is gone; open it in a browser
//   dead     404, 410, or the host no longer resolves
//   error    anything else (5xx after retries, timeouts, TLS); retry or open in a browser
//
// --browser then opens every blocked or error URL in headless Chromium (Playwright) and
// records what a real browser gets; a page that loads there counts as ok.
//
// Usage: node scripts/check-institution-sources.mjs [--cache <file>] [--recheck] [--refresh]
//                                                   [--browser] [--context <id>]...
// Prints a report of everything not ok; the cache defaults to node_modules/.cache/.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const CONTEXTS = 'src/lib/institutions/contexts';
const USER_AGENT = 'Mozilla/5.0 (compatible; institutions-source-check/1.0)';
const DOMAIN_GAP_MS = 1500;
const PARALLEL_DOMAINS = 6;
const TIMEOUT_MS = 30_000;
const RETRIES = 3;

const args = process.argv.slice(2);
const option = (name, fallback) => {
	const i = args.indexOf(name);
	return i === -1 ? fallback : args[i + 1];
};
const cacheFile = option('--cache', 'node_modules/.cache/institution-sources.json');
const only = args.flatMap((a, i) => (args[i - 1] === '--context' ? [a] : []));

/** Every URL in a context file, with where it is used: `<context>:<line> <owner>`. */
function collect(file) {
	const context = file.replace(/\.ts$/, '');
	const lines = readFileSync(join(CONTEXTS, file), 'utf8').split('\n');
	const uses = [];
	let owner = '';
	lines.forEach((line, i) => {
		const id = line.match(/^\t{3}id: '([^']+)'/);
		const from = line.match(/^\t{3}from: '([^']+)'/);
		const to = line.match(/^\t{3}to: '([^']+)'/);
		if (id) owner = id[1];
		if (from) owner = from[1];
		if (to) owner += ` -> ${to[1]}`;
		for (const [url] of line.matchAll(/https?:\/\/[^'"`\s]+/g)) {
			uses.push({ url, where: `${context}:${i + 1} ${owner}` });
		}
	});
	return uses;
}

const files = readdirSync(CONTEXTS)
	.filter((f) => f.endsWith('.ts'))
	.filter((f) => only.length === 0 || only.includes(f.replace(/\.ts$/, '')));
const uses = files.flatMap(collect);
const urls = [...new Set(uses.map((u) => u.url))];

let cache = {};
try {
	cache = JSON.parse(readFileSync(cacheFile, 'utf8'));
} catch {
	// no cache yet
}
const todo = urls.filter(
	(url) =>
		args.includes('--refresh') ||
		!cache[url] ||
		(args.includes('--recheck') && cache[url].status !== 'ok')
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function classify(code) {
	if (code >= 200 && code < 300) return 'ok';
	if ([401, 403, 429, 451, 999].includes(code)) return 'blocked';
	if (code === 404 || code === 410) return 'dead';
	return 'error';
}

async function check(url) {
	let last;
	for (let attempt = 0; attempt <= RETRIES; attempt++) {
		if (attempt > 0) await sleep(last.wait ?? 2000 * 2 ** attempt);
		try {
			const res = await fetch(url, {
				headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/pdf,*/*' },
				redirect: 'follow',
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			await res.body?.cancel();
			const status = classify(res.status);
			const retryAfter = Number(res.headers.get('retry-after'));
			last = {
				status,
				code: res.status,
				wait: retryAfter > 0 ? Math.min(retryAfter, 60) * 1000 : undefined
			};
			const { pathname } = new URL(url);
			const landed = new URL(res.url);
			if (status === 'ok' && pathname.length > 1 && landed.pathname === '/') {
				last.movedTo = res.url;
			}
			if (res.status !== 429 && res.status < 500) break;
		} catch (err) {
			const cause = err.cause?.code ?? err.name;
			last = { status: cause === 'ENOTFOUND' ? 'dead' : 'error', code: cause };
			if (cause === 'ENOTFOUND') break;
		}
	}
	delete last.wait;
	return { ...last, checked: new Date().toISOString() };
}

// One queue per domain, PARALLEL_DOMAINS queues at a time.
const byDomain = Map.groupBy(todo, (url) => new URL(url).hostname);
const queues = [...byDomain.values()];
let done = 0;
async function worker() {
	for (let queue = queues.shift(); queue; queue = queues.shift()) {
		for (const url of queue) {
			cache[url] = await check(url);
			done++;
			if (done % 25 === 0) {
				console.error(`${done}/${todo.length}`);
				writeFileSync(cacheFile, JSON.stringify(cache, null, '\t'));
			}
			await sleep(DOMAIN_GAP_MS);
		}
	}
}
mkdirSync(dirname(cacheFile), { recursive: true });
await Promise.all(Array.from({ length: PARALLEL_DOMAINS }, worker));
writeFileSync(cacheFile, JSON.stringify(cache, null, '\t'));

if (args.includes('--browser')) {
	const { chromium } = await import('@playwright/test');
	const browser = await chromium.launch();
	const page = await browser.newPage();
	for (const url of urls.filter((u) => ['blocked', 'error'].includes(cache[u].status))) {
		try {
			const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: TIMEOUT_MS });
			cache[url].browser = { code: res?.status(), title: (await page.title()).slice(0, 120) };
			if (res && res.ok()) cache[url].status = 'ok';
		} catch (err) {
			cache[url].browser = { code: err.message.split('\n')[0].slice(0, 120) };
		}
		await sleep(DOMAIN_GAP_MS);
	}
	await browser.close();
	writeFileSync(cacheFile, JSON.stringify(cache, null, '\t'));
}

const counts = Map.groupBy(urls, (url) => cache[url].status);
console.log(
	`${urls.length} URLs: ` + [...counts].map(([s, list]) => `${list.length} ${s}`).join(', ')
);
for (const url of urls) {
	const r = cache[url];
	if (r.status === 'ok' && !r.movedTo && !r.browser) continue;
	const where = uses.filter((u) => u.url === url).map((u) => u.where);
	const browser = r.browser ? ` (browser: ${r.browser.code} ${r.browser.title ?? ''})` : '';
	console.log(`\n${r.status} ${r.code}${r.movedTo ? ` -> ${r.movedTo}` : ''} ${url}${browser}`);
	for (const w of where) console.log(`  ${w}`);
}
