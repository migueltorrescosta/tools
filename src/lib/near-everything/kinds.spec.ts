import { describe, expect, it } from 'vitest';
import { edits, kindOf, KINDS, searchKinds } from './kinds';
import { readTag, writeTag } from './query';

const first = (text: string) => searchKinds(text)[0]?.name;

describe('the list of kinds', () => {
	it('has distinct ids and names, and tags the page itself would accept', () => {
		expect(new Set(KINDS.map((k) => k.id)).size).toBe(KINDS.length);
		expect(new Set(KINDS.map((k) => k.name)).size).toBe(KINDS.length);
		for (const k of KINDS)
			for (const tag of k.tags) expect(readTag(writeTag(tag)), k.id).toEqual({ tag });
	});
});

describe('searchKinds', () => {
	it('knows other words for a kind', () => {
		expect(first('chemist')).toBe('Pharmacy');
		expect(first('tube')).toBe('Metro station');
		expect(first('gas station')).toBe('Petrol station');
		expect(first('atm')).toBe('Cash machine');
		expect(first('barber')).toBe('Hairdresser');
		expect(first('grocery stores')).toBe('Supermarket');
	});
	it('forgives typos, accents and case', () => {
		expect(first('pharmcy')).toBe('Pharmacy');
		expect(first('supermaket')).toBe('Supermarket');
		expect(first('Libary')).toBe('Library');
		expect(first('CAFE')).toBe('Café');
		expect(first('retsaurant')).toBe('Restaurant');
		expect(first('restuar')).toBe('Restaurant');
	});
	it('puts the name before other words, and finds tags', () => {
		expect(first('park')).toBe('Park');
		expect(first('bar')).toBe('Bar');
		expect(first('bus')).toMatch(/^Bus/);
		expect(first('marketplace')).toBe('Market');
	});
	it('takes plurals', () => {
		expect(first('bakeries')).toBe('Bakery');
		expect(first('libraries')).toBe('Library');
		expect(first('churches')).toBe('Church');
		expect(first('bars')).toBe('Bar');
		expect(first('pubs')).toBe('Pub');
		expect(first('buses')).toMatch(/^Bus/);
		expect(first('museums')).toBe('Museum');
		expect(first('glasses')).toBe('Optician');
	});
	it('offers slips only when nothing fits as typed, and no strangers for short words', () => {
		expect(searchKinds('lake')).toEqual([]);
		expect(searchKinds('Lidl')).toEqual([]);
		expect(first('prak')).toBe('Park');
	});
	it('lists all kinds for nothing and none for nonsense', () => {
		expect(searchKinds(' ')).toHaveLength(KINDS.length);
		expect(searchKinds('xqzwv')).toEqual([]);
	});
});

it('reads ids from a link: listed ones, typed tags, nothing else', () => {
	expect(kindOf('cafe')?.name).toBe('Café');
	expect(kindOf('shop=chocolate')).toMatchObject({ tags: [{ key: 'shop', value: 'chocolate' }] });
	expect(kindOf('constructor')).toBeUndefined();
	expect(kindOf('a b=c')).toBeUndefined();
});

it('counts edits, a swap as one', () => {
	expect(edits('library', 'libary', 2)).toBe(1);
	expect(edits('ab', 'ba', 2)).toBe(1);
	expect(edits('park', 'museum', 2)).toBe(3);
});
