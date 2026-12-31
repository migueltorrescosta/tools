import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { patchFont, simulate } from '#lib/two-faced-font/index.js';
import { decodeShareParams, DEFAULT_STATE, EXAMPLES, encodeShareParams } from './share.js';

describe('share params', () => {
	it('round-trip the state', () => {
		const state = { ...DEFAULT_STATE, font: 'mono' as const };
		expect(decodeShareParams(encodeShareParams(state))).toEqual(state);
	});

	it('read rules with missing fields and unknown kinds', () => {
		const p = new URLSearchParams('kind=regex&match=a&match=b&to=x');
		expect(decodeShareParams(p).rules).toEqual([
			{ kind: 'literal', match: 'a', to: 'x' },
			{ kind: 'literal', match: 'b', to: '' }
		]);
	});
});

describe('examples', () => {
	const go = new Uint8Array(readFileSync('static/two-faced-font/Go-Regular.ttf'));
	it.each(EXAMPLES.map((e) => [e.id, e] as const))('%s builds and matches its text', (_, e) => {
		const patched = patchFont(go, e.rules);
		expect(patched.errors).toEqual(e.rules.map(() => null));
		expect(patched.font).not.toBeNull();
		const used = new Set(simulate(e.text, patched.contexts).map((s) => s.rule));
		e.rules.forEach((_, i) => expect(used.has(i), `rule ${i + 1} fits the text`).toBe(true));
	});
});
