import { describe, expect, it } from 'vitest';
import { routes, type ToolRoute } from './routes';
import { indexTools, searchTools, snippetAround, type PageText } from './search';

const search = (query: string, pages: PageText = {}, list = routes) =>
	searchTools(query, indexTools(list, pages));

const paths = (query: string, pages: PageText = {}) =>
	search(query, pages).map((h) => h.route.path);

describe('searchTools', () => {
	it('finds nothing for an empty query', () => {
		expect(search('   ')).toEqual([]);
	});

	it('matches names, descriptions, keywords and groups', () => {
		expect(paths('jwt')[0]).toBe('/jwt');
		expect(paths('fewest payments')).toEqual(['/simplify-debts']);
		expect(paths('condorcet')).toEqual(['/rank-vote']);
		// A group name finds the whole group, in index order.
		expect(paths('developer')).toEqual(
			routes.filter((r) => r.group === 'Developer').map((r) => r.path)
		);
	});

	it('needs every word to match the same tool', () => {
		expect(paths('vote zzzz')).toEqual([]);
	});

	it('ranks a name above a description, a description above page text', () => {
		const pages = { '/wordle': 'Decrypt the hidden word.' };
		// "decrypt": the cipher's name says Decrypter; Wordle only has it in its page.
		expect(paths('decrypt', pages)).toEqual(['/cipher', '/wordle']);
	});

	it('marks the page-text word in a snippet when only the page has it', () => {
		const pages = { '/jwt': 'Pick HS256 or RS256 and paste a key.' };
		const [hit] = search('rs256', pages);
		expect(hit.route.path).toBe('/jwt');
		expect(hit.snippet).toEqual({
			before: 'Pick HS256 or ',
			match: 'RS256',
			after: ' and paste a key.'
		});
	});

	it('gives no snippet when a field other than the page matched', () => {
		const pages = { '/jwt': 'token token' };
		expect(search('token', pages)[0].snippet).toBeUndefined();
	});

	it('counts a later word start, not only the first occurrence', () => {
		const a = {
			...routes[0],
			path: '/a',
			name: 'Latest test',
			keywords: []
		} as unknown as ToolRoute;
		const b = { ...routes[0], path: '/b', name: 'Contest', keywords: [] } as unknown as ToolRoute;
		expect(search('test', {}, [b, a]).map((h) => h.route.path)).toEqual(['/a', '/b']);
	});

	it('prefers a word start to a match inside a word', () => {
		const a = { ...routes[0], path: '/a', name: 'Bandstand', keywords: [] } as unknown as ToolRoute;
		const b = {
			...routes[0],
			path: '/b',
			name: 'Contraband',
			keywords: []
		} as unknown as ToolRoute;
		expect(search('band', {}, [b, a]).map((h) => h.route.path)).toEqual(['/a', '/b']);
	});
});

describe('snippetAround', () => {
	it('marks the right characters when lower-casing changes the length', () => {
		expect(snippetAround('İstanbul voting', 'voting')).toEqual({
			before: 'İstanbul ',
			match: 'voting',
			after: ''
		});
	});

	it('cuts long text at spaces and marks the cuts', () => {
		const text = `${'lead '.repeat(20)}target ${'tail '.repeat(20)}`.trim();
		const s = snippetAround(text, 'target')!;
		expect(s.match).toBe('target');
		expect(s.before.startsWith('…')).toBe(true);
		expect(s.after.endsWith('…')).toBe(true);
		expect(s.before.length + s.after.length).toBeLessThanOrEqual(90);
	});
});
