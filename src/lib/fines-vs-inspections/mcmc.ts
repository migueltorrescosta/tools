/**
 * Hierarchical fit of honest errors and lying, by Metropolis-within-Gibbs. Each person i has a
 * baseline lying log-odds α_i and an error log-odds e_i; each set s shifts lying by d_s (the
 * baseline's d is 0). Descriptive: d_s is free. Structural: d_s = −β w(q_s; γ, δ)(R_s + F_s).
 * The likelihood needs only four counts per person and game (`Cell` in data.ts).
 * No DOM or Svelte imports; runs in a worker.
 */
import { Prng } from '#lib/prng.js';
import { logGammaDraw } from '#lib/variates.js';
import { pPaid, setEffect, sigmoid, weight } from './model';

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
	const pd = clamp(1 - pPaid(true, eps, kappa));
	const pb = clamp(pPaid(false, eps, kappa));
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

/** Conjugate draw of a normal population's mean, then its spread, given its members. */
function gibbsNormal(
	xs: Float64Array,
	sigma: number,
	prior: readonly [number, number],
	prng: Prng
): [number, number] {
	const n = xs.length;
	let sum = 0;
	for (const x of xs) sum += x;
	const prec = n / sigma ** 2 + 1 / prior[1] ** 2;
	const mu = (sum / sigma ** 2 + prior[0] / prior[1] ** 2) / prec + prng.normal() / Math.sqrt(prec);
	let ss = 0;
	for (const x of xs) ss += (x - mu) ** 2;
	const [shape, scale] = PRIORS.variance;
	const variance = (scale + ss / 2) / Math.exp(logGammaDraw(prng, shape + n / 2));
	return [mu, Math.sqrt(variance)];
}

export const structuralEffect = (
	set: { q: number; F: number; R: number },
	beta: number,
	gamma: number,
	delta: number
): number => setEffect(weight(set.q, gamma, delta), set.R, set.F, beta);

const accepts = (prng: Prng, logRatio: number) => Math.log(1 - prng.next()) < logRatio;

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
		let [mu, sigma, muE, sigmaE] = [prng.normal() * 0.5, 1, -2.5, 0.5];
		const theta = [PRIORS.logBeta[0], 0, 0].map((m) => m + 0.1 * prng.normal());
		const thetaPriors = [PRIORS.logBeta, PRIORS.logGamma, PRIORS.logDelta];
		const setStructural = () => {
			const [b, g, d] = theta.map(Math.exp);
			for (let s = 1; s < S; s++) effect[s] = structuralEffect(input.sets[s], b, g, d);
		};
		if (o.mode === 'structural') setStructural();
		const walkA = Array.from({ length: n }, () => new Walker(0.5));
		const walkE = Array.from({ length: n }, () => new Walker(0.5));
		const walkD = Array.from({ length: S }, () => new Walker(0.3));
		const walkT = [0, 1, 2].map(() => new Walker(0.1));
		const walkers = [...walkA, ...walkE, ...walkD, ...walkT];
		/** Log-likelihood of some cells, with person i's α and e replaced, or set s's d. */
		const logLik = (cells: FitCell[], a?: number, e?: number, d?: number) => {
			let ll = 0;
			for (const c of cells)
				ll += cellLogLik(c, a ?? alpha[c.person], e ?? err[c.person], d ?? effect[c.set]);
			return ll;
		};
		const enforced = bySet.slice(1).flat();

		const iterations = o.warmup + o.draws * o.thin;
		for (let it = 0; it < iterations; it++) {
			// People: α_i, then e_i.
			for (let i = 0; i < n; i++) {
				const cells = byPerson[i];
				const a = walkA[i].propose(alpha[i], prng);
				const dA = logNormal(a, mu, sigma) - logNormal(alpha[i], mu, sigma);
				if (accepts(prng, dA + logLik(cells, a) - logLik(cells))) {
					alpha[i] = a;
					walkA[i].accept();
				}
				const e = walkE[i].propose(err[i], prng);
				const dE = logNormal(e, muE, sigmaE) - logNormal(err[i], muE, sigmaE);
				if (accepts(prng, dE + logLik(cells, undefined, e) - logLik(cells))) {
					err[i] = e;
					walkE[i].accept();
				}
			}
			// Sets: each d_s on its own, or the structural β, γ, δ one at a time.
			if (o.mode === 'descriptive') {
				const [m, sd] = PRIORS.effect;
				for (let s = 1; s < S; s++) {
					const v = walkD[s].propose(effect[s], prng);
					const dP = logNormal(v, m, sd) - logNormal(effect[s], m, sd);
					if (accepts(prng, dP + logLik(bySet[s], undefined, undefined, v) - logLik(bySet[s]))) {
						effect[s] = v;
						walkD[s].accept();
					}
				}
			} else {
				let current = logLik(enforced);
				for (let k = 0; k < 3; k++) {
					const old = theta[k];
					theta[k] = walkT[k].propose(old, prng);
					setStructural();
					const next = logLik(enforced);
					const [m, sd] = thetaPriors[k];
					if (accepts(prng, next - current + logNormal(theta[k], m, sd) - logNormal(old, m, sd))) {
						current = next;
						walkT[k].accept();
					} else {
						theta[k] = old;
						setStructural();
					}
				}
			}
			[mu, sigma] = gibbsNormal(alpha, sigma, PRIORS.mu, prng);
			[muE, sigmaE] = gibbsNormal(err, sigmaE, PRIORS.muError, prng);
			if (it < o.warmup) for (const w of walkers) w.tune();
			else if ((it - o.warmup + 1) % o.thin === 0) {
				const d = chain * o.draws + (it - o.warmup + 1) / o.thin - 1;
				out.alpha.set(alpha, d * n);
				out.errorLogit.set(err, d * n);
				out.effect.set(effect, d * S);
				out.mu[d] = mu;
				out.sigma[d] = sigma;
				out.muError[d] = muE;
				out.sigmaError[d] = sigmaE;
				[out.beta[d], out.gamma[d], out.delta[d]] = theta.map(Math.exp);
			}
			doneIterations++;
			if (onProgress && doneIterations % 50 === 0) onProgress(doneIterations / total);
		}
	}
	onProgress?.(1);
	return out;
}

/** The draws of one scalar, stored chain after chain, as one array per chain. */
export function byChain(x: ArrayLike<number>, chains: number): number[][] {
	const per = Math.floor(x.length / chains);
	return Array.from({ length: chains }, (_, c) =>
		Array.from({ length: per }, (_, j) => x[c * per + j])
	);
}
