import { describe, expect, it } from 'vitest';
import { foldRows } from './data.js';
import { isFresh, parseSaved } from './store.js';

it('keeps an answer for a week', () => {
	const day = 24 * 60 * 60 * 1000;
	const saved = { at: 100 * day, data: {} };
	expect(isFresh(saved, 106.9 * day)).toBe(true);
	expect(isFresh(saved, 107 * day)).toBe(false);
	// A clock set back would otherwise keep it for longer.
	expect(isFresh(saved, 99 * day)).toBe(false);
});

describe('parseSaved', () => {
	const data = foldRows([
		['DE', 'pizza', '400', '20'],
		['DE', null, '100', '0']
	]);
	it('takes back what was saved', () => {
		const saved = JSON.parse(JSON.stringify({ at: 5, data }));
		expect(parseSaved(saved)).toEqual({ at: 5, data });
	});
	it.each([
		['nothing', null],
		['no date', { data }],
		['no countries', { at: 5, data: {} }],
		['a list', { at: 5, data: [] }],
		['a country without counts', { at: 5, data: { ...data, FR: {} } }],
		[
			'an answer saved before unnamed places were counted',
			{ at: 5, data: { DE: { ...data.DE, unnamed: undefined } } }
		],
		['a broken count', { at: 5, data: { DE: { ...data.DE, cuisines: { pizza: [1] } } } }]
	])('refuses %s', (_, saved) => {
		expect(parseSaved(saved)).toBeNull();
	});
});
