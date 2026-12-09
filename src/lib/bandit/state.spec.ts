import { describe, expect, it } from 'vitest';
import {
	DEFAULT_STATE,
	decodeShareParams,
	encodeShareParams,
	gameProblems,
	hasShareParams,
	parseMeans,
	raceProblems
} from './state';

describe('share params', () => {
	it('round-trip every input', () => {
		const s = {
			...DEFAULT_STATE,
			seed: 99,
			arms: 3,
			means: [0.1, 0.5, 0.9],
			horizon: 500,
			runs: 50,
			alpha: 2,
			epsilon: 0.2,
			ucbC: 1,
			axis: 'log' as const,
			view: 'race' as const,
			watch: 'ucb' as const
		};
		const params = encodeShareParams(s);
		expect(hasShareParams(params)).toBe(true);
		expect({ ...DEFAULT_STATE, ...decodeShareParams(params) }).toEqual(s);
	});
	it('drop invalid parts and keep the rest', () => {
		const d = decodeShareParams(new URLSearchParams('s=5&k=abc&m=0.2_7&x=sideways&w=nope'));
		expect(d).toEqual({ seed: 5 });
	});
	it('leaves defaults for the view, axis and algorithm out of the link', () => {
		const p = encodeShareParams(DEFAULT_STATE);
		expect(p.has('v') || p.has('x') || p.has('w') || p.has('m')).toBe(false);
	});
});

describe('problems', () => {
	it('accept the defaults', () => {
		expect(raceProblems(DEFAULT_STATE)).toEqual([]);
	});
	it('flag means that don’t match the arms, and too much work', () => {
		expect(gameProblems({ ...DEFAULT_STATE, means: [0.2, 0.3] })).toEqual([
			'Give one mean per arm (4).'
		]);
		expect(raceProblems({ ...DEFAULT_STATE, horizon: 10_000, runs: 200 })).toEqual([
			'Keep runs × horizon at 1,000,000 or less.'
		]);
		expect(raceProblems({ ...DEFAULT_STATE, epsilon: 2, alpha: 0 })).toHaveLength(2);
	});
	it('parseMeans reads commas and spaces', () => {
		expect(parseMeans(' 0.2, 0.5 0.7 ')).toEqual([0.2, 0.5, 0.7]);
		expect(parseMeans('  ')).toBeNull();
	});
});
