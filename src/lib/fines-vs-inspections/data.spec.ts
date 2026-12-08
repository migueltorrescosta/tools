import { describe, expect, it } from 'vitest';
import { parseCsv, toCsv } from './csv';
import { afterOutcome, detrimentalRates, excluded, games, learningCurves, tally } from './data';
import { countAbove, deterMore, fitInput, typicalKappa } from './posterior';
import type { Draws } from './mcmc';
import { DEFAULT_POPULATION, ladder } from './presets';
import { assign, simulate } from './simulate';
import { Prng } from '#lib/prng.js';
import type { Trial } from './types';

const trial = (over: Partial<Trial>): Trial => ({
	participant: 'p1',
	game: 'S',
	q: 0.5,
	F: 10,
	R: 10,
	trial: 1,
	profitSide: 'left',
	correctSide: 'left',
	guess: 'left',
	inspected: false,
	...over
});

describe('csv', () => {
	it('round-trips a simulated run', () => {
		const run = simulate({ ...DEFAULT_POPULATION, participants: 12, trials: 20 }, ladder(10));
		const back = parseCsv(toCsv(run.trials));
		expect(back.problems).toEqual([]);
		expect(back.trials).toEqual(run.trials);
	});
	it('names missing columns and bad lines', () => {
		expect(parseCsv('participant,game\np1,S').problems[0]).toMatch(/Missing columns: q/);
		const bad =
			'participant,game,q,F,R,trial,profit_side,correct_side,guess,inspected\np1,S,2,1,1,1,left,left,left,trusted';
		expect(parseCsv(bad).problems).toEqual(['Line 2: q must be between 0 and 1.']);
	});
	it('rejects an empty number instead of reading it as 0', () => {
		const t =
			'participant,game,q,F,R,trial,profit_side,correct_side,guess,inspected\np1,S,,1,1,1,left,left,left,trusted';
		expect(parseCsv(t).problems).toEqual(['Line 2: q must be between 0 and 1.']);
	});
	it('accepts L, R and true/false', () => {
		const t =
			'participant,game,q,F,R,trial,profit_side,correct_side,guess,inspected\np1,S,0.5,1,1,1,L,R,L,true';
		expect(parseCsv(t).trials[0]).toMatchObject({
			profitSide: 'left',
			correctSide: 'right',
			inspected: true
		});
	});
	it('rejects a game whose q changes', () => {
		const t =
			'participant,game,q,F,R,trial,profit_side,correct_side,guess,inspected\np1,S,0.5,1,1,1,left,left,left,trusted\np2,S,0.4,1,1,1,left,left,left,trusted';
		expect(parseCsv(t).problems[0]).toMatch(/different q, F or R/);
	});
});

describe('tally', () => {
	it('counts detrimental and beneficial answers and points', () => {
		const cells = tally([
			trial({ correctSide: 'left', guess: 'right' }), // non-tempting, detrimental
			trial({ trial: 2, correctSide: 'right', guess: 'left', inspected: true }), // tempting, caught lie
			trial({ trial: 3, correctSide: 'right', guess: 'left' }) // tempting, lie paid
		]);
		expect(cells).toEqual([
			expect.objectContaining({
				plain: 1,
				detrimental: 1,
				tempting: 2,
				beneficial: 2,
				points: -10 + 10
			})
		]);
	});
	it('excludes people above the detrimental threshold', () => {
		const cells = tally([trial({ guess: 'right' }), trial({ participant: 'p2' })]);
		expect(detrimentalRates(cells).get('p1')).toBe(1);
		expect([...excluded(cells, 0.35)]).toEqual(['p1']);
	});
	it('lists the baseline game first with its tempting share', () => {
		const cells = tally([trial({}), trial({ game: 'baseline', q: 0, F: 0, correctSide: 'right' })]);
		expect(games(cells).map((g) => [g.game, g.temptingShare])).toEqual([
			['baseline', 1],
			['S', 0]
		]);
	});
});

describe('afterOutcome and learning curves', () => {
	it('splits the next tempting trial by what happened before, in trial order', () => {
		const ts = [
			trial({ trial: 2, correctSide: 'right', guess: 'left' }),
			trial({ trial: 1, correctSide: 'right', guess: 'left', inspected: true })
		];
		const g = afterOutcome(ts).get('S')!;
		expect(g.fined).toEqual({ k: 1, n: 1 });
		expect(g.trusted.n + g.cleared.n).toBe(0);
		expect(learningCurves(ts, 1).get('S')).toEqual([
			{ k: 1, n: 1 },
			{ k: 1, n: 1 }
		]);
	});
});

describe('assign', () => {
	it('balances people across sets', () => {
		const sizes = new Array(6).fill(0);
		for (const s of assign(ladder(10), 100, new Prng(1))) sizes[s]++;
		expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
	});
});

describe('queries', () => {
	const cells = tally(
		simulate({ ...DEFAULT_POPULATION, participants: 6, trials: 20 }, ladder(10).slice(0, 2)).trials
	);
	const input = fitInput(cells, games(cells), new Set());
	// Two hand-made draws: alpha of 6 people, effects of 3 sets.
	const draws = {
		chains: 1,
		perChain: 2,
		people: 6,
		sets: 3,
		alpha: Float64Array.from([-3, -1, 0, 1, 2, 3, -3, -3, -3, -3, -3, 3]),
		effect: Float64Array.from([0, -1, -2, 0, -2, -1])
	} as unknown as Draws;
	it('counts people above a threshold per draw', () => {
		expect([...countAbove(draws, input, 0.5, 'baseline')]).toEqual([3, 1]);
	});
	it('gives the share of draws where one set lowers lying more', () => {
		expect(deterMore(draws, 2, 1)).toBe(0.5);
	});
	it('averages the lie probability over the population', () => {
		expect(typicalKappa(0, 0, 0)).toBeCloseTo(0.5, 12);
		expect(typicalKappa(0, 2, 0)).toBeCloseTo(0.5, 12);
		expect(typicalKappa(1, 1, 0)).toBeLessThan(1 / (1 + Math.exp(-1)));
	});
});
