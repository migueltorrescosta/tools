import { describe, expect, it } from 'vitest';
import { Prng } from './prng';
import {
	parseAmount,
	parseList,
	settle,
	total,
	zeroSumGroups,
	type Payment
} from './simplify-debts';

/** Fewest payments by brute force over set partitions (tiny n only). */
function bruteFewest(b: number[]): number {
	const nz = b.filter((x) => x !== 0);
	const n = nz.length;
	let best = 0;
	const go = (i: number, sums: number[]) => {
		if (i === n) {
			if (sums.every((s) => s === 0)) best = Math.max(best, sums.length);
			return;
		}
		sums.forEach((_, k) => {
			sums[k] += nz[i];
			go(i + 1, sums);
			sums[k] -= nz[i];
		});
		go(i + 1, [...sums, nz[i]]);
	};
	go(0, []);
	return n - best;
}

/** Every payment positive, from someone who owes to someone owed, and everyone ends at 0. */
function checkSettles(b: number[], payments: Payment[]) {
	const left = [...b];
	for (const p of payments) {
		expect(p.amount).toBeGreaterThan(0);
		expect(b[p.from]).toBeLessThan(0);
		expect(b[p.to]).toBeGreaterThan(0);
		left[p.from] += p.amount;
		left[p.to] -= p.amount;
	}
	expect(left.every((x) => x === 0)).toBe(true);
}

/** No two payments cross when payers and receivers are drawn in order of first appearance. */
function checkNoCrossings(payments: Payment[]) {
	const rank = (key: 'from' | 'to') => {
		const seen = new Map<number, number>();
		for (const p of payments) if (!seen.has(p[key])) seen.set(p[key], seen.size);
		return seen;
	};
	const L = rank('from');
	const R = rank('to');
	for (const a of payments)
		for (const z of payments) {
			const crosses = L.get(a.from)! < L.get(z.from)! && R.get(a.to)! > R.get(z.to)!;
			expect(crosses).toBe(false);
		}
}

function random(p: Prng, n: number, step: number): number[] {
	const b = Array.from({ length: n - 1 }, () => Math.round((p.next() - 0.5) * 8) * step);
	b.push(-total(b));
	return b;
}

describe('settle', () => {
	it('finds the fewest payments, matching brute force on random small groups', () => {
		const p = new Prng(7);
		for (let t = 0; t < 300; t++) {
			const b = random(p, 2 + p.int(7), 500);
			const s = settle(b);
			checkSettles(b, s.payments);
			checkNoCrossings(s.payments);
			expect(s.exact).toBe(true);
			expect(s.payments.length).toBe(bruteFewest(b));
		}
	});

	it('needs one payment fewer than largest-to-largest on a known case', () => {
		// Largest-to-largest needs 5; {B, C, E} and {A, D, F} settle in 2 + 2.
		const b = [-7000, -2000, -2000, 3000, 4000, 4000];
		expect(settle(b).payments).toHaveLength(4);
	});

	it('falls back above the exact limit, still settles without crossings', () => {
		// Distinct cent amounts, so few pairs cancel and over EXACT_LIMIT people remain.
		const b = Array.from({ length: 59 }, (_, i) => (i % 2 ? -1 : 1) * (1000 + i * 37));
		b.push(-total(b));
		const s = settle(b);
		checkSettles(b, s.payments);
		checkNoCrossings(s.payments);
		expect(s.exact).toBe(false);
		expect(s.payments.length).toBeLessThan(b.filter((x) => x !== 0).length);
	});

	it('needs no payments when everyone is at 0', () => {
		expect(settle([0, 0, 0]).payments).toEqual([]);
	});

	it('finds every zero-sum group', () => {
		expect(zeroSumGroups([1, -1, 2, -2, 3, -3]).length).toBe(3);
	});
});

describe('parseAmount', () => {
	it.each([
		['12', 1200],
		['-3.5', -350],
		['−7', -700],
		['1,234.50', 123450],
		['12,5', 1250],
		['+0.01', 1],
		['.5', 50]
	])('reads %s', (t, v) => expect(parseAmount(t)).toBe(v));

	it.each(['', 'abc', '1.234', '1..2', '-'])('rejects %j', (t) => expect(parseAmount(t)).toBeNaN());
});

describe('parseList', () => {
	it('reads names and amounts with any separator', () => {
		expect(parseList('Ana, 70\nBen\t-20\n\nCaro Silva; −50')).toEqual([
			{ name: 'Ana', amount: '70' },
			{ name: 'Ben', amount: '-20' },
			{ name: 'Caro Silva', amount: '−50' }
		]);
	});

	it('keeps digits and grouped thousands apart from the name', () => {
		expect(parseList('Ana 1 000\nBen, 1,000.50\nFlat 3, -5')).toEqual([
			{ name: 'Ana', amount: '1 000' },
			{ name: 'Ben', amount: '1,000.50' },
			{ name: 'Flat 3', amount: '-5' }
		]);
	});

	it('keeps a line with no amount as a name', () => {
		expect(parseList('Dora')).toEqual([{ name: 'Dora', amount: '' }]);
	});
});
