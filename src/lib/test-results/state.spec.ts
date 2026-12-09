import { describe, expect, it } from 'vitest';
import { DEFAULT_STATE, decodeShareParams, encodeShareParams, hasShareParams } from './state';

describe('share links', () => {
	it('round-trip', () => {
		const s = { ...DEFAULT_STATE, population: 10_000 as const, positivesOnly: true };
		const params = encodeShareParams(s);
		expect(params.toString()).toBe('p=0.0059&se=0.869&sp=0.889&n=10000&pos=1');
		expect(decodeShareParams(params)).toEqual(s);
	});

	it('drop invalid parts', () => {
		const d = decodeShareParams(new URLSearchParams('p=2&se=abc&sp=0.9&n=7'));
		expect(d).toEqual({ specificity: 0.9, population: 'auto' });
		expect(hasShareParams(new URLSearchParams('x=1'))).toBe(false);
	});
});
