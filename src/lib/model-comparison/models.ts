/**
 * The curve models: each a mean function on standardised data, weakly
 * informative normal priors on an unconstrained scale, starting points, and
 * the map back to the user's units. The data are standardised once, from the
 * whole dataset: t = (x − x₀)/s_x runs from 0 to 1, u = x / x_max (the power
 * law, x > 0 only) and ỹ = y / s_y. No DOM or Svelte imports.
 */

export type ModelId = 'linear' | 'quadratic' | 'exponential' | 'logistic' | 'gompertz' | 'power';
export type Noise = 'gaussian' | 'multiplicative';

export const MODEL_IDS: readonly ModelId[] = [
	'linear',
	'quadratic',
	'exponential',
	'logistic',
	'gompertz',
	'power'
];

/** How the data were standardised. */
export interface Scales {
	x0: number;
	sx: number;
	/** Largest x, the power law's unit (positive when it is available). */
	xMax: number;
	sy: number;
}

export interface ParamSpec {
	/** Symbol in the user's formula. */
	symbol: string;
	/** Prior mean and standard deviation on the free scale (before the scale factor). */
	priorMean: number;
	priorSd: number;
}

export interface CurveModel {
	id: ModelId;
	name: string;
	/** The formula in TeX, in the user's units. */
	tex: string;
	params: readonly ParamSpec[];
	/** Mean of ỹ at standardised t (and u for the power law), free parameters θ. */
	mean(theta: readonly number[], t: number, u: number): number;
	/** Free parameters → the formula's parameters, in the user's units. */
	toUser(theta: readonly number[], s: Scales): number[];
	/** The inverse of `toUser`. */
	fromUser(p: readonly number[], s: Scales): number[];
	/** Starting points from the standardised data, sorted by t. */
	starts(t: readonly number[], y: readonly number[]): number[][];
	/** True if it needs every x > 0. */
	positiveX?: boolean;
}

const logistic = (z: number) => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));

/** Least-squares line through (t, y). */
function line(t: readonly number[], y: readonly number[]): [number, number] {
	const n = t.length;
	const mt = t.reduce((a, b) => a + b, 0) / n;
	const my = y.reduce((a, b) => a + b, 0) / n;
	let stt = 0;
	let sty = 0;
	for (let i = 0; i < n; i++) {
		stt += (t[i] - mt) ** 2;
		sty += (t[i] - mt) * (y[i] - my);
	}
	const b = stt > 0 ? sty / stt : 0;
	return [my - b * mt, b];
}

/** The same through (t, ln y) for the positive y. */
function logLine(t: readonly number[], y: readonly number[]): [number, number] {
	const keep = y.map((v, i) => [t[i], v] as const).filter(([, v]) => v > 0);
	if (keep.length < 2) return [Math.log(0.5), 0];
	return line(
		keep.map(([a]) => a),
		keep.map(([, v]) => Math.log(v))
	);
}

const maxOf = (y: readonly number[]) => Math.max(1e-3, ...y);

export const MODELS: Record<ModelId, CurveModel> = {
	linear: {
		id: 'linear',
		name: 'Linear',
		tex: 'y = a + b\\,(x - x_0)',
		params: [
			{ symbol: 'a', priorMean: 0, priorSd: 2 },
			{ symbol: 'b', priorMean: 0, priorSd: 4 }
		],
		mean: (p, t) => p[0] + p[1] * t,
		toUser: (p, s) => [s.sy * p[0], (s.sy * p[1]) / s.sx],
		fromUser: (p, s) => [p[0] / s.sy, (p[1] * s.sx) / s.sy],
		starts: (t, y) => [line(t, y)]
	},
	quadratic: {
		id: 'quadratic',
		name: 'Quadratic',
		tex: 'y = a + b\\,(x - x_0) + c\\,(x - x_0)^2',
		params: [
			{ symbol: 'a', priorMean: 0, priorSd: 2 },
			{ symbol: 'b', priorMean: 0, priorSd: 4 },
			{ symbol: 'c', priorMean: 0, priorSd: 4 }
		],
		mean: (p, t) => p[0] + t * (p[1] + p[2] * t),
		toUser: (p, s) => [s.sy * p[0], (s.sy * p[1]) / s.sx, (s.sy * p[2]) / (s.sx * s.sx)],
		fromUser: (p, s) => [p[0] / s.sy, (p[1] * s.sx) / s.sy, (p[2] * s.sx * s.sx) / s.sy],
		starts: (t, y) => [[...line(t, y), 0]]
	},
	exponential: {
		id: 'exponential',
		name: 'Exponential',
		tex: 'y = A\\,e^{r (x - x_0)}',
		params: [
			{ symbol: 'A', priorMean: 0, priorSd: 3 },
			{ symbol: 'r', priorMean: 0, priorSd: 5 }
		],
		mean: (p, t) => Math.exp(p[0] + p[1] * t),
		toUser: (p, s) => [s.sy * Math.exp(p[0]), p[1] / s.sx],
		fromUser: (p, s) => [Math.log(p[0] / s.sy), p[1] * s.sx],
		starts: (t, y) => [logLine(t, y)]
	},
	logistic: {
		id: 'logistic',
		name: 'Logistic',
		tex: 'y = \\dfrac{K}{1 + e^{-r (x - c)}}',
		params: [
			{ symbol: 'K', priorMean: 0, priorSd: 2 },
			{ symbol: 'r', priorMean: 0, priorSd: 5 },
			{ symbol: 'c', priorMean: 0.5, priorSd: 1.5 }
		],
		mean: (p, t) => Math.exp(p[0]) * logistic(p[1] * (t - p[2])),
		toUser: (p, s) => [s.sy * Math.exp(p[0]), p[1] / s.sx, s.x0 + p[2] * s.sx],
		fromUser: (p, s) => [Math.log(p[0] / s.sy), p[1] * s.sx, (p[2] - s.x0) / s.sx],
		starts: (t, y) => {
			const k = Math.log(maxOf(y));
			const [, r] = logLine(t, y);
			return [
				[k + 0.1, 8, 0.5],
				[k + 1, Math.max(1, r), 1.2],
				[k, -8, 0.5]
			];
		}
	},
	gompertz: {
		id: 'gompertz',
		name: 'Gompertz',
		tex: 'y = K\\,e^{-e^{-r (x - c)}}',
		params: [
			{ symbol: 'K', priorMean: 0, priorSd: 2 },
			{ symbol: 'r', priorMean: 0, priorSd: 5 },
			{ symbol: 'c', priorMean: 0.5, priorSd: 1.5 }
		],
		mean: (p, t) => Math.exp(p[0] - Math.exp(-p[1] * (t - p[2]))),
		toUser: (p, s) => [s.sy * Math.exp(p[0]), p[1] / s.sx, s.x0 + p[2] * s.sx],
		fromUser: (p, s) => [Math.log(p[0] / s.sy), p[1] * s.sx, (p[2] - s.x0) / s.sx],
		starts: (t, y) => {
			const k = Math.log(maxOf(y));
			const [, r] = logLine(t, y);
			return [
				[k + 0.1, 6, 0.4],
				[k + 1, Math.max(1, r), 1.2],
				[k, -6, 0.5]
			];
		}
	},
	power: {
		id: 'power',
		name: 'Power law',
		tex: 'y = A\\,x^{b}',
		params: [
			{ symbol: 'A', priorMean: 0, priorSd: 2 },
			{ symbol: 'b', priorMean: 0, priorSd: 3 }
		],
		mean: (p, _t, u) => Math.exp(p[0] + p[1] * Math.log(u)),
		toUser: (p, s) => [(s.sy * Math.exp(p[0])) / s.xMax ** p[1], p[1]],
		fromUser: (p, s) => [Math.log((p[0] * s.xMax ** p[1]) / s.sy), p[1]],
		starts: () => [
			[0, 1],
			[0, 2]
		],
		positiveX: true
	}
};

/** The noise parameter: σ of ỹ (Gaussian) or of ln y (multiplicative); prior on ln σ. */
export const NOISE_PRIOR = { mean: Math.log(0.1), sd: 1.5 } as const;

/** σ in the user's units. */
export const noiseToUser = (logSigma: number, noise: Noise, s: Scales) =>
	noise === 'gaussian' ? s.sy * Math.exp(logSigma) : Math.exp(logSigma);
