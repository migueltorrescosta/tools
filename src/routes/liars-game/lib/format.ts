/** Cents as yen with two decimals: 1234 → "¥12.34". */
export function yen(cents: number): string {
	const sign = cents < 0 ? '−' : '';
	return `${sign}¥${(Math.abs(cents) / 100).toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function percent(x: number, digits = 1): string {
	return `${(x * 100).toFixed(digits)}%`;
}

/** 1 → "1st", 2 → "2nd", 11 → "11th". */
export function ordinal(k: number): string {
	const t = k % 100;
	if (t >= 11 && t <= 13) return `${k}th`;
	return `${k}${['th', 'st', 'nd', 'rd'][k % 10] ?? 'th'}`;
}
