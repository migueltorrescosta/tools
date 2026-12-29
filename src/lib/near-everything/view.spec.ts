import { describe, expect, it } from 'vitest';
import { areaKm2, sizeOf } from './geometry';
import { kindOf } from './kinds';
import {
	boxAround,
	firstArea,
	fits,
	formatArea,
	formatMeasured,
	formatWalk,
	MAX_KINDS,
	readLink,
	within,
	writeLink
} from './view';

const map = { width: 800, height: 500 };

describe('areas', () => {
	it('fit the map’s shape and the limit', () => {
		const box = boxAround({ lon: -9.14, lat: 38.7 }, 100, map);
		const { width, height } = sizeOf(box);
		expect(areaKm2(box)).toBeCloseTo(100, 0);
		expect(width / height).toBeCloseTo(1.6, 1);
		expect(within(box, 150)).toBe(box);
		expect(areaKm2(within(box, 50))).toBeLessThanOrEqual(50);
	});
	it('cap each side: a long strip is small but reaches far', () => {
		const strip = { west: -170, east: 170, south: 40, north: 40.00001 };
		expect(areaKm2(strip)).toBeLessThan(50);
		expect(fits(strip, 150)).toBe(false);
		const cut = within(strip, 150);
		expect(sizeOf(cut).width).toBeLessThanOrEqual(30_000);
		expect(fits(cut, 150)).toBe(true);
		const tall = within({ west: 10, east: 10.0001, south: -80, north: 80 }, 150);
		expect(sizeOf(tall).height).toBeLessThanOrEqual(30_000);
	});
	it('start smaller for a town, and never over the limit', () => {
		expect(firstArea(undefined, 150)).toBeLessThan(firstArea(200_000, 150));
		expect(firstArea(9_000_000, 150)).toBeLessThan(150);
		expect(firstArea(200_000, 50)).toBeLessThan(50);
	});
});

describe('links', () => {
	const area = { west: -9.2, south: 38.7, east: -9.1, north: 38.75 };
	it('carry the area, the kinds and typed tags', () => {
		const picks = ['cafe', 'diet:vegan=yes', 'name=A & B: "C"'].map((id, i) => ({
			...kindOf(id)!,
			within: 500 + 50 * i
		}));
		const link = { place: 'Lisbon', area, picks };
		expect(readLink(new URLSearchParams(writeLink(link).toString()))).toEqual(link);
	});
	it('drop what makes no sense', () => {
		const read = (q: string) => readLink(new URLSearchParams(q));
		expect(read('')).toEqual({ place: '', area: null, picks: null });
		for (const bad of ['1,2', '5,5,1,1', 'a,b,c,d', '0,0,1,91', '-200,0,1,1'])
			expect(read(`area=${bad}`).area, bad).toBeNull();
		expect(read('near=99999:cafe&near=x:bar&near=500:nope&near=1:pub').picks).toMatchObject([
			{ id: 'cafe', within: 2000 },
			{ id: 'pub', within: 100 }
		]);
		const many = Array.from({ length: 20 }, (_, i) => `near=500:a${i}%3Db`).join('&');
		expect(read(many).picks).toHaveLength(MAX_KINDS);
	});
});

it('writes sizes and walks', () => {
	expect([0.02, 0.44, 9.62, 9.96, 1234].map(formatArea)).toEqual([
		'under 0.1 km²',
		'0.4 km²',
		'9.6 km²',
		'10 km²',
		'1,234 km²'
	]);
	expect([343, 996, 1050, 1200, 2000].map(formatWalk)).toEqual([
		'340 m',
		'1.0 km',
		'1.05 km',
		'1.2 km',
		'2.0 km'
	]);
	// Just over the longest walk never reads as the longest walk.
	expect([497, 500, 503].map((m) => formatMeasured(m, 500))).toEqual(['500 m', '500 m', '510 m']);
	expect(formatMeasured(1003, 1000)).toBe('1.01 km');
});
