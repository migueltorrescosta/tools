import { describe, expect, it } from 'vitest';
import { Prng } from './prng';
import { roundTo, settleFewest, settleThrough, total, zeroSumGroups } from './simplify-debts';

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

function check(b: number[], payments: { from: number; to: number; amount: number }[]) {
	const left = [...b];
	for (const p of payments) {
		expect(p.amount).toBeGreaterThan(0);
		left[p.from] -= p.amount;
		left[p.to] += p.amount;
	}
	expect(left.every((x) => x === 0)).toBe(true);
}

describe('settleFewest', () => {
	it('matches brute force on random small groups', () => {
		const p = new Prng(7);
		const rnd = () => p.next();
		for (let t = 0; t < 300; t++) {
			const n = 2 + Math.floor(rnd() * 7);
			const b = Array.from({ length: n - 1 }, () => Math.round((rnd() - 0.5) * 8) * 500);
			b.push(-total(b));
			const s = settleFewest(b);
			check(b, s.payments);
			expect(s.payments.length).toBe(bruteFewest(b));
		}
	});

	it('beats largest-to-largest on a known case', () => {
		// Largest-to-largest needs 5; {B, C, E} and {A, D, F} settle in 2 + 2.
		const b = [7000, 2000, 2000, -3000, -4000, -4000];
		expect(settleFewest(b).payments).toHaveLength(4);
	});

	it('falls back above the exact limit and still settles', () => {
		const b = Array.from({ length: 40 }, (_, i) => (i % 2 ? -1 : 1) * (100 + i * 37));
		b.push(-total(b));
		const s = settleFewest(b);
		check(b, s.payments);
		expect(s.exact).toBe(false);
		expect(s.payments.length).toBeLessThan(b.length);
	});

	it('finds every zero-sum group', () => {
		expect(zeroSumGroups([1, -1, 2, -2, 3, -3]).length).toBe(3);
	});
});

describe('settleThrough', () => {
	it('routes every payment through one person', () => {
		const b = [300, -100, -200, 0];
		const s = settleThrough(b, 1);
		check(b, s.payments);
		expect(s.payments.every((p) => p.from === 1 || p.to === 1)).toBe(true);
	});
});

describe('roundTo', () => {
	it('rounds to the step and keeps the sum at zero', () => {
		const r = roundTo([1234, -567, -667], 100);
		expect(r.every((x) => x % 100 === 0)).toBe(true);
		expect(total(r)).toBe(0);
	});
});
