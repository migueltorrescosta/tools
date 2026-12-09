/** Share URLs and saved state for the Model Comparison page. No DOM imports. */
import { MAX_POINTS, type GenerateSpec } from './data';
import { MODEL_IDS, MODELS, type ModelId, type Noise } from './models';
import type { PresetId } from './presets';

export const STORAGE_PREFIX = 'model-comparison:';
export const STATE_KEY = `${STORAGE_PREFIX}state`;

export type Source = 'generate' | PresetId | 'paste';
export const SOURCES: readonly Source[] = ['generate', 'census', 'yeast', 'paste'];

export interface ShareState {
	source: Source;
	spec: GenerateSpec;
	/** Pasted (x, y) points; shared only up to SHARE_POINTS. */
	pasted: string;
	models: ModelId[];
	noise: Noise;
	priorScale: number;
	draws: number;
	seed: number;
	/** How far past the data the curves run, as a share of the data's x range (0 to 1). */
	extrapolate: number;
	/** Points used, or null for all. */
	cut: number | null;
}

/** Pasted data longer than this stays out of the link (it is still saved on this device). */
export const SHARE_CHARS = 4000;
const FIELD = '_';
const NOISE: Record<Noise, string> = { gaussian: 'g', multiplicative: 'm' };

export function encodeShareParams(s: ShareState): URLSearchParams {
	const p = new URLSearchParams();
	p.set('d', s.source);
	if (s.source === 'generate') {
		p.set('gm', s.spec.model);
		p.set('gp', s.spec.params.join(FIELD));
		p.set('gn', String(s.spec.n));
		p.set('gx', `${s.spec.xMin}${FIELD}${s.spec.xMax}`);
		p.set('gz', NOISE[s.spec.noise]);
		p.set('gs', String(s.spec.sigma));
		p.set('gr', String(s.spec.seed));
	}
	if (s.source === 'paste' && s.pasted.length <= SHARE_CHARS) p.set('pd', s.pasted);
	p.set('m', s.models.join(FIELD));
	p.set('n', NOISE[s.noise]);
	p.set('k', String(s.priorScale));
	p.set('dr', String(s.draws));
	p.set('s', String(s.seed));
	p.set('e', String(s.extrapolate));
	if (s.cut !== null) p.set('c', String(s.cut));
	return p;
}

export function hasShareParams(p: URLSearchParams): boolean {
	return p.has('d');
}

const noiseOf = (v: string | null): Noise | undefined =>
	v === 'g' ? 'gaussian' : v === 'm' ? 'multiplicative' : undefined;

const finite = (p: URLSearchParams, key: string): number | undefined => {
	const raw = p.get(key);
	if (raw === null || raw.trim() === '') return undefined;
	const v = Number(raw);
	return Number.isFinite(v) ? v : undefined;
};

/** The valid parts of a share link; the page keeps its own values for the rest. */
export function decodeShareParams(p: URLSearchParams, base: ShareState): ShareState {
	const out: ShareState = { ...base, spec: { ...base.spec, params: [...base.spec.params] } };
	const d = p.get('d');
	if (d && (SOURCES as readonly string[]).includes(d)) out.source = d as Source;
	const gm = p.get('gm');
	if (gm && (MODEL_IDS as readonly string[]).includes(gm)) {
		const model = gm as ModelId;
		const params = (p.get('gp') ?? '').split(FIELD).map(Number);
		if (params.length === MODELS[model].params.length && params.every(Number.isFinite)) {
			out.spec.model = model;
			out.spec.params = params;
		}
	}
	const n = finite(p, 'gn');
	if (n !== undefined && Number.isInteger(n) && n >= 6 && n <= MAX_POINTS) out.spec.n = n;
	const gx = (p.get('gx') ?? '').split(FIELD).map(Number);
	if (gx.length === 2 && gx.every(Number.isFinite) && gx[1] > gx[0]) {
		out.spec.xMin = gx[0];
		out.spec.xMax = gx[1];
	}
	out.spec.noise = noiseOf(p.get('gz')) ?? out.spec.noise;
	const gs = finite(p, 'gs');
	if (gs !== undefined && gs >= 0) out.spec.sigma = gs;
	const gr = finite(p, 'gr');
	if (gr !== undefined && Number.isInteger(gr)) out.spec.seed = gr;
	const pd = p.get('pd');
	if (pd !== null) out.pasted = pd;
	const m = p.get('m');
	if (m !== null) {
		const ids = m
			.split(FIELD)
			.filter((v): v is ModelId => (MODEL_IDS as readonly string[]).includes(v));
		out.models = MODEL_IDS.filter((id) => ids.includes(id));
	}
	out.noise = noiseOf(p.get('n')) ?? out.noise;
	const k = finite(p, 'k');
	if (k !== undefined && k >= 0.1 && k <= 10) out.priorScale = k;
	const dr = finite(p, 'dr');
	if (dr !== undefined && Number.isInteger(dr) && dr >= 500 && dr <= 10000) out.draws = dr;
	const s = finite(p, 's');
	if (s !== undefined && Number.isInteger(s)) out.seed = s;
	const e = finite(p, 'e');
	if (e !== undefined && e >= 0 && e <= 1) out.extrapolate = e;
	const c = finite(p, 'c');
	out.cut = c !== undefined && Number.isInteger(c) && c >= 1 ? c : null;
	return out;
}
