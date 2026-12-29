import { describe, expect, it } from 'vitest';
import { PATHS, ROADS } from './network';
import { literal, placesQuery, readPlaces, readTag, streetsQuery } from './query';

const box = { west: -9.2, south: 38.7, east: -9.1, north: 38.75 };

describe('readTag', () => {
	it('reads key=value, keys with a colon and values with spaces or an equals sign', () => {
		expect(readTag(' shop = bakery ')).toEqual({ tag: { key: 'shop', value: 'bakery' } });
		expect(readTag('diet:vegan=yes')).toEqual({ tag: { key: 'diet:vegan', value: 'yes' } });
		expect(readTag('name=A = "B"')).toEqual({ tag: { key: 'name', value: 'A = "B"' } });
	});
	it('takes a word without = for a search', () => {
		expect(readTag('bakery')).toBeNull();
	});
	it('says what is wrong with half a tag, * and odd characters', () => {
		for (const bad of [
			'shop=',
			'=bakery',
			'shop=*',
			'a b=c',
			'a>b=c',
			'a"b=c',
			'a}b=c',
			'a<b=c',
			'é=c',
			`shop=${'x'.repeat(256)}`,
			'shop=a\u0000b'
		])
			expect(readTag(bad), bad).toHaveProperty('problem');
	});
});

describe('queries', () => {
	it('escapes whatever could end the string', () => {
		expect(literal('a"b\\c\nd')).toBe('"a\\"b\\\\c\\nd"');
		const q = placesQuery(box, [{ key: 'name', value: 'x" } SERVICE <http://evil> { "\\' }]);
		expect(q).toContain('Key:name> "x\\" } SERVICE <http://evil> { \\"\\\\" }');
	});
	it('asks for any of a kind’s tags, and for a whole number both ways', () => {
		const q = placesQuery(box, [
			{ key: 'shop', value: 'wine' },
			{ key: 'admin_level', value: '2' }
		]);
		expect(q).toContain('Key:shop> "wine" } UNION');
		expect(q).toContain('Key:admin_level> "2" } UNION');
		expect(q).toContain('Key:admin_level> 2 }');
		expect(q).toContain(
			'POLYGON((-9.200000 38.700000,-9.100000 38.700000,-9.100000 38.750000,-9.200000 38.750000,-9.200000 38.700000))'
		);
	});
	it('asks for what decides if a street is open to walkers', () => {
		for (const key of ['foot', 'access', 'motorroad', 'sidewalk'])
			expect(streetsQuery(box)).toContain(`OPTIONAL { ?s osmkey:${key} ?${key} }`);
	});
	it('leaves out no kind of way that one may walk', () => {
		const skipped = /NOT IN \(([^)]*)\)/.exec(streetsQuery(box))![1];
		for (const kind of [...ROADS, ...PATHS]) expect(skipped).not.toContain(`"${kind}"`);
		expect(PATHS).toContain('footway');
	});
	it('reads each public place once', () => {
		expect(
			readPlaces([
				['n1', null, 'POINT(1 1)'],
				['n1', null, 'POINT(1 1)'],
				['n2', 'private', 'POINT(2 2)'],
				['n3', 'customers', 'POINT(3 3)']
			])
		).toEqual(['POINT(1 1)', 'POINT(3 3)']);
	});
});
