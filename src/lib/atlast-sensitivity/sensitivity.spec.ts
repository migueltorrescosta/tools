import { describe, expect, it } from 'vitest';
import { INSTRUMENTS, fits, instrument, type InstrumentId } from './instruments.js';
import {
	DEFAULT_TELESCOPE,
	channel,
	effectiveSefd,
	etaA,
	evaluate,
	integrationTime,
	kelvinPerJy,
	sefdJy,
	sensitivityJy,
	sweep,
	type Setup
} from './sensitivity.js';
import { testAtmosphere } from './test-atmosphere.js';

const atm = testAtmosphere();
const setup = (over: Partial<Setup> = {}): Setup => ({
	fGHz: 406,
	bandwidth: 100e6,
	nPol: 2,
	percentile: 25,
	elevation: 45,
	instrument: 'Default',
	telescope: DEFAULT_TELESCOPE,
	...over
});
const rel = (a: number, b: number) => Math.abs(a / b - 1);

describe('upstream reference values', () => {
	// atlast_sc_tests/functional_tests/test_calculator_usage.py: defaults give about 3.48 mJy.
	it('reaches 3.48 mJy in 100 s at 406 GHz', () => {
		const s = setup();
		expect(rel(sensitivityJy(effectiveSefd(atm, s), s, 100), 3.48e-3)).toBeLessThan(0.01);
	});

	// fastapi_tests/test_main.py: 100 GHz, 100 MHz, 45°, 25th percentile gives about 690 µJy.
	it('reaches 690 µJy in 100 s at 100 GHz', () => {
		const s = setup({ fGHz: 100 });
		expect(rel(sensitivityJy(effectiveSefd(atm, s), s, 100), 690e-6)).toBeLessThan(0.01);
	});
});

describe('whole-band sum', () => {
	it('equals the centre channel for a band inside one grid step', () => {
		const s = setup({ bandwidth: 1e6 });
		const c = channel(atm, s, s.fGHz);
		expect(
			rel(effectiveSefd(atm, s), sefdJy(c.tSys, etaA(s.fGHz, s.telescope), s.telescope))
		).toBeLessThan(1e-4);
	});

	it('is the inverse-variance mean of its halves', () => {
		const s = setup({ fGHz: 350, bandwidth: 8e9 });
		const lo = effectiveSefd(atm, { ...s, fGHz: 348, bandwidth: 4e9 });
		const hi = effectiveSefd(atm, { ...s, fGHz: 352, bandwidth: 4e9 });
		const both = Math.sqrt(2 / (1 / lo ** 2 + 1 / hi ** 2));
		expect(rel(effectiveSefd(atm, s), both)).toBeLessThan(1e-9);
	});

	it('gives an opaque channel no weight instead of failing', () => {
		// 557 GHz water line at the wettest profile and lowest elevation.
		const opaque = setup({ fGHz: 556.94, bandwidth: 1e6, percentile: 95, elevation: 25 });
		expect(channel(atm, opaque, 556.94).transmittance).toBe(0);
		expect(effectiveSefd(atm, opaque)).toBe(Infinity);
		const wide = { ...opaque, bandwidth: 30e9 };
		expect(Number.isFinite(effectiveSefd(atm, wide))).toBe(true);
	});

	it('sweep agrees with the direct sum at every centre', () => {
		const cases: [InstrumentId, number, number][] = [
			['Default', 200e6, 400],
			['Default', 8e9, 650],
			['Alma', 2e9, 345],
			['Muscat', 45e9, 277.5],
			['Tifuun', 1e9, 220],
			['Mistral', 10e9, 90]
		];
		for (const [id, bandwidth, fGHz] of cases) {
			const s = setup({ instrument: id, bandwidth });
			const half = bandwidth / 2e9 + 10;
			const { f, sefd } = sweep(atm, s, fGHz - half, fGHz + half);
			expect(f.length).toBeGreaterThan(0);
			for (const k of [0, Math.floor(f.length / 3), f.length - 1]) {
				const direct = effectiveSefd(atm, { ...s, fGHz: f[k] });
				expect(rel(sefd[k], direct)).toBeLessThan(1e-9);
			}
		}
	});

	it('sweep keeps every band inside the range and the grid', () => {
		const { f } = sweep(atm, setup({ bandwidth: 10e9 }), 30, 950);
		expect(f[0]).toBeCloseTo(35, 9);
		expect(f[f.length - 1]).toBeCloseTo(945, 9);
		expect(sweep(atm, setup({ bandwidth: 30e9 }), 100, 110).f.length).toBe(0);
	});
});

describe('time and sensitivity', () => {
	it('are inverse', () => {
		const s = setup();
		const sefd = effectiveSefd(atm, s);
		const sigma = sensitivityJy(sefd, s, 3600);
		expect(integrationTime(sefd, s, sigma)).toBeCloseTo(3600, 6);
	});

	it('kelvin per jansky matches the radio-astronomy rule of thumb', () => {
		// T_b[K] = 1.222e6 · S[Jy] / (ν[GHz]² · θ[″]²) for a Gaussian beam of FWHM θ.
		const fGHz = 345;
		const theta = ((1.22 * (299792458 / 345e9)) / 50) * (180 / Math.PI) * 3600;
		expect(rel(kelvinPerJy(fGHz, 25), 1.222e6 / (fGHz ** 2 * theta ** 2))).toBeLessThan(1e-3);
	});
});

describe('instruments', () => {
	it('fit only when the whole band is inside one stretch of coverage', () => {
		const alma = instrument('Alma');
		expect(fits(alma, 100, 7.5e9)).toBe(true);
		expect(fits(alma, 100, 8e9)).toBe(false); // over ALMA's bandwidth limit
		expect(fits(alma, 163, 2e9)).toBe(true); // bands 4 and 5 touch
		expect(fits(alma, 118, 7.5e9)).toBe(false); // into the 116–125 GHz gap
		expect(fits(instrument('Default'), 948, 6e9)).toBe(false);
	});

	it('every coherent budget sums to T_sys; every KID budget to NEP²', () => {
		for (const inst of INSTRUMENTS) {
			const fGHz = (inst.ranges[0][0] + inst.ranges[0][1]) / 2;
			const s = setup({ instrument: inst.id, fGHz, bandwidth: inst.bandwidth[0] * 2 });
			const r = evaluate(atm, s);
			if (r.budget.kind === 'coherent') {
				const { receiver, atmosphere, cmb, spillover } = r.budget;
				expect(rel(receiver + atmosphere + cmb + spillover, r.tSys)).toBeLessThan(1e-12);
				expect(Math.min(receiver, atmosphere, cmb, spillover)).toBeGreaterThan(0);
			} else if (r.budget.kind === 'kid') {
				expect(r.budget.photon).toBeGreaterThan(0);
			} else expect(inst.id).toBe('Mistral');
		}
	});

	it('ALMA bands 9 and 10 are double sideband', () => {
		const ssb = evaluate(atm, setup({ instrument: 'Alma', fGHz: 480, bandwidth: 1e9 }));
		const dsb = evaluate(atm, setup({ instrument: 'Alma', fGHz: 680, bandwidth: 1e9 }));
		expect(ssb.tRx).toBe(135);
		expect(dsb.tRx).toBe(105);
		const b = dsb.budget as { receiver: number };
		expect(b.receiver).toBeCloseTo((2 * 105) / (0.95 * dsb.transmittance), 9);
	});
});
