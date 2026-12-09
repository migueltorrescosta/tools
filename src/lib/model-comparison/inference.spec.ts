import { describe, expect, it } from 'vitest';
import { symmetricEigen } from '#lib/deconvolution/linalg.js';
import { Prng } from '#lib/prng.js';
import {
	bridgeSampling,
	findMode,
	importanceSample,
	laplace,
	mcmcSample,
	Proposal
} from './inference';

/** ln N(y; 0, C) for a small covariance matrix. */
function logNormalDensity(y: number[], C: number[][]): number {
	const { values, vectors } = symmetricEigen(C);
	let q = 0;
	values.forEach((v, k) => {
		const p = vectors[k].reduce((s, e, i) => s + e * y[i], 0);
		q += (p * p) / v;
	});
	const logDet = values.reduce((s, v) => s + Math.log(v), 0);
	return -0.5 * y.length * Math.log(2 * Math.PI) - 0.5 * logDet - 0.5 * q;
}

/** y = a + b x + ε, ε ~ N(0, σ²) with σ known, a, b ~ N(0, τ²): the marginal is N(0, σ²I + τ² X Xᵀ). */
function linearGaussian() {
	const prng = new Prng(11);
	const sigma = 0.3;
	const tau = 2;
	const x = Array.from({ length: 12 }, (_, i) => i / 11);
	const y = x.map((v) => 0.4 + 1.3 * v + sigma * prng.normal());
	const logPost = (th: readonly number[]) => {
		let lp = 0;
		for (const t of th) lp += -0.5 * Math.log(2 * Math.PI * tau * tau) - (t * t) / (2 * tau * tau);
		for (let i = 0; i < x.length; i++) {
			const r = y[i] - th[0] - th[1] * x[i];
			lp += -0.5 * Math.log(2 * Math.PI * sigma * sigma) - (r * r) / (2 * sigma * sigma);
		}
		return lp;
	};
	const C = x.map((xi, i) =>
		x.map((xj, j) => (i === j ? sigma * sigma : 0) + tau * tau * (1 + xi * xj))
	);
	return { logPost, exact: logNormalDensity(y, C) };
}

describe('evidence of a linear-Gaussian model (closed form)', () => {
	const { logPost, exact } = linearGaussian();
	const mode = findMode(logPost, [[0, 0]], 1).theta;
	const lap = laplace(logPost, mode);

	it('finds the least-squares mode', () => {
		expect(lap.cov).not.toBeNull();
	});
	it('Laplace is exact for a Gaussian posterior', () => {
		expect(lap.logZ).toBeCloseTo(exact, 3);
	});
	it('importance sampling agrees, with a small k̂', () => {
		const s = importanceSample(logPost, mode, lap.cov!, 4000, 2);
		expect(s.k).toBeLessThan(0.5);
		expect(Math.abs(s.logZ - exact)).toBeLessThan(0.02);
	});
	it('adaptive Metropolis plus bridge sampling agrees', () => {
		const s = mcmcSample(logPost, mode, lap.cov, { chains: 4, warmup: 1000, draws: 1500 }, 3);
		expect(s.rhat).toBeLessThan(1.05);
		expect(Math.abs(s.logZ - exact)).toBeLessThan(0.05);
	});
	it('bridge sampling from exact posterior draws agrees', () => {
		const q = new Proposal(mode, lap.cov!, Infinity);
		const prng = new Prng(9);
		const draws = Array.from({ length: 4000 }, () => q.draw(prng));
		expect(Math.abs(bridgeSampling(logPost, draws, 4) - exact)).toBeLessThan(0.02);
	});
});

describe('Proposal', () => {
	it('a 1D standard t density integrates to 1', () => {
		const q = new Proposal([0], [[1]], 5);
		let s = 0;
		for (let x = -200; x <= 200; x += 0.01) s += Math.exp(q.logDensity([x])) * 0.01;
		expect(s).toBeCloseTo(1, 3);
	});
});
