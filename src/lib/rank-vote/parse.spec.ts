import { describe, it, expect } from 'vitest';
import { parseVoteFile, ordinalValue } from './parse';

const bltText = `4 2
-2
3 1 3 4 0
4 1 3 2 0
2 4 1 3 0
1 2 0
2 2 4 3 1 0
1 3 4 2 0
0
"Adam"
"Basil"
"Charlotte"
"Donald"
"Title"
`;

const preflibNew = `# DATA TYPE: soi
# NUMBER ALTERNATIVES: 3
# ALTERNATIVE NAME 1: Ann
# ALTERNATIVE NAME 2: Ben
# ALTERNATIVE NAME 3: Cy
5: 1,2,3
3: 2,1
2: 3
`;

const preflibOld = `3
1,Ann
2,Ben
3,Cy
10,10,3
5,1,2,3
3,2,{1,3}
2,3,1,2
`;

const cefText = `#/Candidates: Alice ; Bob ; Carol
#/Number of Seats: 2
Alice > Bob > Carol * 5
Bob > Alice * 3
tagA || Carol > Alice = Bob * 4
/EMPTY_RANKING/ * 1
`;

const googleForms = `Timestamp,Email Address,Rank the options [Pizza],Rank the options [Sushi],Rank the options [Tacos]
2026/01/01 10:00:00,a@x.com,1st choice,2nd choice,3rd choice
2026/01/01 10:01:00,b@x.com,3rd choice,1st choice,2nd choice
`;

const cvrText = `RowNumber,BallotID,Precinct,Choice_1,Choice_2,Choice_3
1,a1,P1,Alice,Bob,undervote
2,a2,P1,Bob,overvote,Carol
3,a3,P2,Carol,Carol,Alice
4,a4,P2,skipped,Alice,Bob
5,a5,P2,Alice,,
`;

const aggregated = `Count,1st,2nd,3rd
42,Memphis,Nashville,Chattanooga
26,Nashville,Chattanooga,Memphis
`;

const totals = `Candidate,Votes
Alice,120
Bob,95
Carol,30
`;

const approvalTsv = `Name\tAlice\tBob\tCarol
Ann\tx\t\tx
Ben\t\tx\t
Cat\tx\tx\tx
`;

const scores = `voter;Alice;Bob;Carol
v1;5;3;0
v2;4;5;1
v3;0;2;5
v4;5;;2
`;

const checkbox = `Timestamp,Which options do you approve?
1/1/2026,"Pizza, Tacos"
1/1/2026,Sushi
`;

const msForms = `ID,Start time,Rank the options
1,1/1/26,Pizza;Sushi;Tacos;
2,1/1/26,Tacos;Pizza;Sushi;
`;

describe('Rank Vote - parse', () => {
	describe('BLT', () => {
		it('reads withdrawn choices, seats and ballots', () => {
			const out = parseVoteFile(bltText);
			expect(out.options.format).toBe('blt');
			const p = out.profile!;
			expect(p.kind).toBe('ranking');
			expect(p.choices).toEqual(['Adam', 'Charlotte', 'Donald']);
			expect(p.seats).toBe(2);
			expect(out.notes.some((n) => n.includes('Withdrawn and left out: Basil'))).toBe(true);
			expect(out.notes.some((n) => n.includes('Title: Title'))).toBe(true);
			expect(p.ballots.map((b) => [b.count, b.ranking])).toEqual([
				[3, [[0], [1], [2]]],
				[4, [[0], [1]]],
				[2, [[2], [0], [1]]],
				[2, [[2], [1], [0]]],
				[1, [[1], [2]]]
			]);
			const total = p.ballots.reduce((s, b) => s + b.count, 0);
			expect(total).toBe(12);
			expect(p.ballots).toHaveLength(5);
		});
	});

	describe('PrefLib new', () => {
		it('reads named alternatives and ranked ballots', () => {
			const out = parseVoteFile(preflibNew);
			expect(out.options.format).toBe('preflib');
			const p = out.profile!;
			expect(p.kind).toBe('ranking');
			expect(p.choices).toEqual(['Ann', 'Ben', 'Cy']);
			expect(p.ballots.map((b) => [b.count, b.ranking])).toEqual([
				[5, [[0], [1], [2]]],
				[3, [[1], [0]]],
				[2, [[2]]]
			]);
		});
	});

	describe('PrefLib old', () => {
		it('reads the numbered layout with tied groups', () => {
			const out = parseVoteFile(preflibOld);
			expect(out.options.format).toBe('preflib');
			const p = out.profile!;
			expect(p.kind).toBe('ranking');
			expect(p.choices).toEqual(['Ann', 'Ben', 'Cy']);
			expect(p.ballots.map((b) => [b.count, b.ranking])).toContainEqual([3, [[1], [0, 2]]]);
		});
	});

	describe('Condorcet Election Format', () => {
		it('reads seats, weighted lines and ties', () => {
			const out = parseVoteFile(cefText);
			expect(out.options.format).toBe('lines');
			const p = out.profile!;
			expect(p.kind).toBe('ranking');
			expect(p.choices).toEqual(['Alice', 'Bob', 'Carol']);
			expect(p.seats).toBe(2);
			expect(p.ballots.map((b) => [b.count, b.ranking])).toEqual([
				[5, [[0], [1], [2]]],
				[3, [[1], [0]]],
				[4, [[2], [0, 1]]]
			]);
			expect(out.skipped).toHaveLength(0);
		});

		it('skips lines naming undeclared choices', () => {
			const out = parseVoteFile(`#/Candidates: Alice ; Bob
Dave > Alice`);
			expect(out.options.format).toBe('lines');
			expect(out.profile).toBeNull();
			expect(out.skipped.some((s) => s.text === 'Dave > Alice')).toBe(true);
		});
	});

	describe('Google Forms grid', () => {
		it('detects mark columns, roles and options', () => {
			const out = parseVoteFile(googleForms);
			expect(out.options.format).toBe('table');
			expect(out.options.roles).toEqual(['ignore', 'ignore', 'mark', 'mark', 'mark']);
			expect(out.options.marks).toBe('rank');
			const p = out.profile!;
			expect(p.kind).toBe('ranking');
			expect(p.choices).toEqual(['Pizza', 'Sushi', 'Tacos']);
			expect(p.ballots.map((b) => [b.count, b.ranking])).toEqual([
				[1, [[0], [1], [2]]],
				[1, [[1], [2], [0]]]
			]);
		});
	});

	describe('Cast vote record', () => {
		it('maps rank columns, skips overvoted ranks and repeats', () => {
			const out = parseVoteFile(cvrText);
			expect(out.options.format).toBe('table');
			expect(out.options.roles).toEqual(['ignore', 'ignore', 'ignore', 'rank', 'rank', 'rank']);
			const p = out.profile!;
			expect(p.kind).toBe('ranking');
			expect(p.choices).toEqual(['Alice', 'Bob', 'Carol']);
			expect(p.ballots.map((b) => [b.count, b.ranking])).toEqual([
				[2, [[0], [1]]],
				[1, [[1], [2]]],
				[1, [[2], [0]]],
				[1, [[0]]]
			]);
			expect(out.notes.some((n) => n.includes('overvote'))).toBe(true);
			// Every row as read, before identical ballots merge, keeps its line
			expect(out.read.map((b) => b.from?.line)).toEqual([2, 3, 4, 5, 6]);
			expect(out.read[1].from?.text).toBe('2, a2, P1, Bob, overvote, Carol');
		});
	});

	describe('Aggregated with count', () => {
		it('reads the count column and ranked columns', () => {
			const out = parseVoteFile(aggregated);
			expect(out.options.format).toBe('table');
			expect(out.options.roles).toEqual(['count', 'rank', 'rank', 'rank']);
			const p = out.profile!;
			expect(p.kind).toBe('ranking');
			expect(p.choices).toEqual(['Memphis', 'Nashville', 'Chattanooga']);
			expect(p.ballots.map((b) => [b.count, b.ranking])).toEqual([
				[42, [[0], [1], [2]]],
				[26, [[1], [2], [0]]]
			]);
		});
	});

	describe('Totals', () => {
		it('reads a count column and gives a choice kind', () => {
			const out = parseVoteFile(totals);
			expect(out.options.format).toBe('table');
			expect(out.options.roles).toEqual(['rank', 'count']);
			const p = out.profile!;
			expect(p.kind).toBe('choice');
			expect(p.choices).toEqual(['Alice', 'Bob', 'Carol']);
			expect(p.ballots.map((b) => [b.count, b.ranking])).toEqual([
				[120, [[0]]],
				[95, [[1]]],
				[30, [[2]]]
			]);
		});
	});

	describe('Approval TSV', () => {
		it('detects tab delimiter, approval marks and ballots', () => {
			const out = parseVoteFile(approvalTsv);
			expect(out.options.format).toBe('table');
			expect(out.options.delimiter).toBe('\t');
			expect(out.options.marks).toBe('approval');
			const p = out.profile!;
			expect(p.kind).toBe('approval');
			expect(p.choices).toEqual(['Alice', 'Bob', 'Carol']);
			expect(p.ballots.map((b) => [b.count, b.ranking])).toEqual([
				[1, [[0, 2]]],
				[1, [[1]]],
				[1, [[0, 1, 2]]]
			]);
		});
	});

	describe('Scores with semicolons', () => {
		it('detects semicolon delimiter, score marks and blank scores', () => {
			const out = parseVoteFile(scores);
			expect(out.options.format).toBe('table');
			expect(out.options.delimiter).toBe(';');
			expect(out.options.marks).toBe('score');
			const p = out.profile!;
			expect(p.kind).toBe('score');
			expect(p.choices).toEqual(['Alice', 'Bob', 'Carol']);
			// A blank scores 0 by default, as in the standard Score and STAR rules
			expect(out.options.blanks).toBe('zero');
			expect(p.ballots[p.ballots.length - 1].scores).toEqual([5, 0, 2]);
			// Skipped on request: the blank stays empty and the choice unranked
			const skipped = parseVoteFile(scores, { blanks: 'skip' }).profile!;
			const last = skipped.ballots[skipped.ballots.length - 1];
			expect(last.scores).toEqual([5, null, 2]);
			expect(last.ranking).toEqual([[0], [2]]);
			expect(skipped.ballots.map((b) => b.scores)).toEqual([
				[5, 3, 0],
				[4, 5, 1],
				[0, 2, 5],
				[5, null, 2]
			]);
		});
	});

	describe('Checkbox list', () => {
		it('detects a list column as approval', () => {
			const out = parseVoteFile(checkbox);
			expect(out.options.format).toBe('table');
			expect(out.options.roles).toEqual(['ignore', 'list']);
			expect(out.options.lists).toBe('approval');
			const p = out.profile!;
			expect(p.kind).toBe('approval');
		});
	});

	describe('Microsoft Forms ranking', () => {
		it('detects a list column as a ranking', () => {
			const out = parseVoteFile(msForms);
			expect(out.options.format).toBe('table');
			expect(out.options.lists).toBe('ranking');
			const p = out.profile!;
			expect(p.kind).toBe('ranking');
		});
	});

	describe('Overrides', () => {
		it('ignoring a mark column drops its choices', () => {
			const out = parseVoteFile(googleForms, {
				roles: ['ignore', 'ignore', 'ignore', 'mark', 'mark']
			});
			expect(out.options.format).toBe('table');
			expect(out.options.roles).toEqual(['ignore', 'ignore', 'ignore', 'mark', 'mark']);
			const p = out.profile!;
			expect(p.choices).toEqual(['Sushi', 'Tacos']);
		});
	});

	describe('Errors', () => {
		it('reports an error for a single line', () => {
			const out = parseVoteFile('just one line');
			expect(out.profile).toBeNull();
			expect(out.error).toBeTruthy();
		});

		it('reports too many choices', () => {
			const many = Array.from({ length: 31 }, (_, i) => `A${i + 1}`).join(' > ');
			const out = parseVoteFile(many);
			expect(out.profile).toBeNull();
			expect(out.error).toContain('Too many options');
		});
	});

	describe('ordinalValue', () => {
		it.each([
			['1st', 1],
			['Second choice', 2],
			['Rank 3', 3],
			['pizza', null]
		])('parses %s to %i', (input, expected) => {
			expect(ordinalValue(input)).toBe(expected);
		});
	});
});

describe('Rank Vote - parse: vote numbers and counts', () => {
	it('reads "N people voted this way" rows: a Votes count beside preference columns', () => {
		const out = parseVoteFile(
			'Votes,1st choice,2nd choice,3rd choice\n42,Pizza,Sushi,Tacos\n26,Sushi,Tacos,Pizza\n'
		);
		expect(out.options.roles).toEqual(['count', 'rank', 'rank', 'rank']);
		expect(out.profile!.ballots.map((b) => [b.count, b.ranking])).toEqual([
			[42, [[0], [1], [2]]],
			[26, [[1], [2], [0]]]
		]);
	});

	it('reads one column per option with a vote number first: 57,3,2,1 ranks C, B, A', () => {
		const rows = ['Vote,A,B,C', '12,1,2,3', '57,3,2,1', '60,2,1,3'];
		const out = parseVoteFile(rows.join('\n'));
		expect(out.options.roles).toEqual(['ignore', 'mark', 'mark', 'mark']);
		expect(out.options.marks).toBe('rank');
		const vote57 = out.read.find((b) => b.from?.text.startsWith('57'))!;
		expect(vote57.ranking).toEqual([[2], [1], [0]]);
	});

	it('takes a column of 1, 2, 3, ... as row numbers even under a count-like header', () => {
		const rows = ['#,A,B', ...[1, 2, 3, 4, 5].map((i) => `${i},${i % 2 ? 'x' : ''},x`)];
		expect(parseVoteFile(rows.join('\n')).options.roles[0]).toBe('ignore');
	});
});
