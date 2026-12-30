import { describe, expect, it } from 'vitest';
import type { Row } from '#lib/qlever.js';
import {
	averageShares,
	cuisineOptions,
	foldRows,
	headliners,
	openingCuisine,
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
	it('counts a place tagged regional and local once', () => {
		const { unnamed, cuisines } = foldRows([
			row('DE', 'regional;local', 30, 3),
			row('DE', 'regional;pizza', 20),
			row('DE', 'local', 10)
		]).DE;
		expect(unnamed).toEqual([60, 3]);
		expect([cuisines.regional, cuisines.local]).toEqual([
			[50, 3],
			[40, 3]
		]);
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
		expect(p.cuisines.find((r) => r.id === 'pizza')).toMatchObject({
			places: 100,
			share: 100 / 339
		});
	});
	it('marks home cuisine and never lets it stand out; ranks neither regional nor local', () => {
		const p = profileOf(data, averageShares(data, 'all'), 'DE', 'all')!;
		expect(p.home).toMatchObject({ label: 'German', places: 150 });
		expect(p.unnamed).toEqual({ places: 40, share: 40 / 499 });
		expect(p.cuisines.map((r) => [r.id, r.home])).toEqual([
			['pizza', false],
			['german', true],
			['greek', false]
		]);
		expect(p.distinctive.map((r) => r.id)).toEqual(['pizza']);
	});
	it('finds nothing for a cuisine named like an object property, also in a saved answer', () => {
		const reread = JSON.parse(JSON.stringify(data)) as typeof data;
		for (const id of ['constructor', '__proto__', 'toString']) {
			expect(sharesByCountry(reread, id, 'all').map((r) => [r.places, r.share])).toEqual([
				[0, 0],
				[0, 0]
			]);
			expect(cuisineLabel(id).toLowerCase()).toContain(id.replace(/_/g, ' ').trim().toLowerCase());
		}
	});
	const distinctive = (rows: Row[]) => {
		const d = foldRows(rows);
		return profileOf(d, averageShares(d, 'all'), 'DE', 'all')!.distinctive.map((r) => r.id);
	};
	it('pulls small counts towards the average', () => {
		// Tibetan is twice its average and kebab 1.9 times, but on 10 places against 300.
		expect(
			distinctive([
				row('DE', 'pizza', 690),
				row('DE', 'kebab', 300),
				row('DE', 'tibetan', 10),
				row('GR', 'pizza', 990),
				row('GR', 'kebab', 10)
			])
		).toEqual(['kebab', 'tibetan']);
		// Just past 0.2 points over the average, which 300 places are too few to show.
		const close = (scale: number) => [
			row('DE', 'pizza', 270 * scale),
			row('DE', 'kebab', 30 * scale),
			row('GR', 'pizza', 9042),
			row('GR', 'kebab', 958)
		];
		expect(distinctive(close(1))).not.toContain('kebab');
		expect(distinctive(close(100))).toContain('kebab');
	});
	it('needs 10 places and 0.5% of the tagged ones to stand out', () => {
		const rare = (tagged: number, n: number) =>
			distinctive([
				row('DE', 'pizza', tagged - n),
				row('DE', 'tibetan', n),
				row('GR', 'pizza', 1000),
				// Too few places to be shown, enough to keep the value.
				row('FR', 'tibetan', 200)
			]);
		expect(rare(300, 9)).not.toContain('tibetan');
		expect(rare(300, 10)).toContain('tibetan');
		expect(rare(10_000, 49)).not.toContain('tibetan');
		expect(rare(10_000, 50)).toContain('tibetan');
	});
	it('takes chains out of home cuisine and of regional and local too', () => {
		const d = foldRows([
			row('DE', 'german', 100, 30),
			row('DE', 'regional', 50, 20),
			row('DE', 'local', 10, 5),
			row('DE', 'pizza', 300)
		]);
		const p = profileOf(d, averageShares(d, 'independent'), 'DE', 'independent')!;
		expect(p.home).toMatchObject({ places: 70, share: 70 / 405 });
		expect(p.unnamed).toEqual({ places: 35, share: 35 / 405 });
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
	it('opens the map on a headline cuisine that ten countries serve, else on pizza', () => {
		const others = 'AT BE CH CZ DK ES FI FR GB GR'.split(' ');
		const world = (served: number) =>
			foldRows([
				row('DE', 'pizza', 700),
				row('DE', 'bavarian', 100),
				row('DE', 'kebab', 200),
				...others.flatMap((cc, i) => [
					row(cc, 'pizza', 990),
					...(i < served ? [row(cc, 'kebab', 10)] : [])
				])
			]);
		const d = world(9);
		expect(headliners(profileOf(d, averageShares(d, 'all'), 'DE', 'all'))).toEqual([
			'bavarian',
			'kebab'
		]);
		expect(openingCuisine(d, 'DE', 'all')).toBe('kebab');
		expect(openingCuisine(world(8), 'DE', 'all')).toBe('pizza');
		expect(openingCuisine(d, 'NG', 'all')).toBe('pizza');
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
	// Each shade starts at its boundary, not just past it.
	const starts = [0.005, 0.01, 0.03, 0.1, 0.2, 0.3];
	expect(starts.map(stepOf)).toEqual([1, 2, 3, 4, 5, 6]);
	expect(starts.map((s) => stepOf(s - 1e-6))).toEqual([0, 1, 2, 3, 4, 5]);
	expect([0, 1].map(stepOf)).toEqual([0, 6]);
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
