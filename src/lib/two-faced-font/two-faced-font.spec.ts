import { readFileSync } from 'node:fs';
import * as hb from 'harfbuzzjs';
import { describe, expect, it } from 'vitest';
import { patchFont, prepareFont, simulate, type Rule } from './index.js';
import { expandPattern, PatternError } from './pattern.js';
import { compileRules, distribute } from './rules.js';
import { glyphCount, parseSfnt, readCmap } from './sfnt.js';

const GO = new Uint8Array(readFileSync('static/two-faced-font/Go-Regular.ttf'));
const GO_MONO = new Uint8Array(readFileSync('static/two-faced-font/Go-Mono.ttf'));

const literal = (match: string, to: string): Rule => ({ kind: 'literal', match, to });
const pattern = (match: string, to: string): Rule => ({ kind: 'pattern', match, to });

/** Shapes `text` with HarfBuzz, the engine of Chrome and Firefox, and reads the glyphs back. */
function shapeWith(font: Uint8Array, text: string): string {
	const sfnt = parseSfnt(font);
	const charOf = new Map<number, number>();
	for (const [c, g] of readCmap(sfnt)) if (!charOf.has(g)) charOf.set(g, c);
	const face = new hb.Face(new hb.Blob(font.slice().buffer));
	const hbFont = new hb.Font(face);
	const buffer = new hb.Buffer();
	buffer.addText(text);
	buffer.guessSegmentProperties();
	hb.shape(hbFont, buffer);
	const glyphs = buffer.getGlyphInfos().map((g) => g.codepoint);
	const positions = buffer.getGlyphPositions();
	return glyphs
		.map((g, k) => {
			const c = charOf.get(g);
			if (c === undefined) {
				expect(positions[k].xAdvance, `glyph ${g} has no character, so must be the blank`).toBe(0);
				return '';
			}
			return String.fromCodePoint(c);
		})
		.join('');
}

function shown(rules: Rule[], text: string, base = GO) {
	const patched = patchFont(base, rules);
	expect(patched.errors).toEqual(rules.map(() => null));
	const predicted = simulate(text, patched.contexts)
		.map((s) => s.shown)
		.join('');
	const actual = shapeWith(patched.font!, text);
	expect(actual, 'the preview must predict what HarfBuzz draws').toBe(predicted);
	return actual;
}

describe('patched fonts, shaped by HarfBuzz', () => {
	it('swaps a literal for a longer text', () => {
		const rules = [literal('are the droids', 'are not the droids')];
		expect(shown(rules, 'These are the droids you are looking for.')).toBe(
			'These are not the droids you are looking for.'
		);
	});

	it('swaps a literal for a shorter one, drawing the rest as nothing', () => {
		expect(shown([literal('https://', 'h')], 'see https://x.org')).toBe('see hx.org');
		expect(shown([literal('secret', '')], 'a secret b')).toBe('a  b');
	});

	it('matches a pattern only on word boundaries', () => {
		const rules = [pattern('\\bC[3-9]P[0-9]\\b', 'a harmless friend')];
		expect(shown(rules, "That's C3P0!")).toBe("That's a harmless friend!");
		expect(shown(rules, 'xC3P0 C3P0x C4P1')).toBe('xC3P0 C3P0x a harmless friend');
	});

	it('lets the first rule that fits win', () => {
		const rules = [literal('cat', 'dog'), pattern('c.t', 'XYZ')];
		expect(shown(rules, 'cat cut')).toBe('dog XYZ');
	});

	it('expands alternation, optional parts and repeats', () => {
		const aws = pattern('\\b((?:A3T[A-Z0-9]|AKIA|ASIA|ABIA|ACCA)[A-Z2-7]{16})\\b', '*****');
		expect(shown([aws], 'key AKIAIOSFODNN7EXAMPLE end')).toBe('key ***** end');
		expect(shown([aws], 'key AKIAIOSFODNN7EXAMPLEX end')).toBe('key AKIAIOSFODNN7EXAMPLEX end');
		expect(shown([pattern('colou?r', 'hue')], 'color colour')).toBe('hue hue');
		expect(shown([pattern('\\d{2,3}', '#')], '1 12 123 1234')).toBe('1 # # #4');
	});

	it('patches the monospace font too', () => {
		expect(shown([literal('http://', 'https://')], 'http://example.com', GO_MONO)).toBe(
			'https://example.com'
		);
	});
});

describe('patchFont', () => {
	it('writes a font whose checksums hold', () => {
		const font = patchFont(GO, [literal('ab', 'c')]).font!;
		const view = new DataView(font.buffer);
		let sum = 0;
		for (let i = 0; i < font.byteLength; i += 4) sum = (sum + view.getUint32(i)) >>> 0;
		expect(sum).toBe(0xb1b0afba);
	});

	it('adds the blank glyph only when a rule needs it', () => {
		const glyphs = glyphCount(parseSfnt(GO));
		expect(glyphCount(parseSfnt(patchFont(GO, [literal('ab', 'xy')]).font!))).toBe(glyphs);
		expect(glyphCount(parseSfnt(patchFont(GO, [literal('ab', 'x')]).font!))).toBe(glyphs + 1);
	});

	it('names the blank glyph in the post table', () => {
		const post = parseSfnt(patchFont(GO, [literal('ab', 'x')]).font!).tables.get('post')!;
		const view = new DataView(post.buffer, post.byteOffset, post.byteLength);
		const glyphs = view.getUint16(32);
		const strings: string[] = [];
		for (let at = 34 + 2 * glyphs; at < post.byteLength; at += 1 + post[at])
			strings.push(String.fromCharCode(...post.subarray(at + 1, at + 1 + post[at])));
		expect(strings[view.getUint16(34 + 2 * (glyphs - 1)) - 258]).toBe('twofaced.blank');
	});

	it('reports characters the font lacks, per field', () => {
		const patched = patchFont(GO, [literal('a', '😀'), literal('😀', 'a'), literal('', '')]);
		expect(patched.font).toBeNull();
		expect(patched.errors[0]?.to).toMatch(/Not in this font: ‘😀’/);
		expect(patched.errors[1]?.match).toMatch(/Not in this font: ‘😀’/);
		expect(patched.errors[2]).toBeNull();
	});

	it('refuses \\b next to punctuation', () => {
		expect(patchFont(GO, [pattern('\\b!', 'x')]).errors[0]?.match).toMatch(/\\b must sit/);
	});

	it('refuses fonts it cannot patch, saying why', () => {
		expect(() => prepareFont(new TextEncoder().encode('wOF2 and then some'))).toThrow(/WOFF/);
		expect(() => prepareFont(new Uint8Array(4))).toThrow(/too short/);
		expect(prepareFont(GO).chars).toContain(0x41);
	});

	it('leaves a prepared font as it was, so it can be patched again', () => {
		const prepared = prepareFont(GO);
		const first = patchFont(prepared, [literal('ab', 'x')]).font!;
		const again = patchFont(prepared, [literal('ab', 'x')]).font!;
		expect(again).toEqual(first);
		expect(glyphCount(prepared.sfnt)).toBe(glyphCount(parseSfnt(GO)));
	});

	it('matches every code point that shares a glyph, as the font does', () => {
		const universe = [0x20, 0x61, 0x62, 0x78, 0xa0];
		const sharers = new Map([
			[0x20, [0x20, 0xa0]],
			[0xa0, [0x20, 0xa0]]
		]);
		const { contexts } = compileRules([literal('a b', 'x')], universe, sharers);
		expect(contexts[0].input[1]).toEqual([0x20, 0xa0]);
		expect(simulate('a\u00a0b', contexts).map((s) => s.shown)).toEqual(['x']);
	});

	it('resolves a repeated set once, however many positions it fills', () => {
		const { chars } = prepareFont(GO);
		const { contexts } = compileRules([pattern('.{1,100}', 'x')], chars);
		expect(contexts).toHaveLength(100);
		expect(new Set(contexts.flatMap((c) => c.input)).size).toBe(1);
	});
});

describe('expandPattern', () => {
	it('lists fixed-length variants, longest first', () => {
		expect(expandPattern('ab?').map((v) => v.sets.length)).toEqual([2, 1]);
		expect(expandPattern('(x|yy){1,2}').map((v) => v.sets.length)).toEqual([2, 3, 3, 4, 1, 2]);
	});

	it.each([
		['a+', /fixed length/],
		['a*', /fixed length/],
		['a{2,}', /give a maximum/],
		['^a', /start or end of a line/],
		['(?=a)', /Lookarounds/],
		['a\\bb', /only at the start or end/],
		['a??', /Lazy/],
		['(a', /Missing \)/],
		['[a', /Missing \]/],
		['\\q', /not supported/],
		['(a|b|c|d){5}', /more than 256/]
	])('refuses %s', (source, message) => {
		expect(() => expandPattern(source)).toThrow(PatternError);
		expect(() => expandPattern(source)).toThrow(message);
	});
});

describe('distribute', () => {
	it('gives the first positions the extra characters', () => {
		expect(distribute([1, 2, 3, 4, 5], 3)).toEqual([[1, 2], [3, 4], [5]]);
		expect(distribute([1], 3)).toEqual([[1], [], []]);
	});
});
