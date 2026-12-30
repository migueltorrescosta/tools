import { describe, expect, it } from 'vitest';
import {
	citiesQuery,
	coordinates,
	namePattern,
	readCities,
	readRegions,
	writeRegion
} from './cities';

const osm = (path: string) => `https://www.openstreetmap.org/${path}`;
const finds = (typed: string, name: string) => new RegExp(namePattern(typed), 'iu').test(name);

describe('namePattern', () => {
	it('finds accented names typed plainly', () => {
		expect(finds('sao p', 'São Paulo')).toBe(true);
		expect(finds('koln', 'Köln')).toBe(true);
		expect(finds('lodz', 'Łódź')).toBe(true);
		expect(finds('stoke on', 'Stoke-on-Trent')).toBe(true);
		expect(finds("l'aq", 'L’Aquila')).toBe(true);
	});
	it('starts at the start, and takes signs as they are', () => {
		expect(finds('york', 'New York')).toBe(false);
		expect(finds('a.b', 'axb')).toBe(false);
		expect(() => finds('a(b[c*', 'x')).not.toThrow();
	});
	it('takes scripts with combining marks, and accents typed as such', () => {
		// The server refuses an escape before anything but an ASCII sign.
		for (const name of ['दिल्ली', 'กรุงเทพ', 'சென்னை', 'ঢাকা', 'São', 'e\u0301vora'])
			expect(namePattern(name), name).not.toContain('\\');
		expect(finds('दिल्', 'दिल्ली')).toBe(true);
		expect(finds('e\u0301vora', 'Évora')).toBe(true);
	});
	it('takes Turkish capitals, dotted and not', () => {
		for (const typed of ['İstanbul', 'İSTANBUL', 'istanbul', 'I\u0307stanbul']) {
			expect(finds(typed, 'İstanbul'), typed).toBe(true);
			expect(namePattern(typed), typed).not.toContain('\u0307');
		}
		expect(finds('İzmir', 'İzmir')).toBe(true);
		expect(finds('ığdır', 'Iğdır')).toBe(true);
	});
	it('keeps to an accent that was typed', () => {
		expect(finds('são', 'Sao')).toBe(false);
	});
	it('cannot leave the query’s string', () => {
		expect(citiesQuery('a" } #')).toContain('\\\\\\"');
	});
});

describe('readCities', () => {
	const row = (id: string, name: string, en: string | null, pop: string | null, at: string) => [
		osm(id),
		name,
		en,
		pop,
		`POINT(${at})`
	];
	it('lists a city mapped as a point and as an outline once, at the point', () => {
		const cities = readCities([
			row('relation/9', 'Lisbon', null, '9711', '-70.10 44.03'),
			row('node/8', 'Lisbon', null, '9711', '-70.06 43.997'),
			row('node/1', 'Lisbon', null, '2233', '-91.385 41.921')
		]);
		expect(cities.map((c) => c.id)).toEqual([osm('node/8'), osm('node/1')]);
		expect(cities[0].lon).toBe(-70.06);
	});
	it('gives the English name first and keeps the local one', () => {
		const [c] = readCities([row('node/1', 'Lisboa', 'Lisbon', '658236', '-9.13 38.7')]);
		expect(c).toMatchObject({ name: 'Lisbon', local: 'Lisboa', population: 658236 });
	});
	it('takes the first of several local names', () => {
		const [c] = readCities([
			row('node/1', 'Iqaluktuuttiaq;Cambridge Bay', 'Cambridge Bay', null, '-105 69')
		]);
		expect(c).toMatchObject({ name: 'Cambridge Bay', local: 'Iqaluktuuttiaq' });
	});
	it('skips rows it cannot use', () => {
		expect(readCities([['javascript:x', 'X', null, null, 'POINT(1 1)']])).toEqual([]);
		expect(readCities([row('node/1', 'X', null, null, '')])).toEqual([]);
	});
});

it('joins a region and its country, and drops a region of the same name', () => {
	const regions = readRegions([
		['a', '2', 'United States', 'United States'],
		['a', '4', 'Maine', null],
		['b', '4', 'Singapore', null],
		['b', '2', 'Singapore', null]
	]);
	expect(['a', 'b'].map((id) => writeRegion(regions.get(id)!))).toEqual([
		'Maine, United States',
		'Singapore'
	]);
});

it('writes coordinates with their side', () => {
	expect(coordinates({ lat: -23.55, lon: -46.633 })).toBe('23.55° S, 46.63° W');
});
