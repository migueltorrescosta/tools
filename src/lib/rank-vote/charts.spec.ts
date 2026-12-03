import { describe, expect, it } from 'vitest';
import { parseVoteFile } from './parse';
import { headToHead, meritProfile, roundBars, voteBars } from './charts';
import { instantRunoff } from './methods';

const tennessee = parseVoteFile(`=Memph:[Memphis]
=Nash:[Nashville]
=Chat:[Chattanooga]
=Knox:[Knoxville]
42:Memph>Nash>Chat>Knox
26:Nash>Chat>Knox>Memph
15:Chat>Knox>Nash>Memph
17:Knox>Chat>Nash>Memph
`).profile!;

describe('Rank Vote - charts', () => {
	it('first preferences: sorted bars with a half-way line', () => {
		const c = voteBars(tennessee);
		expect(c.title).toBe('First preferences');
		expect(c.bars.map((b) => [b.label, b.value])).toEqual([
			['Memphis', 42],
			['Nashville', 26],
			['Knoxville', 17],
			['Chattanooga', 15]
		]);
		expect(c.max).toBe(100);
		expect(c.line).toEqual({ value: 50, label: 'Half the voters' });
	});

	it('approval: every approved choice counts the voter', () => {
		const p = parseVoteFile('Name\tA\tB\nAnn\tx\tx\nBen\tx\t\n').profile!;
		const c = voteBars(p);
		expect(c.unit).toBe('share');
		expect(c.bars.map((b) => [b.label, b.value])).toEqual([
			['A', 2],
			['B', 1]
		]);
		expect(c.max).toBe(2);
	});

	it('scores: averages, a blank counting 0 unless skipped', () => {
		const text = 'voter;A;B\nAnn;5;1\nBen;3;\n';
		const c = voteBars(parseVoteFile(text).profile!);
		expect(c.bars.map((b) => [b.label, b.value])).toEqual([
			['A', 4],
			['B', 0.5]
		]);
		const skip = voteBars(parseVoteFile(text, { blanks: 'skip' }).profile!);
		expect(skip.bars.map((b) => [b.label, b.value])).toEqual([
			['A', 4],
			['B', 1]
		]);
		expect(c.max).toBe(5);
	});

	it('rounds: the votes gained since the round before, and who is out', () => {
		const irv = instantRunoff(tennessee);
		const last = roundBars(tennessee.choices, irv.rounds, irv.rounds.length - 1);
		const knox = last.bars.find((b) => b.label === 'Knoxville')!;
		expect(knox.value).toBe(58);
		expect(knox.gained).toBe(58 - irv.rounds[irv.rounds.length - 2].counts[3]);
		expect(last.bars.find((b) => b.label === 'Chattanooga')!.out).toBe(true);
	});

	it('head to head: the share preferring the row, in Copeland order', () => {
		const m = headToHead(tennessee);
		expect(tennessee.choices[m.order[0]]).toBe('Nashville');
		// Nashville over Memphis: 58 of 100
		expect(m.share[1][0]).toBeCloseTo(0.58);
		expect(m.share[0][1]).toBeCloseTo(0.42);
		expect(m.share[2][2]).toBeNull();
	});

	it('merit profile: at most six score bands, shares per choice sum to 1', () => {
		const rows = ['voter,A,B', ...[...Array(11).keys()].map((s) => `V${s},${s},${10 - s}`)].join(
			'\n'
		);
		const p = parseVoteFile(rows).profile!;
		const mp = meritProfile(p, [0, 1]);
		expect(mp.bands.length).toBeLessThanOrEqual(6);
		expect(mp.bands[0].from).toBe(0);
		expect(mp.bands[mp.bands.length - 1].to).toBe(10);
		for (const r of mp.rows) expect(r.shares.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
	});
});
