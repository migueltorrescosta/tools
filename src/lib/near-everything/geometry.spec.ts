import { describe, expect, it } from 'vitest';
import { areaKm2, contains, eachPart, overlaps, sizeOf, widen } from './geometry';

const parts = (wkt: string) => {
	const out: [string, number[]][] = [];
	eachPart(wkt, (kind, at) => out.push([kind, [...at]]));
	return out;
};

describe('eachPart', () => {
	it('reads points, lines and rings as whole 1e-7 degrees', () => {
		expect(parts('POINT(-9.1365918 38.7077507)')).toEqual([['point', [-91365918, 387077507]]]);
		expect(parts('LINESTRING(0 1,-0.5 2.25)')).toEqual([
			['line', [0, 10000000, -5000000, 22500000]]
		]);
		expect(parts('POLYGON((0 0,1 0,1 1,0 0),(0.1 0.1,0.2 0.1,0.1 0.1))').map((p) => p[0])).toEqual([
			'ring',
			'ring'
		]);
	});
	it('reads collections, and numbers with more digits or an exponent', () => {
		expect(
			parts('GEOMETRYCOLLECTION(POINT(1 2),MULTILINESTRING((0 0,1 1),(2 2,3 3)))').map((p) => p[0])
		).toEqual(['point', 'line', 'line']);
		expect(parts('POINT(1.23456789012 -2e-05)')).toEqual([['point', [12345678, -200]]]);
		expect(parts('POINT EMPTY')).toEqual([]);
	});
});

describe('boxes', () => {
	const box = { west: -9.2, south: 38.7, east: -9.1, north: 38.75 };
	it('measures and widens in metres', () => {
		// 0.1° of longitude at 38.7° N is 8.7 km, 0.05° of latitude 5.55 km.
		expect(areaKm2(box)).toBeCloseTo(8.7 * 5.55, 0);
		const wide = widen(box, 1000);
		expect(sizeOf(wide).width - sizeOf(box).width).toBeCloseTo(2000, -1);
		expect(contains(wide, box)).toBe(true);
		expect(contains(box, wide)).toBe(false);
	});
	it('tells boxes that meet from those that do not', () => {
		expect(overlaps(box, widen(box, 10))).toBe(true);
		expect(overlaps(box, { ...box, west: -8, east: -7 })).toBe(false);
	});
});
