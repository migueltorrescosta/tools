import { describe, expect, it } from 'vitest';
import { symmetricEigen } from '#lib/deconvolution/linalg.js';
import { cutoffs, generate, scalesOf, type GenerateSpec } from './data';
import {
	compareAt,
	DEFAULT_SETTINGS,
	fitModel,
	looPoints,
	softmax,
	stackingWeights,
	type FitSettings
} from './compare';
import { MODELS, MODEL_IDS, NOISE_PRIOR } from './models';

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

const settings = (over: Partial<FitSettings> = {}): FitSettings => ({
	...DEFAULT_SETTINGS,
	models: ['linear'],
	noise: 'gaussian',
	...over
});

describe('the linear model with σ fitted', () => {
	const data = generate({
		model: 'linear',
		params: [2, 0.5],
		n: 15,
		xMin: 0,
		xMax: 10,
		noise: 'gaussian',
		sigma: 0.6,
		seed: 4
	});
	const s = scalesOf(data);
	const fit = fitModel('linear', data, data.x.length, s, settings(), 1);

	it('matches the closed-form marginal, integrated over ln σ by quadrature', () => {
		// Standardised: ỹ = a + b t + ε, a ~ N(0, 2²), b ~ N(0, 4²); then −n ln s_y for the units.
		const t = data.x.map((x) => (x - s.x0) / s.sx);
		const y = data.y.map((v) => v / s.sy);
		const [pa, pb] = MODELS.linear.params.map((p) => p.priorSd);
		const terms: number[] = [];
		const h = 0.005;
		for (let ls = -8; ls <= 3; ls += h) {
			const sg = Math.exp(ls);
			const C = t.map((ti, i) =>
				t.map((tj, j) => (i === j ? sg * sg : 0) + pa * pa + pb * pb * ti * tj)
			);
			const prior =
				-0.5 * Math.log(2 * Math.PI * NOISE_PRIOR.sd ** 2) -
				(ls - NOISE_PRIOR.mean) ** 2 / (2 * NOISE_PRIOR.sd ** 2);
			terms.push(logNormalDensity(y, C) + prior + Math.log(h));
		}
		const top = Math.max(...terms);
		const exact =
			top + Math.log(terms.reduce((a, v) => a + Math.exp(v - top), 0)) - y.length * Math.log(s.sy);
		expect(fit.method).toBe('is');
		expect(Math.abs(fit.logZ - exact)).toBeLessThan(0.05);
		expect(Math.abs(fit.logZLaplace - exact)).toBeLessThan(0.3);
	});

	it('recovers the slope in the user units and reports AICc, BIC and R²', () => {
		const b = fit.params[1];
		expect(b.lower).toBeLessThan(0.5);
		expect(b.upper).toBeGreaterThan(0.5);
		expect(fit.k).toBe(3);
		expect(fit.bic - (-2 * fit.logLikMax + 3 * Math.log(15))).toBeCloseTo(0, 9);
		expect(fit.aicc - (-2 * fit.logLikMax + 6 + 24 / 11)).toBeCloseTo(0, 9);
		expect(fit.r2).toBeGreaterThan(0.8);
		expect(fit.params.every((p) => !p.weak)).toBe(true);
	});
});

describe('logistic data well past the inflection', () => {
	const spec: GenerateSpec = {
		model: 'logistic',
		params: [1, 1, 3],
		n: 40,
		xMin: 0,
		xMax: 10,
		noise: 'gaussian',
		sigma: 0.02,
		seed: 3
	};
	const data = generate(spec);
	const cmp = compareAt(data, data.x.length, settings({ models: [...MODEL_IDS] }));
	const at = (id: string) => cmp.fits.findIndex((f) => f.id === id);

	it('is identified as logistic by evidence and by LOO', () => {
		expect(cmp.winner).toBe(at('logistic'));
		expect(cmp.probs[at('logistic')]).toBeGreaterThan(0.9);
		expect(cmp.deltaElpd[at('logistic')]).toBe(0);
		expect(cmp.stacking[at('logistic')]).toBeGreaterThan(0.5);
	});
	it('recovers K, r and c', () => {
		const [K, r, c] = cmp.fits[at('logistic')].params;
		expect(K.lower).toBeLessThan(1);
		expect(K.upper).toBeGreaterThan(1);
		expect(r.median).toBeCloseTo(1, 0);
		expect(c.median).toBeCloseTo(3, 0);
	});
	it('the probabilities sum to 1 and bands bracket the median', () => {
		expect(cmp.probs.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
		const b = cmp.fits[at('logistic')].band;
		for (let g = 0; g < b.mid.length; g++) {
			expect(b.lo90[g]).toBeLessThanOrEqual(b.mid[g]);
			expect(b.hi90[g]).toBeGreaterThanOrEqual(b.mid[g]);
		}
	});
});

describe('logistic data before the inflection', () => {
	it('flags the carrying capacity as not pinned down', () => {
		const data = generate({
			model: 'logistic',
			params: [1, 1, 10],
			n: 25,
			xMin: 0,
			xMax: 3,
			noise: 'multiplicative',
			sigma: 0.1,
			seed: 2
		});
		const f = fitModel(
			'logistic',
			data,
			data.x.length,
			scalesOf(data),
			settings({ noise: 'multiplicative' }),
			1
		);
		expect(f.params[0].weak || f.params[2].weak).toBe(true);
	});
});

describe('PSIS-LOO when some draws leave the support', () => {
	it('gives those draws zero weight instead of a NaN ELPD', () => {
		// Two draws, one point; the second draw has ln p = −∞ everywhere.
		const ll = Float64Array.from([-1, -Infinity]);
		const lr = Float64Array.from([0, -Infinity]);
		expect(looPoints(ll, 2, 1, lr).elpd[0]).toBeCloseTo(-1, 12);
	});
	it('a quadratic with multiplicative noise, whose draws cross zero, has a finite ELPD', () => {
		const data = generate({
			model: 'exponential',
			params: [0.05, 0.6],
			n: 20,
			xMin: 0,
			xMax: 10,
			noise: 'multiplicative',
			sigma: 0.3,
			seed: 1
		});
		const f = fitModel(
			'quadratic',
			data,
			data.x.length,
			scalesOf(data),
			settings({ noise: 'multiplicative' }),
			1000
		);
		expect(Number.isFinite(f.elpd)).toBe(true);
	});
});

describe('a fit to the first m points', () => {
	it("doesn't depend on the points after them", () => {
		const data = generate({
			model: 'exponential',
			params: [1, 0.2],
			n: 20,
			xMin: 0,
			xMax: 10,
			noise: 'gaussian',
			sigma: 0.1,
			seed: 6
		});
		const later = { x: data.x, y: data.y.map((v, i) => (i < 10 ? v : 50 * v)) };
		const s = settings({ models: ['linear', 'exponential'], draws: 500 });
		expect(compareAt(later, 10, s)).toEqual(compareAt(data, 10, s));
	});
});

describe('helpers', () => {
	it('stacking puts all weight on a model that dominates every point', () => {
		const a = Float64Array.from([0, 0, 0]);
		const b = Float64Array.from([-5, -5, -5]);
		const w = stackingWeights([a, b]);
		expect(w[0]).toBeGreaterThan(0.99);
	});
	it('stacking mixes two models that each predict half the points', () => {
		const a = Float64Array.from([0, 0, -9, -9]);
		const b = Float64Array.from([-9, -9, 0, 0]);
		const w = stackingWeights([a, b]);
		expect(w[0]).toBeCloseTo(0.5, 3);
	});
	it('softmax gives equal-odds probabilities', () => {
		expect(softmax([Math.log(3), 0])).toEqual([0.75, 0.25]);
	});
	it('cut-offs run from at least 6 points to all of them', () => {
		expect(cutoffs(40)).toEqual([8, 12, 15, 19, 22, 26, 29, 33, 36, 40]);
		expect(cutoffs(6)).toEqual([6]);
	});
});
