import { describe, expect, it } from 'vitest';
import outlines from '../restaurant-cuisines/outlines.json';
import { countryAt } from './countries';

const at = (lat: number, lon: number) => countryAt(outlines, { lat, lon });

describe('countryAt', () => {
	it('tells namesakes apart', () => {
		expect([at(40.64, -8.65), at(-3.6, -55.33)]).toEqual(['Portugal', 'Brazil']);
		expect([at(38.71, -9.14), at(44, -70.06)]).toEqual(['Portugal', 'United States']);
	});
	it('knows the countries the server has no outline for', () => {
		expect(at(39.9, 116.4)).toBe('China');
		expect(at(28.61, 77.21)).toBe('India');
	});
	it('says nothing near a border or a small country rather than guess', () => {
		// Strasbourg, Geneva, Basel, Nice (by Monaco), Singapore's neighbour Johor Bahru.
		for (const [lat, lon] of [
			[48.58, 7.75],
			[46.2, 6.14],
			[47.56, 7.59],
			[43.7, 7.27],
			[1.49, 103.74]
		])
			expect(at(lat, lon), `${lat}, ${lon}`).toBeUndefined();
	});
	it('says nothing at sea', () => {
		expect(at(40, -40)).toBeUndefined();
	});
});
