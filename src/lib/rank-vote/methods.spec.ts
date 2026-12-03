import { describe, it, expect } from 'vitest';
import { parseVoteFile } from './parse';
import type { Profile } from './ballots';
import { rankingFromScores } from './ballots';
import {
	plurality,
	instantRunoff,
	twoRound,
	coombs,
	bucklin,
	borda,
	baldwin,
	nanson,
	copeland,
	minimax,
	schulze,
	rankedPairs,
	kemenyYoung,
	pairwiseMatrix,
	approval,
	scoreVoting,
	star,
	majorityJudgment,
	type TallyResult,
	type IRVResult,
	type CondorcetResult
} from './methods';
import { METHODS, countAll, summarise, type Outcome } from './count';

const tennessee = parseVoteFile(`=Memph:[Memphis]
=Nash:[Nashville]
=Chat:[Chattanooga]
=Knox:[Knoxville]
42:Memph>Nash>Chat>Knox
26:Nash>Chat>Knox>Memph
15:Chat>Knox>Nash>Memph
17:Knox>Chat>Nash>Memph
`).profile!;

const cycleText = 'A > B > C\nB > C > A\nC > A > B\n';
const cycle = parseVoteFile(cycleText).profile!;

const truncated: Profile = {
	choices: ['A', 'B', 'C'],
	kind: 'ranking',
	ballots: [
		{ count: 2, ranking: [[0, 1], [2]] },
		{ count: 1, ranking: [[2]] }
	]
};

const approvalProfile: Profile = {
	choices: ['A', 'B', 'C'],
	kind: 'approval',
	ballots: [
		{ count: 2, ranking: [[0, 1]] },
		{ count: 1, ranking: [[2]] }
	]
};

const scoreProfile: Profile = {
	choices: ['A', 'B', 'C'],
	kind: 'score',
	ballots: [
		{ count: 1, scores: [5, 3, 0], ranking: rankingFromScores([5, 3, 0]) },
		{ count: 1, scores: [4, 5, 1], ranking: rankingFromScores([4, 5, 1]) },
		{ count: 1, scores: [0, 2, 5], ranking: rankingFromScores([0, 2, 5]) },
		{ count: 1, scores: [5, null, 2], ranking: rankingFromScores([5, null, 2]) }
	]
};

const winners = (p: Profile, fn: (p: Profile) => TallyResult | IRVResult | CondorcetResult) =>
	fn(p)
		.results.filter((r) => r.rank === 1)
		.map((r) => p.choices[r.index]);

const methodWinners = (p: Profile) =>
	countAll(p).map((o) => o.winners.map((i) => p.choices[i]).sort());

describe('Rank Vote - methods', () => {
	describe('Tennessee (ABIF)', () => {
		it('plurality elects Memphis with 42 first choices', () => {
			const result = plurality(tennessee);
			expect(result.valid).toBe(100);
			expect(winners(tennessee, plurality)).toEqual(['Memphis']);
			expect(result.results.find((r) => r.text === 'Memphis')?.score).toBe(42);
		});

		it('instant runoff elects Knoxville in 3 rounds', () => {
			const result = instantRunoff(tennessee);
			expect(winners(tennessee, instantRunoff)).toEqual(['Knoxville']);
			expect(result.rounds).toHaveLength(3);
		});

		it('two-round runoff elects Nashville', () => {
			expect(winners(tennessee, twoRound)).toEqual(['Nashville']);
		});

		it('coombs elects Nashville', () => {
			expect(winners(tennessee, coombs)).toEqual(['Nashville']);
		});

		it('bucklin elects Nashville', () => {
			expect(winners(tennessee, bucklin)).toEqual(['Nashville']);
		});

		it('borda gives Nashville 194 points and elects it', () => {
			const result = borda(tennessee);
			expect(winners(tennessee, borda)).toEqual(['Nashville']);
			expect(result.results.find((r) => r.text === 'Nashville')?.score).toBe(194);
		});

		it('baldwin, nanson, copeland, minimax, schulze, ranked pairs and kemeny-young elect Nashville', () => {
			for (const fn of [baldwin, nanson, copeland, minimax, schulze, rankedPairs, kemenyYoung]) {
				expect(winners(tennessee, fn)).toEqual(['Nashville']);
			}
		});

		it('copeland names Nashville the Condorcet winner with no cycle', () => {
			const result = copeland(tennessee) as CondorcetResult;
			expect(result.condorcetWinner).toBe(1);
			expect(result.cycle).toBe(false);
		});

		it('summarise names Nashville', () => {
			expect(summarise(tennessee, countAll(tennessee))?.headline).toBe('Nashville wins');
		});
	});

	describe('three-way cycle', () => {
		it('copeland reports a cycle with no Condorcet winner', () => {
			const result = copeland(cycle) as CondorcetResult;
			expect(result.condorcetWinner).toBeNull();
			expect(result.cycle).toBe(true);
			expect(result.results.map((r) => r.score)).toEqual([0, 0, 0]);
		});

		it('every method returns all three choices as winners', () => {
			for (const outcome of countAll(cycle)) {
				expect(outcome.winners).toHaveLength(3);
			}
		});
	});

	describe('relabelling invariance', () => {
		const relabel = (p: Profile): Profile => {
			const n = p.choices.length;
			const map = [...Array(n).keys()].map((c) => n - 1 - c);
			return {
				choices: [...p.choices].reverse(),
				kind: p.kind,
				ballots: p.ballots.map((b) => ({
					count: b.count,
					ranking: b.ranking.map((g) => g.map((c) => map[c]).sort((a, b) => a - b))
				})),
				...(p.seats !== undefined ? { seats: p.seats } : {})
			};
		};

		it('keeps the same winner names for every method', () => {
			for (const p of [cycle, tennessee]) {
				const before = methodWinners(p);
				const after = methodWinners(relabel(p));
				expect(after).toEqual(before);
			}
		});
	});

	describe('truncated ballots and ties', () => {
		it('plurality splits tied first preferences', () => {
			const result = plurality(truncated);
			expect(result.results.map((r) => [r.text, r.score])).toEqual([
				['A', 1],
				['B', 1],
				['C', 1]
			]);
		});

		it('borda shares points between tied and unranked choices', () => {
			const result = borda(truncated);
			expect(result.results.map((r) => [r.text, r.score])).toEqual([
				['A', 3.5],
				['B', 3.5],
				['C', 2]
			]);
		});

		it('pairwise matrix', () => {
			expect(pairwiseMatrix(truncated)).toEqual([
				[0, 0, 2],
				[0, 0, 2],
				[1, 1, 0]
			]);
		});
	});

	describe('approval', () => {
		it('scores and winners', () => {
			const result = approval(approvalProfile);
			expect(result.results.map((r) => [r.text, r.score])).toEqual([
				['A', 2],
				['B', 2],
				['C', 1]
			]);
			expect(winners(approvalProfile, approval)).toEqual(['A', 'B']);
			expect(summarise(approvalProfile, countAll(approvalProfile))?.headline).toBe(
				'No clear winner'
			);
		});
	});

	describe('score', () => {
		it('averages and majority judgment elect A; the STAR runoff elects B', () => {
			const averages = scoreVoting(scoreProfile);
			expect(averages.results.map((r) => r.text)).toEqual(['A', 'B', 'C']);
			expect(averages.results.map((r) => r.score)).toEqual([3.5, 10 / 3, 2]);
			expect(winners(scoreProfile, scoreVoting)).toEqual(['A']);
			// Finalists A and B: ballots 1-3 score both (A, B, B); ballot 4 left B blank and has no say
			expect(winners(scoreProfile, star)).toEqual(['B']);
			expect(winners(scoreProfile, majorityJudgment)).toEqual(['A']);
		});
	});

	describe('every method via METHODS', () => {
		it('covers all ranking/score kinds', () => {
			const ids = new Set(METHODS.map((m) => m.id));
			expect(ids).toEqual(
				new Set([
					'plurality',
					'two-round',
					'irv',
					'coombs',
					'bucklin',
					'borda',
					'baldwin',
					'nanson',
					'copeland',
					'minimax',
					'schulze',
					'ranked-pairs',
					'kemeny',
					'approval',
					'score',
					'star',
					'majority-judgment'
				])
			);
		});
	});

	describe('pairwiseMatrix export', () => {
		it('is exported from methods', () => {
			expect(typeof pairwiseMatrix).toBe('function');
		});
	});
});
