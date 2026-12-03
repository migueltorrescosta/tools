// Rank Vote - single-winner counting methods over weighted weak orders.
//
// Every method reads a Profile (see ballots.ts). Ties on a ballot split its
// weight equally among the tied choices wherever a method needs one choice
// (first preferences, last places); unranked choices tie below every ranked
// one. Ties between choices in the count never depend on the order the
// choices were listed in, except where a note says so.

import { levels, type Ballot, type Profile } from './ballots.js';

export interface Result {
	text: string;
	score: number;
	index: number;
	rank: number;
	/** Elimination methods: the round the choice dropped out in (1-based). */
	eliminatedRound?: number;
	/** Text for the score column when the number alone would mislead. */
	display?: string;
}

export interface TallyResult {
	results: Result[];
	/** Voters counted (ballots weighted by their count). */
	valid: number;
	/**
	 * Elimination methods: choices that share first place because a tie could
	 * not be broken and different resolutions elect different winners.
	 */
	tie?: number[];
}

export interface Round {
	/** The round's count per choice (0 for choices already out). */
	counts: number[];
	/** Choices eliminated (or, in STV, elected) at the end of this round. */
	eliminated: number[];
	elected?: number[];
}

export interface IRVResult extends TallyResult {
	rounds: Round[];
}

export interface CondorcetResult extends TallyResult {
	/** Choice that beats every other head to head, or null. */
	condorcetWinner: number | null;
	/** True when every choice loses at least one head-to-head contest. */
	cycle: boolean;
}

// --- Helpers ---

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const EPS = 1e-9;
const same = (a: number, b: number) =>
	Math.abs(a - b) <= EPS * Math.max(1, Math.abs(a), Math.abs(b));

/** Voters whose ballot ranks at least one choice. */
function nonBlank(ballots: Ballot[]): number {
	return sum(ballots.filter((b) => b.ranking.length).map((b) => b.count));
}

// Competition ranking ("1224") over results already sorted best first
export function assignRanks(results: Result[], tied: (a: Result, b: Result) => boolean) {
	for (let i = 0; i < results.length; i++) {
		results[i].rank = i === 0 || !tied(results[i], results[i - 1]) ? i + 1 : results[i - 1].rank;
	}
}

/** Results ranked by score, highest first (or lowest first with `ascending`). */
export function rankByScore(choices: string[], scores: number[], ascending = false): Result[] {
	const results: Result[] = choices.map((text, i) => ({
		text,
		score: scores[i],
		index: i,
		rank: 0
	}));
	const sign = ascending ? -1 : 1;
	results.sort((a, b) => (same(a.score, b.score) ? a.index - b.index : sign * (b.score - a.score)));
	assignRanks(results, (a, b) => same(a.score, b.score));
	return results;
}

/**
 * Each ballot's weight split over the best group holding an active choice
 * (`last`: the worst such group, unranked active choices forming the bottom).
 */
function topCounts(ballots: Ballot[], n: number, active: boolean[], last = false): number[] {
	const counts = new Array(n).fill(0);
	for (const b of ballots) {
		let group: number[] = [];
		if (last) {
			const ranked = new Set(b.ranking.flat());
			const unranked = [...Array(n).keys()].filter((c) => active[c] && !ranked.has(c));
			if (unranked.length && b.ranking.length) group = unranked;
			else
				for (let g = b.ranking.length - 1; g >= 0 && !group.length; g--)
					group = b.ranking[g].filter((c) => active[c]);
		} else {
			for (const g of b.ranking) {
				group = g.filter((c) => active[c]);
				if (group.length) break;
			}
		}
		for (const c of group) counts[c] += b.count / group.length;
	}
	return counts;
}

/** Borda points among active choices; tied choices share the points of their places. */
function bordaPoints(ballots: Ballot[], n: number, active: boolean[]): number[] {
	const m = active.filter(Boolean).length;
	const points = new Array(n).fill(0);
	for (const b of ballots) {
		if (!b.ranking.length) continue;
		const ranked = new Set(b.ranking.flat());
		const groups = [
			...b.ranking.map((g) => g.filter((c) => active[c])),
			[...Array(n).keys()].filter((c) => active[c] && !ranked.has(c))
		];
		let place = 0;
		for (const g of groups) {
			if (!g.length) continue;
			// Places place..place+len-1 score m-1-place down to m-place-len; share their mean
			const mean = m - 1 - place - (g.length - 1) / 2;
			for (const c of g) points[c] += b.count * mean;
			place += g.length;
		}
	}
	return points;
}

// --- Plurality and Borda ---

export function plurality(profile: Profile): TallyResult {
	const n = profile.choices.length;
	const counts = topCounts(profile.ballots, n, new Array(n).fill(true));
	return { results: rankByScore(profile.choices, counts), valid: nonBlank(profile.ballots) };
}

export function borda(profile: Profile): TallyResult {
	const n = profile.choices.length;
	const points = bordaPoints(profile.ballots, n, new Array(n).fill(true));
	return { results: rankByScore(profile.choices, points), valid: nonBlank(profile.ballots) };
}

// --- Sequential elimination: instant runoff, Coombs, Baldwin, Nanson ---
//
// Each round a step function counts the active choices and either names a
// winner or the choices to drop. Ties for last place never depend on the
// order choices were listed in:
// 1. Backward tie-break: among the tied, keep only those worst in the
//    previous round, then the round before, and so on.
// 2. If still tied, explore every way of resolving the tie. When all lead to
//    the same winner, the tied choices drop together (they share a rank).
//    Otherwise the count stops and every possible winner shares first place,
//    reported in `tie`.

interface Step {
	/** Shown in the rounds table. */
	counts: number[];
	/** Higher is better; drives the backward tie-break and the final order. */
	merit: number[];
	winner: number | null;
	/** Choices to drop; more than one is a tie unless `together`. */
	drop: number[];
	/** The rule itself drops all of `drop` at once (Nanson). */
	together?: boolean;
}

type StepFn = (active: boolean[]) => Step;

const activeOf = (mask: number, n: number) =>
	[...Array(n).keys()].map((i) => (mask & (1 << i)) !== 0);

function possibleWinners(
	step: StepFn,
	n: number,
	mask: number,
	memo: Map<number, number[]>
): number[] {
	const cached = memo.get(mask);
	if (cached) return cached;
	const s = step(activeOf(mask, n));
	let winners: number[];
	if (s.winner !== null) winners = [s.winner];
	else if (s.together) {
		let next = mask;
		for (const c of s.drop) next &= ~(1 << c);
		winners = possibleWinners(step, n, next, memo);
	} else {
		const found = new Set<number>();
		for (const c of s.drop)
			for (const w of possibleWinners(step, n, mask & ~(1 << c), memo)) found.add(w);
		winners = [...found].sort((a, b) => a - b);
	}
	memo.set(mask, winners);
	return winners;
}

function eliminationTally(profile: Profile, step: StepFn): IRVResult {
	const n = profile.choices.length;
	const valid = nonBlank(profile.ballots);
	if (valid === 0) {
		const results = profile.choices.map((text, i) => ({ text, score: 0, index: i, rank: 0 }));
		return { results, valid: 0, rounds: [] };
	}

	const active = new Array(n).fill(true);
	const eliminationRound = new Array(n).fill(0);
	const lastCount = new Array(n).fill(0);
	const lastMerit = new Array(n).fill(0);
	const merits: number[][] = [];
	const rounds: Round[] = [];
	const memo = new Map<number, number[]>();
	let winner: number | null = null;
	let tie: number[] | undefined;

	while (active.some(Boolean)) {
		const s = step(active);
		for (let c = 0; c < n; c++)
			if (active[c]) {
				lastCount[c] = s.counts[c];
				lastMerit[c] = s.merit[c];
			}
		const round: Round = { counts: s.counts, eliminated: [] };
		rounds.push(round);
		merits.push(s.merit);
		if (s.winner !== null) {
			winner = s.winner;
			break;
		}

		let drop = s.drop;
		if (!s.together) {
			// Backward tie-break through earlier rounds, most recent first
			for (let r = merits.length - 2; r >= 0 && drop.length > 1; r--) {
				const low = Math.min(...drop.map((c) => merits[r][c]));
				drop = drop.filter((c) => same(merits[r][c], low));
			}
			if (drop.length > 1) {
				let mask = 0;
				for (let c = 0; c < n; c++) if (active[c]) mask |= 1 << c;
				const possible = possibleWinners(step, n, mask, memo);
				if (possible.length > 1) {
					tie = possible;
					break;
				}
				// Order among the tied cannot change the winner: drop them together
			}
		}

		round.eliminated = drop;
		for (const c of drop) {
			active[c] = false;
			eliminationRound[c] = rounds.length;
		}
	}

	const first = (i: number) => i === winner || (tie?.includes(i) ?? false);
	// Survivors outrank anyone eliminated; later eliminations outrank earlier ones
	const stage = (i: number) => (eliminationRound[i] === 0 ? Infinity : eliminationRound[i]);

	const results: Result[] = profile.choices.map((text, i) => ({
		text,
		score: lastCount[i],
		index: i,
		rank: 0,
		...(eliminationRound[i] > 0 ? { eliminatedRound: eliminationRound[i] } : {})
	}));
	const merit = (r: Result) => lastMerit[r.index];
	results.sort(
		(a, b) =>
			Number(first(b.index)) - Number(first(a.index)) ||
			stage(b.index) - stage(a.index) ||
			(same(merit(a), merit(b)) ? 0 : merit(b) - merit(a)) ||
			a.index - b.index
	);
	assignRanks(results, (a, b) =>
		first(a.index) && first(b.index)
			? true
			: first(a.index) === first(b.index) &&
				stage(a.index) === stage(b.index) &&
				same(merit(a), merit(b))
	);

	return tie ? { results, valid, rounds, tie } : { results, valid, rounds };
}

const activeList = (active: boolean[]) => active.flatMap((a, i) => (a ? [i] : []));

function lowest(list: number[], score: number[]): number[] {
	const min = Math.min(...list.map((c) => score[c]));
	return list.filter((c) => same(score[c], min));
}

/** Choice with more than half the first preferences among active choices, if any. */
function majority(counts: number[], list: number[]): number | null {
	const continuing = sum(list.map((c) => counts[c]));
	return list.find((c) => counts[c] > continuing / 2) ?? (list.length === 1 ? list[0] : null);
}

/** Instant runoff: the fewest first preferences drop out until one choice has a majority. */
export function instantRunoff(profile: Profile): IRVResult {
	const n = profile.choices.length;
	return eliminationTally(profile, (active) => {
		const counts = topCounts(profile.ballots, n, active);
		const list = activeList(active);
		return { counts, merit: counts, winner: majority(counts, list), drop: lowest(list, counts) };
	});
}

/** Coombs: the choice ranked last most often drops out until one has a majority of first preferences. */
export function coombs(profile: Profile): IRVResult {
	const n = profile.choices.length;
	return eliminationTally(profile, (active) => {
		const firsts = topCounts(profile.ballots, n, active);
		const lasts = topCounts(profile.ballots, n, active, true);
		const list = activeList(active);
		const merit = lasts.map((l) => -l);
		return { counts: lasts, merit, winner: majority(firsts, list), drop: lowest(list, merit) };
	});
}

/** Baldwin: recount Borda among the remaining choices and drop the lowest, until one is left. */
export function baldwin(profile: Profile): IRVResult {
	const n = profile.choices.length;
	return eliminationTally(profile, (active) => {
		const points = bordaPoints(profile.ballots, n, active);
		const list = activeList(active);
		const winner = list.length === 1 ? list[0] : null;
		return { counts: points, merit: points, winner, drop: lowest(list, points) };
	});
}

/** Nanson: recount Borda among the remaining choices and drop all below average, until one is left. */
export function nanson(profile: Profile): IRVResult {
	const n = profile.choices.length;
	return eliminationTally(profile, (active) => {
		const points = bordaPoints(profile.ballots, n, active);
		const list = activeList(active);
		const winner = list.length === 1 ? list[0] : null;
		const mean = sum(list.map((c) => points[c])) / list.length;
		const below = list.filter((c) => points[c] < mean - EPS * Math.max(1, mean));
		// All equal: a tie the search resolves like any other
		return below.length
			? { counts: points, merit: points, winner, drop: below, together: true }
			: { counts: points, merit: points, winner, drop: list };
	});
}

// --- Two-round and Bucklin ---

/**
 * Two-round runoff: a majority of first preferences wins outright; otherwise
 * the top two (all tied at the cut) meet, and each ballot counts for the
 * finalist it ranks highest.
 */
export function twoRound(profile: Profile): IRVResult {
	const n = profile.choices.length;
	const all = new Array(n).fill(true);
	const firsts = topCounts(profile.ballots, n, all);
	const valid = nonBlank(profile.ballots);
	const order = [...Array(n).keys()].sort((a, b) => firsts[b] - firsts[a]);
	const outright = majority(firsts, order);
	if (valid === 0 || outright !== null) {
		const results = rankByScore(profile.choices, firsts);
		return { results, valid, rounds: valid ? [{ counts: firsts, eliminated: [] }] : [] };
	}
	// The cut sits at the second-highest count; everyone at or above it goes through
	const cut = firsts[order[1]];
	const finalists = order.filter((c) => firsts[c] >= cut - EPS * Math.max(1, cut));
	const inFinal = all.map((_, c) => finalists.includes(c));
	const second = topCounts(profile.ballots, n, inFinal);
	const out = order.filter((c) => !inFinal[c]);
	const results: Result[] = profile.choices.map((text, i) => ({
		text,
		score: inFinal[i] ? second[i] : firsts[i],
		index: i,
		rank: 0,
		...(inFinal[i] ? {} : { eliminatedRound: 1 })
	}));
	results.sort(
		(a, b) =>
			Number(inFinal[b.index]) - Number(inFinal[a.index]) ||
			(same(a.score, b.score) ? a.index - b.index : b.score - a.score)
	);
	assignRanks(results, (a, b) => inFinal[a.index] === inFinal[b.index] && same(a.score, b.score));
	return {
		results,
		valid,
		rounds: [
			{ counts: firsts, eliminated: out },
			{ counts: second, eliminated: [] }
		]
	};
}

/**
 * Bucklin: count first preferences; with no majority add second preferences,
 * then third, until some choice is on more than half the ballots. The
 * highest count then wins.
 */
export function bucklin(profile: Profile): IRVResult {
	const n = profile.choices.length;
	const valid = nonBlank(profile.ballots);
	const rounds: Round[] = [];
	let counts = new Array(n).fill(0);
	for (let k = 1; k <= n && valid > 0; k++) {
		counts = new Array(n).fill(0);
		for (const b of profile.ballots) {
			let place = 0;
			for (const g of b.ranking) {
				if (place >= k) break;
				for (const c of g) counts[c] += b.count;
				place += g.length;
			}
		}
		rounds.push({ counts, eliminated: [] });
		if (Math.max(...counts) > valid / 2) break;
	}
	return { results: rankByScore(profile.choices, counts), valid, rounds };
}

// --- Pairwise methods ---

/** pairwise[i][j]: voters ranking i above j (unranked choices below ranked ones). */
export function pairwiseMatrix(profile: Profile): number[][] {
	const n = profile.choices.length;
	const p = Array.from({ length: n }, () => new Array(n).fill(0));
	for (const b of profile.ballots) {
		if (!b.ranking.length) continue;
		const level = levels(b, n);
		for (let i = 0; i < n; i++)
			for (let j = 0; j < n; j++) if (level[i] < level[j]) p[i][j] += b.count;
	}
	return p;
}

/**
 * Copeland: head-to-head wins minus losses. The Condorcet winner beats every
 * other choice head to head and may not exist.
 */
export function copeland(profile: Profile): CondorcetResult {
	const n = profile.choices.length;
	const p = pairwiseMatrix(profile);
	const valid = nonBlank(profile.ballots);
	const wins = new Array(n).fill(0);
	const losses = new Array(n).fill(0);
	for (let i = 0; i < n; i++)
		for (let j = 0; j < n; j++) {
			if (i === j || same(p[i][j], p[j][i])) continue;
			if (p[i][j] > p[j][i]) wins[i]++;
			else losses[i]++;
		}
	let condorcetWinner: number | null = null;
	if (valid > 0) for (let i = 0; i < n; i++) if (wins[i] === n - 1) condorcetWinner = i;
	const cycle = valid > 0 && condorcetWinner === null && losses.every((l) => l > 0);
	const results = rankByScore(
		profile.choices,
		wins.map((w, i) => w - losses[i])
	);
	return { results, valid, condorcetWinner, cycle };
}

/** Minimax: the choice whose worst head-to-head defeat is smallest (by margin) wins. */
export function minimax(profile: Profile): TallyResult {
	const n = profile.choices.length;
	const p = pairwiseMatrix(profile);
	const worst = [...Array(n).keys()].map((i) =>
		Math.max(...[...Array(n).keys()].filter((j) => j !== i).map((j) => p[j][i] - p[i][j]))
	);
	const results = rankByScore(profile.choices, worst, true);
	// Show the worst defeat; a choice that loses no contest shows 0
	for (const r of results) r.display = fmt(Math.max(0, r.score));
	return { results, valid: nonBlank(profile.ballots) };
}

/**
 * Schulze: a choice beats another when its strongest path of head-to-head
 * wins (by winning votes) is stronger. Score: choices it beats that way.
 */
export function schulze(profile: Profile): TallyResult {
	const n = profile.choices.length;
	const d = pairwiseMatrix(profile);
	const s = d.map((row, i) =>
		row.map((v, j) => (i !== j && v > d[j][i] && !same(v, d[j][i]) ? v : 0))
	);
	for (let k = 0; k < n; k++)
		for (let i = 0; i < n; i++)
			for (let j = 0; j < n; j++)
				if (i !== j && i !== k && j !== k) s[i][j] = Math.max(s[i][j], Math.min(s[i][k], s[k][j]));
	const beats = [...Array(n).keys()].map(
		(i) =>
			[...Array(n).keys()].filter((j) => j !== i && s[i][j] > s[j][i] && !same(s[i][j], s[j][i]))
				.length
	);
	return { results: rankByScore(profile.choices, beats), valid: nonBlank(profile.ballots) };
}

/**
 * Ranked pairs: lock head-to-head wins from the largest margin down, skipping
 * any that would make a cycle. Score: choices below it in the locked graph.
 * Pairs with equal margin and equal winning votes are locked together: each
 * of them that would close a cycle with the others is skipped, so the
 * result never depends on the order choices are listed in.
 */
export function rankedPairs(profile: Profile): TallyResult {
	const n = profile.choices.length;
	const p = pairwiseMatrix(profile);
	const pairs: [number, number][] = [];
	for (let i = 0; i < n; i++)
		for (let j = 0; j < n; j++)
			if (i !== j && p[i][j] > p[j][i] && !same(p[i][j], p[j][i])) pairs.push([i, j]);
	const margin = ([i, j]: [number, number]) => p[i][j] - p[j][i];
	const strength = (q: [number, number]) => [margin(q), p[q[0]][q[1]]];
	pairs.sort((a, b) => margin(b) - margin(a) || p[b[0]][b[1]] - p[a[0]][a[1]]);
	const locked = Array.from({ length: n }, () => new Array(n).fill(false));
	const reaches = (from: number, to: number): boolean => {
		const seen = new Set([from]);
		const stack = [from];
		while (stack.length) {
			const x = stack.pop()!;
			if (x === to) return true;
			for (let y = 0; y < n; y++)
				if (locked[x][y] && !seen.has(y)) {
					seen.add(y);
					stack.push(y);
				}
		}
		return false;
	};
	for (let k = 0; k < pairs.length;) {
		const [m, w] = strength(pairs[k]);
		const group: [number, number][] = [];
		for (
			;
			k < pairs.length && same(strength(pairs[k])[0], m) && same(strength(pairs[k])[1], w);
			k++
		)
			group.push(pairs[k]);
		const fits = group.filter(([i, j]) => !reaches(j, i));
		for (const [i, j] of fits) locked[i][j] = true;
		const cyclic = fits.filter(([i, j]) => reaches(j, i));
		for (const [i, j] of cyclic) locked[i][j] = false;
	}
	const below = [...Array(n).keys()].map(
		(i) => [...Array(n).keys()].filter((j) => j !== i && reaches(i, j)).length
	);
	return { results: rankByScore(profile.choices, below), valid: nonBlank(profile.ballots) };
}

/** Most choices Kemeny-Young searches: its subset search grows as 2^n. */
export const KEMENY_MAX = 16;

/**
 * Kemeny-Young: the order that agrees with the most head-to-head preferences.
 * When several orders tie, every choice that heads one shares first place and
 * the rest follow one of them.
 */
export function kemenyYoung(profile: Profile): TallyResult {
	const n = profile.choices.length;
	const p = pairwiseMatrix(profile);
	const full = (1 << n) - 1;
	// best[T]: most agreement from ordering the choices outside T, below T
	const best = new Float64Array(1 << n);
	const gain = (c: number, rest: number) => {
		let g = 0;
		for (let j = 0; j < n; j++) if (j !== c && rest & (1 << j)) g += p[c][j];
		return g;
	};
	for (let t = full - 1; t >= 0; t--) {
		const rest = full & ~t;
		let b = -Infinity;
		for (let c = 0; c < n; c++)
			if (rest & (1 << c)) b = Math.max(b, gain(c, rest) + best[t | (1 << c)]);
		best[t] = b;
	}
	const optimal = (t: number) =>
		[...Array(n).keys()].filter(
			(c) => !(t & (1 << c)) && same(gain(c, full & ~t) + best[t | (1 << c)], best[t])
		);
	const heads = optimal(0);
	const order: number[] = [];
	let t = 0;
	while (t !== full) {
		const c = optimal(t)[0];
		order.push(c);
		t |= 1 << c;
	}
	const place = order.map((c) => (heads.includes(c) ? 0 : order.indexOf(c)));
	const results = rankByScore(
		profile.choices,
		[...Array(n).keys()].map((c) => -place[order.indexOf(c)])
	);
	for (const r of results) r.display = '';
	return { results, valid: nonBlank(profile.ballots) };
}

// --- Approval and score ballots ---

/** Approval: each ballot counts for every choice in its top group. */
export function approval(profile: Profile): TallyResult {
	const counts = new Array(profile.choices.length).fill(0);
	for (const b of profile.ballots) for (const c of b.ranking[0] ?? []) counts[c] += b.count;
	return { results: rankByScore(profile.choices, counts), valid: nonBlank(profile.ballots) };
}

/** Each choice's average score over the ballots that score it; a blank is skipped. */
function scoreAverages(profile: Profile): number[] {
	const n = profile.choices.length;
	const total = new Array(n).fill(0);
	const given = new Array(n).fill(0);
	for (const b of profile.ballots)
		b.scores?.forEach((s, c) => {
			if (s === null) return;
			total[c] += s * b.count;
			given[c] += b.count;
		});
	return total.map((t, c) => (given[c] ? t / given[c] : 0));
}

const scored = (profile: Profile) =>
	sum(profile.ballots.filter((b) => b.scores).map((b) => b.count));

/** Score voting: the highest average score wins (a blank is skipped, not a 0). */
export function scoreVoting(profile: Profile): TallyResult {
	return { results: rankByScore(profile.choices, scoreAverages(profile)), valid: scored(profile) };
}

/**
 * STAR: the two highest average scores (all tied at the cut) go to a runoff,
 * which the finalist scored higher on more ballots wins (ballots that leave
 * a finalist blank have no say); a tied runoff goes to the higher average.
 */
export function star(profile: Profile): IRVResult {
	const n = profile.choices.length;
	const totals = scoreAverages(profile);
	const valid = scored(profile);
	const order = [...Array(n).keys()].sort((a, b) => totals[b] - totals[a]);
	const cut = totals[order[Math.min(1, n - 1)]];
	const inFinal = totals.map((t) => t >= cut - EPS * Math.max(1, Math.abs(cut)));
	const finalists = order.filter((c) => inFinal[c]);
	// Runoff: head-to-head wins among the finalists, from the scores both were given
	const p = Array.from({ length: n }, () => new Array(n).fill(0));
	const preferred = new Array(n).fill(0);
	for (const b of profile.ballots) {
		const sc = b.scores;
		if (!sc) continue;
		for (const i of finalists)
			for (const j of finalists)
				if (sc[i] !== null && sc[j] !== null && sc[i]! > sc[j]!) p[i][j] += b.count;
		const given = finalists.filter((c) => sc[c] !== null);
		const best = Math.max(...given.map((c) => sc[c]!));
		const top = given.filter((c) => sc[c] === best);
		if (given.length > 1 && top.length === 1) preferred[top[0]] += b.count;
	}
	const runoff = new Array(n).fill(0);
	for (const i of finalists)
		for (const j of finalists)
			if (i !== j && p[i][j] > p[j][i] && !same(p[i][j], p[j][i])) runoff[i]++;
	const results: Result[] = profile.choices.map((text, i) => ({
		text,
		score: inFinal[i] ? preferred[i] : totals[i],
		index: i,
		rank: 0,
		...(inFinal[i] ? {} : { eliminatedRound: 1 })
	}));
	const key = (r: Result) => [Number(inFinal[r.index]), runoff[r.index], totals[r.index]];
	results.sort((a, b) => {
		const [ka, kb] = [key(a), key(b)];
		for (let k = 0; k < 3; k++) if (!same(ka[k], kb[k])) return kb[k] - ka[k];
		return a.index - b.index;
	});
	assignRanks(results, (a, b) => key(a).every((v, k) => same(v, key(b)[k])));
	return {
		results,
		valid,
		rounds: valid
			? [
					{ counts: totals, eliminated: order.filter((c) => !inFinal[c]) },
					{ counts: preferred, eliminated: [] }
				]
			: []
	};
}

/**
 * Majority judgment: each choice's grade is the highest score that more than
 * half of its graders give it or better (a blank is skipped). Equal grades
 * are split by the majority gauge: the larger of the shares grading above
 * (counts for) or below (counts against) that grade.
 */
export function majorityJudgment(profile: Profile): TallyResult {
	const n = profile.choices.length;
	const valid = scored(profile);
	const grade = new Array(n).fill(-Infinity);
	const gauge = new Array(n).fill(0);
	for (let c = 0; c < n; c++) {
		const marks = profile.ballots
			.flatMap((b) => (b.scores?.[c] != null ? [{ s: b.scores[c]!, w: b.count }] : []))
			.sort((a, b) => b.s - a.s);
		const graders = sum(marks.map((m) => m.w));
		let acc = 0;
		for (const m of marks) {
			acc += m.w;
			if (acc > graders / 2 + EPS) {
				grade[c] = m.s;
				break;
			}
		}
		const above = sum(marks.filter((m) => m.s > grade[c]).map((m) => m.w)) / (graders || 1);
		const below = sum(marks.filter((m) => m.s < grade[c]).map((m) => m.w)) / (graders || 1);
		gauge[c] = above > below ? above : -below;
	}
	const results: Result[] = profile.choices.map((text, i) => ({
		text,
		score: grade[i],
		index: i,
		rank: 0,
		display: Number.isFinite(grade[i])
			? `${fmt(grade[i])} (${gauge[i] >= 0 ? '+' : '−'}${Math.round(Math.abs(gauge[i]) * 100)}%)`
			: 'no grades'
	}));
	const key = (r: Result) => [grade[r.index], gauge[r.index]];
	results.sort((a, b) => {
		const [ka, kb] = [key(a), key(b)];
		for (let k = 0; k < 2; k++) if (!same(ka[k], kb[k])) return kb[k] - ka[k];
		return a.index - b.index;
	});
	assignRanks(results, (a, b) => key(a).every((v, k) => same(v, key(b)[k])));
	return { results, valid };
}

/** A count for display: whole numbers as is, others to two decimals. */
export function fmt(x: number): string {
	return Number.isInteger(Math.round(x * 1e6) / 1e6) ? String(Math.round(x)) : x.toFixed(2);
}
