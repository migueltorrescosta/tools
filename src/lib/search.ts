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
type Field = keyof typeof WEIGHT;
const SNIPPET_SIDE = 40;

/** One tool's searchable fields, lower-cased once rather than on every keystroke. */
export interface IndexedTool {
	route: ToolRoute;
	page: string;
	fields: [Field, string][];
}

export function indexTools(routes: ToolRoute[], pages: PageText = {}): IndexedTool[] {
	return routes.map((route) => {
		const page = pages[route.path] ?? '';
		return {
			route,
			page,
			fields: [
				['name', route.name.toLowerCase()],
				['description', route.description.toLowerCase()],
				['keywords', route.keywords.join(' · ')],
				['group', route.group.toLowerCase()],
				['page', page.toLowerCase()]
			]
		};
	});
}

/**
 * The tools that contain every word of `query` somewhere in their name, description, keywords,
 * group or page text, best first: each word scores its best field, a word that starts a word
 * in that field scores double, and ties keep the index's order.
 */
export function searchTools(query: string, index: IndexedTool[]): SearchHit[] {
	const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
	if (!words.length) return [];
	const scored: { hit: SearchHit; score: number; order: number }[] = [];
	index.forEach(({ route, page, fields }, order) => {
		let score = 0;
		let snippetWord: string | undefined;
		for (const word of words) {
			let best = 0;
			let bestField: Field | undefined;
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
		if (snippetWord) hit.snippet = snippetAround(page, fields[4][1], snippetWord);
		scored.push({ hit, score, order });
	});
	return scored.sort((a, b) => b.score - a.score || a.order - b.order).map((s) => s.hit);
}

/** About SNIPPET_SIDE characters each side of the first `word` in `text` (`lower` is `text`
 * lower-cased), cut at spaces. */
export function snippetAround(text: string, lower: string, word: string): SearchHit['snippet'] {
	const at = lower.indexOf(word);
	let start = Math.max(0, at - SNIPPET_SIDE);
	let end = Math.min(text.length, at + word.length + SNIPPET_SIDE);
	if (start > 0) start = text.indexOf(' ', start) + 1 || start;
	const cut = text.lastIndexOf(' ', end);
	if (end < text.length && cut > at + word.length) end = cut;
	return {
		before: (start > 0 ? '…' : '') + text.slice(start, at),
		match: text.slice(at, at + word.length),
		after: text.slice(at + word.length, end) + (end < text.length ? '…' : '')
	};
}
