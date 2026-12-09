/** Number formats for the Model Comparison page. */

/**
 * Up to `digits` significant digits, with thousands separators from 10,000 (so years stay
 * 1950); exponents for very large or small.
 */
export function num(v: number, digits = 3): string {
	if (!Number.isFinite(v)) return '–';
	if (v === 0) return '0';
	const a = Math.abs(v);
	if (a >= 1e7 || a < 1e-3) return v.toExponential(digits - 1).replace('e+', 'e');
	return Number(v.toPrecision(Math.max(digits, Math.ceil(Math.log10(a + 1))))).toLocaleString(
		'en',
		{
			maximumFractionDigits: 6,
			useGrouping: a >= 1e4
		}
	);
}

/** A fixed number of decimals, with a true minus sign. */
export function fixed(v: number, decimals = 1): string {
	if (!Number.isFinite(v)) return '–';
	return v.toFixed(decimals).replace('-', '−');
}

/** A probability or weight: "< 0.001" for tiny ones. */
export function prob(p: number): string {
	if (!Number.isFinite(p)) return '–';
	if (p > 0 && p < 0.001) return '< 0.001';
	if (p < 1 && p > 0.999) return '> 0.999';
	return p.toFixed(3);
}

/** "12 times", "3.4 times", "more than a million times". */
export function times(ratio: number): string {
	if (!Number.isFinite(ratio) || ratio > 1e6) return 'more than a million times';
	if (ratio >= 10) return `${Math.round(ratio).toLocaleString('en')} times`;
	return `${ratio.toFixed(1)} times`;
}
