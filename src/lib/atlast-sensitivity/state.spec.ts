import { describe, expect, it } from 'vitest';
import { kelvinPerJy } from './sensitivity.js';
import {
	DEFAULT_STATE,
	bandwidthHz,
	decodeState,
	encodeState,
	fluxJy,
	formatDuration,
	formatJy,
	formatKelvin,
	seconds,
	type PageState
} from './state.js';

describe('share link', () => {
	it('is empty for the defaults', () => {
		expect(encodeState(DEFAULT_STATE).toString()).toBe('');
	});

	it('round-trips every field', () => {
		const s: PageState = {
			mode: 'sensitivity',
			fGHz: 345.5,
			bandwidth: 20,
			bandwidthUnit: 'km/s',
			nPol: 1,
			percentile: 63,
			elevation: 70,
			instrument: 'Alma_wsu',
			target: 40,
			targetUnit: 'mK',
			time: 2.5,
			timeUnit: 'h',
			resultIn: 'K',
			telescope: { ...DEFAULT_STATE.telescope, dishRadius: 12, surfaceRms: 30 }
		};
		expect(decodeState(encodeState(s))).toEqual(s);
	});

	it('keeps defaults for anything missing or invalid', () => {
		const s = decodeState(
			new URLSearchParams('f=2000&bw=-3MHz&pol=7&wx=abc&inst=Hubble&target=3parsec&dishRadius=99')
		);
		expect(s).toEqual(DEFAULT_STATE);
	});
});

describe('units', () => {
	it('converts a velocity width at the centre frequency', () => {
		// 1 km/s at 299.792458 GHz is exactly 1 MHz.
		expect(bandwidthHz(1, 'km/s', 299.792458)).toBeCloseTo(1e6, 6);
		expect(bandwidthHz(2, 'GHz', 100)).toBe(2e9);
	});

	it('converts times and kelvin targets', () => {
		expect(seconds(1.5, 'h')).toBe(5400);
		const k = kelvinPerJy(345, 25);
		expect(fluxJy(1, 'mK', 345, 25)).toBeCloseTo(1e-3 / k, 15);
		expect(fluxJy(3, 'µJy', 345, 25)).toBeCloseTo(3e-6, 15);
	});

	it('formats with the unit that reads best', () => {
		expect(formatDuration(0.0246)).toBe('24.6 ms');
		expect(formatDuration(134.6)).toBe('2.24 min');
		expect(formatDuration(5 * 86400)).toBe('5 days');
		expect(formatDuration(365.25 * 86400)).toBe('1 year');
		expect(formatDuration(Infinity)).toBe('forever');
		expect(formatJy(7.8e-4)).toBe('780 µJy');
		expect(formatJy(0.00348)).toBe('3.48 mJy');
		expect(formatKelvin(0.000262)).toBe('262 µK');
	});
});
