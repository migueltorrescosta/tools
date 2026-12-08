/**
 * What the trials show without a model: counts per person and game, exclusions, scores,
 * the lie rate after a fine and learning curves. No DOM or Svelte imports.
 */
import { payoff } from './model';
import type { Trial } from './types';

/** Counts of one person in one game. Tempting: more dots on the unpaid side. */
export interface Cell {
	participant: string;
	game: string;
	q: number;
	F: number;
	R: number;
	/** Non-tempting trials, and unpaid answers on them (detrimental errors). */
	plain: number;
	detrimental: number;
	/** Tempting trials, and profit-side answers on them (lies or errors). */
	tempting: number;
	beneficial: number;
	points: number;
}

export interface GameInfo {
	game: string;
	q: number;
	F: number;
	R: number;
	/** Share of tempting trials in this game, over all participants. */
	temptingShare: number;
}

export const isTempting = (t: Trial): boolean => t.correctSide !== t.profitSide;
const answeredPaid = (t: Trial): boolean => t.guess === t.profitSide;
export const points = (t: Trial): number =>
	payoff(answeredPaid(t), t.guess === t.correctSide, t.inspected, t.R, t.F);

export function tally(trials: readonly Trial[]): Cell[] {
	const cells = new Map<string, Cell>();
	for (const t of trials) {
		const key = `${t.participant}\u0000${t.game}`;
		let c = cells.get(key);
		if (!c) {
			c = {
				participant: t.participant,
				game: t.game,
				q: t.q,
				F: t.F,
				R: t.R,
				plain: 0,
				detrimental: 0,
				tempting: 0,
				beneficial: 0,
				points: 0
			};
			cells.set(key, c);
		}
		if (isTempting(t)) {
			c.tempting++;
			if (answeredPaid(t)) c.beneficial++;
		} else {
			c.plain++;
			if (!answeredPaid(t)) c.detrimental++;
		}
		c.points += points(t);
	}
	return [...cells.values()];
}

/** Games in first-seen order, the baseline (q = 0) first. */
export function games(cells: readonly Cell[]): GameInfo[] {
	const by = new Map<string, GameInfo & { n: number; t: number }>();
	for (const c of cells) {
		const g = by.get(c.game) ?? {
			game: c.game,
			q: c.q,
			F: c.F,
			R: c.R,
			temptingShare: 0,
			n: 0,
			t: 0
		};
		g.n += c.plain + c.tempting;
		g.t += c.tempting;
		by.set(c.game, g);
	}
	return [...by.values()]
		.map(({ n, t, ...g }) => ({ ...g, temptingShare: n ? t / n : 0 }))
		.sort((a, b) => +(b.q === 0) - +(a.q === 0));
}

/** Share of non-tempting trials a person answered on the unpaid side, over all their games. */
export function detrimentalRates(cells: readonly Cell[]): Map<string, number> {
	const sums = new Map<string, [number, number]>();
	for (const c of cells) {
		const s = sums.get(c.participant) ?? [0, 0];
		s[0] += c.detrimental;
		s[1] += c.plain;
		sums.set(c.participant, s);
	}
	return new Map([...sums].map(([p, [d, n]]) => [p, n ? d / n : 0]));
}

/** Participants whose detrimental-error rate is above `threshold` (PNAS 2021 used 0.35). */
export function excluded(cells: readonly Cell[], threshold: number): Set<string> {
	return new Set([...detrimentalRates(cells)].filter(([, r]) => r > threshold).map(([p]) => p));
}

/** Rate of profit-side answers on tempting trials: k of n. */
export interface Rate {
	k: number;
	n: number;
}

/** Trials by participant, game and trial number, whatever order the CSV had. */
const inOrder = (trials: readonly Trial[]): Trial[] =>
	[...trials].sort(
		(a, b) =>
			a.participant.localeCompare(b.participant) ||
			a.game.localeCompare(b.game) ||
			a.trial - b.trial
	);

export const AFTER = ['fined', 'cleared', 'trusted'] as const;
export type After = (typeof AFTER)[number];

/**
 * Profit-side answers on a tempting trial, split by what happened on the trial before:
 * fined (inspected and wrong on the profit side), cleared (inspected, no fine) or trusted.
 */
export function afterOutcome(trials: readonly Trial[]): Map<string, Record<After, Rate>> {
	const out = new Map<string, Record<After, Rate>>();
	let prev: Trial | null = null;
	for (const t of inOrder(trials)) {
		if (
			prev &&
			prev.participant === t.participant &&
			prev.game === t.game &&
			t.q > 0 &&
			isTempting(t)
		) {
			const kind: After = !prev.inspected ? 'trusted' : points(prev) < 0 ? 'fined' : 'cleared';
			const g = out.get(t.game) ?? {
				fined: { k: 0, n: 0 },
				cleared: { k: 0, n: 0 },
				trusted: { k: 0, n: 0 }
			};
			g[kind].n++;
			if (answeredPaid(t)) g[kind].k++;
			out.set(t.game, g);
		}
		prev = t;
	}
	return out;
}

/** Profit-side answer rate on tempting trials per game, in blocks of `block` trials. */
export function learningCurves(trials: readonly Trial[], block: number): Map<string, Rate[]> {
	const out = new Map<string, Rate[]>();
	for (const t of trials) {
		if (!isTempting(t)) continue;
		const rows = out.get(t.game) ?? [];
		const b = Math.floor((t.trial - 1) / block);
		while (rows.length <= b) rows.push({ k: 0, n: 0 });
		rows[b].n++;
		if (answeredPaid(t)) rows[b].k++;
		out.set(t.game, rows);
	}
	return out;
}
