import type { ToolRoute } from './routes.js';

/** Each tool's page text, keyed by path, as `/search-index.json` serves it. */
export type PageText = Record<string, string>;

export interface SearchHit {
	route: ToolRoute;
	/** Where the first word found only in the page text sits, with that word marked. */
	snippet?: { before: string; match: string; after: string };
}

/** Field weights: a word in the name counts most, one found only in the page text least. */
const WEIGHT = { name: 8, description: 4, keywords: 3, group: 2, page: 1 } as const;
const SNIPPET_SIDE = 40;

export function queryWords(query: string): string[] {
	return query.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

/**
 * The tools that contain every word of `query` somewhere in their name, description, keywords,
 * group or page text, best first: each word scores its best field, a word that starts a word
 * in that field scores double, and ties keep the order of `routes`.
 */
export function searchTools(query: string, routes: ToolRoute[], pages: PageText = {}): SearchHit[] {
	const words = queryWords(query);
	if (!words.length) return [];
	const scored: { hit: SearchHit; score: number; order: number }[] = [];
	routes.forEach((route, order) => {
		const page = pages[route.path] ?? '';
		const fields: [keyof typeof WEIGHT, string][] = [
			['name', route.name.toLowerCase()],
			['description', route.description.toLowerCase()],
			['keywords', route.keywords.join(' · ')],
			['group', route.group.toLowerCase()],
			['page', page.toLowerCase()]
		];
		let score = 0;
		let snippetWord: string | undefined;
		for (const word of words) {
			let best = 0;
			let bestField: keyof typeof WEIGHT | undefined;
			for (const [field, text] of fields) {
				const at = text.indexOf(word);
				if (at < 0) continue;
				const startsWord = at === 0 || !/[\p{L}\p{N}]/u.test(text[at - 1]);
				const value = WEIGHT[field] * (startsWord ? 2 : 1);
				if (value > best) [best, bestField] = [value, field];
			}
			if (!best) return;
			score += best;
			if (bestField === 'page') snippetWord ??= word;
		}
		const hit: SearchHit = { route };
		if (snippetWord) hit.snippet = snippetAround(page, snippetWord);
		scored.push({ hit, score, order });
	});
	return scored.sort((a, b) => b.score - a.score || a.order - b.order).map((s) => s.hit);
}

/** About SNIPPET_SIDE characters each side of the first `word` in `text`, cut at spaces. */
export function snippetAround(text: string, word: string): SearchHit['snippet'] {
	const at = text.toLowerCase().indexOf(word);
	let start = Math.max(0, at - SNIPPET_SIDE);
	let end = Math.min(text.length, at + word.length + SNIPPET_SIDE);
	if (start > 0) start = text.indexOf(' ', start) + 1 || start;
	if (end < text.length)
		end = text.lastIndexOf(' ', end) > at + word.length ? text.lastIndexOf(' ', end) : end;
	return {
		before: (start > 0 ? '…' : '') + text.slice(start, at),
		match: text.slice(at, at + word.length),
		after: text.slice(at + word.length, end) + (end < text.length ? '…' : '')
	};
}

/** Text from an HTML page's <main>, without scripts, styles, SVG, KaTeX's MathML or tags. */
export function pageText(html: string): string {
	const main = html.match(/<main\b[^>]*>([\s\S]*)<\/main>/i)?.[1] ?? '';
	return decodeEntities(
		main
			.replace(/<(script|style|svg|math|template)\b[\s\S]*?<\/\1>/gi, ' ')
			.replace(/<!--[\s\S]*?-->/g, ' ')
			.replace(/<[^>]+>/g, ' ')
	)
		.replace(/\s+/g, ' ')
		.trim();
}

const ENTITIES: Record<string, string> = {
	amp: '&',
	lt: '<',
	gt: '>',
	quot: '"',
	apos: "'",
	nbsp: ' '
};

function decodeEntities(text: string): string {
	return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, code: string) => {
		if (code[0] === '#') {
			const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
			return String.fromCodePoint(n);
		}
		return ENTITIES[code.toLowerCase()] ?? all;
	});
}

/** Recently opened tools, newest first, kept in this browser only. */
const RECENT_KEY = 'recent-tools';
export const RECENT_MAX = 5;

export function readRecent(): string[] {
	try {
		const list = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
		return Array.isArray(list) ? list.filter((p) => typeof p === 'string') : [];
	} catch {
		return [];
	}
}

export function pushRecent(path: string): void {
	try {
		const list = [path, ...readRecent().filter((p) => p !== path)].slice(0, RECENT_MAX);
		localStorage.setItem(RECENT_KEY, JSON.stringify(list));
	} catch {
		// Storage blocked: no recents.
	}
}
