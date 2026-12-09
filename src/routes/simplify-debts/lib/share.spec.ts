import { describe, expect, it } from 'vitest';
import { decodeRows, encodeRows, paymentsText } from './share';

describe('link fragment', () => {
	it('round-trips names with spaces, symbols and signs', () => {
		const rows = [
			{ name: 'Ana Sá', amount: '-70.5' },
			{ name: 'B&B = ok?', amount: '70.5' }
		];
		expect(decodeRows('#' + encodeRows(rows))).toEqual(rows);
	});

	it('reads nothing from an empty fragment, and a bad escape as text', () => {
		expect(decodeRows('')).toEqual([]);
		expect(decodeRows('#A=%E0%A4%A')).toHaveLength(1);
	});
});

describe('paymentsText', () => {
	it('writes one payment per line', () => {
		expect(
			paymentsText(['A', 'B'], [{ from: 0, to: 1, amount: 500 }], (c) => String(c / 100))
		).toBe('A pays B 5');
	});
});
