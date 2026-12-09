/** Share links and saved state for the Test Results page. No DOM imports. */
import { POPULATIONS, type TestSpec } from './bayes';

/** Every localStorage key the tool writes starts with this. */
export const STORAGE_PREFIX = 'test-results:';
/** The last state, as a share query string. */
export const STATE_KEY = `${STORAGE_PREFIX}state`;

/** Prevalence range of the slider: 1 in a million to 1 in 2. */
export const PREVALENCE_RANGE = { min: 1e-6, max: 0.5 } as const;

export type Population = 'auto' | (typeof POPULATIONS)[number];

export interface ShareState extends TestSpec {
	population: Population;
	/** The picture shows only the people who test positive. */
	positivesOnly: boolean;
}

export const DEFAULT_STATE: ShareState = {
	prevalence: 0.0059,
	sensitivity: 0.869,
	specificity: 0.889,
	population: 'auto',
	positivesOnly: false
};

/** Up to 10 significant figures, so 0.889 stays 0.889 and float noise drops. */
const num = (v: number) => String(Number(v.toPrecision(10)));

export function encodeShareParams(s: ShareState): URLSearchParams {
	const params = new URLSearchParams();
	params.set('p', num(s.prevalence));
	params.set('se', num(s.sensitivity));
	params.set('sp', num(s.specificity));
	if (s.population !== 'auto') params.set('n', String(s.population));
	if (s.positivesOnly) params.set('pos', '1');
	return params;
}

export function hasShareParams(params: URLSearchParams): boolean {
	return params.has('p') || params.has('se') || params.has('sp');
}

const fraction = (text: string | null, lo: number, hi: number): number | undefined => {
	if (text === null || text.trim() === '') return undefined;
	const v = Number(text);
	return Number.isFinite(v) && v >= lo && v <= hi ? v : undefined;
};

/** The valid parts of a share link; the page keeps its own values for the rest. */
export function decodeShareParams(params: URLSearchParams): Partial<ShareState> {
	const out: Partial<ShareState> = {};
	const p = fraction(params.get('p'), PREVALENCE_RANGE.min, PREVALENCE_RANGE.max);
	const se = fraction(params.get('se'), 0, 1);
	const sp = fraction(params.get('sp'), 0, 1);
	if (p !== undefined) out.prevalence = p;
	if (se !== undefined) out.sensitivity = se;
	if (sp !== undefined) out.specificity = sp;
	const n = Number(params.get('n'));
	if (params.has('n')) {
		const found = POPULATIONS.find((x) => x === n);
		out.population = found ?? 'auto';
	}
	if (params.has('pos')) out.positivesOnly = params.get('pos') === '1';
	return out;
}
