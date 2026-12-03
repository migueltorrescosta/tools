// Rank Vote - which methods count which ballots, and the answer in words.

import type { BallotKind, Profile } from './ballots.js';
import {
	approval,
	baldwin,
	borda,
	bucklin,
	coombs,
	copeland,
	instantRunoff,
	KEMENY_MAX,
	kemenyYoung,
	majorityJudgment,
	minimax,
	nanson,
	plurality,
	rankedPairs,
	schulze,
	scoreVoting,
	star,
	twoRound,
	type CondorcetResult,
	type IRVResult,
	type TallyResult
} from './methods.js';

/** What each kind of ballot asked the voter, in a sentence. */
export const KIND_TEXT: Record<BallotKind, string> = {
	ranking: 'Ranked: each voter put the options in order.',
	approval: 'Approval: each voter picked every option they accept.',
	score: 'Scores: each voter gave each option a number.',
	choice: 'One pick: each voter picked one option.'
};

/** The kind of ballot in a word or two, for summary lines. */
export const KIND_SHORT: Record<BallotKind, string> = {
	ranking: 'ranked',
	approval: 'approval',
	score: 'scores',
	choice: 'one pick each'
};

export type MethodId =
	| 'plurality'
	| 'two-round'
	| 'irv'
	| 'coombs'
	| 'bucklin'
	| 'borda'
	| 'baldwin'
	| 'nanson'
	| 'copeland'
	| 'minimax'
	| 'schulze'
	| 'ranked-pairs'
	| 'kemeny'
	| 'approval'
	| 'score'
	| 'star'
	| 'majority-judgment';

export interface Method {
	id: MethodId;
	name: string;
	/** One line on how it counts, for the methods list. */
	rule: string;
	/** Heading of the score column. */
	score: string;
	/** A reference that explains the method. */
	ref: string;
	run: (p: Profile) => TallyResult | IRVResult | CondorcetResult;
	/** Ballot kinds it reads. */
	kinds: BallotKind[];
	/** Most choices it can count in reasonable time. */
	maxChoices?: number;
}

const ORDER: BallotKind[] = ['ranking', 'score'];

export const METHODS: Method[] = [
	{
		id: 'plurality',
		name: 'First Past The Post',
		rule: 'Most first preferences',
		score: 'First preferences',
		ref: 'https://en.wikipedia.org/wiki/First-past-the-post_voting',
		run: plurality,
		kinds: ['ranking', 'score', 'choice']
	},
	{
		id: 'two-round',
		name: 'Two-round runoff',
		rule: 'Top two meet in a runoff',
		score: 'Votes',
		ref: 'https://en.wikipedia.org/wiki/Two-round_system',
		run: twoRound,
		kinds: ORDER
	},
	{
		id: 'irv',
		name: 'Instant Runoff',
		rule: 'Last place drops out, round by round',
		score: 'Votes',
		ref: 'https://en.wikipedia.org/wiki/Instant-runoff_voting',
		run: instantRunoff,
		kinds: ORDER
	},
	{
		id: 'coombs',
		name: 'Coombs',
		rule: 'Most last places drops out, round by round',
		score: 'Last places',
		ref: 'https://en.wikipedia.org/wiki/Coombs%27_method',
		run: coombs,
		kinds: ORDER
	},
	{
		id: 'bucklin',
		name: 'Bucklin',
		rule: 'Add lower preferences until one has a majority',
		score: 'Votes',
		ref: 'https://en.wikipedia.org/wiki/Bucklin_voting',
		run: bucklin,
		kinds: ORDER
	},
	{
		id: 'borda',
		name: 'Borda Count',
		rule: 'Points for every place on every ballot',
		score: 'Points',
		ref: 'https://en.wikipedia.org/wiki/Borda_count',
		run: borda,
		kinds: ORDER
	},
	{
		id: 'baldwin',
		name: 'Baldwin',
		rule: 'Lowest Borda drops out, round by round',
		score: 'Points',
		ref: 'https://electowiki.org/wiki/Baldwin%27s_method',
		run: baldwin,
		kinds: ORDER
	},
	{
		id: 'nanson',
		name: 'Nanson',
		rule: 'Below-average Borda drops out, round by round',
		score: 'Points',
		ref: 'https://en.wikipedia.org/wiki/Nanson%27s_method',
		run: nanson,
		kinds: ORDER
	},
	{
		id: 'copeland',
		name: 'Copeland',
		rule: 'Best head-to-head record',
		score: 'Wins − losses',
		ref: 'https://en.wikipedia.org/wiki/Copeland%27s_method',
		run: copeland,
		kinds: ORDER
	},
	{
		id: 'minimax',
		name: 'Minimax',
		rule: 'Smallest worst head-to-head defeat',
		score: 'Worst defeat',
		ref: 'https://en.wikipedia.org/wiki/Minimax_Condorcet_method',
		run: minimax,
		kinds: ORDER
	},
	{
		id: 'schulze',
		name: 'Schulze',
		rule: 'Strongest chains of head-to-head wins',
		score: 'Beats',
		ref: 'https://en.wikipedia.org/wiki/Schulze_method',
		run: schulze,
		kinds: ORDER
	},
	{
		id: 'ranked-pairs',
		name: 'Ranked Pairs',
		rule: 'Lock in the biggest head-to-head wins first',
		score: 'Above',
		ref: 'https://en.wikipedia.org/wiki/Ranked_pairs',
		run: rankedPairs,
		kinds: ORDER
	},
	{
		id: 'kemeny',
		name: 'Kemeny-Young',
		rule: 'The order most ballots agree with',
		score: '',
		ref: 'https://en.wikipedia.org/wiki/Kemeny%E2%80%93Young_method',
		run: kemenyYoung,
		kinds: ORDER,
		maxChoices: KEMENY_MAX
	},
	{
		id: 'approval',
		name: 'Approval',
		rule: 'Most approvals',
		score: 'Approvals',
		ref: 'https://en.wikipedia.org/wiki/Approval_voting',
		run: approval,
		kinds: ['approval']
	},
	{
		id: 'score',
		name: 'Score',
		rule: 'Highest average score',
		score: 'Average',
		ref: 'https://en.wikipedia.org/wiki/Score_voting',
		run: scoreVoting,
		kinds: ['score']
	},
	{
		id: 'star',
		name: 'STAR',
		rule: 'Top two average scores meet in a runoff',
		score: 'Average, then runoff',
		ref: 'https://en.wikipedia.org/wiki/STAR_voting',
		run: star,
		kinds: ['score']
	},
	{
		id: 'majority-judgment',
		name: 'Majority judgment',
		rule: 'Best median score',
		score: 'Median',
		ref: 'https://en.wikipedia.org/wiki/Majority_judgment',
		run: majorityJudgment,
		kinds: ['score']
	}
];

/** Methods that can count this profile. */
export function methodsFor(profile: Profile): Method[] {
	return METHODS.filter(
		(m) => m.kinds.includes(profile.kind) && profile.choices.length <= (m.maxChoices ?? Infinity)
	);
}

export interface Outcome {
	method: Method;
	result: TallyResult | IRVResult | CondorcetResult;
	/** Choices sharing first place. */
	winners: number[];
}

export function countAll(profile: Profile): Outcome[] {
	return methodsFor(profile).map((method) => {
		const result = method.run(profile);
		const winners = result.tie ?? result.results.filter((r) => r.rank === 1).map((r) => r.index);
		return { method, result, winners };
	});
}

const names = (choices: string[], idx: number[]) => {
	const list = idx.map((i) => choices[i]);
	return list.length < 2
		? list.join('')
		: `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
};

/**
 * The result in words. Rankings: the Condorcet winner when there is one, else
 * the instant-runoff winner. Other ballots: the method made for them
 * (approval, score, most votes). Null with no votes.
 */
export function summarise(
	profile: Profile,
	outcomes: Outcome[]
): { headline: string; detail: string } | null {
	const by = (id: MethodId) => outcomes.find((o) => o.method.id === id);
	if (!outcomes.length || outcomes[0].result.valid === 0) return null;
	const { choices } = profile;
	if (profile.kind === 'ranking') {
		const condorcet = by('copeland')!.result as CondorcetResult;
		return rankingSummary(choices, condorcet, by('irv')!.result as IRVResult);
	}
	const primary = by(
		profile.kind === 'approval' ? 'approval' : profile.kind === 'score' ? 'score' : 'plurality'
	)!;
	const what =
		profile.kind === 'approval'
			? 'most approvals'
			: profile.kind === 'score'
				? 'highest average score'
				: 'most votes';
	if (primary.winners.length > 1)
		return {
			headline: 'No clear winner',
			detail: `${names(choices, primary.winners)} tie for the ${what}.`
		};
	const w = choices[primary.winners[0]];
	return { headline: `${w} wins`, detail: `${w} has the ${what}.` };
}

/** The ranking-ballot sentence: the Condorcet winner, else instant runoff. */
export function rankingSummary(
	choices: string[],
	condorcet: CondorcetResult,
	irv: IRVResult
): { headline: string; detail: string } | null {
	if (condorcet.valid === 0) return null;
	if (condorcet.condorcetWinner !== null) {
		const w = choices[condorcet.condorcetWinner];
		return { headline: `${w} wins`, detail: `${w} beats every other option head to head.` };
	}
	const firsts = irv.tie ?? irv.results.filter((r) => r.rank === 1).map((r) => r.index);
	const noneBeatsAll = 'No option beats every other head to head';
	if (firsts.length > 1)
		return {
			headline: 'No clear winner',
			detail: `${noneBeatsAll}, and instant runoff ends in a tie between ${names(choices, firsts)}.`
		};
	const w = choices[firsts[0]];
	return {
		headline: `${w} wins`,
		detail: `${noneBeatsAll}, so instant runoff decides: ${w} wins after ${irv.rounds.length} rounds.`
	};
}
