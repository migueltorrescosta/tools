import { describe, expect, it } from 'vitest';
import { games, tally } from './data';
import { fit, rhat, structuralEffect } from './mcmc';
import { setEffect, weight } from './model';
import { diagnostics, fitInput, people, setRows } from './posterior';
import { DEFAULT_POPULATION, ladder } from './presets';
import { simulate } from './simulate';

const pop = { ...DEFAULT_POPULATION, participants: 120, seed: 11 };
const sets = ladder(pop.R);
const run = simulate(pop, sets);
const cells = tally(run.trials);
const input = fitInput(cells, games(cells), new Set());
const opts = { chains: 3, warmup: 800, draws: 200, thin: 3, seed: 3 };

describe('fit', () => {
	it('recovers the set effects of a simulated run (descriptive)', () => {
		const d = fit(input, { ...opts, mode: 'descriptive' });
		expect(diagnostics(d).worstRhat).toBeLessThan(1.1);
		const rows = setRows(d, input);
		for (const set of sets) {
			const row = rows.find((r) => r.label === set.label)!;
			const truth = setEffect(weight(set.q, set.gamma, set.delta), pop.R, set.F, pop.beta);
			expect(Math.abs(row.effect.mean - truth)).toBeLessThan(0.6);
		}
		const est = people(d, input);
		const truth = new Map(run.people.map((p) => [p.participant, p]));
		const err =
			est.reduce(
				(a, r) => a + Math.abs(r.kappaBaseline.mean - truth.get(r.participant)!.kappaBaseline),
				0
			) / est.length;
		expect(err).toBeLessThan(0.08);
	}, 60_000);

	it('fits the structural model with effects matching its formula', () => {
		const d = fit(input, { ...opts, mode: 'structural' });
		const k = 10;
		for (let s = 1; s < input.sets.length; s++)
			expect(d.effect[k * d.sets + s]).toBeCloseTo(
				structuralEffect(input.sets[s], d.beta[k], d.gamma[k], d.delta[k]),
				10
			);
	}, 60_000);
});

describe('rhat', () => {
	it('is near 1 for well-mixed chains and large for separated ones', () => {
		const mixed = Float64Array.from(
			{ length: 4000 },
			(_, i) => (Math.sin(i * 12.9898) * 43758.5453) % 1
		);
		expect(rhat(mixed, 4)).toBeLessThan(1.02);
		const apart = Float64Array.from({ length: 4000 }, (_, i) => Math.floor(i / 1000) + (i % 7) / 7);
		expect(rhat(apart, 4)).toBeGreaterThan(2);
	});
});
