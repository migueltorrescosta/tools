import { describe, expect, it } from 'vitest';
import { DEFAULT_MODELS, DEFAULT_SPEC } from './presets';
import { decodeShareParams, encodeShareParams, SHARE_CHARS, type ShareState } from './state';

const base: ShareState = {
	source: 'generate',
	spec: DEFAULT_SPEC,
	pasted: '',
	models: DEFAULT_MODELS,
	noise: 'gaussian',
	priorScale: 1,
	draws: 2000,
	seed: 1,
	extrapolate: 0.3,
	cut: null
};

describe('share state', () => {
	it('round-trips every field', () => {
		const s: ShareState = {
			...base,
			spec: {
				...DEFAULT_SPEC,
				model: 'gompertz',
				params: [2, 0.5, 4],
				n: 30,
				noise: 'multiplicative',
				sigma: 0.1,
				seed: 9
			},
			models: ['quadratic', 'power'],
			noise: 'multiplicative',
			priorScale: 2,
			draws: 3000,
			seed: 4,
			extrapolate: 0.5,
			cut: 12
		};
		expect(decodeShareParams(encodeShareParams(s), base)).toEqual(s);
	});
	it('carries short pasted data only', () => {
		const short = { ...base, source: 'paste' as const, pasted: '1,2\n3,4' };
		expect(decodeShareParams(encodeShareParams(short), base).pasted).toBe('1,2\n3,4');
		const long = { ...short, pasted: 'x'.repeat(SHARE_CHARS + 1) };
		expect(encodeShareParams(long).has('pd')).toBe(false);
	});
	it('ignores invalid values', () => {
		const p = new URLSearchParams('d=nope&gm=logistic&gp=1_2&gn=3&k=-1&e=4&m=logistic_bogus&n=q');
		const s = decodeShareParams(p, base);
		expect(s.source).toBe('generate');
		expect(s.spec.params).toEqual(DEFAULT_SPEC.params);
		expect(s.spec.n).toBe(DEFAULT_SPEC.n);
		expect(s.priorScale).toBe(1);
		expect(s.extrapolate).toBe(0.3);
		expect(s.models).toEqual(['logistic']);
		expect(s.noise).toBe('gaussian');
	});
});
