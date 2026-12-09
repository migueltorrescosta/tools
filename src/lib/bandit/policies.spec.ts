import { describe, expect, it } from 'vitest';
import { Prng } from '#lib/prng.js';
import { DEFAULT_SETTINGS, Player, argmax, decide, means, pull, ucbIndex } from './policies';

describe('argmax', () => {
	it('breaks ties at random', () => {
		const prng = new Prng(1);
		const picks = new Set(Array.from({ length: 50 }, () => argmax([1, 3, 3, 0], prng)));
		expect(picks).toEqual(new Set([1, 2]));
		expect(argmax([0, 5, 1], prng)).toBe(1);
	});
});

describe('indices', () => {
	const c = { pulls: [4, 1, 0], wins: [3, 0, 0] };
	it('means rank an unpulled arm first', () => {
		expect(means(c)).toEqual([0.75, 0, Infinity]);
	});
	it('UCB1 adds √(c ln t / n) with t the total pulls', () => {
		const u = ucbIndex(c, 2);
		expect(u[0]).toBeCloseTo(0.75 + Math.sqrt((2 * Math.log(5)) / 4), 12);
		expect(u[1]).toBeCloseTo(Math.sqrt(2 * Math.log(5)), 12);
		expect(u[2]).toBe(Infinity);
	});
	it('ε-greedy with ε = 0 is greedy and with ε = 1 always explores', () => {
		const prng = new Prng(2);
		const d0 = decide(
			'greedy',
			{ pulls: [4, 4], wins: [1, 3] },
			{ ...DEFAULT_SETTINGS, epsilon: 0 },
			prng
		);
		expect(d0).toMatchObject({ arm: 1, explored: false });
		const d1 = decide(
			'greedy',
			{ pulls: [4, 4], wins: [1, 3] },
			{ ...DEFAULT_SETTINGS, epsilon: 1 },
			prng
		);
		expect(d1.explored).toBe(true);
	});
	it('uniform reports no values', () => {
		expect(decide('uniform', c, DEFAULT_SETTINGS, new Prng(3)).values).toBeNull();
	});
});

describe('Player and pull', () => {
	it('reads the k-th pull of an arm from the table and adds the gap to the regret', () => {
		const table = [Uint8Array.from([1, 0, 1]), Uint8Array.from([0, 0, 1])];
		const me = {
			counts: { pulls: [0, 0], wins: [0, 0] },
			table,
			means: [0.7, 0.4],
			regret: 0,
			wins: 0,
			t: 0
		};
		expect(pull(me, 1)).toBe(0);
		expect(pull(me, 1)).toBe(0);
		expect(pull(me, 0)).toBe(1);
		expect(me.regret).toBeCloseTo(0.6, 12);
		expect(me.counts).toEqual({ pulls: [1, 2], wins: [1, 0] });
		expect(me.t).toBe(3);
	});
	it('UCB1 tries every arm once before using the bound', () => {
		const table = [new Uint8Array(10), new Uint8Array(10), new Uint8Array(10)];
		const p = new Player('ucb', [0.1, 0.2, 0.3], table, DEFAULT_SETTINGS, new Prng(4));
		const first = [p.step(), p.step(), p.step()].map((s) => s.decision.arm);
		expect(new Set(first)).toEqual(new Set([0, 1, 2]));
	});
});
