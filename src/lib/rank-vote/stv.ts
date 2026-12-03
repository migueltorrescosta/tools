// Rank Vote - single transferable vote (STV) for several seats.
//
// Four ways of moving surplus votes, each with two quotas, so the user picks
// the rules their election uses. The first three move one surplus per round,
// largest first:
// - Gregory (weighted inclusive, as in Scottish local elections): every
//   ballot the elected choice holds moves on at a fraction of its value.
// - Last parcel (Gregory as in the Australian Senate before 2016): only the
//   ballots that arrived last, and pushed the choice over the quota, move on,
//   at a fraction of their value (all of it when they hold less than the
//   surplus). On first preferences alone, all ballots move as in Gregory.
// - Whole ballots (the Cincinnati method used in Cambridge, Massachusetts):
//   the surplus moves as whole ballots, every n-th ballot of the pile in the
//   order they arrived (file order for first preferences), n being the pile
//   over the surplus.
// - Meek: every elected choice keeps just enough of each ballot that reaches
//   it to stay at the quota and passes the rest on; the quota shrinks as
//   ballots run out of choices. Counts are recomputed until they settle.
// Quotas: Droop (votes / (seats + 1), rounded down plus one except in Meek)
// or Hare (votes / seats).
// A ballot whose next preference is a tie splits its value equally among the
// tied choices still in the count. Ties for last place go by the backward
// tie-break and then to the choice listed last.

import type { Profile } from './ballots.js';
import { assignRanks, type Result, type Round } from './methods.js';

export type StvTransfer = 'gregory' | 'last-parcel' | 'cincinnati' | 'meek';
export type StvQuota = 'droop' | 'hare';

export interface StvOptions {
	seats: number;
	transfer: StvTransfer;
	quota: StvQuota;
}

export interface StvResult {
	results: Result[];
	valid: number;
	/** Elected choices in the order they were elected. */
	elected: number[];
	rounds: Round[];
	quota: number;
	/** True when a tie for last place had to fall back to the order choices are listed in. */
	orderTieBreak: boolean;
}

const EPS = 1e-9;

type Status = 'hopeful' | 'elected' | 'out';

/** Value each ballot gives each choice, walking its ranking and keeping `keep[c]` at each choice. */
function meekCounts(profile: Profile, status: Status[], keep: number[]) {
	const n = profile.choices.length;
	const counts = new Array(n).fill(0);
	let exhausted = 0;
	for (const b of profile.ballots) {
		let left = b.count;
		for (const g of b.ranking) {
			const inCount = g.filter((c) => status[c] !== 'out');
			if (!inCount.length) continue;
			const share = left / inCount.length;
			left = 0;
			for (const c of inCount) {
				counts[c] += share * keep[c];
				left += share * (1 - keep[c]);
			}
			if (left <= EPS) break;
		}
		exhausted += left;
	}
	return { counts, exhausted };
}

interface Parcel {
	ballot: number;
	value: number;
	/** Which transfer brought it: 0 for first preferences. */
	stage: number;
}

/** Hand each parcel to the best group of hopeful choices on its ballot, split equally. */
function place(
	profile: Profile,
	parcels: Omit<Parcel, 'stage'>[],
	stage: number,
	status: Status[],
	piles: Parcel[][]
): number {
	let exhausted = 0;
	for (const p of parcels) {
		const group = profile.ballots[p.ballot].ranking
			.map((g) => g.filter((c) => status[c] === 'hopeful'))
			.find((g) => g.length);
		if (!group) {
			exhausted += p.value;
			continue;
		}
		for (const c of group)
			piles[c].push({ ballot: p.ballot, value: p.value / group.length, stage });
	}
	return exhausted;
}

export function stv(profile: Profile, options: StvOptions): StvResult {
	const n = profile.choices.length;
	const seats = Math.max(1, Math.min(options.seats, n));
	const valid = profile.ballots.filter((b) => b.ranking.length).reduce((s, b) => s + b.count, 0);
	const status: Status[] = new Array(n).fill('hopeful');
	const elected: number[] = [];
	const rounds: Round[] = [];
	const history: number[][] = [];
	const outRound = new Array(n).fill(0);
	const lastCount = new Array(n).fill(0);
	let orderTieBreak = false;
	const meek = options.transfer === 'meek';
	const hopefuls = () => [...Array(n).keys()].filter((c) => status[c] === 'hopeful');
	const quotaFor = (votes: number) =>
		options.quota === 'hare'
			? votes / seats
			: meek
				? votes / (seats + 1)
				: Math.floor(votes / (seats + 1)) + 1;

	// The other rules keep piles of parcels; Meek keeps a keep factor per choice
	const piles: Parcel[][] = Array.from({ length: n }, () => []);
	// Elected choices whose surplus has not moved yet
	const pendingSurplus: number[] = [];
	const keep = new Array(n).fill(1);
	let quota = quotaFor(valid);
	let stage = 0;
	const move = (parcels: Omit<Parcel, 'stage'>[]) =>
		place(profile, parcels, ++stage, status, piles);
	if (!meek)
		place(
			profile,
			profile.ballots.map((b, i) => ({ ballot: i, value: b.count })),
			0,
			status,
			piles
		);
	const value = (ps: Parcel[]) => ps.reduce((s, p) => s + p.value, 0);

	const moveSurplus = (c: number) => {
		const pile = piles[c];
		const total = value(pile);
		const surplus = Math.max(0, total - quota);
		if (options.transfer === 'cincinnati') {
			// Every n-th whole ballot, counting through the pile in arrival order
			const k = Math.round(surplus);
			const step = k > 0 ? total / k : Infinity;
			let pos = 0;
			let taken = 0;
			const moving: Omit<Parcel, 'stage'>[] = [];
			const staying: Parcel[] = [];
			for (const p of pile) {
				const hits = Math.min(
					k - taken,
					Math.floor((pos + p.value) / step) - Math.floor(pos / step)
				);
				pos += p.value;
				const out = Math.min(hits, p.value);
				taken += hits;
				if (out > 0) moving.push({ ballot: p.ballot, value: out });
				if (p.value - out > EPS) staying.push({ ...p, value: p.value - out });
			}
			piles[c] = staying;
			move(moving);
			return;
		}
		// Gregory moves every parcel; last parcel only those of the latest transfer
		const last = Math.max(...pile.map((p) => p.stage));
		const parcel =
			options.transfer === 'last-parcel' && last > 0 ? pile.filter((p) => p.stage === last) : pile;
		const held = value(parcel);
		const ratio = held > 0 ? Math.min(1, surplus / held) : 0;
		piles[c] = pile.filter((p) => !parcel.includes(p));
		move(parcel.map((p) => ({ ballot: p.ballot, value: p.value * ratio })));
	};

	const tally = (): number[] => {
		if (!meek)
			return piles.map((pile, c) =>
				status[c] === 'elected' ? quota : pile.reduce((s, p) => s + p.value, 0)
			);
		// Meek: adjust keep factors until every elected choice sits at the quota
		let counts: number[] = [];
		for (let it = 0; it < 500; it++) {
			const r = meekCounts(profile, status, keep);
			counts = r.counts;
			quota = quotaFor(valid - r.exhausted);
			let settled = true;
			for (const c of elected) {
				if (Math.abs(counts[c] - quota) > 1e-7 * Math.max(1, quota)) settled = false;
				if (counts[c] > 0) keep[c] = Math.min(1, (keep[c] * quota) / counts[c]);
			}
			if (settled) break;
		}
		return counts;
	};

	while (elected.length < seats && hopefuls().length) {
		const counts = tally();
		history.push(counts);
		for (const c of hopefuls()) lastCount[c] = counts[c];
		const round: Round = { counts, eliminated: [], elected: [] };
		rounds.push(round);

		const left = hopefuls();
		if (left.length <= seats - elected.length) {
			// Every remaining choice fills a remaining seat
			left.sort((a, b) => counts[b] - counts[a] || a - b);
			for (const c of left) {
				status[c] = 'elected';
				elected.push(c);
			}
			round.elected = left;
			break;
		}

		const reached = left
			.filter((c) => counts[c] >= quota - EPS * Math.max(1, quota))
			.sort((a, b) => counts[b] - counts[a] || a - b);
		if (reached.length) {
			const chosen = reached.slice(0, seats - elected.length);
			for (const c of chosen) {
				status[c] = 'elected';
				elected.push(c);
			}
			round.elected = chosen;
			if (!meek) {
				// Move the largest surplus now; the others move in later rounds
				pendingSurplus.push(...chosen);
				moveSurplus(pendingSurplus.shift()!);
			}
			continue;
		}

		if (pendingSurplus.length) {
			moveSurplus(pendingSurplus.shift()!);
			continue;
		}

		// Nobody reached the quota: drop the lowest choice
		const min = Math.min(...left.map((c) => counts[c]));
		let tied = left.filter((c) => Math.abs(counts[c] - min) <= EPS * Math.max(1, min));
		for (let r = history.length - 2; r >= 0 && tied.length > 1; r--) {
			const low = Math.min(...tied.map((c) => history[r][c]));
			tied = tied.filter((c) => Math.abs(history[r][c] - low) <= EPS * Math.max(1, low));
		}
		if (tied.length > 1) orderTieBreak = true;
		const out = tied[tied.length - 1];
		status[out] = 'out';
		outRound[out] = rounds.length;
		round.eliminated = [out];
		keep[out] = 0;
		if (!meek) {
			const moving = piles[out];
			piles[out] = [];
			move(moving);
		}
	}

	const order = (c: number) =>
		elected.includes(c) ? -1e9 + elected.indexOf(c) : outRound[c] === 0 ? 0 : 1e6 - outRound[c];
	const results: Result[] = profile.choices.map((text, i) => ({
		text,
		score: lastCount[i],
		index: i,
		rank: 0,
		...(outRound[i] ? { eliminatedRound: outRound[i] } : {})
	}));
	results.sort((a, b) => order(a.index) - order(b.index) || b.score - a.score || a.index - b.index);
	assignRanks(
		results,
		(a, b) => order(a.index) === order(b.index) && order(a.index) >= 0 && a.score === b.score
	);
	return { results, valid, elected, rounds, quota, orderTieBreak };
}

export interface StvRule {
	id: string;
	name: string;
	transfer: StvTransfer;
	quota: StvQuota;
	/** A reference that explains the transfers. */
	ref: string;
}

const TRANSFER_NAMES: Record<StvTransfer, [string, string]> = {
	gregory: ['Gregory', 'https://en.wikipedia.org/wiki/Counting_single_transferable_votes#Gregory'],
	'last-parcel': ['Last parcel', 'https://opavote.com/methods/ers97-stv-rules'],
	cincinnati: ['Whole ballots', 'https://opavote.com/methods/cambridge-stv-rules'],
	meek: ['Meek', 'https://electowiki.org/wiki/Meek_STV']
};

/** The STV rules the page compares, each with the Droop quota; Hare is a switch on one rule's count. */
export const STV_RULES: StvRule[] = (['gregory', 'last-parcel', 'cincinnati', 'meek'] as const).map(
	(transfer): StvRule => ({
		id: transfer,
		name: TRANSFER_NAMES[transfer][0],
		transfer,
		quota: 'droop',
		ref: TRANSFER_NAMES[transfer][1]
	})
);
