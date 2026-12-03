import { describe, it, expect } from 'vitest';
import { parseVoteFile } from './parse';
import { stv } from './stv';
import type { Profile } from './ballots';

const stvText = `4: Orange
2: Pear > Orange
8: Chocolate > Strawberry
4: Chocolate > Bonbon
1: Strawberry
1: Bonbon
`;

const profile = parseVoteFile(stvText).profile!;

const electedNames = (p: Profile, opts: Parameters<typeof stv>[1]) =>
	stv(p, opts).elected.map((i) => p.choices[i]);

describe('Rank Vote - STV', () => {
	it('parses the profile', () => {
		expect(profile.choices).toEqual(['Orange', 'Pear', 'Chocolate', 'Strawberry', 'Bonbon']);
		expect(profile.kind).toBe('ranking');
		expect(profile.ballots.map((b) => [b.count, b.ranking])).toEqual([
			[4, [[0]]],
			[2, [[1], [0]]],
			[8, [[2], [3]]],
			[4, [[2], [4]]],
			[1, [[3]]],
			[1, [[4]]]
		]);
	});

	it('gregory droop: quota 6, elects Chocolate, Orange, Strawberry in order', () => {
		const result = stv(profile, { seats: 3, transfer: 'gregory', quota: 'droop' });
		expect(result.quota).toBe(6);
		expect(electedNames(profile, { seats: 3, transfer: 'gregory', quota: 'droop' })).toEqual([
			'Chocolate',
			'Orange',
			'Strawberry'
		]);
		expect(result.rounds[1].counts[3]).toBe(5);
		expect(result.rounds[1].counts[4]).toBe(3);
	});

	it('gregory hare: elects Chocolate, Orange, Strawberry', () => {
		expect(electedNames(profile, { seats: 3, transfer: 'gregory', quota: 'hare' }).sort()).toEqual([
			'Chocolate',
			'Orange',
			'Strawberry'
		]);
	});

	it('meek droop: elects Chocolate, Orange, Strawberry', () => {
		expect(electedNames(profile, { seats: 3, transfer: 'meek', quota: 'droop' }).sort()).toEqual([
			'Chocolate',
			'Orange',
			'Strawberry'
		]);
	});

	it('meek hare: elects Chocolate, Orange, Strawberry', () => {
		expect(electedNames(profile, { seats: 3, transfer: 'meek', quota: 'hare' }).sort()).toEqual([
			'Chocolate',
			'Orange',
			'Strawberry'
		]);
	});

	it('seats 1 gregory droop elects Chocolate', () => {
		expect(electedNames(profile, { seats: 1, transfer: 'gregory', quota: 'droop' })).toEqual([
			'Chocolate'
		]);
	});

	it('elected choices rank ahead of non-elected choices', () => {
		const result = stv(profile, { seats: 3, transfer: 'gregory', quota: 'droop' });
		const elected = new Set(result.elected);
		const minElected = Math.min(...result.elected.map((i) => result.results[i].rank));
		const maxNonElected = Math.max(
			...result.results.filter((_, i) => !elected.has(i)).map((r) => r.rank)
		);
		expect(minElected).toBeLessThan(maxNonElected);
	});
});

describe('Rank Vote - STV transfer rules', () => {
	it('last parcel and whole ballots elect the food election like Gregory', () => {
		for (const transfer of ['last-parcel', 'cincinnati'] as const) {
			const r = stv(profile, { seats: 3, transfer, quota: 'droop' });
			expect(r.elected.map((c) => profile.choices[c])).toEqual([
				'Chocolate',
				'Orange',
				'Strawberry'
			]);
		}
	});

	it('whole ballots move Chocolate’s surplus as 4 and 2 whole ballots', () => {
		const r = stv(profile, { seats: 3, transfer: 'cincinnati', quota: 'droop' });
		const at = (name: string) => r.rounds[1].counts[profile.choices.indexOf(name)];
		// Surplus 6 of 12: every 2nd ballot, 4 of the 8 Chocolate > Strawberry and 2 of the 4 Chocolate > Bonbon
		expect(at('Strawberry')).toBe(5);
		expect(at('Bonbon')).toBe(3);
	});

	it('last parcel moves only the ballots that pushed a choice over the quota', () => {
		// Quota 8. D drops out and its 3 ballots (D > C > B) elect C with a surplus of 2.
		// Gregory moves 2/10 of all of C's ballots, so B gets 0.6 and A takes the last seat;
		// last parcel moves 2/3 of D's 3 ballots, so B gets 2, passes A and takes it.
		const p: Profile = {
			choices: ['A', 'B', 'C', 'D'],
			kind: 'ranking',
			ballots: [
				{ count: 5, ranking: [[1], [0]] },
				{ count: 6, ranking: [[0]] },
				{ count: 6, ranking: [[2], [3]] },
				{ count: 1, ranking: [[2]] },
				{ count: 3, ranking: [[3], [2], [1]] }
			]
		};
		const names = (transfer: 'gregory' | 'last-parcel') =>
			stv(p, { seats: 2, transfer, quota: 'droop' }).elected.map((c) => p.choices[c]);
		expect(names('gregory')).toEqual(['C', 'A']);
		expect(names('last-parcel')).toEqual(['C', 'B']);
	});
});
