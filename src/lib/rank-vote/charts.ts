// Rank Vote - the numbers behind the vote charts.

import { totalVoters, type Profile } from './ballots.js';
import { copeland, pairwiseMatrix, type Round } from './methods.js';

export interface Bar {
	index: number;
	label: string;
	value: number;
	/** Part of `value` gained this round (round charts only). */
	gained?: number;
	/** Out of the count, or already elected (round charts only). */
	out?: boolean;
	elected?: boolean;
}

export interface BarChart {
	title: string;
	bars: Bar[];
	/** Value of a full-width bar. */
	max: number;
	/** A line across the bars, such as a majority or a quota. */
	line?: { value: number; label: string };
	/** How a bar's value reads in its label. */
	unit: 'votes' | 'share' | 'score';
}

const byValue = (bars: Bar[]) => [...bars].sort((a, b) => b.value - a.value || a.index - b.index);

/** The headline bars: first choices, approvals or average scores. */
export function voteBars(profile: Profile): BarChart {
	const { choices, ballots, kind } = profile;
	const n = choices.length;
	const voters = totalVoters(profile);
	if (kind === 'score') {
		const total = new Array(n).fill(0);
		const given = new Array(n).fill(0);
		let max = 0;
		for (const b of ballots)
			b.scores?.forEach((s, c) => {
				if (s === null) return;
				total[c] += s * b.count;
				given[c] += b.count;
				max = Math.max(max, s);
			});
		return {
			title: 'Average score',
			unit: 'score',
			max: max || 1,
			bars: byValue(
				choices.map((label, i) => ({ index: i, label, value: given[i] ? total[i] / given[i] : 0 }))
			)
		};
	}
	const counts = new Array(n).fill(0);
	for (const b of ballots) {
		const top = b.ranking[0] ?? [];
		// Approval: every approved choice gets the voter; otherwise a tie splits them
		const share = kind === 'approval' ? b.count : b.count / top.length;
		for (const c of top) counts[c] += share;
	}
	const bars = byValue(choices.map((label, i) => ({ index: i, label, value: counts[i] })));
	return kind === 'approval'
		? { title: 'Voters approving each option', unit: 'share', max: voters, bars }
		: {
				title: 'First preferences',
				unit: 'votes',
				max: voters,
				bars,
				line: { value: voters / 2, label: 'Half the voters' }
			};
}

/** One round of a round-by-round count as bars: the votes held, those gained that round, and who is out. */
export function roundBars(
	choices: string[],
	rounds: Round[],
	r: number,
	line?: BarChart['line']
): BarChart {
	const before = rounds.slice(0, r);
	const elected = (c: number) => before.some((p) => p.elected?.includes(c));
	const gone = (c: number) => elected(c) || before.some((p) => p.eliminated.includes(c));
	const counts = rounds[r].counts;
	const prev = r > 0 ? rounds[r - 1].counts : null;
	const bars = choices.map((label, i) => ({
		index: i,
		label,
		value: gone(i) ? 0 : counts[i],
		gained: prev && !gone(i) ? Math.max(0, counts[i] - prev[i]) : 0,
		out: (gone(i) && !elected(i)) || rounds[r].eliminated.includes(i),
		elected: elected(i) || (rounds[r].elected?.includes(i) ?? false)
	}));
	const max = Math.max(...rounds.flatMap((x) => x.counts), line?.value ?? 0) || 1;
	return { title: `Round ${r + 1}`, unit: 'votes', max, bars: byValue(bars), line };
}

export interface Matrix {
	/** Choices in head-to-head order (most wins first). */
	order: number[];
	/** share[i][j]: of voters who rank i and j differently, the share preferring i (null on the diagonal or with no such voters). */
	share: (number | null)[][];
	/** Voters preferring i to j. */
	votes: number[][];
}

/** Head to head: for each pair, how many prefer one to the other. */
export function headToHead(profile: Profile): Matrix {
	const p = pairwiseMatrix(profile);
	const n = profile.choices.length;
	const order = copeland(profile).results.map((r) => r.index);
	const share = p.map((row, i) =>
		row.map((v, j) => (i === j || v + p[j][i] === 0 ? null : v / (v + p[j][i])))
	);
	return { order, share, votes: p.map((row) => row.slice(0, n)) };
}

export interface MeritProfile {
	/** Score bands, lowest first, with their labels. */
	bands: { label: string; from: number; to: number }[];
	/** Rows in order of median, each the share of its graders per band (summing to 1). */
	rows: { index: number; label: string; shares: number[]; graders: number }[];
}

/** Most bands a merit profile shows: more shades of one hue blur together. */
const MAX_BANDS = 6;

/** Each choice's spread of scores, banded into at most MAX_BANDS ranges (blanks skipped). */
export function meritProfile(profile: Profile, order: number[]): MeritProfile {
	const all = profile.ballots.flatMap((b) =>
		(b.scores ?? []).filter((s): s is number => s !== null)
	);
	const values = [...new Set(all)].sort((a, b) => a - b);
	const per = Math.ceil(values.length / MAX_BANDS) || 1;
	const bands: MeritProfile['bands'] = [];
	for (let k = 0; k < values.length; k += per) {
		const group = values.slice(k, k + per);
		const [from, to] = [group[0], group[group.length - 1]];
		bands.push({ label: from === to ? String(from) : `${from}–${to}`, from, to });
	}
	const bandOf = (s: number) => bands.findIndex((b) => s >= b.from && s <= b.to);
	const rows = order.map((index) => {
		const shares = new Array(bands.length).fill(0);
		let graders = 0;
		for (const b of profile.ballots) {
			const s = b.scores?.[index];
			if (s === null || s === undefined) continue;
			shares[bandOf(s)] += b.count;
			graders += b.count;
		}
		return {
			index,
			label: profile.choices[index],
			shares: shares.map((x) => (graders ? x / graders : 0)),
			graders
		};
	});
	return { bands, rows };
}
