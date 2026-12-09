import { describe, expect, it } from 'vitest';
import { Prng } from '#lib/prng.js';
import { makeBot, preset } from './bots';
import { CONFORMISTS } from './state';
import {
	START,
	botGifts,
	isOver,
	newGame,
	playFast,
	playRound,
	resolveRound,
	toCents,
	winner,
	type Strategy
} from './engine';

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

describe('toCents', () => {
	it('clamps shares and turns non-numbers into 0', () => {
		expect(toCents(0.25, 10_000)).toBe(2500);
		expect(toCents(2, 10_000)).toBe(10_000);
		expect(toCents(-1, 10_000)).toBe(0);
		expect(toCents(NaN, 10_000)).toBe(0);
		expect(toCents(Infinity, 10_000)).toBe(0);
		expect(toCents('0.5', 10_000)).toBe(0);
		expect(toCents(undefined, 10_000)).toBe(0);
	});
});

describe('resolveRound', () => {
	it('eliminates the smallest giver and shares the pot (worked by hand)', () => {
		const wealth = [10_000, 10_000, 10_000];
		const alive = [true, true, true];
		const r = resolveRound(wealth, alive, [1000, 5000, 9000], new Prng(1));
		// The pot takes seat 0's whole ¥100, not its ¥10: 100 + 50 + 90 = ¥240, ¥120 each.
		expect(r).toMatchObject({ eliminated: 0, tied: [0], pot: 24_000, share: 12_000 });
		expect(wealth).toEqual([0, 17_000, 13_000]);
		expect(alive).toEqual([false, true, true]);
	});

	it('gives leftover cents to survivors, so money is conserved exactly', () => {
		const wealth = [10_000, 10_000, 10_000];
		const r = resolveRound(wealth, [true, true, true], [0, 1, 2], new Prng(3));
		expect(r.pot).toBe(10_003);
		expect(r.share).toBe(5001);
		expect(sum(wealth)).toBe(30_000);
		// 9999 + 5001 and 9998 + 5001, one of them with the odd cent
		expect([wealth[1] - 15_000, wealth[2] - 14_999].sort()).toEqual([0, 1]);
	});

	it('wealth gaps between survivors equal the gaps in what they kept', () => {
		const wealth = [10_000, 7000, 12_000, 9000];
		resolveRound(wealth, [true, true, true, true], [500, 3500, 4000, 2000], new Prng(9));
		// kept: 3500, 8000, 7000 (seat 0 out); the pot, ¥195, splits evenly
		expect(wealth[2] - wealth[3]).toBe(8000 - 7000);
		expect(wealth[1] - wealth[3]).toBe(3500 - 7000);
		expect(sum(wealth)).toBe(38_000);
	});

	it('clamps a gift to the giver’s wealth and treats NaN as 0', () => {
		const wealth = [10_000, 10_000, 10_000];
		const r = resolveRound(wealth, [true, true, true], [NaN, 20_000, 5000], new Prng(1));
		expect(r.eliminated).toBe(0);
		expect(r.given).toEqual([0, 10_000, 5000]);
	});

	it('breaks exact ties at random, about evenly', () => {
		const counts = [0, 0, 0];
		const rng = new Prng(42);
		for (let k = 0; k < 3000; k++) {
			const r = resolveRound([100, 100, 100], [true, true, true], [10, 10, 10], rng);
			expect(r.tied).toEqual([0, 1, 2]);
			counts[r.eliminated]++;
		}
		for (const c of counts) expect(c).toBeGreaterThan(900);
	});
});

describe('a whole game', () => {
	const field = ['more', 'half', 'everything', 'exp', 'random', 'hrna'].map((id) =>
		makeBot(preset(id))
	);

	it('lasts exactly n − 1 rounds, conserves money and ends with one player', () => {
		const rng = new Prng(7);
		let g = newGame(field.length);
		while (!isOver(g)) {
			g = playRound(g, botGifts(g, field, rng), rng);
			expect(sum(g.wealth)).toBe(field.length * START);
		}
		expect(g.rounds).toHaveLength(field.length - 1);
		const w = winner(g)!;
		expect(g.wealth[w]).toBe(field.length * START);
		expect(new Set([...g.out, w]).size).toBe(field.length);
	});

	it('playFast agrees with playRound for the same seed', () => {
		const rng = new Prng(11);
		let g = newGame(field.length);
		while (!isOver(g)) g = playRound(g, botGifts(g, field, rng), rng);
		expect(playFast(field, new Prng(11))).toEqual([...g.out, winner(g)]);
	});

	it('a bot that throws gives 0', () => {
		const boom: Strategy = () => {
			throw new Error('x');
		};
		const order = playFast([boom, () => 0.5, () => 0.5], new Prng(1));
		expect(order[0]).toBe(0);
	});
});

describe('claims in the analysis', () => {
	it('with two left, the richer player going all in wins', () => {
		const wealth = [0, 12_000, 18_000];
		const r = resolveRound(wealth, [false, true, true], [0, 12_000, 18_000], new Prng(1));
		expect(r.eliminated).toBe(1);
		expect(wealth[2]).toBe(30_000);
	});

	it('three players with equal wealth: the middle giver wins the final', () => {
		const rng = new Prng(5);
		for (let k = 0; k < 200; k++) {
			const gifts = [0, 1, 2].map(() => 1 + Math.floor(rng.next() * 9999));
			if (new Set(gifts).size < 3) continue;
			let g = newGame(3);
			g = playRound(g, gifts, rng);
			g = playRound(g, g.wealth, rng); // both go all in
			const middle = [0, 1, 2].sort((a, b) => gifts[a] - gifts[b])[1];
			expect(winner(g)).toBe(middle);
		}
	});

	it('a 1¢ gap in what two survivors kept can be evened by the leftover cent', () => {
		// Gifts 10, 50 and 50.01: the pot, ¥200.01, leaves 1¢ over; when it goes to seat 2 the two are level
		const evened = new Set<boolean>();
		for (let seed = 0; seed < 50; seed++) {
			const wealth = [10_000, 10_000, 10_000];
			resolveRound(wealth, [true, true, true], [1000, 5000, 5001], new Prng(seed));
			expect(wealth[1] - wealth[2]).toBeGreaterThanOrEqual(0);
			evened.add(wealth[1] === wealth[2]);
		}
		expect([...evened].sort()).toEqual([false, true]);
	});

	it('against the conformist field, giving anything but half in round 1 never wins', () => {
		const bots = [null, ...Array.from({ length: 5 }, () => makeBot(CONFORMISTS[0].spec))];
		expect(CONFORMISTS[0].copies).toBe(5);
		const winRate = (share: number) => {
			let wins = 0;
			for (let seed = 0; seed < 600; seed++) {
				const rng = new Prng(seed);
				let g = newGame(6);
				while (!isOver(g)) {
					const gifts = botGifts(g, bots, rng);
					// Round 1: `share`; after that the safe gift, or everything when it can't be afforded
					let poorest = Infinity;
					g.wealth.forEach((w, i) => i > 0 && g.alive[i] && (poorest = Math.min(poorest, w)));
					gifts[0] = g.rounds.length === 0 ? share * START : Math.min(g.wealth[0], poorest + 1);
					g = playRound(g, gifts, rng);
				}
				if (winner(g) === 0) wins++;
			}
			return wins / 600;
		};
		for (const share of [0.3, 0.49, 0.51, 0.7, 1]) expect(winRate(share)).toBe(0);
		// Giving half too: a fair share, about 1 in 6
		expect(winRate(0.5)).toBeGreaterThan(0.1);
		expect(winRate(0.5)).toBeLessThan(0.25);
	});

	it('against "slightly more" bots, ranks freeze after round 1 and the richest wins', () => {
		const bots = Array.from({ length: 7 }, () => makeBot(preset('more')));
		for (let seed = 1; seed <= 50; seed++) {
			const rng = new Prng(seed);
			let g = playRound(newGame(7), botGifts(newGame(7), bots, rng), rng);
			const richest = g.wealth.indexOf(Math.max(...g.wealth));
			while (!isOver(g)) {
				const before = g.wealth.filter((_, i) => g.alive[i]);
				g = playRound(g, botGifts(g, bots, rng), rng);
				// the poorest goes out each round
				const out = g.rounds.at(-1)!.eliminated;
				expect(g.rounds.at(-1)!.wealthBefore[out]).toBe(Math.min(...before));
			}
			expect(winner(g)).toBe(richest);
		}
	});
});
