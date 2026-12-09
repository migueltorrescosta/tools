/** Share URLs, saved state and input checks for the Multi-Armed Bandit page. No DOM imports. */
import { POLICIES, type PolicyId } from './policies';

/** Every localStorage key the tool writes starts with this. */
export const STORAGE_PREFIX = 'bandit:';
/** The last state, as a share query string. */
export const STATE_KEY = `${STORAGE_PREFIX}state`;

export type View = 'play' | 'race';
export type AxisMode = 'linear' | 'log';

export interface BanditState {
	seed: number;
	arms: number;
	/** Pulls in the game. */
	budget: number;
	/** Means set by hand; null draws them from the seed. */
	means: number[] | null;
	horizon: number;
	runs: number;
	alpha: number;
	beta: number;
	epsilon: number;
	ucbC: number;
	axis: AxisMode;
	view: View;
	/** The algorithm the posterior panel steps through. */
	watch: PolicyId;
}

export const DEFAULT_STATE: BanditState = {
	seed: 1,
	arms: 4,
	budget: 50,
	means: null,
	horizon: 1000,
	runs: 200,
	alpha: 1,
	beta: 1,
	epsilon: 0.1,
	ucbC: 2,
	axis: 'linear',
	view: 'play',
	watch: 'thompson'
};

export const LIMITS = {
	arms: [2, 10],
	budget: [10, 500],
	horizon: [10, 10_000],
	runs: [1, 1000],
	/** Runs × horizon, so a race stays a few seconds on the main thread. */
	work: 1_000_000
} as const;

const isInt = (v: number, lo: number, hi: number) => Number.isInteger(v) && v >= lo && v <= hi;

/** What is wrong with the game's inputs, one line each. */
export function gameProblems(s: BanditState): string[] {
	const out: string[] = [];
	if (!isInt(s.seed, 0, 2 ** 32 - 1)) out.push('Use a whole number seed from 0 to 4,294,967,295.');
	if (!isInt(s.arms, ...LIMITS.arms)) out.push('Use 2 to 10 arms.');
	if (!isInt(s.budget, ...LIMITS.budget)) out.push('Use 10 to 500 pulls.');
	if (s.means && s.means.length !== s.arms) out.push(`Give one mean per arm (${s.arms}).`);
	if (s.means?.some((m) => !(m >= 0 && m <= 1))) out.push('Use means from 0 to 1.');
	return out;
}

/** What is wrong with the race's inputs, one line each. */
export function raceProblems(s: BanditState): string[] {
	const out = gameProblems(s);
	if (!isInt(s.horizon, ...LIMITS.horizon)) out.push('Use a horizon of 10 to 10,000 pulls.');
	if (!isInt(s.runs, ...LIMITS.runs)) out.push('Use 1 to 1,000 runs.');
	else if (s.runs * s.horizon > LIMITS.work) out.push('Keep runs × horizon at 1,000,000 or less.');
	if (!(s.alpha > 0 && s.beta > 0)) out.push('Use prior counts above 0.');
	if (!(s.epsilon >= 0 && s.epsilon <= 1)) out.push('Use an ε from 0 to 1.');
	if (!(s.ucbC > 0)) out.push('Use a UCB scale above 0.');
	return out;
}

/** Parse "0.2, 0.5, 0.7" into means; null when blank, NaN entries when not numbers. */
export function parseMeans(text: string): number[] | null {
	const parts = text.split(/[\s,;]+/).filter(Boolean);
	return parts.length ? parts.map(Number) : null;
}

const KEYS: Record<Exclude<keyof BanditState, 'means' | 'axis' | 'view' | 'watch'>, string> = {
	seed: 's',
	arms: 'k',
	budget: 'n',
	horizon: 't',
	runs: 'r',
	alpha: 'a',
	beta: 'b',
	epsilon: 'e',
	ucbC: 'c'
};

/** Every input in the query string; defaults are written too, so a link pins the game. */
export function encodeShareParams(s: BanditState): URLSearchParams {
	const p = new URLSearchParams();
	for (const [field, key] of Object.entries(KEYS))
		p.set(key, String(s[field as keyof typeof KEYS]));
	if (s.means) p.set('m', s.means.join('_'));
	if (s.axis === 'log') p.set('x', 'log');
	if (s.view === 'race') p.set('v', 'race');
	if (s.watch !== DEFAULT_STATE.watch) p.set('w', s.watch);
	return p;
}

export function hasShareParams(params: URLSearchParams): boolean {
	return params.has('s');
}

/** The valid parts of a share link; the page keeps its own values for the rest. */
export function decodeShareParams(params: URLSearchParams): Partial<BanditState> {
	const out: Partial<BanditState> = {};
	for (const [field, key] of Object.entries(KEYS)) {
		const raw = params.get(key);
		if (raw === null || raw.trim() === '') continue;
		const v = Number(raw);
		if (Number.isFinite(v)) out[field as keyof typeof KEYS] = v;
	}
	const m = params.get('m');
	if (m) {
		const means = m.split('_').map(Number);
		if (means.every((x) => x >= 0 && x <= 1)) out.means = means;
	}
	const x = params.get('x');
	if (x === 'log' || x === 'linear') out.axis = x;
	const v = params.get('v');
	if (v === 'race' || v === 'play') out.view = v;
	const w = params.get('w');
	if (POLICIES.includes(w as PolicyId)) out.watch = w as PolicyId;
	return out;
}
