/**
 * What a test result means: positive and negative predictive values, likelihood ratios and
 * the four outcome counts for a population. Probabilities are fractions in [0, 1].
 */

export interface TestSpec {
	/** Prevalence, or pre-test probability: the share of people tested who have the condition. */
	prevalence: number;
	/** Sensitivity: the share of people with the condition who test positive. */
	sensitivity: number;
	/** Specificity: the share of people without the condition who test negative. */
	specificity: number;
}

/** Shares of everyone tested in each outcome; they add up to 1. */
export interface Shares {
	/** Has the condition, tests positive. */
	tp: number;
	/** No condition, tests positive (false alarm). */
	fp: number;
	/** Has the condition, tests negative (missed). */
	fn: number;
	/** No condition, tests negative. */
	tn: number;
}

export function shares({ prevalence: p, sensitivity: se, specificity: sp }: TestSpec): Shares {
	return { tp: p * se, fn: p * (1 - se), fp: (1 - p) * (1 - sp), tn: (1 - p) * sp };
}

/** P(condition | positive); NaN when nobody tests positive. */
export function ppv(t: TestSpec): number {
	const s = shares(t);
	const pos = s.tp + s.fp;
	return pos > 0 ? s.tp / pos : NaN;
}

/** P(no condition | negative); NaN when nobody tests negative. */
export function npv(t: TestSpec): number {
	const s = shares(t);
	const neg = s.tn + s.fn;
	return neg > 0 ? s.tn / neg : NaN;
}

/** Positive likelihood ratio, sens / (1 − spec); Infinity when specificity is 1. */
export function lrPositive({ sensitivity: se, specificity: sp }: TestSpec): number {
	return sp === 1 ? (se > 0 ? Infinity : NaN) : se / (1 - sp);
}

/** Negative likelihood ratio, (1 − sens) / spec; NaN when specificity is 0. */
export function lrNegative({ sensitivity: se, specificity: sp }: TestSpec): number {
	return sp > 0 ? (1 - se) / sp : NaN;
}

/** Odds p / (1 − p). */
export const odds = (p: number): number => (p === 1 ? Infinity : p / (1 - p));

/** Whole-number counts of each outcome among `n` people. */
export interface Counts extends Shares {
	n: number;
}

/**
 * The expected counts among `n` people, rounded to whole people so that they still add up
 * to `n` (largest remainder).
 */
export function counts(t: TestSpec, n: number): Counts {
	const s = shares(t);
	const keys = ['tp', 'fn', 'fp', 'tn'] as const;
	const exact = keys.map((k) => s[k] * n);
	const floors = exact.map(Math.floor);
	let left = n - floors.reduce((a, b) => a + b, 0);
	const order = keys
		.map((_, i) => i)
		.sort((a, b) => exact[b] - floors[b] - (exact[a] - floors[a]) || a - b);
	for (const i of order) {
		if (left <= 0) break;
		floors[i]++;
		left--;
	}
	return { n, tp: floors[0], fn: floors[1], fp: floors[2], tn: floors[3] };
}

/** Populations the page can show, smallest first. */
export const POPULATIONS = [1_000, 10_000, 100_000, 1_000_000] as const;

/**
 * The smallest population in which 5 or more people are expected to have the condition and,
 * unless the test never finds it, 5 or more to test positive rightly; at most 1 million.
 */
export function autoPopulation({ prevalence: p, sensitivity: se }: TestSpec): number {
	return (
		POPULATIONS.find((n) => n * p >= 5 && (se === 0 || n * p * se >= 5)) ??
		POPULATIONS[POPULATIONS.length - 1]
	);
}

/**
 * Whether a share shown as rounded counts (`part` of `whole`) misleads about the exact
 * value: none or all where the exact value is neither, or off by more than 2 percentage
 * points and by more than 20 % of the exact value.
 */
export function countsMislead(exact: number, part: number, whole: number): boolean {
	if (!(whole > 0) || !Number.isFinite(exact)) return false;
	if ((part === 0 && exact > 0) || (part === whole && exact < 1)) return true;
	return Math.abs(part / whole - exact) > Math.max(0.02, 0.2 * exact);
}

/**
 * The specificity at which PPV equals `target`, for a prevalence and sensitivity:
 * 1 − spec = p·se·(1 − t) / (t·(1 − p)). Below 0 means no specificity reaches it.
 */
export function specificityFor(target: number, prevalence: number, sensitivity: number): number {
	return 1 - (prevalence * sensitivity * (1 - target)) / (target * (1 - prevalence));
}

/** "Nines" of a specificity: −log10(1 − spec), so 99 % is 2 and 99.9 % is 3. */
export const nines = (spec: number): number => -Math.log10(1 - spec);
/** The specificity with `k` nines. */
export const fromNines = (k: number): number => 1 - 10 ** -k;
