/**
 * The (x, y) data: reading a pasted CSV (with the Symbolic Regression parser),
 * generating a dataset from a true model with noise, the scales used to
 * standardise it, and the cut-offs of the "when can you tell" sweep.
 * No DOM or Svelte imports.
 */
import { Prng } from '#lib/prng.js';
import { parseCsv } from '#lib/symbolic-regression/csv.js';
import { parseNumber } from '#lib/symbolic-regression/dataset.js';
import { MODELS, type ModelId, type Noise, type Scales } from './models';

export interface Dataset {
	/** Sorted by x. */
	x: number[];
	y: number[];
}

/** Most points a dataset may hold (pointwise LOO keeps draws × points numbers). */
export const MAX_POINTS = 1000;

export interface ParsedData {
	data: Dataset | null;
	/** Column names, when the text has a header. */
	columns: string[];
	/** Rows skipped because x or y isn't a number. */
	skipped: number;
	problems: string[];
}

/** Sorts points by x. */
export function sortByX(x: readonly number[], y: readonly number[]): Dataset {
	const order = x.map((_, i) => i).sort((a, b) => x[a] - x[b]);
	return { x: order.map((i) => x[i]), y: order.map((i) => y[i]) };
}

/**
 * Two columns of numbers from pasted text: a header row is optional, and
 * `xCol`, `yCol` pick the columns when there are more than two.
 */
export function parseData(text: string, xCol = 0, yCol = 1): ParsedData {
	const empty = { data: null, columns: [], skipped: 0 };
	if (!text.trim()) return { ...empty, problems: ['Paste or upload some data.'] };
	const parsed = parseCsv(text);
	const headerIsData = parsed.header.every((h) => Number.isFinite(parseNumber(h)));
	const rows = headerIsData ? [parsed.header, ...parsed.rows] : parsed.rows;
	const width = parsed.header.length;
	const columns = headerIsData
		? parsed.header.map((_, i) => `Column ${i + 1}`)
		: parsed.header.map((h, i) => h.trim() || `Column ${i + 1}`);
	if (width < 2) return { ...empty, columns, problems: ['Give two columns: x and y.'] };
	if (xCol === yCol)
		return { ...empty, columns, problems: ['Pick different columns for x and y.'] };
	const x: number[] = [];
	const y: number[] = [];
	let skipped = 0;
	for (const r of rows) {
		const a = parseNumber(r[xCol] ?? '');
		const b = parseNumber(r[yCol] ?? '');
		if (Number.isFinite(a) && Number.isFinite(b)) {
			x.push(a);
			y.push(b);
		} else skipped++;
	}
	const problems: string[] = [];
	if (x.length < 6) problems.push('Give at least 6 rows with numbers in both columns.');
	if (x.length > MAX_POINTS) problems.push(`Use at most ${MAX_POINTS.toLocaleString('en')} rows.`);
	if (x.length >= 2 && Math.min(...x) === Math.max(...x))
		problems.push('Give x more than one value.');
	return {
		data: problems.length ? null : sortByX(x, y),
		columns,
		skipped,
		problems
	};
}

/** Standardising scales from the whole dataset. */
export function scalesOf(d: Dataset): Scales {
	const x0 = d.x[0];
	const xMax = d.x[d.x.length - 1];
	const sx = xMax > x0 ? xMax - x0 : 1;
	const top = Math.max(...d.y.map(Math.abs));
	return { x0, sx, xMax, sy: top > 0 ? top : 1 };
}

export interface GenerateSpec {
	model: ModelId;
	/** The model's parameters, in the formula's units (x₀ is `xMin`). */
	params: number[];
	n: number;
	xMin: number;
	xMax: number;
	noise: Noise;
	/** Noise level: σ of y (Gaussian) or of ln y (multiplicative). */
	sigma: number;
	seed: number;
}

/** The true curve of a generated dataset at `x`. */
export function trueMean(spec: GenerateSpec, x: number): number {
	const m = MODELS[spec.model];
	const s: Scales = {
		x0: spec.xMin,
		sx: spec.xMax - spec.xMin || 1,
		xMax: spec.xMax,
		sy: 1
	};
	const theta = m.fromUser(spec.params, s);
	return m.mean(theta, (x - s.x0) / s.sx, x / s.xMax);
}

/** n equally spaced x from xMin to xMax, y from the true model plus seeded noise. */
export function generate(spec: GenerateSpec): Dataset {
	const prng = new Prng(spec.seed);
	const x: number[] = [];
	const y: number[] = [];
	for (let i = 0; i < spec.n; i++) {
		const xi = spec.n === 1 ? spec.xMin : spec.xMin + ((spec.xMax - spec.xMin) * i) / (spec.n - 1);
		const mu = trueMean(spec, xi);
		const e = prng.normal();
		x.push(xi);
		y.push(spec.noise === 'gaussian' ? mu + spec.sigma * e : mu * Math.exp(spec.sigma * e));
	}
	return { x, y };
}

/** What stops `spec` from generating data, one line each. */
export function generateProblems(spec: GenerateSpec): string[] {
	const out: string[] = [];
	if (!(Number.isInteger(spec.n) && spec.n >= 6 && spec.n <= MAX_POINTS))
		out.push(`Use 6 to ${MAX_POINTS.toLocaleString('en')} points.`);
	if (!(Number.isFinite(spec.xMin) && spec.xMax > spec.xMin))
		out.push('Make "x to" larger than "x from".');
	if (!(spec.sigma >= 0)) out.push('Use a noise level of 0 or more.');
	if (!spec.params.every(Number.isFinite)) out.push('Give every parameter a number.');
	if (!Number.isInteger(spec.seed)) out.push('Use a whole number seed.');
	if (spec.model === 'power' && !(spec.xMin > 0)) out.push('A power law needs x above 0.');
	const m = MODELS[spec.model];
	if (['exponential', 'logistic', 'gompertz', 'power'].includes(m.id) && !(spec.params[0] > 0))
		out.push(`Use ${m.params[0].symbol} above 0.`);
	return out;
}

/**
 * How many leading points each fit of the sweep uses: from `min` (at least 6)
 * to all `n`, at most `count` steps, evenly spaced.
 */
export function cutoffs(n: number, count = 10): number[] {
	const min = Math.min(n, Math.max(6, Math.ceil(n / 5)));
	const steps = Math.min(count, n - min + 1);
	const out = new Set<number>();
	for (let j = 0; j < steps; j++)
		out.add(steps === 1 ? n : Math.round(min + ((n - min) * j) / (steps - 1)));
	return [...out];
}
