/**
 * From data to the sampler's input, and from draws to what the page shows: per-person lie
 * probabilities, set effects, the queries and the checks. No DOM or Svelte imports.
 */
import { Prng } from '#lib/prng.js';
import { quantileSorted } from '#lib/stats.js';
import { binomial } from '#lib/variates.js';
import type { Cell, GameInfo } from './data';
import type { Draws, FitInput } from './mcmc';
import { byChain } from './mcmc';
import { effectiveSize, splitRhat } from '#lib/deconvolution/bayes.js';
import { expectedScore, optimalPlay, pPaid, sigmoid } from './model';

/** Indexes the cells of kept participants; the baseline game (q = 0) is set 0. */
export function fitInput(
	cells: readonly Cell[],
	info: readonly GameInfo[],
	drop: ReadonlySet<string>
): FitInput {
	const sets = [...info].sort((a, b) => a.q - b.q || a.F - b.F);
	const setIndex = new Map(sets.map((g, i) => [g.game, i]));
	const people = [...new Set(cells.map((c) => c.participant))].filter((p) => !drop.has(p)).sort();
	const personIndex = new Map(people.map((p, i) => [p, i]));
	return {
		people,
		sets: sets.map((g) => ({ label: g.game, q: g.q, F: g.F, R: g.R })),
		cells: cells
			.filter((c) => personIndex.has(c.participant))
			.map((c) => ({
				person: personIndex.get(c.participant)!,
				set: setIndex.get(c.game)!,
				plain: c.plain,
				detrimental: c.detrimental,
				tempting: c.tempting,
				beneficial: c.beneficial
			}))
	};
}

/** Mean and the 5% and 95% quantiles. */
export interface Summary {
	mean: number;
	lo: number;
	hi: number;
}

export function summarise(xs: ArrayLike<number>): Summary {
	const sorted = Float64Array.from(xs).sort();
	let s = 0;
	for (const v of sorted) s += v;
	return {
		mean: s / sorted.length,
		lo: quantileSorted(sorted, 0.05),
		hi: quantileSorted(sorted, 0.95)
	};
}

const count = (d: Draws) => d.chains * d.perChain;

/** The enforcement game of each person: the non-baseline set they have a cell in. */
export function personSets(input: FitInput): number[] {
	const out = new Array<number>(input.people.length).fill(0);
	for (const c of input.cells) if (c.set > 0) out[c.person] = c.set;
	return out;
}

export interface PersonRow {
	participant: string;
	set: string;
	kappaBaseline: Summary;
	kappaSet: Summary;
	eps: Summary;
}

/** κ in the baseline game, κ in the person's set and ε, per person. */
export function people(d: Draws, input: FitInput): PersonRow[] {
	const sets = personSets(input);
	const D = count(d);
	return input.people.map((p, i) => {
		const kb = new Float64Array(D);
		const ks = new Float64Array(D);
		const e = new Float64Array(D);
		for (let k = 0; k < D; k++) {
			const a = d.alpha[k * d.people + i];
			kb[k] = sigmoid(a);
			ks[k] = sigmoid(a + d.effect[k * d.sets + sets[i]]);
			e[k] = sigmoid(d.errorLogit[k * d.people + i]);
		}
		return {
			participant: p,
			set: input.sets[sets[i]].label,
			kappaBaseline: summarise(kb),
			kappaSet: summarise(ks),
			eps: summarise(e)
		};
	});
}

/** Fixed standard-normal nodes, for averaging over the population. */
const NODES = Array.from({ length: 21 }, (_, k) => -2.5 + k * 0.25);
const NODE_W = (() => {
	const w = NODES.map((z) => Math.exp((-z * z) / 2));
	const s = w.reduce((a, b) => a + b, 0);
	return w.map((v) => v / s);
})();

/** E over α ~ N(μ, σ²) of σ(α + d): the lie probability of a typical member of the population. */
export function typicalKappa(mu: number, sigma: number, d: number): number {
	let m = 0;
	for (let z = 0; z < NODES.length; z++) m += NODE_W[z] * sigmoid(mu + sigma * NODES[z] + d);
	return m;
}

interface SetRow {
	label: string;
	q: number;
	F: number;
	effect: Summary;
	/** Population-average lie probability in this set: E over α ~ N(μ, σ²) of σ(α + d_s). */
	kappa: Summary;
}

export function setRows(d: Draws, input: FitInput): SetRow[] {
	const D = count(d);
	return input.sets.map((s, j) => {
		const eff = new Float64Array(D);
		const kap = new Float64Array(D);
		for (let k = 0; k < D; k++) {
			eff[k] = d.effect[k * d.sets + j];
			kap[k] = typicalKappa(d.mu[k], d.sigma[k], eff[k]);
		}
		return { label: s.label, q: s.q, F: s.F, effect: summarise(eff), kappa: summarise(kap) };
	});
}

/**
 * Per draw, how many people have κ above x: everyone in the baseline game, everyone in their
 * own set, or only the people in set number `where`.
 */
export function countAbove(
	d: Draws,
	input: FitInput,
	x: number,
	where: 'baseline' | 'own' | number
): Int32Array {
	const sets = personSets(input);
	const D = count(d);
	const out = new Int32Array(D);
	const threshold = Math.log(x / (1 - x));
	for (let k = 0; k < D; k++) {
		let c = 0;
		for (let i = 0; i < d.people; i++) {
			if (typeof where === 'number' && sets[i] !== where) continue;
			const eta =
				d.alpha[k * d.people + i] + (where === 'baseline' ? 0 : d.effect[k * d.sets + sets[i]]);
			if (eta > threshold) c++;
		}
		out[k] = c;
	}
	return out;
}

/** P(set a deters more than set b): the share of draws with d_a < d_b. */
export function deterMore(d: Draws, a: number, b: number): number {
	const D = count(d);
	let c = 0;
	for (let k = 0; k < D; k++) if (d.effect[k * d.sets + a] < d.effect[k * d.sets + b]) c++;
	return c / D;
}

/** Expected points per trial in each set, averaged over the people in it, per draw. */
export function expectedScores(d: Draws, input: FitInput, info: readonly GameInfo[]): Summary[] {
	const sets = personSets(input);
	const share = new Map(info.map((g) => [g.game, g.temptingShare]));
	const D = count(d);
	return input.sets.map((s, j) => {
		const members = j === 0 ? sets.map((_, i) => i) : sets.flatMap((v, i) => (v === j ? [i] : []));
		if (!members.length) return { mean: NaN, lo: NaN, hi: NaN };
		const game = { q: s.q, F: s.F, R: s.R, temptingShare: share.get(s.label) ?? 0.5 };
		const xs = new Float64Array(D);
		for (let k = 0; k < D; k++) {
			let tot = 0;
			for (const i of members) {
				const kappa = sigmoid(d.alpha[k * d.people + i] + d.effect[k * d.sets + j]);
				const eps = sigmoid(d.errorLogit[k * d.people + i]);
				tot += expectedScore(1, kappa, { ...game, eps });
			}
			xs[k] = tot / members.length;
		}
		return summarise(xs);
	});
}

interface CheckRow {
	participant: string;
	set: string;
	observed: number;
	tempting: number;
	predicted: Summary;
}

/** Posterior predictive check of the profit-side answers on tempting trials in each person's set. */
export function predictiveCheck(d: Draws, input: FitInput, seed = 7): CheckRow[] {
	const prng = new Prng(seed);
	const D = count(d);
	return input.cells
		.filter((c) => c.set > 0 && c.tempting > 0)
		.map((c) => {
			const xs = new Float64Array(D);
			for (let k = 0; k < D; k++) {
				const kappa = sigmoid(d.alpha[k * d.people + c.person] + d.effect[k * d.sets + c.set]);
				const eps = sigmoid(d.errorLogit[k * d.people + c.person]);
				xs[k] = binomial(c.tempting, pPaid(false, eps, kappa))(prng);
			}
			return {
				participant: input.people[c.person],
				set: input.sets[c.set].label,
				observed: c.beneficial,
				tempting: c.tempting,
				predicted: summarise(xs)
			};
		});
}

/** Expected points per trial left on the table versus optimal play, per person in their set. */
export function regret(
	rows: readonly PersonRow[],
	input: FitInput,
	info: readonly GameInfo[],
	lambda = 1
): number[] {
	const byLabel = new Map(input.sets.map((s) => [s.label, s]));
	const share = new Map(info.map((g) => [g.game, g.temptingShare]));
	return rows.map((r) => {
		const s = byLabel.get(r.set)!;
		const o = {
			q: s.q,
			F: s.F,
			R: s.R,
			eps: r.eps.mean,
			temptingShare: share.get(s.label) ?? 0.5,
			lambda
		};
		return optimalPlay(o).score - expectedScore(1, r.kappaSet.mean, o);
	});
}

interface Diagnostics {
	worstRhat: number;
	minEss: number;
	ok: boolean;
}

/** Convergence of the population and set parameters (R̂ below 1.05 and ESS above 100 pass). */
export function diagnostics(d: Draws): Diagnostics {
	const D = count(d);
	const scalars: ArrayLike<number>[] = [d.mu, d.sigma, d.muError, d.sigmaError];
	for (let s = 1; s < d.sets; s++)
		scalars.push(Float64Array.from({ length: D }, (_, k) => d.effect[k * d.sets + s]));
	if (d.mode === 'structural') scalars.push(d.beta, d.gamma, d.delta);
	const r = scalars.map((x) => splitRhat(byChain(x, d.chains)));
	const e = scalars.map((x) => effectiveSize(byChain(x, d.chains)));
	const worstRhat = Math.max(...r);
	const minEss = Math.min(...e);
	return { worstRhat, minEss, ok: worstRhat < 1.05 && minEss > 100 };
}
