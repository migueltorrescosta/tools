/**
 * Many runs of each algorithm on shared reward tables: pseudo-regret curves with bands, the share
 * of pulls on the best arm, and the algorithms' scores on a person's game. No DOM or Svelte imports.
 */
import { Prng } from '#lib/prng.js';
import { quantileSorted } from '#lib/stats.js';
import { STREAM, mix, rewardTable } from './instance';
import { POLICIES, POLICY_NAMES, Player, type PolicyId, type Settings } from './policies';

/** The policy's own random stream for one run (and one replay of a game). */
export function policyPrng(seed: number, id: PolicyId, run: number, replay = 0): Prng {
	return new Prng(mix(seed, STREAM.policy, POLICIES.indexOf(id), run, replay));
}

/** About `n` geometric and `n` evenly spaced times in [1, horizon], so log and linear axes both look smooth. */
export function checkpoints(horizon: number, n = 120): number[] {
	const set = new Set<number>([1, horizon]);
	for (let i = 0; i <= n; i++) {
		set.add(Math.max(1, Math.round(horizon ** (i / n))));
		set.add(Math.max(1, Math.round((horizon * i) / n)));
	}
	return [...set].sort((a, b) => a - b);
}

export interface RaceConfig {
	seed: number;
	means: readonly number[];
	horizon: number;
	runs: number;
	settings: Settings;
	policies: readonly PolicyId[];
}

export interface Series {
	id: PolicyId;
	/** Mean pseudo-regret at each checkpoint, and the 10th and 90th percentiles over runs. */
	mean: number[];
	lo: number[];
	hi: number[];
	/** Mean share of pulls so far on a best arm. */
	bestShare: number[];
}

export interface RaceSummary {
	times: number[];
	runs: number;
	series: Series[];
}

/**
 * The race, one run at a time so a page can spread it over frames. Run r gives every algorithm
 * the same reward table, so their differences come from their choices, not their luck.
 */
export class Race {
	readonly times: number[];
	done = 0;
	private readonly regret: Float64Array[];
	private readonly share: Float64Array[];
	private readonly bestArms: Set<number>;

	constructor(readonly config: RaceConfig) {
		this.times = checkpoints(config.horizon);
		const size = config.runs * this.times.length;
		this.regret = config.policies.map(() => new Float64Array(size));
		this.share = config.policies.map(() => new Float64Array(size));
		const best = Math.max(...config.means);
		this.bestArms = new Set(config.means.flatMap((m, i) => (m === best ? [i] : [])));
	}

	get finished(): boolean {
		return this.done >= this.config.runs;
	}

	/** Simulate the next run for every algorithm. */
	next(): void {
		if (this.finished) return;
		const { seed, means, horizon, settings, policies } = this.config;
		const run = this.done;
		const table = rewardTable(seed, run, means, horizon);
		const P = this.times.length;
		policies.forEach((id, p) => {
			const player = new Player(id, means, table, settings, policyPrng(seed, id, run));
			let onBest = 0;
			let j = 0;
			for (let t = 1; t <= horizon; t++) {
				const { decision } = player.step();
				if (this.bestArms.has(decision.arm)) onBest++;
				if (t === this.times[j]) {
					this.regret[p][run * P + j] = player.regret;
					this.share[p][run * P + j] = onBest / t;
					j++;
				}
			}
		});
		this.done++;
	}

	/** Curves over the runs done so far. */
	summary(): RaceSummary {
		const P = this.times.length;
		const n = this.done;
		const column = new Float64Array(n);
		const series = this.config.policies.map((id, p) => {
			const s: Series = { id, mean: [], lo: [], hi: [], bestShare: [] };
			for (let j = 0; j < P; j++) {
				let sum = 0;
				let share = 0;
				for (let r = 0; r < n; r++) {
					column[r] = this.regret[p][r * P + j];
					sum += column[r];
					share += this.share[p][r * P + j];
				}
				column.sort();
				s.mean.push(sum / n);
				s.lo.push(quantileSorted(column, 0.1));
				s.hi.push(quantileSorted(column, 0.9));
				s.bestShare.push(share / n);
			}
			return s;
		});
		return { times: this.times, runs: n, series };
	}
}

/** Pseudo-regret and wins of each algorithm on one game's reward table, averaged over replays of its own coin flips. */
export function gameScores(
	seed: number,
	means: readonly number[],
	budget: number,
	settings: Settings,
	replays = 200
): { id: PolicyId; regret: number; wins: number }[] {
	const table = rewardTable(seed, 0, means, budget);
	return POLICIES.map((id) => {
		let regret = 0;
		let wins = 0;
		for (let r = 0; r < replays; r++) {
			const player = new Player(id, means, table, settings, policyPrng(seed, id, 0, r));
			for (let t = 0; t < budget; t++) player.step();
			regret += player.regret;
			wins += player.wins;
		}
		return { id, regret: regret / replays, wins: wins / replays };
	});
}

/** The game's verdict: your regret, and which algorithms you beat; a tie is neither a win nor a loss. */
export function gameHeadline(
	regret: number,
	scores: readonly { id: PolicyId; regret: number }[]
): string {
	const r = `Regret ${regret.toFixed(1)}`;
	const beaten = scores.filter((s) => regret < s.regret - 1e-9);
	const better = scores.filter((s) => s.regret < regret - 1e-9);
	if (beaten.length === scores.length) return `${r}: you beat every algorithm`;
	if (better.length === scores.length) return `${r}: every algorithm did better`;
	if (beaten.length) return `${r}: you beat ${beaten.map((s) => POLICY_NAMES[s.id]).join(' and ')}`;
	return better.length ? `${r}: you beat no algorithm` : `${r}: you tied every algorithm`;
}

/** The arms one replay of an algorithm pulls on a game's table, for the replay strip. */
export function replayArms(
	id: PolicyId,
	seed: number,
	means: readonly number[],
	budget: number,
	settings: Settings
): number[] {
	const table = rewardTable(seed, 0, means, budget);
	const player = new Player(id, means, table, settings, policyPrng(seed, id, 0));
	return Array.from({ length: budget }, () => player.step().decision.arm);
}
