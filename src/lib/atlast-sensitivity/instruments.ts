/**
 * The instruments of the AtLAST Sensitivity Calculator, from upstream's
 * atlast_sc/instruments/data/*.yaml and classes/*.py (MIT, see LICENSE-atlast.md).
 */

export const H = 6.62607015e-34; // J s
export const K_B = 1.380649e-23; // J/K
export const C = 299792458; // m/s
const EV = 1.602176634e-19; // J

/** Rayleigh-Jeans brightness temperature of a black body at `t` kelvin and `fGHz`. */
export function noiseTemperature(t: number, fGHz: number): number {
	const ratio = (H * fGHz * 1e9) / (K_B * t);
	return (t * ratio) / Math.expm1(ratio);
}

export type InstrumentId =
	| 'Default'
	| 'Alma'
	| 'Alma_wsu'
	| 'Chai'
	| 'Finer'
	| 'Mistral'
	| 'Muscat'
	| 'Sepia'
	| 'SRTQband'
	| 'Tifuun';

/** What one channel's system temperature depends on. */
export interface ChannelInputs {
	fGHz: number;
	/** Whole band, Hz (the KID formulas load the detector with all of it). */
	bandwidth: number;
	nPol: number;
	etaEff: number;
	tAmb: number;
	tSky: number;
	transmittance: number;
}

/** System temperature parts for the noise budget; they sum to T_sys (coherent) or to NEP² (KID). */
export type Budget =
	| {
			kind: 'coherent';
			receiver: number;
			atmosphere: number;
			cmb: number;
			spillover: number;
	  }
	| { kind: 'kid'; photon: number; bunching: number; recombination: number }
	| { kind: 'empirical' };

export interface Instrument {
	id: InstrumentId;
	name: string;
	/** One plain line on what it is. */
	about: string;
	/** Frequency ranges, GHz; a frequency on a shared edge belongs to the first range. */
	ranges: readonly (readonly [number, number])[];
	/** Allowed bandwidth, Hz. */
	bandwidth: readonly [number, number];
	/** System temperature (K) of one channel; Infinity when the sky is opaque. */
	tSys(ch: ChannelInputs): number;
	/** Receiver temperature (K) at a frequency, for heterodyne receivers. */
	tRx?(fGHz: number): number;
}

function rangeIndex(ranges: Instrument['ranges'], fGHz: number): number {
	return ranges.findIndex(([lo, hi]) => fGHz >= lo && fGHz <= hi);
}

/** Heterodyne receiver: T_sys = (1+g)/(η_eff t) · (T_rx + η_eff T_sky + (1−η_eff) T_amb). */
function coherent(tRx: (fGHz: number) => number, g: (fGHz: number) => number = () => 0) {
	return {
		tRx,
		tSys(ch: ChannelInputs) {
			const parts = coherentBudget(tRx(ch.fGHz), g(ch.fGHz), ch);
			return parts.receiver + parts.atmosphere + parts.cmb + parts.spillover;
		},
		budget(ch: ChannelInputs, tCmbRj: number): Budget {
			return coherentBudget(tRx(ch.fGHz), g(ch.fGHz), ch, tCmbRj);
		}
	};
}

function coherentBudget(
	tRx: number,
	g: number,
	ch: ChannelInputs,
	tCmbRj = 0
): Extract<Budget, { kind: 'coherent' }> {
	const scale = (1 + g) / (ch.etaEff * ch.transmittance);
	// T_sky is the atmosphere's emission plus the CMB seen through it (`tCmbRj`, when given).
	const cmbSky = ch.transmittance * tCmbRj;
	const atmSky = ch.tSky - cmbSky;
	return {
		kind: 'coherent',
		receiver: scale * tRx,
		atmosphere: scale * ch.etaEff * atmSky,
		cmb: scale * ch.etaEff * cmbSky,
		spillover: scale * (1 - ch.etaEff) * noiseTemperature(ch.tAmb, ch.fGHz)
	};
}

/** Receiver temperature stepping by range, as upstream's Finer, Sepia, Chai and Alma. */
const stepped =
	(ranges: Instrument['ranges'], temps: readonly number[]) =>
	(fGHz: number): number =>
		temps[Math.max(0, rangeIndex(ranges, fGHz))];

/** Kinetic inductance detector camera (upstream's Muscat and Tifuun). */
function kid(p: { etaChip: number; etaCo: number; tCo: number; bandGapEv: number; etaPb: number }) {
	const parts = (ch: ChannelInputs) => {
		const f = ch.fGHz * 1e9;
		const psd =
			K_B *
			(p.etaChip * (1 - p.etaCo) * noiseTemperature(p.tCo, ch.fGHz) +
				p.etaChip * p.etaCo * (1 - ch.etaEff) * noiseTemperature(ch.tAmb, ch.fGHz) +
				p.etaChip * p.etaCo * ch.etaEff * ch.tSky);
		const power = psd * ch.nPol * ch.bandwidth;
		return {
			photon: 2 * power * H * f,
			bunching: (2 * power ** 2) / (ch.nPol * ch.bandwidth),
			recombination: (4 * p.bandGapEv * EV * power) / p.etaPb
		};
	};
	return {
		tSys(ch: ChannelInputs) {
			const n = parts(ch);
			const nep = Math.sqrt(n.photon + n.bunching + n.recombination);
			return (
				nep /
				(K_B *
					ch.etaEff *
					ch.transmittance *
					p.etaChip *
					p.etaCo *
					Math.sqrt(2 * ch.nPol * ch.bandwidth))
			);
		},
		budget: (ch: ChannelInputs): Budget => ({ kind: 'kid', ...parts(ch) })
	};
}

const ALMA_RANGES = [
	[35, 52],
	[67, 84],
	[84, 116],
	[125, 163],
	[163, 211],
	[211, 275],
	[275, 373],
	[385, 500],
	[602, 720],
	[787, 950]
] as const;
const ALMA_WSU_RANGES = [
	[35, 52],
	[67, 116],
	[125, 163],
	[163, 211],
	[211, 281],
	[281, 373],
	[385, 500],
	[602, 720],
	[787, 950]
] as const;
const FINER_RANGES = [
	[120, 210],
	[210, 360]
] as const;
const SEPIA_RANGES = [
	[272, 330],
	[330, 376]
] as const;
const CHAI_RANGES = [
	[460, 500],
	[780, 820]
] as const;
const SRTQ_RANGES = [[33, 50]] as const;

const defaultRx = (fGHz: number) => (5 * H * fGHz * 1e9) / K_B;
const almaG = (fGHz: number) => (rangeIndex(ALMA_RANGES, fGHz) >= 8 ? 1 : 0);

/** An instrument with its noise budget; `tCmbRj` is the CMB's Rayleigh-Jeans temperature. */
type Model = Instrument & { budget(ch: ChannelInputs, tCmbRj: number): Budget };

export const INSTRUMENTS: readonly Model[] = [
	{
		id: 'Default',
		name: 'Generic receiver',
		about:
			'A generic heterodyne receiver near the quantum limit, T_rx = 5hν/k, at any frequency and bandwidth.',
		ranges: [[30, 950]],
		bandwidth: [1, Infinity],
		...coherent(defaultRx)
	},
	{
		id: 'Alma',
		name: 'ALMA',
		about: 'ALMA’s ten receiver bands, 35 to 950 GHz; bands 9 and 10 are double sideband.',
		ranges: ALMA_RANGES,
		bandwidth: [15.25e3, 7.5e9],
		...coherent(stepped(ALMA_RANGES, [28, 40, 40, 42, 50, 50, 72, 135, 105, 230]), almaG)
	},
	{
		id: 'Alma_wsu',
		name: 'ALMA WSU',
		about: 'ALMA after its planned Wideband Sensitivity Upgrade.',
		ranges: ALMA_WSU_RANGES,
		bandwidth: [13.5e3, 32e9],
		...coherent(stepped(ALMA_WSU_RANGES, [28, 30, 40, 41, 53, 72, 120, 242, 365]))
	},
	{
		id: 'Chai',
		name: 'CHAI',
		about: 'CCAT Heterodyne Array Instrument, double sideband.',
		ranges: CHAI_RANGES,
		bandwidth: [6.1e4, 4e9],
		...coherent(stepped(CHAI_RANGES, [100, 200]), () => 1)
	},
	{
		id: 'Finer',
		name: 'FINER',
		about: 'Wideband heterodyne receiver for 120 to 360 GHz.',
		ranges: FINER_RANGES,
		bandwidth: [8.8e4, 10.24e9],
		...coherent(stepped(FINER_RANGES, [45, 75]))
	},
	{
		id: 'Mistral',
		name: 'MISTRAL',
		about: 'Sardinia Radio Telescope camera; noise from a fit measured against opacity.',
		ranges: [[77, 103]],
		bandwidth: [1e9, 40e9],
		tSys(ch) {
			// Upstream fits NET (K s^½) linearly against the slant opacity; chip and cold-optics
			// efficiencies are 1 because the fit already holds them.
			const tau = -Math.log(ch.transmittance);
			const net = 0.02792229463 * tau + 0.00017222585000000002;
			return (2 * ch.bandwidth * net) / Math.sqrt(2 * ch.nPol * ch.bandwidth);
		},
		budget: () => ({ kind: 'empirical' })
	},
	{
		id: 'Muscat',
		name: 'MUSCAT',
		about: 'Kinetic inductance detector camera for 255 to 300 GHz.',
		ranges: [[255, 300]],
		bandwidth: [10e9, 80e9],
		...kid({ etaChip: 0.7, etaCo: 0.35, tCo: 0.3, bandGapEv: 200e-6, etaPb: 0.4 })
	},
	{
		id: 'Sepia',
		name: 'SEPIA',
		about: 'APEX SEPIA345 heterodyne receiver; T_rx is 90 K up to 330 GHz, then rises.',
		ranges: SEPIA_RANGES,
		bandwidth: [6.25e4, 64e9],
		// 90 K up to 330 GHz, then linear to 216.5 K at 376 GHz (upstream's Sepia.py).
		...coherent((f) => (f <= 330 ? 90 : 90 + ((216.5 - 90) * (f - 330)) / (376 - 330)))
	},
	{
		id: 'SRTQband',
		name: 'SRT Q-band',
		about: 'Sardinia Radio Telescope Q-band receiver; T_rx rises linearly across the band.',
		ranges: SRTQ_RANGES,
		bandwidth: [2.88e4, 1.5e9],
		...coherent((f) => 16 + ((f - 33) / (50 - 33)) * (23 - 16))
	},
	{
		id: 'Tifuun',
		name: 'TIFUUN',
		about: 'Kinetic inductance detector integral field unit for 90 to 360 GHz.',
		ranges: [[90, 360]],
		bandwidth: [0.18e9, 10e9],
		...kid({ etaChip: 0.2592, etaCo: 0.65, tCo: 4, bandGapEv: 188e-6, etaPb: 0.4 })
	}
];

export const instrument = (id: InstrumentId): Model =>
	INSTRUMENTS.find((i) => i.id === id) ?? INSTRUMENTS[0];

/** The instrument's frequency coverage with touching ranges merged, GHz. */
export function coverage(inst: Instrument): [number, number][] {
	const out: [number, number][] = [];
	for (const [lo, hi] of [...inst.ranges].sort((a, b) => a[0] - b[0])) {
		const last = out[out.length - 1];
		if (last && lo <= last[1]) last[1] = Math.max(last[1], hi);
		else out.push([lo, hi]);
	}
	return out;
}

/**
 * Whether the whole band (centre `fGHz`, width `bandwidth` Hz) fits the instrument: inside one
 * stretch of its coverage, and the bandwidth within its limits. Upstream checks only the centre.
 */
export function fits(inst: Instrument, fGHz: number, bandwidth: number): boolean {
	if (!(bandwidth >= inst.bandwidth[0] && bandwidth <= inst.bandwidth[1])) return false;
	const half = bandwidth / 2e9;
	return coverage(inst).some(([lo, hi]) => fGHz - half >= lo && fGHz + half <= hi);
}
