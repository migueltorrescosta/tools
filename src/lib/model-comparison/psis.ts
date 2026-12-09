/**
 * Pareto smoothed importance sampling (Vehtari, Simpson, Gelman, Yao & Gabry
 * 2024): replace the largest importance ratios by quantiles of a generalized
 * Pareto distribution fitted to them, and report its shape k̂ as the check
 * (k̂ ≤ 0.7: the estimate is reliable). The fit is Zhang & Stephens' (2009)
 * profile-likelihood estimator with the weak prior towards 0.5 that the `loo`
 * R package adds. No DOM or Svelte imports.
 */

/** Above this k̂ the importance-sampling estimate can't be trusted. */
export const K_LIMIT = 0.7;

/** ln Σ exp(v), safe for large and −Infinity entries. */
export function logSumExp(v: ArrayLike<number>): number {
	let m = -Infinity;
	for (let i = 0; i < v.length; i++) if (v[i] > m) m = v[i];
	if (!Number.isFinite(m)) return m;
	let s = 0;
	for (let i = 0; i < v.length; i++) s += Math.exp(v[i] - m);
	return m + Math.log(s);
}

/**
 * Fit a generalized Pareto distribution to positive exceedances `x` (sorted
 * ascending). Returns the shape k (heavy tail when positive) and the scale.
 */
export function gpdFit(x: readonly number[]): { k: number; sigma: number } {
	const n = x.length;
	const prior = 3;
	const m = 30 + Math.floor(Math.sqrt(n));
	const xstar = x[Math.max(0, Math.floor(n / 4 + 0.5) - 1)];
	const theta = new Array<number>(m);
	const ll = new Array<number>(m);
	for (let j = 0; j < m; j++) {
		theta[j] = 1 / x[n - 1] + (1 - Math.sqrt(m / (j + 0.5))) / prior / xstar;
		// Profile log-likelihood of θ: n (ln(a / k) − k − 1) with a = −θ, k = mean ln(1 + a x).
		const a = -theta[j];
		let k = 0;
		for (const v of x) k += Math.log1p(a * v);
		k /= n;
		ll[j] = n * (Math.log(a / k) - k - 1);
	}
	const lse = logSumExp(ll.map((v) => (Number.isNaN(v) ? -Infinity : v)));
	let thetaHat = 0;
	for (let j = 0; j < m; j++) {
		const w = Number.isNaN(ll[j]) ? 0 : Math.exp(ll[j] - lse);
		thetaHat += theta[j] * w;
	}
	let k = 0;
	for (const v of x) k += Math.log1p(-thetaHat * v);
	k /= n;
	const sigma = -k / thetaHat;
	// Weakly informative prior: shrink towards 0.5 as if from 10 more points.
	k = (k * n) / (n + 10) + (10 * 0.5) / (n + 10);
	return { k: Number.isNaN(k) ? Infinity : k, sigma };
}

/** Quantile `p` of a generalized Pareto distribution with location 0. */
function gpdQuantile(p: number, k: number, sigma: number): number {
	if (Math.abs(k) < 1e-12) return -sigma * Math.log1p(-p);
	return (sigma * Math.expm1(-k * Math.log1p(-p))) / k;
}

export interface Smoothed {
	/** Smoothed log ratios, shifted so that the largest raw ratio is 0. */
	logWeights: Float64Array;
	/** Pareto shape of the tail; Infinity when the tail is too short or flat to fit. */
	k: number;
}

/** Pareto-smooth log importance ratios (draws assumed independent). */
export function psis(logRatios: ArrayLike<number>): Smoothed {
	const s = logRatios.length;
	let max = -Infinity;
	for (let i = 0; i < s; i++) if (logRatios[i] > max) max = logRatios[i];
	const lw = new Float64Array(s);
	for (let i = 0; i < s; i++) lw[i] = logRatios[i] - max;
	const tail = Math.ceil(Math.min(0.2 * s, 3 * Math.sqrt(s)));
	if (tail < 5 || !Number.isFinite(max)) return { logWeights: lw, k: Infinity };
	// The tail's indices, ascending: a native sort finds the cut-off, then only the tail is ordered.
	const cutoff = Float64Array.from(lw).sort()[s - tail - 1];
	let ids: number[] = [];
	for (let i = 0; i < s; i++) if (lw[i] > cutoff) ids.push(i);
	if (ids.length !== tail)
		ids = Array.from({ length: s }, (_, i) => i)
			.sort((a, b) => lw[a] - lw[b])
			.slice(s - tail);
	else ids.sort((a, b) => lw[a] - lw[b]);
	const lo = lw[ids[0]];
	const hi = lw[ids[tail - 1]];
	if (!(hi - lo > 1e-300) || !Number.isFinite(cutoff)) return { logWeights: lw, k: Infinity };
	const expCut = Math.exp(cutoff);
	const fit = gpdFit(ids.map((i) => Math.exp(lw[i]) - expCut));
	if (Number.isFinite(fit.k)) {
		for (let j = 0; j < tail; j++) {
			const q = Math.log(gpdQuantile((j + 0.5) / tail, fit.k, fit.sigma) + expCut);
			lw[ids[j]] = Math.min(q, 0);
		}
	}
	return { logWeights: lw, k: fit.k };
}
