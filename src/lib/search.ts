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

/** One tool's searchable fields, lower-cased once rather than on every keystroke; `page` keeps
 * the page text as written, for snippets. */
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
				const found = match(text, word);
				if (!found) continue;
				const value = WEIGHT[field] * (found === 'start' ? 2 : 1);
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

/** Whether `word` is in `text`, and whether any occurrence starts a word there. */
function match(text: string, word: string): 'start' | 'inside' | undefined {
	let found: 'inside' | undefined;
	for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) {
		if (at === 0 || !/[\p{L}\p{N}]/u.test(text[at - 1])) return 'start';
		found = 'inside';
	}
	return found;
}

/** About SNIPPET_SIDE characters each side of the first `word` in `text`, matched without
 * case on the text itself (lower-casing can change its length), cut at spaces. */
export function snippetAround(text: string, word: string): SearchHit['snippet'] {
	const found = new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'iu').exec(text);
	if (!found) return undefined;
	const at = found.index;
	const len = found[0].length;
	let start = Math.max(0, at - SNIPPET_SIDE);
	let end = Math.min(text.length, at + len + SNIPPET_SIDE);
	if (start > 0) start = text.indexOf(' ', start) + 1 || start;
	const cut = text.lastIndexOf(' ', end);
	if (end < text.length && cut > at + len) end = cut;
	return {
		before: (start > 0 ? '…' : '') + text.slice(start, at),
		match: text.slice(at, at + len),
		after: text.slice(at + len, end) + (end < text.length ? '…' : '')
	};
}
