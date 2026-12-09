/**
 * The bandit algorithms: each looks at the pulls and wins so far and picks an arm, reporting the
 * value it ranked the arms by. No DOM or Svelte imports.
 */
import type { Prng } from '#lib/prng.js';
import { betaDraw } from './instance';

export const POLICIES = ['thompson', 'ucb', 'greedy', 'uniform'] as const;
export type PolicyId = (typeof POLICIES)[number];

export const POLICY_NAMES: Record<PolicyId, string> = {
	thompson: 'Thompson sampling',
	ucb: 'UCB1',
	greedy: 'ε-greedy',
	uniform: 'Uniform'
};

export interface Settings {
	/** Beta prior (α₀, β₀) for Thompson sampling. */
	alpha: number;
	beta: number;
	/** ε-greedy's exploration rate. */
	epsilon: number;
	/** UCB1's bonus scale c in √(c ln t / n); 2 is Auer et al.'s UCB1. */
	ucbC: number;
}

export const DEFAULT_SETTINGS: Settings = { alpha: 1, beta: 1, epsilon: 0.1, ucbC: 2 };

/** Pulls and wins per arm. */
export interface Counts {
	pulls: number[];
	wins: number[];
}

export interface Decision {
	arm: number;
	/** What each arm was ranked by: a posterior draw, an upper bound, a mean; null for Uniform. */
	values: number[] | null;
	/** ε-greedy took a random arm this step. */
	explored?: boolean;
}

/** The index of the largest value, ties broken at random (so arm 0 gets no edge). */
export function argmax(values: readonly number[], prng: Prng): number {
	let best = -Infinity;
	let ties: number[] = [];
	for (let i = 0; i < values.length; i++) {
		const v = values[i];
		if (v > best) {
			best = v;
			ties = [i];
		} else if (v === best) ties.push(i);
	}
	return ties.length === 1 ? ties[0] : ties[prng.int(ties.length)];
}

/** Each arm's mean so far; an arm not pulled yet ranks first (+∞), so every arm is tried. */
export function means(c: Counts): number[] {
	return c.pulls.map((n, i) => (n === 0 ? Infinity : c.wins[i] / n));
}

/** UCB1's upper confidence bound μ̂ + √(c ln t / n) after t pulls in all; +∞ for an unpulled arm. */
export function ucbIndex(c: Counts, scale: number): number[] {
	const t = c.pulls.reduce((a, b) => a + b, 0);
	return c.pulls.map((n, i) =>
		n === 0 ? Infinity : c.wins[i] / n + Math.sqrt((scale * Math.log(t)) / n)
	);
}

export function decide(id: PolicyId, c: Counts, s: Settings, prng: Prng): Decision {
	const k = c.pulls.length;
	switch (id) {
		case 'thompson': {
			const values = c.pulls.map((n, i) =>
				betaDraw(prng, s.alpha + c.wins[i], s.beta + n - c.wins[i])
			);
			return { arm: argmax(values, prng), values };
		}
		case 'ucb': {
			const values = ucbIndex(c, s.ucbC);
			return { arm: argmax(values, prng), values };
		}
		case 'greedy': {
			const values = means(c);
			if (prng.next() < s.epsilon) return { arm: prng.int(k), values, explored: true };
			return { arm: argmax(values, prng), values, explored: false };
		}
		case 'uniform':
			return { arm: prng.int(k), values: null };
	}
}

/** One player on one reward table: it pulls, reads the table, and tracks its pseudo-regret. */
export class Player {
	readonly counts: Counts;
	/** Pseudo-regret so far: Σ (μ* − μ of each arm pulled). */
	regret = 0;
	wins = 0;
	t = 0;
	last: Decision | null = null;

	constructor(
		readonly id: PolicyId,
		readonly means: readonly number[],
		readonly table: readonly Uint8Array[],
		readonly settings: Settings,
		readonly prng: Prng
	) {
		this.counts = { pulls: means.map(() => 0), wins: means.map(() => 0) };
	}

	/** Pull one arm; returns the decision and the reward. */
	step(): { decision: Decision; reward: number } {
		const decision = decide(this.id, this.counts, this.settings, this.prng);
		this.last = decision;
		const reward = pull(this, decision.arm);
		return { decision, reward };
	}
}

/** Record a pull of `arm` on a player or a person's tally, reading the shared table. */
export function pull(
	p: {
		counts: Counts;
		table: readonly Uint8Array[];
		means: readonly number[];
		regret: number;
		wins: number;
		t: number;
	},
	arm: number
): number {
	const k = p.counts.pulls[arm];
	const reward = p.table[arm][k] ?? 0;
	p.counts.pulls[arm] = k + 1;
	p.counts.wins[arm] += reward;
	p.regret += Math.max(...p.means) - p.means[arm];
	p.wins += reward;
	p.t += 1;
	return reward;
}
