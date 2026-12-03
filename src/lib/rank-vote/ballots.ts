// Rank Vote - the ballot model every counting method reads.
//
// A ballot is a weak order: groups of choice indices, best first. Choices in
// one group are tied; choices in no group are unranked and tie below every
// ranked choice. `count` is how many voters cast that ballot (it may be
// fractional in BLT files). Score ballots also keep the raw scores.

/** What the voters marked: a full or partial order, a set, numbers, or one choice. */
export type BallotKind = 'ranking' | 'approval' | 'score' | 'choice';

export interface Ballot {
	count: number;
	/** Groups of tied choice indices, best first. */
	ranking: number[][];
	/** Score ballots only: one score per choice, null when left blank. */
	scores?: (number | null)[];
	/** Where a file ballot came from, for the preview; merging drops it. */
	from?: { line: number; text: string };
}

export interface Profile {
	choices: string[];
	kind: BallotKind;
	ballots: Ballot[];
	/** Number of seats a file asks for (BLT, Condorcet Election Format). */
	seats?: number;
}

/** Most choices a file may hold: the runoff tie search keys rounds by a 31-bit mask. */
export const MAX_FILE_CHOICES = 30;

/** A ballot's ranking as a level per choice (0 = top group); unranked choices get n. */
export function levels(ballot: Ballot, n: number): number[] {
	const level = new Array(n).fill(n);
	ballot.ranking.forEach((group, g) => {
		for (const c of group) level[c] = g;
	});
	return level;
}

/** Total voters, weighting each ballot by its count. */
export function totalVoters(profile: Profile): number {
	return profile.ballots.reduce((s, b) => s + b.count, 0);
}

/**
 * Merge ballots that rank (and score) the same way, adding their counts, and
 * drop empty and zero-count ones. Large cast vote records shrink to their
 * distinct ballots, which every method then counts once.
 */
export function mergeBallots(ballots: Ballot[]): Ballot[] {
	const byKey = new Map<string, Ballot>();
	for (const b of ballots) {
		if (!(b.count > 0)) continue;
		const ranking = b.ranking.map((g) => [...g].sort((x, y) => x - y)).filter((g) => g.length);
		if (!ranking.length && !b.scores?.some((s) => s !== null)) continue;
		const key = JSON.stringify([ranking, b.scores ?? null]);
		const seen = byKey.get(key);
		if (seen) seen.count += b.count;
		else byKey.set(key, { count: b.count, ranking, ...(b.scores ? { scores: b.scores } : {}) });
	}
	return [...byKey.values()];
}

/** Score ballot to its ranking: higher scores first, blanks unranked. */
export function rankingFromScores(scores: (number | null)[]): number[][] {
	const distinct = [...new Set(scores.filter((s): s is number => s !== null))].sort(
		(a, b) => b - a
	);
	return distinct.map((v) => scores.flatMap((s, i) => (s === v ? [i] : [])));
}
