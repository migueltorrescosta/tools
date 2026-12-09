import type { Payment, Row } from '#lib/simplify-debts.js';

/** Rows as a link fragment: `Ana=-70&Ben=20`. The fragment never reaches the server. */
export function encodeRows(rows: readonly Row[]): string {
	return new URLSearchParams(rows.map((r) => [r.name.trim(), r.amount.trim()])).toString();
}

/** Rows from a link fragment written by encodeRows; [] when there are none. */
export function decodeRows(hash: string): Row[] {
	return [...new URLSearchParams(hash.replace(/^#/, ''))].map(([name, amount]) => ({
		name,
		amount
	}));
}

/** The payments as plain text, one per line, for a chat. */
export function paymentsText(
	names: readonly string[],
	payments: readonly Payment[],
	format: (n: number) => string
): string {
	return payments.map((p) => `${names[p.from]} pays ${names[p.to]} ${format(p.amount)}`).join('\n');
}
