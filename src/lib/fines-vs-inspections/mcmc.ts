/**
 * Hierarchical fit of honest errors and lying, by Metropolis-within-Gibbs. Each person i has a
 * baseline lying log-odds α_i and an error log-odds e_i; each set s shifts lying by d_s (the
 * baseline's d is 0). Descriptive: d_s is free. Structural: d_s = −β w(q_s; γ, δ)(R_s + F_s).
 * The likelihood needs only four counts per person and game (`Cell` in data.ts).
 * No DOM or Svelte imports; runs in a worker.
 */
import { Prng } from '#lib/prng.js';
import { logGammaDraw } from '#lib/variates.js';
import { sigmoid, weight } from './model';

export type Mode = 'descriptive' | 'structural';

export interface FitCell {
	person: number;
	set: number;
	plain: number;
	detrimental: number;
	tempting: number;
	beneficial: number;
}

/** The data, indexed: set 0 is the baseline game. */
export interface FitInput {
	people: string[];
	sets: { label: string; q: number; F: number; R: number }[];
	cells: FitCell[];
}

export interface FitOptions {
	mode: Mode;
	chains: number;
	warmup: number;
	/** Draws kept per chain, after thinning. */
	draws: number;
	thin: number;
	seed: number;
}

export const DEFAULT_FIT: Omit<FitOptions, 'mode'> = {
	chains: 4,
	warmup: 1500,
	draws: 250,
	thin: 5,
	seed: 1
};

/** Posterior draws, chain after chain: `alpha[d * people + i]`, `effect[d * sets + s]`. */
export interface Draws {
	mode: Mode;
	chains: number;
	perChain: number;
	people: number;
	sets: number;
	alpha: Float64Array;
	errorLogit: Float64Array;
	effect: Float64Array;
	mu: Float64Array;
	sigma: Float64Array;
	muError: Float64Array;
	sigmaError: Float64Array;
	/** Structural mode only: β, γ, δ per draw. */
	beta: Float64Array;
	gamma: Float64Array;
	delta: Float64Array;
}

const TINY = 1e-12;
const clamp = (p: number) => Math.min(1 - TINY, Math.max(TINY, p));

/** Log-likelihood of one cell: P(unpaid | plain) = ε(1 − κ), P(paid | tempting) = ε + (1 − ε)κ. */
export function cellLogLik(c: FitCell, alpha: number, errorLogit: number, effect: number): number {
	const kappa = sigmoid(alpha + effect);
	const eps = sigmoid(errorLogit);
	const pd = clamp(eps * (1 - kappa));
	const pb = clamp(eps + (1 - eps) * kappa);
	return (
		c.detrimental * Math.log(pd) +
		(c.plain - c.detrimental) * Math.log(1 - pd) +
		c.beneficial * Math.log(pb) +
		(c.tempting - c.beneficial) * Math.log(1 - pb)
	);
}

/** Priors (log-normal on the structural parameters). */
export const PRIORS = {
	mu: [0, 3],
	muError: [-2.5, 2],
	effect: [0, 3],
	logBeta: [Math.log(0.1), 1.5],
	logGamma: [0, 0.75],
	logDelta: [0, 1],
	/** Inverse-gamma shape and scale of σ² and σ_e². */
	variance: [2, 1]
} as const;

const logNormal = (x: number, m: number, s: number) => -0.5 * ((x - m) / s) ** 2;

/** A random-walk step that tunes itself toward 44% acceptance during warm-up. */
class Walker {
	step: number;
	private tried = 0;
	private taken = 0;
	constructor(step: number) {
		this.step = step;
	}
	propose(x: number, prng: Prng): number {
		this.tried++;
		return x + this.step * prng.normal();
	}
	accept(): void {
		this.taken++;
	}
	tune(): void {
		if (this.tried >= 50) {
			this.step *= this.taken / this.tried > 0.44 ? 1.25 : 0.8;
			this.tried = this.taken = 0;
		}
	}
}

function invGammaDraw(prng: Prng, shape: number, scale: number): number {
	return scale / Math.exp(logGammaDraw(prng, shape));
}

export function structuralEffect(
	set: { q: number; F: number; R: number },
	beta: number,
	gamma: number,
	delta: number
): number {
	return -beta * weight(set.q, gamma, delta) * (set.R + set.F);
}

/** Runs the chains; `onProgress` gets the share done. Returns thinned draws. */
export function fit(
	input: FitInput,
	o: FitOptions,
	onProgress?: (fraction: number) => void
): Draws {
	const n = input.people.length;
	const S = input.sets.length;
	const keep = o.chains * o.draws;
	const out: Draws = {
		mode: o.mode,
		chains: o.chains,
		perChain: o.draws,
		people: n,
		sets: S,
		alpha: new Float64Array(keep * n),
		errorLogit: new Float64Array(keep * n),
		effect: new Float64Array(keep * S),
		mu: new Float64Array(keep),
		sigma: new Float64Array(keep),
		muError: new Float64Array(keep),
		sigmaError: new Float64Array(keep),
		beta: new Float64Array(keep),
		gamma: new Float64Array(keep),
		delta: new Float64Array(keep)
	};
	const byPerson: FitCell[][] = Array.from({ length: n }, () => []);
	const bySet: FitCell[][] = Array.from({ length: S }, () => []);
	for (const c of input.cells) {
		byPerson[c.person].push(c);
		bySet[c.set].push(c);
	}
	const total = o.chains * (o.warmup + o.draws * o.thin);
	let doneIterations = 0;

	for (let chain = 0; chain < o.chains; chain++) {
		const prng = new Prng((o.seed * 7919 + chain * 104729) >>> 0);
		const alpha = Float64Array.from({ length: n }, () => prng.normal() * 0.5);
		const err = Float64Array.from({ length: n }, () => -2.5 + prng.normal() * 0.5);
		const effect = new Float64Array(S);
		let mu = prng.normal() * 0.5;
		let sigma = 1;
		let muE = -2.5;
		let sigmaE = 0.5;
		const theta = [PRIORS.logBeta[0], 0, 0].map((m) => m + 0.1 * prng.normal());
		const setStructural = () => {
			for (let s = 1; s < S; s++)
				effect[s] = structuralEffect(
					input.sets[s],
					Math.exp(theta[0]),
					Math.exp(theta[1]),
					Math.exp(theta[2])
				);
		};
		if (o.mode === 'structural') setStructural();
		const walkA = Array.from({ length: n }, () => new Walker(0.5));
		const walkE = Array.from({ length: n }, () => new Walker(0.5));
		const walkD = Array.from({ length: S }, () => new Walker(0.3));
		const walkT = [0, 1, 2].map(() => new Walker(0.1));
		const thetaPriors = [PRIORS.logBeta, PRIORS.logGamma, PRIORS.logDelta];
		const setsLogLik = () => {
			let ll = 0;
			for (let s = 1; s < S; s++)
				for (const c of bySet[s])
					ll += cellLogLik(c, alpha[c.person], err[c.person], effect[c.set]);
			return ll;
		};

		const iterations = o.warmup + o.draws * o.thin;
		for (let it = 0; it < iterations; it++) {
			const warm = it < o.warmup;
			// People: α_i, then e_i.
			for (let i = 0; i < n; i++) {
				const cells = byPerson[i];
				const a = walkA[i].propose(alpha[i], prng);
				let d = logNormal(a, mu, sigma) - logNormal(alpha[i], mu, sigma);
				for (const c of cells)
					d +=
						cellLogLik(c, a, err[i], effect[c.set]) -
						cellLogLik(c, alpha[i], err[i], effect[c.set]);
				if (Math.log(1 - prng.next()) < d) {
					alpha[i] = a;
					walkA[i].accept();
				}
				const e = walkE[i].propose(err[i], prng);
				d = logNormal(e, muE, sigmaE) - logNormal(err[i], muE, sigmaE);
				for (const c of cells)
					d +=
						cellLogLik(c, alpha[i], e, effect[c.set]) -
						cellLogLik(c, alpha[i], err[i], effect[c.set]);
				if (Math.log(1 - prng.next()) < d) {
					err[i] = e;
					walkE[i].accept();
				}
			}
			// Sets.
			if (o.mode === 'descriptive') {
				for (let s = 1; s < S; s++) {
					const v = walkD[s].propose(effect[s], prng);
					let d =
						logNormal(v, PRIORS.effect[0], PRIORS.effect[1]) -
						logNormal(effect[s], PRIORS.effect[0], PRIORS.effect[1]);
					for (const c of bySet[s])
						d +=
							cellLogLik(c, alpha[c.person], err[c.person], v) -
							cellLogLik(c, alpha[c.person], err[c.person], effect[s]);
					if (Math.log(1 - prng.next()) < d) {
						effect[s] = v;
						walkD[s].accept();
					}
				}
			} else {
				let current = setsLogLik();
				for (let k = 0; k < 3; k++) {
					const old = theta[k];
					theta[k] = walkT[k].propose(old, prng);
					setStructural();
					const next = setsLogLik();
					const [m, sd] = thetaPriors[k];
					const d = next - current + logNormal(theta[k], m, sd) - logNormal(old, m, sd);
					if (Math.log(1 - prng.next()) < d) {
						current = next;
						walkT[k].accept();
					} else {
						theta[k] = old;
						setStructural();
					}
				}
			}
			// Population: conjugate Gibbs steps.
			{
				let sum = 0;
				for (let i = 0; i < n; i++) sum += alpha[i];
				const prec = n / sigma ** 2 + 1 / PRIORS.mu[1] ** 2;
				mu =
					(sum / sigma ** 2 + PRIORS.mu[0] / PRIORS.mu[1] ** 2) / prec +
					prng.normal() / Math.sqrt(prec);
				let ss = 0;
				for (let i = 0; i < n; i++) ss += (alpha[i] - mu) ** 2;
				sigma = Math.sqrt(
					invGammaDraw(prng, PRIORS.variance[0] + n / 2, PRIORS.variance[1] + ss / 2)
				);
			}
			{
				let sum = 0;
				for (let i = 0; i < n; i++) sum += err[i];
				const prec = n / sigmaE ** 2 + 1 / PRIORS.muError[1] ** 2;
				muE =
					(sum / sigmaE ** 2 + PRIORS.muError[0] / PRIORS.muError[1] ** 2) / prec +
					prng.normal() / Math.sqrt(prec);
				let ss = 0;
				for (let i = 0; i < n; i++) ss += (err[i] - muE) ** 2;
				sigmaE = Math.sqrt(
					invGammaDraw(prng, PRIORS.variance[0] + n / 2, PRIORS.variance[1] + ss / 2)
				);
			}
			if (warm) {
				for (const w of walkA) w.tune();
				for (const w of walkE) w.tune();
				for (const w of walkD) w.tune();
				for (const w of walkT) w.tune();
			} else if ((it - o.warmup + 1) % o.thin === 0) {
				const d = chain * o.draws + (it - o.warmup + 1) / o.thin - 1;
				out.alpha.set(alpha, d * n);
				out.errorLogit.set(err, d * n);
				out.effect.set(effect, d * S);
				out.mu[d] = mu;
				out.sigma[d] = sigma;
				out.muError[d] = muE;
				out.sigmaError[d] = sigmaE;
				out.beta[d] = Math.exp(theta[0]);
				out.gamma[d] = Math.exp(theta[1]);
				out.delta[d] = Math.exp(theta[2]);
			}
			doneIterations++;
			if (onProgress && doneIterations % 50 === 0) onProgress(doneIterations / total);
		}
	}
	onProgress?.(1);
	return out;
}

/** Split-R̂ (Gelman et al. 2013) of one scalar whose draws are stored chain after chain. */
export function rhat(x: ArrayLike<number>, chains: number): number {
	const per = Math.floor(x.length / chains / 2);
	if (per < 2) return NaN;
	const parts: number[][] = [];
	for (let c = 0; c < chains; c++) {
		const start = c * (x.length / chains);
		for (let h = 0; h < 2; h++)
			parts.push(Array.from({ length: per }, (_, j) => x[start + h * per + j]));
	}
	const means = parts.map((p) => p.reduce((a, b) => a + b, 0) / per);
	const grand = means.reduce((a, b) => a + b, 0) / means.length;
	const B = (per / (means.length - 1)) * means.reduce((a, m) => a + (m - grand) ** 2, 0);
	const W =
		parts.reduce((a, p, k) => a + p.reduce((s, v) => s + (v - means[k]) ** 2, 0) / (per - 1), 0) /
		parts.length;
	if (W === 0) return B === 0 ? 1 : Infinity;
	return Math.sqrt(((per - 1) / per) * W + B / per) / Math.sqrt(W);
}

/** Effective sample size from the chains' averaged autocorrelation (Geyer's initial positive sequence). */
export function ess(x: ArrayLike<number>, chains: number): number {
	const per = Math.floor(x.length / chains);
	const series = Array.from({ length: chains }, (_, c) =>
		Array.from({ length: per }, (_, j) => x[c * per + j])
	);
	const means = series.map((s) => s.reduce((a, b) => a + b, 0) / per);
	const vars = series.map((s, c) => s.reduce((a, v) => a + (v - means[c]) ** 2, 0) / per);
	const v = vars.reduce((a, b) => a + b, 0) / chains;
	if (!(v > 0)) return chains * per;
	const rho = (lag: number) =>
		series.reduce((a, s, c) => {
			let acc = 0;
			for (let j = 0; j + lag < per; j++) acc += (s[j] - means[c]) * (s[j + lag] - means[c]);
			return a + acc / per;
		}, 0) /
		chains /
		v;
	let sum = 0;
	for (let lag = 1; lag + 1 < per; lag += 2) {
		const pair = rho(lag) + rho(lag + 1);
		if (pair <= 0) break;
		sum += pair;
	}
	return (chains * per) / (1 + 2 * sum);
}
