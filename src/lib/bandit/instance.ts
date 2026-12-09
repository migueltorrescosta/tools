/**
 * A Bernoulli bandit instance: the arms' means, the seeded reward table every player shares,
 * and the regret yardsticks. No DOM or Svelte imports.
 */
import { Prng } from '#lib/prng.js';
import { logGamma, logGammaDraw } from '#lib/variates.js';

/** A 32-bit hash of a seed and stream ids, so each stream gets its own `Prng`. */
export function mix(...parts: number[]): number {
	let h = 0x9e3779b9;
	for (const p of parts) {
		h = Math.imul(h ^ (p >>> 0), 0x85ebca6b);
		h ^= h >>> 13;
		h = Math.imul(h, 0xc2b2ae35);
		h ^= h >>> 16;
	}
	return h >>> 0;
}

/** Stream ids, so adding a player never changes another's randomness. */
export const STREAM = { means: 1, rewards: 2, policy: 3 } as const;

/** The arms' means drawn from the seed: uniform on [0.1, 0.9], rounded to 2 decimals. */
export function seededMeans(seed: number, arms: number): number[] {
	const prng = new Prng(mix(seed, STREAM.means, arms));
	return Array.from({ length: arms }, () => Math.round((0.1 + 0.8 * prng.next()) * 100) / 100);
}

/**
 * The shared reward table: `table[arm][k]` is 1 when the k-th pull of that arm pays. Each arm
 * has its own stream, so a longer table only adds pulls at the end (common random numbers).
 */
export function rewardTable(
	seed: number,
	run: number,
	means: readonly number[],
	length: number
): Uint8Array[] {
	return means.map((mu, arm) => {
		const prng = new Prng(mix(seed, STREAM.rewards, run, arm));
		const row = new Uint8Array(length);
		for (let k = 0; k < length; k++) row[k] = prng.next() < mu ? 1 : 0;
		return row;
	});
}

/** A Beta(a, b) draw as a ratio of gamma draws, in log space so large a and b don't overflow. */
export function betaDraw(prng: Prng, a: number, b: number): number {
	const x = logGammaDraw(prng, a);
	const y = logGammaDraw(prng, b);
	return 1 / (1 + Math.exp(y - x));
}

/** Bernoulli KL divergence kl(p, q), with p and q clamped away from 0 and 1. */
export function kl(p: number, q: number): number {
	const e = 1e-12;
	p = Math.min(1 - e, Math.max(e, p));
	q = Math.min(1 - e, Math.max(e, q));
	return p * Math.log(p / q) + (1 - p) * Math.log((1 - p) / (1 - q));
}

/** The best mean and each arm's gap Δ to it. */
export function gaps(means: readonly number[]): { best: number; gaps: number[] } {
	const best = Math.max(...means);
	return { best, gaps: means.map((m) => best - m) };
}

/**
 * The Lai–Robbins constant: any consistent policy has pseudo-regret at least
 * ln t · Σ Δ_i / kl(μ_i, μ*) as t grows (over arms with Δ_i > 0).
 */
export function laiRobbins(means: readonly number[]): number {
	const { best, gaps: d } = gaps(means);
	let c = 0;
	for (let i = 0; i < means.length; i++) if (d[i] > 0) c += d[i] / kl(means[i], best);
	return c;
}

/** The Beta(a, b) density at x in (0, 1), in log space so large counts don't overflow. */
export function betaPdf(x: number, a: number, b: number): number {
	if (!(x > 0 && x < 1)) return 0;
	const lnB = logGamma(a) + logGamma(b) - logGamma(a + b);
	return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - lnB);
}
