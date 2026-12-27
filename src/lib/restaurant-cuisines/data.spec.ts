import { describe, expect, it } from 'vitest';
import type { Row } from '#lib/qlever.js';
import {
	averageShares,
	cuisineOptions,
	foldRows,
	formatShare,
	profileOf,
	sharesByCountry,
	shownCountries,
	stepOf
} from './data.js';
import outlines from './outlines.json';
import { cuisineLabel, homeCuisines, inSentence, splitCuisines } from './vocabulary.js';

const row = (cc: string, c: string | null, n: number, chains = 0): Row => [
	cc,
	c,
	String(n),
	String(chains)
];

describe('splitCuisines', () => {
	it('splits on ; and merges spellings, counting each cuisine once', () => {
		expect(splitCuisines('Noodles; noodle ;Fish-and Chips;;ラーメン')).toEqual([
			'noodle',
			'fish_and_chips',
			'ramen'
		]);
		expect(splitCuisines(' ; ')).toEqual([]);
	});
});

const data = foldRows([
	row('DE', null, 500, 100),
	row('DE', 'german', 100, 10),
	row('DE', 'german;pizza', 50),
	row('DE', 'pizza', 200, 150),
	row('DE', 'greek', 100),
	row('DE', 'regional', 40),
	row('DE', 'swabian;maultaschen', 9),
	row('GR', 'greek', 300),
	row('GR', 'pizza', 100, 20),
	row('FR', 'pizza', 299)
]);

describe('foldRows', () => {
	it('counts untagged places in the total only, and a place with two cuisines once', () => {
		expect(data.DE.places).toEqual([999, 260]);
		expect(data.DE.tagged).toEqual([499, 160]);
		expect(data.DE.cuisines.pizza).toEqual([250, 150]);
	});
	it('counts home cuisine by place', () => {
		expect(data.DE.home).toEqual([150, 10]);
	});
	it('drops values too rare to show', () => {
		expect(data.DE.cuisines.swabian).toBeUndefined();
	});
	it('refuses rows that are not counts', () => {
		expect(() => foldRows([['DE', 'pizza', 'many', '0']])).toThrow();
		expect(() => foldRows([['DE', 'pizza']])).toThrow();
	});
	it('survives a cuisine named like an object property', () => {
		expect(foldRows([row('DE', 'constructor', 200)]).DE.cuisines.constructor).toEqual([200, 0]);
	});
});

describe('shares', () => {
	it('shows countries from 300 tagged places in the scope', () => {
		expect(shownCountries(data, 'all')).toEqual(['DE', 'GR']);
		expect(profileOf(data, averageShares(data, 'all'), 'FR', 'all')).toBeNull();
		expect(profileOf(data, averageShares(data, 'all'), 'XX', 'all')).toBeNull();
	});
	it('weighs each shown country the same', () => {
		expect(averageShares(data, 'all').get('pizza')).toBeCloseTo((250 / 499 + 100 / 400) / 2);
	});
	it('takes chains out of the count and of the tagged places', () => {
		const p = profileOf(data, averageShares(data, 'independent'), 'DE', 'independent')!;
		expect([p.places, p.tagged]).toEqual([739, 339]);
		expect(p.common.find((r) => r.id === 'pizza')).toMatchObject({ places: 100, share: 100 / 339 });
	});
	it('keeps home cuisine out of both lists, and regional out of what stands out', () => {
		const p = profileOf(data, averageShares(data, 'all'), 'DE', 'all')!;
		expect(p.home).toMatchObject({ label: 'German', places: 150 });
		expect(p.common.map((r) => r.id)).toEqual(['pizza', 'greek', 'regional']);
		expect(p.distinctive.map((r) => r.id)).toEqual(['pizza']);
	});
	it('does not let a few rare places win', () => {
		const d = foldRows([
			row('DE', 'pizza', 5000),
			row('DE', 'kebab', 4000),
			row('DE', 'tibetan', 12),
			row('GR', 'pizza', 5000)
		]);
		const p = profileOf(d, averageShares(d, 'all'), 'DE', 'all')!;
		expect(p.distinctive.map((r) => r.id)).toEqual(['kebab']);
	});
	it('ranks countries for one cuisine', () => {
		expect(sharesByCountry(data, 'greek', 'all').map((r) => r.cc)).toEqual(['GR', 'DE']);
		expect(sharesByCountry(data, 'unheard_of', 'all').every((r) => r.share === 0)).toBe(true);
	});
	it('offers cuisines with 100 places', () => {
		expect(cuisineOptions(data).map((o) => o.value)).toEqual(['german', 'greek', 'pizza']);
	});
});

it('formats shares and shades them', () => {
	expect([0, 0.0004, 0.0123, 0.146].map(formatShare)).toEqual(['0%', '<0.1%', '1.2%', '15%']);
	expect([0, 0.005, 0.02, 0.9].map(stepOf)).toEqual([0, 1, 2, 5]);
});

describe('words and shapes', () => {
	it('names cuisines and countries', () => {
		expect(cuisineLabel('fish_and_chips')).toBe('Fish and chips');
		expect(inSentence('NL')).toBe('the Netherlands');
	});
	it('names home cuisines by the merged spelling', () => {
		for (const cc of Object.keys(outlines.shapes))
			for (const id of homeCuisines(cc)) expect(splitCuisines(id), cc).toEqual([id]);
	});
	it('draws the countries whose codes map sources often lack, and folds in territories', () => {
		const codes = Object.keys(outlines.shapes);
		expect(codes).toEqual(expect.arrayContaining(['FR', 'NO', 'XK', 'TW', 'HK', 'IN', 'CN']));
		for (const cc of ['PR', 'NC', 'AX', '-99']) expect(codes).not.toContain(cc);
		expect(codes.every((cc) => /^[A-Z]{2}$/.test(cc))).toBe(true);
	});
});
