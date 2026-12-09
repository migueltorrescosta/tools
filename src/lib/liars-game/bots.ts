/**
 * The notebook's bots as parameterised families. Each bot returns a share of its own wealth
 * (0 to 1); the engine turns it into cents. "Just above the poorest" style bots work in cents:
 * a margin of 1 is one cent. No DOM or Svelte imports.
 */
import type { BotView, Strategy } from './engine';

export interface Param {
	key: string;
	label: string;
	min: number;
	max: number;
	/** Whole numbers only. */
	integer?: boolean;
}

export interface Family {
	id: string;
	label: string;
	/** One line on what it does, in plain English. */
	about: string;
	params: readonly Param[];
	make: (p: readonly number[]) => Strategy;
}

/** A bot in a roster: a family and its parameters. */
export interface BotSpec {
	family: string;
	params: number[];
}

/** Smallest wealth among the other players still in. */
export function poorestOther(v: BotView): number {
	let m = Infinity;
	for (let i = 0; i < v.wealth.length; i++)
		if (v.alive[i] && i !== v.me && v.wealth[i] < m) m = v.wealth[i];
	return m;
}

/** Smallest wealth among all players still in, the bot included. */
export function poorest(v: BotView): number {
	return Math.min(poorestOther(v), v.wealth[v.me]);
}

/** A share of the bot's wealth that gives `cents`; above 1 when it can't afford them. */
const shareOf = (cents: number, v: BotView) => (v.wealth[v.me] > 0 ? cents / v.wealth[v.me] : 1);

const between = (lo: number, hi: number, v: BotView) => lo + (hi - lo) * v.random();

const SHARE = { min: 0, max: 1 };

export const FAMILIES: readonly Family[] = [
	{
		id: 'fixed',
		label: 'Fixed share',
		about: 'Gives the same share of its wealth every round.',
		params: [{ key: 'share', label: 'Share', ...SHARE }],
		make:
			([share]) =>
			() =>
				share
	},
	{
		id: 'random',
		label: 'Random share',
		about: 'Gives a random share between low and high every round.',
		params: [
			{ key: 'low', label: 'Low', ...SHARE },
			{ key: 'high', label: 'High', ...SHARE }
		],
		make:
			([lo, hi]) =>
			(v) =>
				between(lo, hi, v)
	},
	{
		id: 'first',
		label: 'Random, then all in',
		about: 'Gives a random share in round 1, then everything.',
		params: [
			{ key: 'low', label: 'Low', ...SHARE },
			{ key: 'high', label: 'High', ...SHARE }
		],
		make:
			([lo, hi]) =>
			(v) =>
				v.round === 0 ? between(lo, hi, v) : 1
	},
	{
		id: 'ramp',
		label: 'Ramp to all in',
		about: 'Gives 1 − (players left − 2) ÷ players at the start.',
		params: [],
		make: () => (v) => 1 - (v.n - 2) / v.n0
	},
	{
		id: 'exp',
		label: 'Exponential approach',
		about: 'Gives 1 − rate^r in round r, so it soon gives nearly everything.',
		params: [{ key: 'rate', label: 'Rate', ...SHARE }],
		make:
			([rate]) =>
			(v) =>
				1 - rate ** (1 + v.round)
	},
	{
		id: 'more',
		label: 'Just above the poorest',
		about:
			'Random in round 1; then the poorest other player’s wealth plus a margin; all in with 2 left.',
		params: [
			{ key: 'low', label: 'Low', ...SHARE },
			{ key: 'high', label: 'High', ...SHARE },
			{ key: 'margin', label: 'Margin (¢)', min: 0, max: 10_000, integer: true }
		],
		make:
			([lo, hi, margin]) =>
			(v) => {
				if (v.round === 0) return between(lo, hi, v);
				if (v.n === 2) return 1;
				return shareOf(poorestOther(v) + margin, v);
			}
	},
	{
		id: 'less',
		label: 'Just below the poorest',
		about:
			'Random in round 1; then the poorest player’s wealth minus a margin; all in with 2 left.',
		params: [
			{ key: 'low', label: 'Low', ...SHARE },
			{ key: 'high', label: 'High', ...SHARE },
			{ key: 'margin', label: 'Margin (¢)', min: 0, max: 10_000, integer: true }
		],
		make:
			([lo, hi, margin]) =>
			(v) => {
				if (v.round === 0) return between(lo, hi, v);
				if (v.n === 2) return 1;
				return shareOf(poorest(v) - margin, v);
			}
	},
	{
		id: 'hrna',
		label: 'Low early, then above the poorest',
		about:
			'For the first rounds gives a random part of the poorest player’s wealth, then that wealth plus 1¢.',
		params: [
			{ key: 'rounds', label: 'Early rounds', min: 0, max: 100, integer: true },
			{ key: 'bias', label: 'Floor', ...SHARE },
			{ key: 'span', label: 'Spread', ...SHARE }
		],
		make:
			([rounds, bias, span]) =>
			(v) => {
				const m = poorest(v);
				return v.round < rounds ? shareOf(m * (bias + span * v.random()), v) : shareOf(m + 1, v);
			}
	}
];

export const familyById = new Map(FAMILIES.map((f) => [f.id, f]));

export interface Preset extends BotSpec {
	id: string;
	label: string;
}

/**
 * The notebook's bots. Two are fixed: "slightly less" and "hrna ox" returned amounts in yen
 * instead of shares, so the engine clamped them to everything.
 */
export const PRESETS: readonly Preset[] = [
	{ id: 'half', label: 'Half', family: 'fixed', params: [0.5] },
	{ id: 'everything', label: 'Everything', family: 'fixed', params: [1] },
	{ id: 'ninety', label: 'Ninety percent', family: 'fixed', params: [0.9] },
	{ id: 'tenth', label: 'Ten percent', family: 'fixed', params: [0.1] },
	{ id: 'random', label: 'Uniformly random', family: 'random', params: [0, 1] },
	{ id: 'eefr', label: 'All in after round 1', family: 'first', params: [0, 1] },
	{ id: 'two-over-n', label: 'Two over n', family: 'ramp', params: [] },
	{ id: 'exp', label: 'Exponential decay', family: 'exp', params: [0.3] },
	{ id: 'more', label: 'Slightly more', family: 'more', params: [0, 1, 1] },
	{ id: 'less', label: 'Slightly less', family: 'less', params: [0, 1, 1] },
	{ id: 'custom', label: 'Bold slightly more', family: 'more', params: [0.1, 1, 1] },
	{ id: 'hrna', label: 'Hrna ox', family: 'hrna', params: [2, 0.1, 0.4] }
];

const presetById = new Map(PRESETS.map((p) => [p.id, p]));

export function preset(id: string): BotSpec {
	const p = presetById.get(id);
	if (!p) throw new Error(`No bot preset ${id}`);
	return { family: p.family, params: [...p.params] };
}

/** The preset a spec matches, if any. */
export function matchPreset(spec: BotSpec): Preset | undefined {
	return PRESETS.find(
		(p) =>
			p.family === spec.family &&
			p.params.length === spec.params.length &&
			p.params.every((x, i) => x === spec.params[i])
	);
}

/** The bot's display name: its preset's, else its family's. */
export function botName(spec: BotSpec): string {
	return matchPreset(spec)?.label ?? familyById.get(spec.family)?.label ?? spec.family;
}

/** Problems with a spec, one line each; empty when it's playable. */
export function specProblems(spec: BotSpec): string[] {
	const f = familyById.get(spec.family);
	if (!f) return ['Pick a bot.'];
	if (spec.params.length !== f.params.length) return ['Set every parameter.'];
	const out: string[] = [];
	f.params.forEach((p, i) => {
		const x = spec.params[i];
		if (!Number.isFinite(x) || x < p.min || x > p.max || (p.integer && !Number.isInteger(x)))
			out.push(
				`Use ${p.integer ? 'a whole number' : 'a number'} from ${p.min} to ${p.max} for ${p.label.toLowerCase()}.`
			);
	});
	const lo = f.params.findIndex((p) => p.key === 'low');
	const hi = f.params.findIndex((p) => p.key === 'high');
	if (lo >= 0 && hi >= 0 && spec.params[lo] > spec.params[hi]) out.push('Keep low at most high.');
	return out;
}

export function makeBot(spec: BotSpec): Strategy {
	const f = familyById.get(spec.family);
	if (!f) throw new Error(`No bot family ${spec.family}`);
	return f.make(spec.params);
}
