import { describe, expect, it } from 'vitest';
import { preset } from './bots';
import { NOTEBOOK_FIELD } from './state';
import { runTournament, seats, summarise, type Entry } from './tournament';

describe('runTournament', () => {
	it('five copies of one bot: each copy wins exactly 1 game in 5', () => {
		const entries: Entry[] = [{ spec: preset('half'), copies: 5 }];
		const r = runTournament(entries, 400, 1);
		const s = summarise(r.tallies[0], r.players);
		expect(r.tallies[0].samples).toBe(2000);
		expect(s.winRate).toBe(0.2);
		// positions 0..4 each taken once per game: mean 2, scaled 0.5
		expect(s.meanPosition).toBe(0.5);
		expect(s.survival).toEqual([1, 0.8, 0.6, 0.4, 0.2]);
	});

	it('is reproducible from its seed and reports progress', () => {
		const entries: Entry[] = [
			{ spec: preset('more'), copies: 2 },
			{ spec: preset('random'), copies: 3 }
		];
		const done: number[] = [];
		const a = runTournament(entries, 250, 9, (d) => done.push(d), 100);
		expect(done).toEqual([100, 200, 250]);
		expect(runTournament(entries, 250, 9)).toEqual(a);
		expect(a.tallies.reduce((n, t) => n + t.wins, 0)).toBe(250);
	});

	it('the notebook field: all-in survives long but never wins', () => {
		const r = runTournament(NOTEBOOK_FIELD, 2000, 3);
		const by = new Map(
			NOTEBOOK_FIELD.map((e, k) => [e.spec, summarise(r.tallies[k], r.players)] as const)
		);
		const everything = [...by].find(([s]) => s.family === 'fixed' && s.params[0] === 1)![1];
		expect(everything.winRate).toBe(0);
		expect(everything.meanPosition).toBeGreaterThan(0.4);
		// "slightly more" style bots take most of the wins (about 80% in the notebook's run)
		const more = NOTEBOOK_FIELD.map((e, k) => (e.spec.family === 'more' ? r.tallies[k].wins : 0));
		expect(more.reduce((a, b) => a + b, 0) / 2000).toBeGreaterThan(0.6);
	});

	it('seats lists each entry once per copy', () => {
		expect(
			seats([
				{ spec: preset('half'), copies: 2 },
				{ spec: preset('exp'), copies: 1 }
			])
		).toEqual([0, 0, 1]);
	});
});
