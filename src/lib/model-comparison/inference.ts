/**
 * The evidence engine, for any small posterior given as a log density on an
 * unconstrained scale: the mode by multi-start BFGS, the Laplace
 * approximation there, importance sampling from a multivariate t fitted at
 * the mode (Pareto smoothed, with k̂ as its check), and, when k̂ says the
 * proposal misses the posterior, adaptive Metropolis (the deconvolution
 * sampler) plus bridge sampling. No DOM or Svelte imports.
 */
import { hessian } from '#lib/deconvolution/fitcore.js';
import {
	advance,
	effectiveSize,
	splitRhat,
	startChain,
	type Posterior
} from '#lib/deconvolution/bayes.js';
import { invertSymmetric, symmetricEigen } from '#lib/deconvolution/linalg.js';
import { bfgs, nelderMead } from '#lib/minimise.js';
import { Prng } from '#lib/prng.js';
import { cholesky, forwardSolve } from '#lib/split/linalg.js';
import { logGamma, logGammaDraw } from '#lib/variates.js';
import { logSumExp, psis } from './psis';

export type LogDensity = (theta: readonly number[]) => number;

const LOG_2PI = Math.log(2 * Math.PI);
/** Degrees of freedom of the importance proposal: heavy enough tails to cover a skewed posterior. */
const NU = 5;
const GRAD_STEP = 1e-5;
/** Gradient norm that ends BFGS: well above the finite-difference gradient's rounding error. */
const GTOL = 1e-5;

/** Central-difference gradient. */
function gradient(f: (t: number[]) => number, x: number[]): number[] {
	return x.map((_, i) => {
		const up = [...x];
		const down = [...x];
		up[i] += GRAD_STEP;
		down[i] -= GRAD_STEP;
		return (f(up) - f(down)) / (2 * GRAD_STEP);
	});
}

/**
 * The highest point of `logPost`: BFGS from each start and from random
 * perturbations of them, the best polished by Nelder–Mead and BFGS again.
 */
export function findMode(
	logPost: LogDensity,
	starts: readonly number[][],
	seed: number,
	extra = 4
): { theta: number[]; value: number } {
	const prng = new Prng(seed);
	const neg = (t: number[]) => {
		const v = -logPost(t);
		return Number.isFinite(v) ? v : 1e300;
	};
	const all = starts.map((s) => [...s]);
	for (let i = 0; i < extra; i++) {
		const base = starts[i % starts.length];
		all.push(base.map((v) => v + prng.normal()));
	}
	let best = { x: all[0], f: Infinity };
	for (const s of all) {
		if (!(neg(s) < 1e300)) continue;
		const r = bfgs(neg, (t) => gradient(neg, t), s, { maxIter: 200, gtol: GTOL });
		if (r.f < best.f) best = { x: r.x, f: r.f };
	}
	const nm = nelderMead(neg, best.x, { xatol: 1e-6, fatol: 1e-9 });
	const polished = bfgs(neg, (t) => gradient(neg, t), nm.x, { maxIter: 200, gtol: GTOL });
	const x = polished.f <= best.f ? polished.x : best.x;
	return { theta: x, value: -neg(x) };
}

export interface Laplace {
	logZ: number;
	/** Inverse Hessian of −log posterior at the mode; null when it isn't positive definite. */
	cov: number[][] | null;
}

/** ln Z ≈ ln p(θ̂, y) + (d/2) ln 2π − ½ ln det H, H the Hessian of −ln p at the mode. */
export function laplace(logPost: LogDensity, mode: number[]): Laplace {
	const H = hessian((t) => -logPost(t), mode);
	const { values } = symmetricEigen(H);
	if (!(values[0] > 0)) return { logZ: NaN, cov: null };
	const logDet = values.reduce((s, v) => s + Math.log(v), 0);
	const cov = invertSymmetric(H);
	return { logZ: logPost(mode) + 0.5 * mode.length * LOG_2PI - 0.5 * logDet, cov };
}

/** Lower Cholesky factor of a small symmetric matrix, its eigenvalues floored if needed. */
function choleskyOf(cov: number[][]): Float64Array {
	const d = cov.length;
	const a = new Float64Array(d * d);
	for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) a[i * d + j] = cov[i][j];
	if (cholesky(a, d)) return a;
	const { values, vectors } = symmetricEigen(cov);
	const top = Math.max(...values.map(Math.abs), 1e-12);
	const fixed = cov.map((_, i) =>
		cov.map((_, j) =>
			values.reduce((s, v, k) => s + vectors[k][i] * vectors[k][j] * Math.max(v, 1e-8 * top), 0)
		)
	);
	for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) a[i * d + j] = fixed[i][j];
	cholesky(a, d);
	return a;
}

/** A multivariate t (or normal, ν = Infinity) with centre `mean` and scale matrix L Lᵀ. */
export class Proposal {
	private readonly d: number;
	private readonly L: Float64Array;
	private readonly logNorm: number;
	constructor(
		readonly mean: readonly number[],
		cov: number[][],
		readonly nu: number
	) {
		const d = (this.d = mean.length);
		this.L = choleskyOf(cov);
		let logDet = 0;
		for (let i = 0; i < d; i++) logDet += 2 * Math.log(this.L[i * d + i]);
		this.logNorm =
			nu === Infinity
				? -0.5 * d * LOG_2PI - 0.5 * logDet
				: logGamma((nu + d) / 2) -
					logGamma(nu / 2) -
					0.5 * d * Math.log(nu * Math.PI) -
					0.5 * logDet;
	}
	draw(prng: Prng): number[] {
		const d = this.d;
		const z = Array.from({ length: d }, () => prng.normal());
		const s =
			this.nu === Infinity
				? 1
				: Math.sqrt(this.nu / (2 * Math.exp(logGammaDraw(prng, this.nu / 2))));
		return this.mean.map((m, i) => {
			let v = 0;
			for (let k = 0; k <= i; k++) v += this.L[i * d + k] * z[k];
			return m + s * v;
		});
	}
	logDensity(theta: readonly number[]): number {
		const d = this.d;
		const r = new Float64Array(d);
		for (let i = 0; i < d; i++) r[i] = theta[i] - this.mean[i];
		forwardSolve(this.L, d, r);
		let q = 0;
		for (let i = 0; i < d; i++) q += r[i] * r[i];
		if (this.nu === Infinity) return this.logNorm - 0.5 * q;
		return this.logNorm - 0.5 * (this.nu + this.d) * Math.log1p(q / this.nu);
	}
}

export interface Sample {
	/** Draws on the free scale. */
	draws: number[][];
	/** Normalised log weights of the draws (all equal for MCMC). */
	logWeights: Float64Array;
	/** Raw log importance ratios, for PSIS-LOO; zeros for MCMC. */
	logRatios: Float64Array;
	logZ: number;
	method: 'is' | 'mcmc';
	/** Pareto k̂ of the importance weights (NaN for MCMC). */
	k: number;
	/** Worst split R̂ and smallest ESS over parameters (NaN for importance sampling). */
	rhat: number;
	ess: number;
}

/** Normalise log weights to sum to 1. */
function normalise(lw: Float64Array): Float64Array {
	const z = logSumExp(lw);
	return lw.map((v) => v - z);
}

/** Importance sampling with a multivariate t proposal at the Laplace fit; PSIS-smoothed. */
export function importanceSample(
	logPost: LogDensity,
	mode: number[],
	cov: number[][],
	draws: number,
	seed: number
): Sample {
	const prng = new Prng(seed);
	const q = new Proposal(mode, cov, NU);
	const out: number[][] = [];
	const lr = new Float64Array(draws);
	for (let s = 0; s < draws; s++) {
		const t = q.draw(prng);
		out.push(t);
		const lp = logPost(t);
		lr[s] = Number.isFinite(lp) ? lp - q.logDensity(t) : -Infinity;
	}
	const sm = psis(lr);
	let max = -Infinity;
	for (const v of lr) if (v > max) max = v;
	// ln Z = ln mean of the smoothed ratios (they are shifted by the raw maximum).
	const logZ = logSumExp(sm.logWeights) + max - Math.log(draws);
	return {
		draws: out,
		logWeights: normalise(sm.logWeights),
		logRatios: lr,
		logZ,
		method: 'is',
		k: sm.k,
		rhat: NaN,
		ess: NaN
	};
}

/** Mean and covariance of draws. */
function moments(draws: readonly number[][]): { mean: number[]; cov: number[][] } {
	const n = draws.length;
	const d = draws[0].length;
	const mean = new Array<number>(d).fill(0);
	for (const t of draws) for (let i = 0; i < d; i++) mean[i] += t[i] / n;
	const cov = Array.from({ length: d }, () => new Array<number>(d).fill(0));
	for (const t of draws)
		for (let i = 0; i < d; i++)
			for (let j = 0; j < d; j++) cov[i][j] += ((t[i] - mean[i]) * (t[j] - mean[j])) / (n - 1);
	return { mean, cov };
}

/**
 * ln Z by bridge sampling (Meng & Wong 1996, as in Gronau et al. 2017): a
 * normal proposal fitted to the first half of the posterior draws, the
 * iterative estimator on the second half and as many proposal draws.
 */
export function bridgeSampling(
	logPost: LogDensity,
	draws: readonly number[][],
	seed: number
): number {
	const half = Math.floor(draws.length / 2);
	const fitDraws = draws.slice(0, half);
	const iterDraws = draws.slice(half);
	const { mean, cov } = moments(fitDraws);
	const g = new Proposal(mean, cov, Infinity);
	const prng = new Prng(seed);
	const n1 = iterDraws.length;
	const n2 = n1;
	const l1 = iterDraws.map((t) => logPost(t) - g.logDensity(t));
	const l2: number[] = [];
	for (let i = 0; i < n2; i++) {
		const t = g.draw(prng);
		const lp = logPost(t);
		l2.push(Number.isFinite(lp) ? lp - g.logDensity(t) : -Infinity);
	}
	const sorted = [...l1].sort((a, b) => a - b);
	const lstar = sorted[Math.floor(n1 / 2)];
	const s1 = n1 / (n1 + n2);
	const s2 = n2 / (n1 + n2);
	const e1 = l1.map((v) => Math.exp(v - lstar));
	const e2 = l2.map((v) => Math.exp(v - lstar));
	let r = 1;
	for (let it = 0; it < 1000; it++) {
		let num = 0;
		for (const v of e2) num += v / (s1 * v + s2 * r);
		let den = 0;
		for (const v of e1) den += 1 / (s1 * v + s2 * r);
		const next = num / n2 / (den / n1);
		const done = Math.abs(Math.log(next) - Math.log(r)) < 1e-10;
		r = next;
		if (done) break;
	}
	return Math.log(r) + lstar;
}

export interface McmcOptions {
	chains: number;
	warmup: number;
	draws: number;
}

/**
 * Adaptive Metropolis from the deconvolution tool (several chains started
 * around the mode), then bridge sampling for the evidence.
 */
export function mcmcSample(
	logPost: LogDensity,
	mode: number[],
	cov: number[][] | null,
	{ chains, warmup, draws }: McmcOptions,
	seed: number
): Sample {
	const d = mode.length;
	const start = cov ?? mode.map((_, i) => mode.map((_, j) => (i === j ? 0.01 : 0)));
	const post: Posterior = {
		free: [],
		box: mode.map((m): [number, number] => [m - 50, m + 50]),
		theta0: mode,
		logPost,
		logPrior: () => 0,
		initialCov: () => start
	};
	const per: number[][][] = [];
	for (let c = 0; c < chains; c++) {
		const chain = startChain(post, seed + 101 * c);
		per.push(advance(post, chain, warmup + draws, warmup, seed + 101 * c + 7).draws);
	}
	// Interleave the chains, so both halves of the bridge see every chain.
	const all: number[][] = [];
	for (let s = 0; s < draws; s++) for (let c = 0; c < chains; c++) all.push(per[c][s]);
	let rhat = 1;
	let ess = Infinity;
	for (let j = 0; j < d; j++) {
		const col = per.map((c) => c.map((t) => t[j]));
		rhat = Math.max(rhat, splitRhat(col));
		ess = Math.min(ess, effectiveSize(col));
	}
	const n = all.length;
	return {
		draws: all,
		logWeights: new Float64Array(n).fill(-Math.log(n)),
		logRatios: new Float64Array(n),
		logZ: bridgeSampling(logPost, all, seed + 999),
		method: 'mcmc',
		k: NaN,
		rhat,
		ess
	};
}
