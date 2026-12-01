/** The page's inputs, their units, share-link encoding and how results are written. */
import { C, INSTRUMENTS, type InstrumentId } from './instruments.js';
import { DEFAULT_TELESCOPE, kelvinPerJy, type Telescope } from './sensitivity.js';

export type Mode = 'time' | 'sensitivity';
export const BANDWIDTH_UNITS = ['kHz', 'MHz', 'GHz', 'km/s'] as const;
export type BandwidthUnit = (typeof BANDWIDTH_UNITS)[number];
export const TIME_UNITS = ['s', 'min', 'h'] as const;
export type TimeUnit = (typeof TIME_UNITS)[number];
export const FLUX_UNITS = ['µJy', 'mJy', 'Jy', 'mK', 'K'] as const;
export type FluxUnit = (typeof FLUX_UNITS)[number];

export interface PageState {
	mode: Mode;
	fGHz: number;
	bandwidth: number;
	bandwidthUnit: BandwidthUnit;
	nPol: 1 | 2;
	percentile: number;
	elevation: number;
	instrument: InstrumentId;
	/** Target sensitivity, when finding the time. */
	target: number;
	targetUnit: FluxUnit;
	/** On-source time, when finding the sensitivity. */
	time: number;
	timeUnit: TimeUnit;
	/** Unit family of the sensitivity result. */
	resultIn: 'Jy' | 'K';
	telescope: Telescope;
}

/** Upstream's defaults: 406 GHz, 100 MHz, two polarisations, 25th percentile, 45°. */
export const DEFAULT_STATE: PageState = {
	mode: 'time',
	fGHz: 406,
	bandwidth: 100,
	bandwidthUnit: 'MHz',
	nPol: 2,
	percentile: 25,
	elevation: 45,
	instrument: 'Default',
	target: 3,
	targetUnit: 'mJy',
	time: 100,
	timeUnit: 's',
	resultIn: 'Jy',
	telescope: DEFAULT_TELESCOPE
};

/**
 * The atmospheric windows and the bandwidth that gives the best continuum sensitivity in each,
 * from Di Mascolo et al. (2025) as tabulated in upstream's weather docs. GHz.
 */
export const WINDOWS: readonly { fGHz: number; bandwidthGHz: number }[] = [
	{ fGHz: 42, bandwidthGHz: 24 },
	{ fGHz: 91.5, bandwidthGHz: 51 },
	{ fGHz: 151, bandwidthGHz: 62 },
	{ fGHz: 217.5, bandwidthGHz: 69 },
	{ fGHz: 288.5, bandwidthGHz: 73 },
	{ fGHz: 350, bandwidthGHz: 50 },
	{ fGHz: 403, bandwidthGHz: 38 },
	{ fGHz: 654, bandwidthGHz: 118 },
	{ fGHz: 845.5, bandwidthGHz: 119 }
];

const BW_FACTOR: Record<Exclude<BandwidthUnit, 'km/s'>, number> = {
	kHz: 1e3,
	MHz: 1e6,
	GHz: 1e9
};

/** Bandwidth in Hz; a velocity width is Δν = ν Δv / c at the centre frequency. */
export const bandwidthHz = (value: number, unit: BandwidthUnit, fGHz: number): number =>
	unit === 'km/s' ? ((value * 1e3) / C) * fGHz * 1e9 : value * BW_FACTOR[unit];

const TIME_FACTOR: Record<TimeUnit, number> = { s: 1, min: 60, h: 3600 };
export const seconds = (value: number, unit: TimeUnit): number => value * TIME_FACTOR[unit];

const FLUX_FACTOR: Record<FluxUnit, number> = { µJy: 1e-6, mJy: 1e-3, Jy: 1, mK: 1e-3, K: 1 };

/** A sensitivity in jansky; kelvin go through the beam at `fGHz`. */
export function fluxJy(value: number, unit: FluxUnit, fGHz: number, dishRadius: number): number {
	const v = value * FLUX_FACTOR[unit];
	return unit.endsWith('K') ? v / kelvinPerJy(fGHz, dishRadius) : v;
}

/** At most three significant figures, without a trailing ".0". */
function sig(x: number): string {
	if (x >= 1000) return Math.round(x).toLocaleString('en-GB');
	return String(Number(x.toPrecision(3)));
}

/** A duration with the unit that reads best: ms, s, min, h, then days and years. */
export function formatDuration(s: number): string {
	if (!Number.isFinite(s)) return 'forever';
	if (s < 1) return `${sig(s * 1000)} ms`;
	if (s < 60) return `${sig(s)} s`;
	if (s < 3600) return `${sig(s / 60)} min`;
	if (s < 48 * 3600) return `${sig(s / 3600)} h`;
	if (s < 365.25 * 86400) return `${sig(s / 86400)} days`;
	const years = sig(s / (365.25 * 86400));
	return `${years} year${years === '1' ? '' : 's'}`;
}

/** A flux density with the prefix that reads best. */
export function formatJy(jy: number): string {
	if (!Number.isFinite(jy)) return 'nothing';
	if (jy < 1e-3) return `${sig(jy * 1e6)} µJy`;
	if (jy < 1) return `${sig(jy * 1e3)} mJy`;
	return `${sig(jy)} Jy`;
}

/** A brightness temperature with the prefix that reads best. */
export function formatKelvin(k: number): string {
	if (!Number.isFinite(k)) return 'nothing';
	if (k < 1e-3) return `${sig(k * 1e6)} µK`;
	if (k < 1) return `${sig(k * 1e3)} mK`;
	return `${sig(k)} K`;
}

/** Hz with the prefix that reads best. */
export function formatHz(hz: number): string {
	if (hz < 1e6) return `${sig(hz / 1e3)} kHz`;
	if (hz < 1e9) return `${sig(hz / 1e6)} MHz`;
	return `${sig(hz / 1e9)} GHz`;
}

/** Each telescope value's label, unit and allowed range (upstream limits the dish radius). */
export const TELESCOPE_FIELDS: readonly {
	key: keyof Telescope;
	label: string;
	unit?: string;
	min: number;
	max: number;
	step: number;
}[] = [
	{ key: 'dishRadius', label: 'Dish radius', unit: 'm', min: 1, max: 50, step: 0.5 },
	{ key: 'surfaceRms', label: 'Surface error (RMS)', unit: 'µm', min: 0, max: 200, step: 1 },
	{ key: 'etaEff', label: 'Forward efficiency', min: 0.01, max: 1, step: 0.005 },
	{ key: 'etaIll', label: 'Illumination efficiency', min: 0.01, max: 1, step: 0.005 },
	{ key: 'etaSpill', label: 'Spillover efficiency', min: 0.01, max: 1, step: 0.005 },
	{ key: 'etaBlock', label: 'Blocking efficiency', min: 0.01, max: 1, step: 0.005 },
	{ key: 'etaPol', label: 'Polarisation efficiency', min: 0.01, max: 1, step: 0.005 },
	{ key: 'tAmb', label: 'Ambient temperature', unit: 'K', min: 150, max: 330, step: 1 }
];

/** Query parameters for the values that differ from the defaults. */
export function encodeState(s: PageState): URLSearchParams {
	const p = new URLSearchParams();
	const d = DEFAULT_STATE;
	const put = (key: string, value: string | number, def: string | number) => {
		if (value !== def) p.set(key, String(value));
	};
	put('mode', s.mode, d.mode);
	put('f', s.fGHz, d.fGHz);
	put('bw', `${s.bandwidth}${s.bandwidthUnit}`, `${d.bandwidth}${d.bandwidthUnit}`);
	put('pol', s.nPol, d.nPol);
	put('wx', s.percentile, d.percentile);
	put('el', s.elevation, d.elevation);
	put('inst', s.instrument, d.instrument);
	put('target', `${s.target}${s.targetUnit}`, `${d.target}${d.targetUnit}`);
	put('t', `${s.time}${s.timeUnit}`, `${d.time}${d.timeUnit}`);
	put('in', s.resultIn, d.resultIn);
	for (const { key } of TELESCOPE_FIELDS) put(key, s.telescope[key], d.telescope[key]);
	return p;
}

/** Splits "100MHz" into 100 and "MHz" when the unit is one of `units`. */
function withUnit<U extends string>(raw: string | null, units: readonly U[]): [number, U] | null {
	if (raw === null) return null;
	const unit = units.find((u) => raw.endsWith(u) && raw.length > u.length);
	const value = unit ? Number(raw.slice(0, -unit.length)) : NaN;
	return unit && Number.isFinite(value) && value > 0 ? [value, unit] : null;
}

function num(raw: string | null, lo: number, hi: number): number | null {
	if (raw === null || raw.trim() === '') return null;
	const v = Number(raw);
	return Number.isFinite(v) && v >= lo && v <= hi ? v : null;
}

/** The state a share link describes; anything missing or invalid keeps its default. */
export function decodeState(p: URLSearchParams): PageState {
	const s: PageState = structuredClone(DEFAULT_STATE);
	if (p.get('mode') === 'sensitivity') s.mode = 'sensitivity';
	s.fGHz = num(p.get('f'), 30, 950) ?? s.fGHz;
	const bw = withUnit(p.get('bw'), BANDWIDTH_UNITS);
	if (bw) [s.bandwidth, s.bandwidthUnit] = bw;
	if (p.get('pol') === '1') s.nPol = 1;
	s.percentile = num(p.get('wx'), 5, 95) ?? s.percentile;
	s.elevation = num(p.get('el'), 25, 85) ?? s.elevation;
	const inst = INSTRUMENTS.find((i) => i.id === p.get('inst'));
	if (inst) s.instrument = inst.id;
	const target = withUnit(p.get('target'), FLUX_UNITS);
	if (target) [s.target, s.targetUnit] = target;
	const time = withUnit(p.get('t'), TIME_UNITS);
	if (time) [s.time, s.timeUnit] = time;
	if (p.get('in') === 'K') s.resultIn = 'K';
	for (const { key, min, max } of TELESCOPE_FIELDS) {
		const v = num(p.get(key), min, max);
		if (v !== null) s.telescope[key] = v;
	}
	return s;
}
