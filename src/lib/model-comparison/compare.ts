/**
 * Fit every chosen model to the same data and compare them: log evidence and
 * posterior model probabilities, PSIS-LOO with ΔELPD ± SE and stacking
 * weights, AICc and BIC from the maximum likelihood, R² for context, a prior
 * sensitivity check on the winner, parameter intervals with a "not pinned
 * down" flag, and credible bands on a grid that runs past the data.
 * No DOM or Svelte imports.
 */
import { Prng } from '#lib/prng.js';
import { quantileSorted as quantile } from '#lib/stats.js';
import {
	findMode,
	importanceSample,
	laplace,
	mcmcSample,
	type LogDensity,
	type Sample
} from './inference';
import { scalesOf, type Dataset } from './data';
import { MODELS, NOISE_PRIOR, noiseToUser, type ModelId, type Noise, type Scales } from './models';
import { K_LIMIT, logSumExp, psis } from './psis';

export interface FitSettings {
	models: ModelId[];
	noise: Noise;
	/** Multiplies every curve parameter's prior standard deviation. */
	priorScale: number;
	/** Importance draws per model. */
	draws: number;
	seed: number;
}

export const DEFAULT_SETTINGS: Omit<FitSettings, 'models' | 'noise'> = {
	priorScale: 1,
	draws: 2000,
	seed: 1
};

/** Posterior standard deviation above this share of the prior's: the data barely moved it. */
export const WEAK_RATIO = 0.8;
/** Grid points of the curves, which run one data range past the last x. */
export const GRID = 121;
/** Weighted mean and standard deviation of free parameter `j`. */
function spread(s: Sample, j: number): { mean: number; sd: number } {
	let mean = 0;
	s.draws.forEach((t, i) => (mean += Math.exp(s.logWeights[i]) * t[j]));
	let v = 0;
	s.draws.forEach((t, i) => (v += Math.exp(s.logWeights[i]) * (t[j] - mean) ** 2));
	return { mean, sd: Math.sqrt(v) };
}

/** Resampled draws behind the bands and the parameter intervals. */
const RESAMPLE = 600;
const LOG_2PI = Math.log(2 * Math.PI);

/** A model's likelihood and prior on the free scale (curve parameters, then ln σ). */
export interface Target {
	dim: number;
	logPrior: LogDensity;
	logLik: LogDensity;
	/** ln p(y_i | θ) for every point, into `out`. */
	pointLogLik(theta: readonly number[], out: Float64Array, offset: number): void;
	starts: number[][];
}

const normalLog = (v: number, m: number, sd: number) =>
	-0.5 * LOG_2PI - Math.log(sd) - (0.5 * (v - m) * (v - m)) / (sd * sd);

/** The first `m` points of `data`, standardised with `scales`, under model `id`. */
export function target(
	id: ModelId,
	data: Dataset,
	m: number,
	scales: Scales,
	noise: Noise,
	priorScale: number
): Target {
	const model = MODELS[id];
	const d = model.params.length;
	const t = data.x.slice(0, m).map((x) => (x - scales.x0) / scales.sx);
	const u = data.x.slice(0, m).map((x) => x / scales.xMax);
	const y = data.y.slice(0, m).map((v) => v / scales.sy);
	const logY = y.map((v) => (v > 0 ? Math.log(v) : NaN));
	const logSy = Math.log(scales.sy);

	function point(theta: readonly number[], i: number, logSigma: number, sigma: number): number {
		const mu = model.mean(theta, t[i], u[i]);
		if (noise === 'gaussian') {
			const r = (y[i] - mu) / sigma;
			return -0.5 * LOG_2PI - logSigma - 0.5 * r * r - logSy;
		}
		if (!(mu > 0)) return -Infinity;
		const r = (logY[i] - Math.log(mu)) / sigma;
		return -0.5 * LOG_2PI - logSigma - 0.5 * r * r - logY[i] - logSy;
	}
	function pointLogLik(theta: readonly number[], out: Float64Array, offset: number) {
		const ls = theta[d];
		const s = Math.exp(ls);
		for (let i = 0; i < m; i++) {
			const v = point(theta, i, ls, s);
			out[offset + i] = Number.isNaN(v) ? -Infinity : v;
		}
	}
	function logLik(theta: readonly number[]): number {
		const ls = theta[d];
		const s = Math.exp(ls);
		let sum = 0;
		for (let i = 0; i < m; i++) sum += point(theta, i, ls, s);
		return Number.isNaN(sum) ? -Infinity : sum;
	}
	function logPrior(theta: readonly number[]): number {
		let lp = normalLog(theta[d], NOISE_PRIOR.mean, NOISE_PRIOR.sd);
		model.params.forEach(
			(p, j) => (lp += normalLog(theta[j], p.priorMean, p.priorSd * priorScale))
		);
		return lp;
	}
	const resid = model.starts(t, y);
	const starts = resid.map((s) => {
		let ss = 0;
		for (let i = 0; i < m; i++) ss += (y[i] - model.mean(s, t[i], u[i])) ** 2;
		const sd = Math.sqrt(ss / m);
		return [...s, Math.log(Number.isFinite(sd) && sd > 1e-4 ? Math.min(sd, 1) : 0.1)];
	});
	return { dim: d + 1, logPrior, logLik, pointLogLik, starts };
}

/** Prior standard deviation of each free parameter. */
const priorSds = (id: ModelId, priorScale: number) => [
	...MODELS[id].params.map((p) => p.priorSd * priorScale),
	NOISE_PRIOR.sd
];

export interface Evidence {
	mode: number[];
	logZLaplace: number;
	sample: Sample;
}

/** Mode, Laplace, then PSIS importance sampling; adaptive Metropolis + bridge when k̂ > 0.7. */
export function evidence(
	tg: Target,
	draws: number,
	seed: number,
	starts: number[][] = tg.starts,
	extra = 4
): Evidence {
	const logPost = (th: readonly number[]) => {
		const lp = tg.logPrior(th);
		if (!Number.isFinite(lp)) return -Infinity;
		const v = lp + tg.logLik(th);
		return Number.isNaN(v) ? -Infinity : v;
	};
	const { theta: mode } = findMode(logPost, starts, seed, extra);
	const lap = laplace(logPost, mode);
	let sample: Sample | null = null;
	let k = NaN;
	if (lap.cov) {
		sample = importanceSample(logPost, mode, lap.cov, draws, seed + 1);
		k = sample.k;
		if (!(sample.k <= K_LIMIT) || !Number.isFinite(sample.logZ)) sample = null;
	}
	if (!sample) {
		const per = Math.max(500, Math.ceil(draws / 4));
		sample = mcmcSample(logPost, mode, lap.cov, { chains: 4, warmup: per, draws: per }, seed + 2);
		// Keep the importance k̂ on record: it is why the sampler ran.
		sample.k = k;
	}
	return { mode, logZLaplace: lap.logZ, sample };
}

/** Indices of `count` draws, systematic resampling by weight. */
function resample(logWeights: Float64Array, count: number, prng: Prng): number[] {
	const out: number[] = [];
	let c = 0;
	let i = 0;
	const u = prng.next() / count;
	for (let j = 0; j < count; j++) {
		const target = u + j / count;
		while (i < logWeights.length - 1 && c + Math.exp(logWeights[i]) < target) {
			c += Math.exp(logWeights[i]);
			i++;
		}
		out.push(i);
	}
	return out;
}

export interface ParamSummary {
	symbol: string;
	median: number;
	/** 90% credible interval. */
	lower: number;
	upper: number;
	/**
	 * The data can't pin it down: its posterior is nearly as wide as its prior, or
	 * it moves by more than its spread, or widens by half, when the priors are twice as wide.
	 */
	weak: boolean;
}

export interface Band {
	lo90: Float64Array;
	lo50: Float64Array;
	mid: Float64Array;
	hi50: Float64Array;
	hi90: Float64Array;
}

export interface ModelFit {
	id: ModelId;
	/** Free parameters, σ included. */
	k: number;
	logLikMax: number;
	aicc: number;
	bic: number;
	r2: number;
	logZ: number;
	logZLaplace: number;
	method: 'is' | 'mcmc';
	khat: number;
	rhat: number;
	ess: number;
	/** ln Z with every curve prior's width halved and doubled (same method, fewer draws). */
	logZHalf: number;
	logZDouble: number;
	elpd: number;
	elpdPoints: Float64Array;
	/** Points whose LOO k̂ is above 0.7. */
	looBad: number;
	params: ParamSummary[];
	band: Band;
}

export interface Comparison {
	/** Points used (the first m by x). */
	m: number;
	grid: Float64Array;
	fits: ModelFit[];
	/** P(M | y) with equal prior odds, in `fits` order. */
	probs: number[];
	/** ELPD difference to the best model and its standard error. */
	deltaElpd: number[];
	seDelta: number[];
	stacking: number[];
	/** Index in `fits` of the most probable model at the base prior and with priors ½× and 2× as wide. */
	winner: number;
	winnerHalf: number;
	winnerDouble: number;
	/** The winner changes when the priors are halved or doubled. */
	flips: boolean;
}

/** PSIS-LOO pointwise ELPD from draws with raw log importance ratios `lr` (0 for MCMC). */
export function looPoints(
	ll: Float64Array,
	draws: number,
	m: number,
	lr: Float64Array
): { elpd: Float64Array; k: Float64Array } {
	const elpd = new Float64Array(m);
	const k = new Float64Array(m);
	const ratios = new Float64Array(draws);
	const terms = new Float64Array(draws);
	for (let i = 0; i < m; i++) {
		// A draw outside the posterior's support (lr = −∞) keeps zero weight; −∞ − (−∞) would be NaN.
		for (let s = 0; s < draws; s++)
			ratios[s] = lr[s] === -Infinity ? -Infinity : lr[s] - ll[s * m + i];
		const sm = psis(ratios);
		for (let s = 0; s < draws; s++) terms[s] = sm.logWeights[s] + ll[s * m + i];
		elpd[i] = logSumExp(terms) - logSumExp(sm.logWeights);
		k[i] = sm.k;
	}
	return { elpd, k };
}

/** Stacking weights maximising Σᵢ ln Σₖ wₖ p_ik (EM on the mixture weights). */
export function stackingWeights(points: readonly Float64Array[]): number[] {
	const K = points.length;
	if (K === 0) return [];
	const m = points[0].length;
	const p = Array.from({ length: m }, (_, i) => {
		const row = points.map((e) => e[i]);
		const top = Math.max(...row);
		return row.map((v) => Math.exp(v - top));
	});
	let w = new Array<number>(K).fill(1 / K);
	for (let it = 0; it < 2000; it++) {
		const next = new Array<number>(K).fill(0);
		for (const row of p) {
			const mix = row.reduce((s, v, k) => s + w[k] * v, 0);
			if (mix > 0) for (let k = 0; k < K; k++) next[k] += (w[k] * row[k]) / mix / m;
		}
		const change = next.reduce((s, v, k) => s + Math.abs(v - w[k]), 0);
		w = next;
		if (change < 1e-10) break;
	}
	return w;
}

/** Fit one model to the first `m` points. */
export function fitModel(
	id: ModelId,
	data: Dataset,
	m: number,
	scales: Scales,
	settings: FitSettings,
	seed: number,
	/** The x grid of the curves. */
	grid: Float64Array = gridOf(scales)
): ModelFit {
	const model = MODELS[id];
	const d = model.params.length;
	const tg = target(id, data, m, scales, settings.noise, settings.priorScale);
	const ev = evidence(tg, settings.draws, seed);
	const { sample } = ev;
	const S = sample.draws.length;

	// Maximum likelihood, from the posterior mode.
	const mle = findMode(tg.logLik, [ev.mode], seed + 3, 0);
	const k = d + 1;
	const aicc = -2 * mle.value + 2 * k + (m - k - 1 > 0 ? (2 * k * (k + 1)) / (m - k - 1) : NaN);
	const bic = -2 * mle.value + k * Math.log(m);
	let ssRes = 0;
	let ssTot = 0;
	const yMean = data.y.slice(0, m).reduce((a, b) => a + b, 0) / m;
	for (let i = 0; i < m; i++) {
		const x = data.x[i];
		const f = scales.sy * model.mean(mle.theta, (x - scales.x0) / scales.sx, x / scales.xMax);
		ssRes += (data.y[i] - f) ** 2;
		ssTot += (data.y[i] - yMean) ** 2;
	}

	// PSIS-LOO
	const ll = new Float64Array(S * m);
	sample.draws.forEach((th, s) => tg.pointLogLik(th, ll, s * m));
	const loo = looPoints(ll, S, m, sample.logRatios);
	let elpd = 0;
	let looBad = 0;
	for (let i = 0; i < m; i++) {
		elpd += loo.elpd[i];
		if (!(loo.k[i] <= K_LIMIT)) looBad++;
	}

	// Prior sensitivity: the same pipeline with every curve prior half and twice as wide.
	// It starts from this fit's mode: a nearby prior moves the mode only a little.
	const fewer = Math.max(500, Math.floor(settings.draws / 2));
	const at = (f: number) =>
		evidence(
			target(id, data, m, scales, settings.noise, settings.priorScale * f),
			fewer,
			seed + 11,
			[ev.mode],
			1
		).sample;
	const halfPrior = at(0.5);
	const doublePrior = at(2);

	// Parameters and bands from resampled draws.
	const prng = new Prng(seed + 5);
	const pick = resample(sample.logWeights, RESAMPLE, prng);
	const sds = priorSds(id, settings.priorScale);
	const params: ParamSummary[] = [];
	const user = pick.map((i) => [
		...model.toUser(sample.draws[i], scales),
		noiseToUser(sample.draws[i][d], settings.noise, scales)
	]);
	const symbols = [...model.params.map((p) => p.symbol), 'σ'];
	symbols.forEach((symbol, j) => {
		const vals = Float64Array.from(user.map((u) => u[j])).sort();
		const base = spread(sample, j);
		const wide = spread(doublePrior, j);
		params.push({
			symbol,
			median: quantile(vals, 0.5),
			lower: quantile(vals, 0.05),
			upper: quantile(vals, 0.95),
			weak:
				base.sd / sds[j] > WEAK_RATIO ||
				Math.abs(wide.mean - base.mean) > base.sd ||
				wide.sd > 1.5 * base.sd
		});
	});

	const band: Band = {
		lo90: new Float64Array(GRID),
		lo50: new Float64Array(GRID),
		mid: new Float64Array(GRID),
		hi50: new Float64Array(GRID),
		hi90: new Float64Array(GRID)
	};
	const col = new Float64Array(pick.length);
	for (let g = 0; g < GRID; g++) {
		const x = grid[g];
		const t = (x - scales.x0) / scales.sx;
		const u = x / scales.xMax;
		pick.forEach((i, r) => (col[r] = scales.sy * model.mean(sample.draws[i], t, u)));
		col.sort();
		band.lo90[g] = quantile(col, 0.05);
		band.lo50[g] = quantile(col, 0.25);
		band.mid[g] = quantile(col, 0.5);
		band.hi50[g] = quantile(col, 0.75);
		band.hi90[g] = quantile(col, 0.95);
	}

	return {
		id,
		k,
		logLikMax: mle.value,
		aicc,
		bic,
		r2: ssTot > 0 ? 1 - ssRes / ssTot : NaN,
		logZ: sample.logZ,
		logZLaplace: ev.logZLaplace,
		method: sample.method,
		khat: sample.k,
		rhat: sample.rhat,
		ess: sample.ess,
		logZHalf: halfPrior.logZ,
		logZDouble: doublePrior.logZ,
		elpd,
		elpdPoints: loo.elpd,
		looBad,
		params,
		band
	};
}

/** The curves' x grid: from the first x to one data range past the last. */
export function gridOf(s: Scales): Float64Array {
	const g = new Float64Array(GRID);
	for (let i = 0; i < GRID; i++) g[i] = s.x0 + (2 * s.sx * i) / (GRID - 1);
	return g;
}

const argmax = (v: readonly number[]) =>
	v.reduce((best, x, i) => (x > v[best] || !Number.isFinite(v[best]) ? i : best), 0);

/** Normalised probabilities from log scores (equal prior odds). */
export function softmax(logs: readonly number[]): number[] {
	const z = logSumExp(logs.map((v) => (Number.isFinite(v) ? v : -Infinity)));
	return logs.map((v) => (Number.isFinite(v) ? Math.exp(v - z) : 0));
}

/** Combine model fits on the same points. */
export function compare(m: number, grid: Float64Array, fits: ModelFit[]): Comparison {
	const probs = softmax(fits.map((f) => f.logZ));
	const best = argmax(fits.map((f) => f.elpd));
	const deltaElpd = fits.map((f) => f.elpd - fits[best].elpd);
	const seDelta = fits.map((f) => {
		if (f === fits[best]) return 0;
		const diff = f.elpdPoints.map((v, i) => v - fits[best].elpdPoints[i]);
		const mean = diff.reduce((a, b) => a + b, 0) / m;
		const v = diff.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, m - 1);
		return Math.sqrt(m * v);
	});
	const winner = argmax(fits.map((f) => f.logZ));
	const winnerHalf = argmax(fits.map((f) => f.logZHalf));
	const winnerDouble = argmax(fits.map((f) => f.logZDouble));
	return {
		m,
		grid,
		fits,
		probs,
		deltaElpd,
		seDelta,
		stacking: stackingWeights(fits.map((f) => f.elpdPoints)),
		winner,
		winnerHalf,
		winnerDouble,
		flips: fits.length > 1 && (winnerHalf !== winner || winnerDouble !== winner)
	};
}

/** Models a dataset can take: the power law needs every x > 0, multiplicative noise every y > 0. */
export function unavailable(id: ModelId, data: Dataset): string | null {
	if (MODELS[id].positiveX && !(data.x[0] > 0)) return 'needs every x above 0';
	return null;
}

/**
 * Fit all models to the first `m` points and compare them. Those points alone
 * set the standardisation (and so the priors), so later points can't inform
 * the fit; the curves' x grid still spans the whole dataset.
 */
export function compareAt(
	data: Dataset,
	m: number,
	settings: FitSettings,
	onModel?: (done: number) => void
): Comparison {
	const head: Dataset = { x: data.x.slice(0, m), y: data.y.slice(0, m) };
	const scales = scalesOf(head);
	const grid = gridOf(scalesOf(data));
	const fits = settings.models.map((id, j) => {
		const f = fitModel(id, head, m, scales, settings, settings.seed + 1000 * j, grid);
		onModel?.(j + 1);
		return f;
	});
	return compare(m, grid, fits);
}
