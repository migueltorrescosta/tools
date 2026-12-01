/**
 * Sensitivity and on-source time for AtLAST, after the AtLAST Sensitivity Calculator
 * (github.com/ukatc/AtLAST_sensitivity_calculator, MIT, see LICENSE-atlast.md). Differences
 * from upstream, each marked where it happens:
 *
 * - the band is always summed channel by channel (upstream's `finetune=True`), and each channel
 *   uses its own dish efficiency, not the centre's;
 * - a channel the sky makes opaque adds no weight (upstream divides by zero);
 * - the whole band must fit the instrument, not only its centre.
 */
import { atmosphereAt, gridRange, type Atmosphere } from './atmosphere.js';
import {
	C,
	K_B,
	instrument,
	noiseTemperature,
	type Budget,
	type ChannelInputs,
	type InstrumentId
} from './instruments.js';

export interface Telescope {
	/** Primary mirror radius, m. */
	dishRadius: number;
	/** Surface RMS, µm. */
	surfaceRms: number;
	etaEff: number;
	etaIll: number;
	etaSpill: number;
	etaBlock: number;
	etaPol: number;
	/** Ambient temperature, K. */
	tAmb: number;
}

/** Upstream's telescope and environment defaults (AtLAST design values). */
export const DEFAULT_TELESCOPE: Telescope = {
	dishRadius: 25,
	surfaceRms: 25,
	etaEff: 0.95,
	etaIll: 0.8,
	etaSpill: 0.95,
	etaBlock: 0.94,
	etaPol: 0.995,
	tAmb: 270
};

export const T_CMB = 2.726;
/** System efficiency; a placeholder upstream. */
export const ETA_S = 0.99;
/**
 * Beam FWHM in units of λ/D for the kelvin conversion, as upstream. 1.22 λ/D is a uniformly lit
 * dish's first null, but close to the FWHM of a tapered one like AtLAST's (about 1.15–1.2).
 */
export const BEAM_FWHM = 1.22;

export interface Setup {
	/** Centre frequency, GHz. */
	fGHz: number;
	/** Bandwidth, Hz. */
	bandwidth: number;
	nPol: 1 | 2;
	/** Water-vapour profile percentile, 5 (driest) to 95. */
	percentile: number;
	/** Elevation, degrees. */
	elevation: number;
	instrument: InstrumentId;
	telescope: Telescope;
}

/** Dish efficiency at `fGHz`: the fixed efficiencies times Ruze's surface loss. */
export function etaA(fGHz: number, tel: Telescope): number {
	const lambda = C / (fGHz * 1e9);
	const ruze = Math.exp(-(((4 * Math.PI * tel.surfaceRms * 1e-6) / lambda) ** 2));
	return tel.etaIll * tel.etaSpill * tel.etaPol * tel.etaBlock * ruze;
}

/** Everything known about one channel at `fGHz`. */
export function channel(atm: Atmosphere, setup: Setup, fGHz: number) {
	const tel = setup.telescope;
	const { tauZ, tAtm } = atmosphereAt(atm, fGHz, setup.percentile);
	const transmittance = Math.exp(-tauZ / Math.sin((setup.elevation * Math.PI) / 180));
	const tCmbRj = noiseTemperature(T_CMB, fGHz);
	const tSky = tAtm * (1 - transmittance) + transmittance * tCmbRj;
	const inputs: ChannelInputs = {
		fGHz,
		bandwidth: setup.bandwidth,
		nPol: setup.nPol,
		etaEff: tel.etaEff,
		tAmb: tel.tAmb,
		tSky,
		transmittance
	};
	const inst = instrument(setup.instrument);
	// Opaque sky: no signal gets through (upstream divides by zero here).
	const tSys = transmittance > 0 ? inst.tSys(inputs) : Infinity;
	return { inputs, tauZ, tAtm, tCmbRj, tSky, transmittance, tSys, inst };
}

/** Source equivalent flux density, Jy: 2k T_sys / (η_A π R²). */
export const sefdJy = (tSys: number, eta: number, tel: Telescope): number =>
	(2 * K_B * tSys) / (eta * Math.PI * tel.dishRadius ** 2) / 1e-26;

/** 1 / SEFD² of the channel at `fGHz`, 0 when it is opaque. */
function weight(atm: Atmosphere, setup: Setup, fGHz: number, eta?: number): number {
	const { tSys } = channel(atm, setup, fGHz);
	const s = sefdJy(tSys, eta ?? etaA(fGHz, setup.telescope), setup.telescope);
	return Number.isFinite(s) ? 1 / s ** 2 : 0;
}

/** Grid indices of the first node above `low` and the last node below `upp`. */
function inside(atm: Atmosphere, low: number, upp: number): [number, number] {
	let a = Math.max(0, Math.floor((low - atm.f0) / atm.df));
	while (a < atm.n && atm.f0 + a * atm.df <= low) a++;
	let b = Math.min(atm.n - 1, Math.ceil((upp - atm.f0) / atm.df));
	while (b >= 0 && atm.f0 + b * atm.df >= upp) b--;
	return [a, b];
}

/**
 * Effective SEFD (Jy) of the whole band: √(Δν / Σ dν_i/SEFD_i²) over the channels between the
 * band edges and the grid frequencies inside it, each taken at its midpoint, as upstream's
 * `finetune=True`. Infinity when every channel is opaque.
 *
 * `centreEtaA` uses the centre's dish efficiency for every channel, as upstream does; only the
 * parity spec sets it.
 */
export function effectiveSefd(
	atm: Atmosphere,
	setup: Setup,
	{ centreEtaA = false }: { centreEtaA?: boolean } = {}
): number {
	const bw = setup.bandwidth / 1e9;
	const low = setup.fGHz - bw / 2;
	const upp = setup.fGHz + bw / 2;
	const eta = centreEtaA ? etaA(setup.fGHz, setup.telescope) : undefined;
	const [a, b] = inside(atm, low, upp);
	const edges = [low];
	for (let i = a; i <= b; i++) edges.push(atm.f0 + i * atm.df);
	edges.push(upp);
	let sum = 0;
	for (let k = 0; k < edges.length - 1; k++) {
		const w = edges[k + 1] - edges[k];
		sum += w * weight(atm, setup, (edges[k] + edges[k + 1]) / 2, eta);
	}
	return Math.sqrt(bw / sum);
}

/** Sensitivity (Jy, 1σ) after `tSec` seconds on source. */
export const sensitivityJy = (sefd: number, setup: Setup, tSec: number): number =>
	sefd / (ETA_S * Math.sqrt(setup.nPol * setup.bandwidth * tSec));

/** On-source time (s) to reach `sigmaJy`. */
export const integrationTime = (sefd: number, setup: Setup, sigmaJy: number): number =>
	(sefd / (sigmaJy * ETA_S)) ** 2 / (setup.nPol * setup.bandwidth);

/**
 * Kelvin of Rayleigh-Jeans brightness temperature per jansky, for a Gaussian beam of FWHM
 * BEAM_FWHM·λ/D: T = S c² / (2 k ν² Ω), Ω = π θ² / (4 ln 2).
 */
export function kelvinPerJy(fGHz: number, dishRadius: number): number {
	const f = fGHz * 1e9;
	const theta = (BEAM_FWHM * (C / f)) / (2 * dishRadius);
	const omega = (Math.PI * theta ** 2) / (4 * Math.LN2);
	return (1e-26 * C ** 2) / (2 * K_B * f ** 2 * omega);
}

export interface Result {
	/** Effective SEFD over the band, Jy. */
	sefd: number;
	/** At the centre frequency. */
	transmittance: number;
	tSys: number;
	tSky: number;
	tRx?: number;
	etaA: number;
	budget: Budget;
}

/** The band's effective SEFD and the centre channel's details. */
export function evaluate(atm: Atmosphere, setup: Setup): Result {
	const centre = channel(atm, setup, setup.fGHz);
	return {
		sefd: effectiveSefd(atm, setup),
		transmittance: centre.transmittance,
		tSys: centre.tSys,
		tSky: centre.tSky,
		tRx: centre.inst.tRx?.(setup.fGHz),
		etaA: etaA(setup.fGHz, setup.telescope),
		budget: centre.inst.budget(centre.inputs, centre.tCmbRj)
	};
}

/**
 * Effective SEFD (Jy) with the band centred on every grid frequency from `from` to `to` (GHz)
 * whose band stays inside them and inside the grid. Prefix sums over the grid's channels make
 * each centre cost two edge channels, so a 97,001-point sweep stays fast.
 */
export function sweep(
	atm: Atmosphere,
	setup: Setup,
	from: number,
	to: number
): { f: Float64Array; sefd: Float64Array } {
	const bw = setup.bandwidth / 1e9;
	const [g0, g1] = gridRange(atm);
	const lo = Math.max(from, g0) + bw / 2;
	const hi = Math.min(to, g1) - bw / 2;
	const i0 = Math.ceil((lo - atm.f0) / atm.df - 1e-9);
	const i1 = Math.floor((hi - atm.f0) / atm.df + 1e-9);
	if (i1 < i0) return { f: new Float64Array(0), sefd: new Float64Array(0) };
	// prefix[k] = Σ over grid intervals s ≤ j < k of df / SEFD²(midpoint of interval j), filled
	// only over the swept range [s, e].
	const s = Math.max(0, Math.floor((Math.max(from, g0) - atm.f0) / atm.df));
	const e = Math.min(atm.n - 1, Math.ceil((Math.min(to, g1) - atm.f0) / atm.df));
	const prefix = new Float64Array(atm.n);
	for (let j = s; j < e; j++) {
		const mid = atm.f0 + (j + 0.5) * atm.df;
		prefix[j + 1] = prefix[j] + atm.df * weight(atm, setup, mid);
	}
	const f = new Float64Array(i1 - i0 + 1);
	const sefd = new Float64Array(i1 - i0 + 1);
	for (let i = i0; i <= i1; i++) {
		const centre = atm.f0 + i * atm.df;
		const low = centre - bw / 2;
		const upp = centre + bw / 2;
		const [a, b] = inside(atm, low, upp);
		let sum: number;
		if (a > b) sum = bw * weight(atm, setup, centre);
		else {
			const fa = atm.f0 + a * atm.df;
			const fb = atm.f0 + b * atm.df;
			sum =
				(fa - low) * weight(atm, setup, (low + fa) / 2) +
				(prefix[b] - prefix[a]) +
				(upp - fb) * weight(atm, setup, (fb + upp) / 2);
		}
		f[i - i0] = centre;
		sefd[i - i0] = Math.sqrt(bw / sum);
	}
	return { f, sefd };
}
