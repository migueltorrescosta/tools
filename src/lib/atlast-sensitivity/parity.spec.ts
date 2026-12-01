/**
 * Parity with the upstream calculator (atlast_sc 2.0.0, `finetune=True`): fixtures.json comes from
 * scripts/atlast-sensitivity/fixtures.py. The port uses each channel's own dish efficiency;
 * upstream uses the centre's, so the comparison does too (`centreEtaA`).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { INSTRUMENTS, type InstrumentId } from './instruments.js';
import {
	DEFAULT_TELESCOPE,
	channel,
	effectiveSefd,
	etaA,
	integrationTime,
	kelvinPerJy,
	sensitivityJy,
	type Setup
} from './sensitivity.js';
import { testAtmosphere } from './test-atmosphere.js';

interface Case {
	instrument: InstrumentId;
	obs_freq_ghz: number;
	bandwidth_hz: number;
	n_pol: 1 | 2;
	weather: number;
	elevation_deg: number;
	transmittance: number;
	t_sys_k: number;
	eta_a: number;
	sefd_jy: number;
	sensitivity_jy_100s: number;
	sensitivity_k_100s: number;
	t_int_s_1mjy: number;
}

const { cases } = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url), 'utf8')) as {
	cases: Case[];
};
const atm = testAtmosphere();
// 0.5%, plus the packed table's opacity error (at most 1.1e-4 relative) times the slant
// opacity, which it multiplies in the transmission: it only matters where the sky is so opaque
// that the time runs to many lifetimes of the Universe (slant opacity in the hundreds).
const TOL = 5e-3;
const TAU_ERROR = 1.1e-4;
const rel = (a: number, b: number) => Math.abs(a / b - 1);

describe('parity with upstream', () => {
	it('covers every frequency range of every instrument', () => {
		for (const inst of INSTRUMENTS)
			for (const [lo, hi] of inst.ranges)
				expect(
					cases.some((c) => c.instrument === inst.id && c.obs_freq_ghz > lo && c.obs_freq_ghz < hi),
					`${inst.id} ${lo}–${hi} GHz`
				).toBe(true);
	});

	for (const c of cases) {
		it(`${c.instrument} at ${c.obs_freq_ghz} GHz, ${c.bandwidth_hz} Hz, ${c.weather}%, ${c.elevation_deg}°`, () => {
			const s: Setup = {
				fGHz: c.obs_freq_ghz,
				bandwidth: c.bandwidth_hz,
				nPol: c.n_pol,
				percentile: c.weather,
				elevation: c.elevation_deg,
				instrument: c.instrument,
				telescope: DEFAULT_TELESCOPE
			};
			const centre = channel(atm, s, s.fGHz);
			const tol = TOL + TAU_ERROR * -Math.log(c.transmittance);
			expect(rel(centre.transmittance, c.transmittance)).toBeLessThan(tol);
			expect(rel(centre.tSys, c.t_sys_k)).toBeLessThan(tol);
			expect(rel(etaA(s.fGHz, s.telescope), c.eta_a)).toBeLessThan(1e-9);
			const sefd = effectiveSefd(atm, s, { centreEtaA: true });
			expect(rel(sefd, c.sefd_jy)).toBeLessThan(tol);
			const sigma = sensitivityJy(sefd, s, 100);
			expect(rel(sigma, c.sensitivity_jy_100s)).toBeLessThan(tol);
			expect(rel(sigma * kelvinPerJy(s.fGHz, 25), c.sensitivity_k_100s)).toBeLessThan(tol);
			expect(rel(integrationTime(sefd, s, 1e-3), c.t_int_s_1mjy)).toBeLessThan(2 * tol);
		});
	}
});
