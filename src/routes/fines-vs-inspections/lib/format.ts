/** Number formats shared by the page and its charts. */
import type { Summary } from '#lib/fines-vs-inspections/posterior.js';

export const pct = (v: number, digits = 0): string =>
	Number.isFinite(v) ? `${(v * 100).toFixed(digits)}%` : '–';

export const num = (v: number, digits = 2): string =>
	Number.isFinite(v) ? String(Number(v.toFixed(digits))) : '–';

/** "41% (35–47%)": a mean with its 90% interval. */
export const pctRange = (s: Summary): string => `${pct(s.mean)} (${pct(s.lo)}–${pct(s.hi)})`;

export const numRange = (s: Summary, digits = 2): string =>
	`${num(s.mean, digits)} (${num(s.lo, digits)} to ${num(s.hi, digits)})`;
