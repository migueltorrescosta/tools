/**
 * Tournaments: many bots-only games with the same roster, counting for each roster entry how
 * often a copy wins and where copies finish. No DOM or Svelte imports.
 */
import { Prng } from '#lib/prng.js';
import { makeBot, type BotSpec } from './bots';
import { playFast, START } from './engine';

export interface Entry {
	spec: BotSpec;
	copies: number;
}

export interface EntryTally {
	/** Copy-games: games × copies. */
	samples: number;
	wins: number;
	/** Sum and sum of squares of the finishing position (0 = first out, n − 1 = winner). */
	posSum: number;
	posSq: number;
	/** Copy-games that finished at each position. */
	finish: number[];
}

export interface TournamentResult {
	players: number;
	games: number;
	tallies: EntryTally[];
}

export interface EntrySummary {
	/** Share of copy-games won: the chance a given copy wins. */
	winRate: number;
	winSe: number;
	/** Mean finishing position scaled to [0, 1]: 0 is first out, 1 is the winner. */
	meanPosition: number;
	positionSe: number;
	/** Share of copies still in after each round (index 0 is the start, 1). */
	survival: number[];
}

/** Seats for a roster: each entry's index, once per copy. */
export function seats(entries: readonly Entry[]): number[] {
	return entries.flatMap((e, k) => Array<number>(e.copies).fill(k));
}

export function emptyTallies(entries: readonly Entry[], players: number): EntryTally[] {
	return entries.map(() => ({
		samples: 0,
		wins: 0,
		posSum: 0,
		posSq: 0,
		finish: Array<number>(players).fill(0)
	}));
}

/**
 * Plays `games` games, calling `onChunk` with the games done after every `chunk` of them.
 * Same entries, games and seed give the same result.
 */
export function runTournament(
	entries: readonly Entry[],
	games: number,
	seed: number,
	onChunk?: (done: number) => void,
	chunk = 1000
): TournamentResult {
	const owner = seats(entries);
	const bots = owner.map((k) => makeBot(entries[k].spec));
	const n = owner.length;
	const tallies = emptyTallies(entries, n);
	const rng = new Prng(seed);
	for (let g = 0; g < games; g++) {
		const order = playFast(bots, rng, START);
		for (let pos = 0; pos < n; pos++) {
			const t = tallies[owner[order[pos]]];
			t.samples++;
			t.posSum += pos;
			t.posSq += pos * pos;
			t.finish[pos]++;
			if (pos === n - 1) t.wins++;
		}
		if (onChunk && ((g + 1) % chunk === 0 || g + 1 === games)) onChunk(g + 1);
	}
	return { players: n, games, tallies };
}

export function summarise(t: EntryTally, players: number): EntrySummary {
	const s = Math.max(1, t.samples);
	const p = t.wins / s;
	const mean = t.posSum / s;
	const variance = Math.max(0, t.posSq / s - mean * mean);
	const scale = players - 1;
	// survival[r]: share of copies still in after r rounds, i.e. finishing at position r or later
	const survival: number[] = [];
	let left = t.samples;
	for (let r = 0; r < players; r++) {
		survival.push(left / s);
		left -= t.finish[r];
	}
	return {
		winRate: p,
		winSe: Math.sqrt((p * (1 - p)) / s),
		meanPosition: mean / scale,
		positionSe: Math.sqrt(variance / s) / scale,
		survival
	};
}
