/** Number formats for the Test Results page. */
import { countsMislead, npv, ppv, type Counts, type TestSpec } from './bayes';

/** A whole number with thousands separators: 1,000. */
export const whole = (n: number): string => Math.round(n).toLocaleString('en-GB');

/**
 * A probability as a percentage with enough digits to tell it from 0 % and 100 %:
 * 4.4 %, 0.059 %, 99.97 %.
 */
export function percent(x: number): string {
	if (!Number.isFinite(x)) return '–';
	const v = x * 100;
	if (v === 0 || v === 100) return `${v}%`;
	// Digits after the point: enough for 2 significant figures of x or of 1 − x
	const small = Math.min(v, 100 - v);
	const digits = small >= 10 ? 0 : Math.min(6, Math.max(1, 1 - Math.floor(Math.log10(small))));
	const s = Number(v.toFixed(digits)).toString();
	// Never round to 0 % or 100 %
	if (Number(s) === 0) return '<0.000001%';
	if (Number(s) === 100) return '>99.999999%';
	return `${s}%`;
}

/** "1 in N" for a probability up to 1/2, N rounded to 2 significant figures above 100. */
export function oneIn(x: number): string {
	if (!(x > 0)) return 'none';
	const n = 1 / x;
	const r = n < 10 ? Math.round(n * 10) / 10 : n < 100 ? Math.round(n) : Number(n.toPrecision(2));
	return `1 in ${r.toLocaleString('en-GB')}`;
}

/** A likelihood ratio or odds, 3 significant figures. */
export function ratio(x: number): string {
	if (x === Infinity) return '∞';
	if (!Number.isFinite(x)) return '–';
	if (x === 0) return '0';
	return x >= 1000 ? whole(x) : String(Number(x.toPrecision(3)));
}

/** "person" or "people". */
export const people = (n: number): string => `${whole(n)} ${n === 1 ? 'person' : 'people'}`;

/**
 * The line that gives the exact chance when the rounded counts mislead about it: the
 * positive result's when both do, null when neither does.
 */
export function roundingNote(t: TestSpec, c: Counts): string | null {
	const lead = 'Counts are rounded to whole people: ';
	const p = ppv(t);
	if (countsMislead(p, c.tp, c.tp + c.fp))
		return `${lead}if you test positive, the exact chance you have it is ${percent(p)}.`;
	const q = npv(t);
	if (countsMislead(q, c.tn, c.tn + c.fn))
		return `${lead}if you test negative, the exact chance you don't have it is ${percent(q)}.`;
	return null;
}
