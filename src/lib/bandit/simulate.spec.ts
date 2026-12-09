import { describe, expect, it } from 'vitest';
import { laiRobbins } from './instance';
import { DEFAULT_SETTINGS } from './policies';
import { Race, checkpoints, gameHeadline, gameScores, replayArms } from './simulate';

describe('checkpoints', () => {
	it('starts at 1, ends at the horizon, and is sorted without repeats', () => {
		const c = checkpoints(1000);
		expect(c[0]).toBe(1);
		expect(c.at(-1)).toBe(1000);
		for (let i = 1; i < c.length; i++) expect(c[i]).toBeGreaterThan(c[i - 1]);
	});
});

describe('regret on a 2-arm instance (μ = 0.7, 0.3, seed 7)', () => {
	const means = [0.7, 0.3];
	const horizon = 10_000;
	const race = new Race({
		seed: 7,
		means,
		horizon,
		runs: 40,
		settings: DEFAULT_SETTINGS,
		policies: ['thompson', 'ucb', 'greedy', 'uniform']
	});
	while (!race.finished) race.next();
	const s = race.summary();
	const at = (id: string, t: number) => s.series.find((x) => x.id === id)!.mean[s.times.indexOf(t)];

	/** Regret added over the decade ending at t. */
	const decade = (id: string, t: number) => at(id, t) - at(id, t / 10);

	it('Thompson sampling and UCB1 grow like ln t: each decade adds about the same', () => {
		for (const id of ['thompson', 'ucb']) {
			expect(decade(id, 10_000)).toBeLessThan(2 * decade(id, 1000));
			expect(at(id, 10_000) / at(id, 1000)).toBeLessThan(2);
		}
	});

	it('Thompson sampling sits near the Lai–Robbins line', () => {
		const line = laiRobbins(means) * Math.log(horizon);
		expect(at('thompson', horizon)).toBeLessThan(2 * line);
		expect(at('thompson', horizon)).toBeGreaterThan(0.3 * line);
	});

	it('ε-greedy is linear: ε/2 · Δ per pull, so each decade adds ten times the last', () => {
		expect(decade('greedy', 10_000)).toBeGreaterThan(6 * decade('greedy', 1000));
		// Exploring picks the worse arm half the time: ε/2 · Δ = 0.02 per pull
		expect(at('greedy', horizon) / horizon).toBeGreaterThan(0.016);
		expect(at('greedy', horizon) / horizon).toBeLessThan(0.024);
	});

	it('Uniform pays Δ/2 per pull', () => {
		expect(at('uniform', horizon) / horizon).toBeCloseTo(0.2, 2);
	});

	it('the band is ordered and best-arm shares lie in [0, 1]', () => {
		for (const x of s.series) {
			x.mean.forEach((m, j) => {
				expect(x.lo[j]).toBeLessThanOrEqual(x.hi[j]);
				expect(m).toBeGreaterThanOrEqual(0);
				expect(x.bestShare[j]).toBeGreaterThanOrEqual(0);
				expect(x.bestShare[j]).toBeLessThanOrEqual(1);
			});
		}
	});
});

describe('the same seed gives the same race', () => {
	it('is reproducible and independent of the other algorithms', () => {
		const config = {
			seed: 3,
			means: [0.3, 0.5, 0.7],
			horizon: 200,
			runs: 5,
			settings: DEFAULT_SETTINGS
		};
		const both = new Race({ ...config, policies: ['thompson', 'ucb'] });
		const alone = new Race({ ...config, policies: ['ucb'] });
		while (!both.finished) both.next();
		while (!alone.finished) alone.next();
		expect(both.summary().series[1].mean).toEqual(alone.summary().series[0].mean);
	});
});

describe('gameScores and replayArms', () => {
	it('scores each algorithm on the game and replays as many pulls as the budget', () => {
		const means = [0.2, 0.8];
		const scores = gameScores(1, means, 50, DEFAULT_SETTINGS, 20);
		expect(scores.map((s) => s.id)).toEqual(['thompson', 'ucb', 'greedy', 'uniform']);
		const uniform = scores.find((s) => s.id === 'uniform')!;
		expect(uniform.regret).toBeGreaterThan(10);
		expect(uniform.regret).toBeLessThan(20);
		expect(scores.find((s) => s.id === 'thompson')!.regret).toBeLessThan(uniform.regret);
		const arms = replayArms('ucb', 1, means, 50, DEFAULT_SETTINGS);
		expect(arms).toHaveLength(50);
		expect(new Set(arms)).toEqual(new Set([0, 1]));
	});
});

describe('gameHeadline', () => {
	const scores = (...r: number[]) =>
		(['thompson', 'ucb', 'greedy', 'uniform'] as const).slice(0, r.length).map((id, i) => ({
			id,
			regret: r[i],
			wins: 0
		}));
	it('says who you beat, and doesn’t call a tie a loss', () => {
		expect(gameHeadline(1, scores(2, 3))).toBe('Regret 1.0: you beat every algorithm');
		expect(gameHeadline(4, scores(2, 3))).toBe('Regret 4.0: every algorithm did better');
		expect(gameHeadline(2.5, scores(2, 3))).toBe('Regret 2.5: you beat UCB1');
		expect(gameHeadline(0, scores(0, 0))).toBe('Regret 0.0: you tied every algorithm');
		expect(gameHeadline(2, scores(2, 1))).toBe('Regret 2.0: you beat no algorithm');
	});
});
