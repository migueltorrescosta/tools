/** Share URLs and saved state for Phase Planes. No DOM imports. */
import type { Mat2 } from './linear';
import type { Mode, Param, View } from './presets';

/** Every localStorage key the tool writes starts with this. */
export const STORAGE_PREFIX = 'phase-planes:';
/** The last state, as a share query string. */
export const STATE_KEY = `${STORAGE_PREFIX}state`;

export type Direction = 'both' | 'forward' | 'backward';

export interface Layers {
	arrows: boolean;
	nullclines: boolean;
	separatrices: boolean;
}

export interface ShareState {
	mode: Mode;
	f: string;
	g: string;
	params: Param[];
	matrix: Mat2;
	view: View;
	seeds: [number, number][];
	direction: Direction;
	layers: Layers;
	rtol: number;
	tMax: number;
}

export const RTOL_RANGE = { min: 1e-10, max: 1e-2 } as const;
export const TMAX_RANGE = { min: 1, max: 1000 } as const;
/** Half-width of the view: zooming stops here, and share links outside it are ignored. */
export const RADIUS_RANGE = { min: 1e-3, max: 1e4 } as const;
export const MAX_SEEDS = 40;
export const MAX_PARAMS = 12;

// Fields are joined with '_' and items with '*', which URLSearchParams leaves unencoded.
const FIELD = '_';
const ITEM = '*';
const num = (v: number) => String(v);
const finite = (parts: string[]) => {
	const nums = parts.map(Number);
	return parts.every((s) => s.trim() !== '') && nums.every(Number.isFinite) ? nums : null;
};
const DIRECTION: Record<Direction, string> = { both: 'b', forward: 'f', backward: 'r' };

export function encodeShareParams(s: ShareState): URLSearchParams {
	const params = new URLSearchParams();
	params.set('m', s.mode === 'matrix' ? 'm' : 'e');
	if (s.mode === 'matrix') params.set('a', s.matrix.map(num).join(FIELD));
	else {
		params.set('f', s.f);
		params.set('g', s.g);
		if (s.params.length)
			params.set(
				'p',
				s.params.map((p) => [p.name, p.value, p.min, p.max].map(String).join(FIELD)).join(ITEM)
			);
	}
	params.set('v', [s.view.cx, s.view.cy, s.view.r].map(num).join(FIELD));
	if (s.seeds.length) params.set('s', s.seeds.map((p) => p.map(num).join(FIELD)).join(ITEM));
	params.set('d', DIRECTION[s.direction]);
	params.set(
		'l',
		(s.layers.arrows ? 'a' : '') +
			(s.layers.nullclines ? 'n' : '') +
			(s.layers.separatrices ? 's' : '')
	);
	params.set('rt', num(s.rtol));
	params.set('tm', num(s.tMax));
	return params;
}

export function hasShareParams(params: URLSearchParams): boolean {
	return params.has('m');
}

/** The valid parts of a share link; the page keeps its own values for the rest. */
export type DecodedShare = Partial<ShareState>;

function decodeParam(text: string): Param | null {
	const f = text.split(FIELD);
	if (f.length < 4) return null;
	const name = f.slice(0, -3).join(FIELD);
	const nums = finite(f.slice(-3));
	if (!nums || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) return null;
	const [value, min, max] = nums;
	return min < max ? { name, value, min, max } : null;
}

export function decodeShareParams(params: URLSearchParams): DecodedShare {
	const out: DecodedShare = {};
	const m = params.get('m');
	if (m === 'm' || m === 'e') out.mode = m === 'm' ? 'matrix' : 'equations';
	const a = params.get('a');
	if (a !== null) {
		const nums = finite(a.split(FIELD));
		if (nums && nums.length === 4) out.matrix = nums as unknown as Mat2;
	}
	const f = params.get('f');
	const g = params.get('g');
	if (f !== null && g !== null && f.length <= 1000 && g.length <= 1000) {
		out.f = f;
		out.g = g;
	}
	const p = params.get('p');
	if (p !== null) {
		const list = p === '' ? [] : p.split(ITEM).map(decodeParam);
		if (list.length <= MAX_PARAMS && list.every((x) => x !== null)) out.params = list as Param[];
	} else if (out.f !== undefined) out.params = [];
	const v = params.get('v');
	if (v !== null) {
		const nums = finite(v.split(FIELD));
		if (nums && nums.length === 3 && nums[2] >= RADIUS_RANGE.min && nums[2] <= RADIUS_RANGE.max)
			out.view = { cx: nums[0], cy: nums[1], r: nums[2] };
	}
	const s = params.get('s');
	if (s !== null) {
		const seeds = s === '' ? [] : s.split(ITEM).map((t) => finite(t.split(FIELD)));
		if (seeds.length <= MAX_SEEDS && seeds.every((q) => q !== null && q.length === 2))
			out.seeds = seeds as [number, number][];
	} else if (m !== null) out.seeds = [];
	const d = params.get('d');
	const dir = (Object.keys(DIRECTION) as Direction[]).find((k) => DIRECTION[k] === d);
	if (dir) out.direction = dir;
	const l = params.get('l');
	if (l !== null && /^a?n?s?$/.test(l))
		out.layers = {
			arrows: l.includes('a'),
			nullclines: l.includes('n'),
			separatrices: l.includes('s')
		};
	const rt = Number(params.get('rt'));
	if (params.has('rt') && rt >= RTOL_RANGE.min && rt <= RTOL_RANGE.max) out.rtol = rt;
	const tm = Number(params.get('tm'));
	if (params.has('tm') && tm >= TMAX_RANGE.min && tm <= TMAX_RANGE.max) out.tMax = tm;
	return out;
}
