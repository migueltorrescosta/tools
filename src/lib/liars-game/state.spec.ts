import { describe, expect, it } from 'vitest';
import {
	DEFAULT_STATE,
	MIXED_FIELD,
	NOTEBOOK_FIELD,
	decodeRoster,
	decodeShareParams,
	encodeRoster,
	encodeShareParams,
	rosterProblems
} from './state';

describe('share links', () => {
	it('round-trips mode, seed, games and roster', () => {
		const s = { mode: 'tournament' as const, seed: 42, games: 5000, roster: [...NOTEBOOK_FIELD] };
		const p = new URLSearchParams(encodeShareParams(s).toString());
		expect(decodeShareParams(p)).toEqual(s);
	});

	it('leaves games out of play links', () => {
		expect(encodeShareParams(DEFAULT_STATE).has('g')).toBe(false);
	});

	it('keeps the valid roster entries and drops the rest', () => {
		const text = `${encodeRoster(MIXED_FIELD.slice(0, 1))}*fixed_2_1.5*nope_1*fixed_0_0.5*fixed_3_0.25`;
		expect(decodeRoster(text)).toEqual([
			MIXED_FIELD[0],
			{ spec: { family: 'fixed', params: [0.25] }, copies: 3 }
		]);
		expect(decodeRoster('junk')).toBeNull();
	});

	it('ignores bad seeds and game counts', () => {
		expect(decodeShareParams(new URLSearchParams('s=-1&g=5&m=x'))).toEqual({});
	});
});

describe('rosterProblems', () => {
	it('counts you in play mode', () => {
		const two = [{ spec: { family: 'fixed', params: [0.5] }, copies: 2 }];
		expect(rosterProblems(two, 'play')).toEqual([]);
		expect(rosterProblems(two, 'tournament')).toHaveLength(1);
		expect(rosterProblems([{ ...two[0], copies: 0 }], 'play')).toHaveLength(1);
	});
});
