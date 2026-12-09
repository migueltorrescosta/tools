import type { Payment } from '#lib/simplify-debts.js';

export interface Row {
	name: string;
	amount: string;
}

/** Rows as a link fragment: `Ana=-70&Ben=20`. The fragment never reaches the server. */
export function encodeRows(rows: readonly Row[]): string {
	return rows
		.map((r) => `${encodeURIComponent(r.name.trim())}=${encodeURIComponent(r.amount.trim())}`)
		.join('&');
}

/** Rows from a link fragment written by encodeRows; [] when there are none. */
export function decodeRows(hash: string): Row[] {
	const h = hash.replace(/^#/, '');
	if (!h) return [];
	try {
		return h.split('&').map((part) => {
			const [name, amount = ''] = part.split('=');
			return { name: decodeURIComponent(name), amount: decodeURIComponent(amount) };
		});
	} catch {
		return [];
	}
}

/** The payments as plain text, one per line, for a chat. */
export function paymentsText(
	names: readonly string[],
	payments: readonly Payment[],
	format: (n: number) => string
): string {
	return payments.map((p) => `${names[p.from]} pays ${names[p.to]} ${format(p.amount)}`).join('\n');
}
