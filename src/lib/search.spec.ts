import { describe, expect, it } from 'vitest';
import { routes, type ToolRoute } from './routes';
import { pageText, searchTools, snippetAround } from './search';

const paths = (query: string, pages = {}) =>
	searchTools(query, routes, pages).map((h) => h.route.path);

describe('searchTools', () => {
	it('finds nothing for an empty query', () => {
		expect(searchTools('   ', routes)).toEqual([]);
	});

	it('matches names, descriptions, keywords and groups', () => {
		expect(paths('jwt')[0]).toBe('/jwt');
		expect(paths('fewest payments')).toEqual(['/simplify-debts']);
		expect(paths('condorcet')).toEqual(['/rank-vote']);
		expect(paths('developer')).toEqual(['/jwt', '/format', '/cipher']);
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
		const [hit] = searchTools('rs256', routes, pages);
		expect(hit.route.path).toBe('/jwt');
		expect(hit.snippet).toEqual({
			before: 'Pick HS256 or ',
			match: 'RS256',
			after: ' and paste a key.'
		});
	});

	it('gives no snippet when a field other than the page matched', () => {
		const pages = { '/jwt': 'token token' };
		expect(searchTools('token', routes, pages)[0].snippet).toBeUndefined();
	});

	it('prefers a word start to a match inside a word', () => {
		const a = { ...routes[0], path: '/a', name: 'Bandstand', keywords: [] } as unknown as ToolRoute;
		const b = {
			...routes[0],
			path: '/b',
			name: 'Contraband',
			keywords: []
		} as unknown as ToolRoute;
		expect(searchTools('band', [b, a]).map((h) => h.route.path)).toEqual(['/a', '/b']);
	});
});

describe('snippetAround', () => {
	it('cuts long text at spaces and marks the cuts', () => {
		const text = `${'lead '.repeat(20)}target ${'tail '.repeat(20)}`.trim();
		const s = snippetAround(text, 'target')!;
		expect(s.match).toBe('target');
		expect(s.before.startsWith('…')).toBe(true);
		expect(s.after.endsWith('…')).toBe(true);
		expect(s.before.length + s.after.length).toBeLessThanOrEqual(90);
	});
});

describe('pageText', () => {
	it('keeps the text of <main> only, without scripts, styles, SVG or tags', () => {
		const html = `<header>Bar</header><main id="main"><h2>Token</h2><script>var x</script>
			<style>.a{}</style><svg><text>9</text></svg><p>A &amp; B&#39;s&nbsp;key</p></main><footer>F</footer>`;
		expect(pageText(html)).toBe("Token A & B's key");
	});
});
