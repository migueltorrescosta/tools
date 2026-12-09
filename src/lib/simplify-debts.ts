/**
 * Settle net balances with few payments. Amounts are integer minor units
 * (cents); a positive balance owes money, a negative one is owed.
 *
 * Fewest payments: a group of k people whose balances sum to zero settles in
 * k − 1 payments, so the fewest payments for n people is n minus the most
 * disjoint zero-sum groups. Finding that is NP-hard; a subset DP solves it
 * exactly for up to EXACT_LIMIT people with a non-zero balance (2^n states).
 * Above that: cancel equal-and-opposite pairs (always safe), then settle the
 * rest largest-to-largest, which needs at most one payment fewer than people.
 */

export interface Payment {
	from: number;
	to: number;
	amount: number;
}

export interface Settlement {
	payments: Payment[];
	/** True when the payment count is proven the fewest possible. */
	exact: boolean;
}

/** Largest number of people with a non-zero balance solved exactly (2^22 states, ~0.3 s). */
export const EXACT_LIMIT = 22;

/** Greedy within one zero-sum set: the largest debtor pays the largest creditor. */
function greedy(bal: Map<number, number>, out: Payment[]): void {
	for (;;) {
		let payer = -1;
		let receiver = -1;
		for (const [i, b] of bal) {
			if (b > 0 && (payer < 0 || b > bal.get(payer)!)) payer = i;
			if (b < 0 && (receiver < 0 || b < bal.get(receiver)!)) receiver = i;
		}
		if (payer < 0 || receiver < 0) return;
		const amount = Math.min(bal.get(payer)!, -bal.get(receiver)!);
		out.push({ from: payer, to: receiver, amount });
		bal.set(payer, bal.get(payer)! - amount);
		bal.set(receiver, bal.get(receiver)! + amount);
	}
}

/** Most disjoint zero-sum groups of `b` (indices into b), by DP over subsets. */
export function zeroSumGroups(b: readonly number[]): number[][] {
	const n = b.length;
	const N = 1 << n;
	const sum = new Float64Array(N);
	const dp = new Int8Array(N);
	for (let m = 1; m < N; m++) {
		const low = 31 - Math.clz32(m & -m);
		sum[m] = sum[m & (m - 1)] + b[low];
		let best = 0;
		for (let r = m; r; r &= r - 1) {
			const v = dp[m ^ (r & -r)];
			if (v > best) best = v;
		}
		dp[m] = best + (sum[m] === 0 ? 1 : 0);
	}
	// Walk back: peel one person at a time; a zero-sum mask closes a group.
	const groups: number[][] = [];
	let cur: number[] = [];
	for (let m = N - 1; m; ) {
		const need = dp[m] - (sum[m] === 0 ? 1 : 0);
		if (sum[m] === 0 && cur.length) {
			groups.push(cur);
			cur = [];
		}
		for (let r = m; r; r &= r - 1) {
			const bit = r & -r;
			if (dp[m ^ bit] === need) {
				cur.push(31 - Math.clz32(bit));
				m ^= bit;
				break;
			}
		}
	}
	if (cur.length) groups.push(cur);
	return groups;
}

/** Fewest payments (exact up to EXACT_LIMIT non-zero balances). */
export function settleFewest(balances: readonly number[]): Settlement {
	const out: Payment[] = [];
	// Cancel equal-and-opposite pairs first: some best answer always keeps them.
	const open = new Map<number, number[]>();
	const rest: number[] = [];
	balances.forEach((b, i) => {
		if (b === 0) return;
		const match = open.get(-b);
		if (match?.length) {
			const j = match.pop()!;
			out.push(b > 0 ? { from: i, to: j, amount: b } : { from: j, to: i, amount: -b });
		} else open.set(b, [...(open.get(b) ?? []), i]);
	});
	for (const list of open.values()) rest.push(...list);
	rest.sort((a, z) => a - z);
	if (rest.length > EXACT_LIMIT) {
		greedy(new Map(rest.map((i) => [i, balances[i]])), out);
		return { payments: out, exact: false };
	}
	for (const g of zeroSumGroups(rest.map((i) => balances[i]))) {
		greedy(new Map(g.map((k) => [rest[k], balances[rest[k]]])), out);
	}
	return { payments: out, exact: true };
}

/** Everyone settles with one person: debtors pay `hub`, `hub` pays creditors. */
export function settleThrough(balances: readonly number[], hub: number): Settlement {
	const payments: Payment[] = [];
	balances.forEach((b, i) => {
		if (i === hub || b === 0) return;
		payments.push(b > 0 ? { from: i, to: hub, amount: b } : { from: hub, to: i, amount: -b });
	});
	return { payments, exact: false };
}

/**
 * Balances rounded to multiples of `step` that still sum to zero
 * (largest remainder; ties to the lower index).
 */
export function roundTo(balances: readonly number[], step: number): number[] {
	if (step <= 1) return [...balances];
	const floors = balances.map((b) => Math.floor(b / step));
	let leftover = -floors.reduce((a, c) => a + c, 0);
	const order = balances
		.map((b, i) => ({ i, rem: b - floors[i] * step }))
		.sort((a, z) => z.rem - a.rem || a.i - z.i);
	const out = floors.map((f) => f * step);
	for (let k = 0; leftover > 0 && k < order.length; k++, leftover--) out[order[k].i] += step;
	return out.map((v) => v + 0);
}

/** Sum of balances, in minor units. */
export const total = (balances: readonly number[]) => balances.reduce((a, b) => a + b, 0);
