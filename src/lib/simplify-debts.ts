/**
 * Settle net balances with the fewest payments. Amounts are integer minor
 * units (cents); a positive balance is owed money, a negative one owes it.
 *
 * A group of k people whose balances sum to zero settles in k − 1 payments,
 * so the fewest payments for n people is n minus the most disjoint zero-sum
 * groups. Finding that is NP-hard (Verhoeff 2004); a DP over subsets solves it
 * exactly for up to EXACT_LIMIT people with a non-zero balance. Above that,
 * equal-and-opposite pairs are cancelled (always safe) and the rest is one
 * group, which still needs at most one payment fewer than people.
 *
 * Inside a group, payers and receivers are each sorted largest first and
 * walked in step (the north-west corner rule): each payment clears a payer or
 * a receiver, and drawn with payers on one side and receivers on the other in
 * that order, no two payments cross. Groups follow one another, so a Sankey
 * drawn in `order` has no crossings at all.
 */

export interface Payment {
	from: number;
	to: number;
	amount: number;
}

export interface Settlement {
	/** Grouped by zero-sum group, so a Sankey drawn in this order has no crossings. */
	payments: Payment[];
	/** True when the payment count is proven the fewest possible. */
	exact: boolean;
}

/** Most people with a non-zero balance solved exactly (2^22 states, about 0.3 s). */
export const EXACT_LIMIT = 22;

/** Payments settling one zero-sum group without crossings. */
function settleGroup(balances: readonly number[], group: readonly number[]): Payment[] {
	const big = (a: number, z: number) => Math.abs(balances[z]) - Math.abs(balances[a]) || a - z;
	const payers = group.filter((i) => balances[i] < 0).sort(big);
	const receivers = group.filter((i) => balances[i] > 0).sort(big);
	const owe = payers.map((i) => -balances[i]);
	const get = receivers.map((i) => balances[i]);
	const out: Payment[] = [];
	for (let p = 0, r = 0; p < payers.length && r < receivers.length;) {
		const amount = Math.min(owe[p], get[r]);
		out.push({ from: payers[p], to: receivers[r], amount });
		owe[p] -= amount;
		get[r] -= amount;
		if (owe[p] === 0) p++;
		if (get[r] === 0) r++;
	}
	return out;
}

/** Most disjoint zero-sum groups of `b` (indices into b), by DP over subsets. */
export function zeroSumGroups(b: readonly number[]): number[][] {
	const n = b.length;
	const N = 1 << n;
	// Subset sums from two half tables (2 × 2^(n/2) entries instead of 2^n): exact for any cents.
	const h = n >> 1;
	const half = (from: number, len: number) => {
		const t = new Float64Array(1 << len);
		for (let m = 1; m < t.length; m++) t[m] = t[m & (m - 1)] + b[from + 31 - Math.clz32(m & -m)];
		return t;
	};
	const lo = half(0, h);
	const hi = half(h, n - h);
	const zero = (m: number) => lo[m & ((1 << h) - 1)] + hi[m >> h] === 0;
	const dp = new Int8Array(N);
	for (let m = 1; m < N; m++) {
		let best = 0;
		for (let r = m; r; r &= r - 1) {
			const v = dp[m ^ (r & -r)];
			if (v > best) best = v;
		}
		dp[m] = best + (zero(m) ? 1 : 0);
	}
	// Walk back: peel one person at a time; a zero-sum mask closes a group.
	const groups: number[][] = [];
	let cur: number[] = [];
	for (let m = N - 1; m;) {
		const z = zero(m);
		const need = dp[m] - (z ? 1 : 0);
		if (z && cur.length) {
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

/** Fewest payments (proven fewest up to EXACT_LIMIT non-zero balances). */
export function settle(balances: readonly number[]): Settlement {
	const groups: number[][] = [];
	// Cancel equal-and-opposite pairs first: some best answer always keeps them.
	const open = new Map<number, number[]>();
	balances.forEach((b, i) => {
		if (b === 0) return;
		const match = open.get(-b);
		if (match?.length) groups.push([match.pop()!, i]);
		else if (open.has(b)) open.get(b)!.push(i);
		else open.set(b, [i]);
	});
	const rest = [...open.values()].flat().sort((a, z) => a - z);
	const exact = rest.length <= EXACT_LIMIT;
	if (exact) {
		for (const g of zeroSumGroups(rest.map((i) => balances[i]))) groups.push(g.map((k) => rest[k]));
	} else groups.push(rest);
	// Largest groups first, so the biggest flows sit at the top of a chart.
	const ranked = groups.map((g) => ({
		g,
		size: g.reduce((s, i) => s + Math.max(0, balances[i]), 0),
		first: g.reduce((a, i) => Math.min(a, i), Infinity)
	}));
	ranked.sort((a, z) => z.size - a.size || a.first - z.first);
	return { payments: ranked.flatMap(({ g }) => settleGroup(balances, g)), exact };
}

/** Sum of balances, in minor units. */
export const total = (balances: readonly number[]) => balances.reduce((a, b) => a + b, 0);

/**
 * Minor units from typed text ("12", "-3.5", "1,234.50", "−7"), or NaN when it
 * isn't an amount with at most two decimals.
 */
export function parseAmount(text: string): number {
	let s = text
		.trim()
		.replace(/[\s_']/g, '')
		.replace(/^[−–]/, '-');
	// A lone comma with 1-2 digits after it is a decimal comma; other commas group thousands.
	if (/^[+-]?\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.');
	else s = s.replace(/,(?=\d{3}(\D|$))/g, '');
	if (!/^[+-]?(\d+\.?\d{0,2}|\.\d{1,2})$/.test(s)) return NaN;
	return Math.round(Number(s) * 100) + 0;
}

/** A person as typed: the amount stays text until parseAmount reads it. */
export interface Row {
	name: string;
	amount: string;
}

/**
 * One person per line: a name, a separator (comma, tab, semicolon, colon or
 * spaces), then an amount. Splits at the first separator after which the rest
 * reads as an amount, so "Caro Silva; −50" and "Ana 1 000" both keep their name.
 */
export function parseList(text: string): Row[] {
	return text
		.split(/\r?\n/)
		.map((l) => l.trim())
		.filter(Boolean)
		.map((l) => {
			for (const m of l.matchAll(/[\s,;:]+/g)) {
				const name = l.slice(0, m.index).trim();
				const amount = l.slice(m.index + m[0].length).trim();
				if (name && !Number.isNaN(parseAmount(amount))) return { name, amount };
			}
			return { name: l, amount: '' };
		});
}
