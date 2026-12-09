/**
 * Liar's Game rules, in integer cents. Each round every survivor gives part of their wealth to
 * the pot; the smallest giver is out (seeded random among exact ties), their whole wealth joins
 * the pot in place of their gift, and the pot is split equally among the survivors. Cents that
 * don't split evenly go one each to survivors picked at random, so money is conserved exactly.
 * No DOM or Svelte imports.
 */
import type { Prng } from '#lib/prng.js';

/** Starting wealth of every player: ¥100, in cents. */
export const START = 10_000;

/** What a bot sees on its turn: a snapshot, never the live game. */
export interface BotView {
	/** Rounds played so far (0 in the first round). */
	round: number;
	/** Players still in. */
	n: number;
	/** Players at the start. */
	n0: number;
	/** The bot's own seat. */
	me: number;
	/** Wealth in cents by seat; 0 for players who are out. */
	wealth: readonly number[];
	alive: readonly boolean[];
	/** Uniform in [0, 1), from the game's seeded generator. */
	random: () => number;
}

/** A bot: the share of its wealth to give this round, from 0 to 1. */
export type Strategy = (view: BotView) => number;

export interface RoundRecord {
	wealthBefore: number[];
	/** Cents given by seat; null for players already out. */
	gifts: (number | null)[];
	eliminated: number;
	/** Seats that tied for the smallest gift (more than one means a random draw). */
	tied: number[];
	/** Every survivor's gift plus the eliminated player's whole wealth. */
	pot: number;
	/** Each survivor's share, before any leftover cent. */
	share: number;
	wealthAfter: number[];
}

export interface GameState {
	n0: number;
	wealth: number[];
	alive: boolean[];
	rounds: RoundRecord[];
	/** Seats in the order they went out. */
	out: number[];
}

export function newGame(n: number, start = START): GameState {
	return {
		n0: n,
		wealth: Array<number>(n).fill(start),
		alive: Array<boolean>(n).fill(true),
		rounds: [],
		out: []
	};
}

/** A bot's answer as whole cents: non-numbers and NaN give 0, shares outside [0, 1] are clamped. */
export function toCents(share: unknown, wealth: number): number {
	if (typeof share !== 'number' || !Number.isFinite(share)) return 0;
	return Math.round(Math.min(1, Math.max(0, share)) * wealth);
}

/**
 * Plays one round in place: `gifts` holds cents by seat (entries for players who are out are
 * ignored; each gift is clamped to the giver's wealth). Uses the generator only for a tie and
 * for leftover cents. Returns what happened.
 */
export function resolveRound(
	wealth: number[],
	alive: boolean[],
	gifts: readonly number[],
	rng: Prng
): { eliminated: number; tied: number[]; pot: number; share: number; given: number[] } {
	const seats: number[] = [];
	for (let i = 0; i < wealth.length; i++) if (alive[i]) seats.push(i);
	const given = seats.map((i) => {
		const g = gifts[i];
		return Number.isFinite(g) ? Math.min(wealth[i], Math.max(0, Math.round(g))) : 0;
	});
	let low = Infinity;
	for (const g of given) if (g < low) low = g;
	const tied = seats.filter((_, k) => given[k] === low);
	const eliminated = tied.length === 1 ? tied[0] : tied[rng.int(tied.length)];
	let pot = 0;
	for (let k = 0; k < seats.length; k++)
		pot += seats[k] === eliminated ? wealth[eliminated] : given[k];
	const m = seats.length - 1;
	const share = Math.floor(pot / m);
	const survivors: number[] = [];
	for (let k = 0; k < seats.length; k++) {
		const i = seats[k];
		if (i === eliminated) continue;
		wealth[i] = wealth[i] - given[k] + share;
		survivors.push(i);
	}
	// The leftover cents (fewer than the survivors) go one each to survivors drawn at random.
	let left = pot - share * m;
	for (let k = 0; left > 0; k++, left--) {
		const j = k + rng.int(m - k);
		[survivors[k], survivors[j]] = [survivors[j], survivors[k]];
		wealth[survivors[k]] += 1;
	}
	wealth[eliminated] = 0;
	alive[eliminated] = false;
	const byseat = Array<number>(wealth.length).fill(0);
	seats.forEach((i, k) => (byseat[i] = given[k]));
	return { eliminated, tied, pot, share, given: byseat };
}

export function aliveCount(state: Pick<GameState, 'alive'>): number {
	return state.alive.reduce((n, a) => n + (a ? 1 : 0), 0);
}

export function isOver(state: GameState): boolean {
	return aliveCount(state) <= 1;
}

/** The last player in, once the game is over. */
export function winner(state: GameState): number | null {
	return isOver(state) ? state.alive.indexOf(true) : null;
}

/** A frozen snapshot for seat `me`. */
export function viewFor(state: GameState, me: number, random: () => number): BotView {
	return Object.freeze({
		round: state.rounds.length,
		n: aliveCount(state),
		n0: state.n0,
		me,
		wealth: Object.freeze([...state.wealth]),
		alive: Object.freeze([...state.alive]),
		random
	});
}

/** Asks every bot still in for its gift, in seat order; a bot that throws gives 0. */
export function botGifts(
	state: GameState,
	bots: readonly (Strategy | null)[],
	rng: Prng
): number[] {
	const random = () => rng.next();
	return state.wealth.map((w, i) => {
		const bot = bots[i];
		if (!state.alive[i] || !bot) return 0;
		try {
			return toCents(bot(viewFor(state, i, random)), w);
		} catch {
			return 0;
		}
	});
}

/** The game after one more round with these gifts (cents by seat). */
export function playRound(state: GameState, gifts: readonly number[], rng: Prng): GameState {
	if (isOver(state)) return state;
	const wealth = [...state.wealth];
	const alive = [...state.alive];
	const r = resolveRound(wealth, alive, gifts, rng);
	const record: RoundRecord = {
		wealthBefore: [...state.wealth],
		gifts: r.given.map((g, i) => (state.alive[i] ? g : null)),
		eliminated: r.eliminated,
		tied: r.tied,
		pot: r.pot,
		share: r.share,
		wealthAfter: [...wealth]
	};
	return {
		n0: state.n0,
		wealth,
		alive,
		rounds: [...state.rounds, record],
		out: [...state.out, r.eliminated]
	};
}

/**
 * A whole bots-only game, fast: returns the seats in the order they went out, the winner last.
 * Bots see the live arrays through a frozen-type view (the built-in bots only read them).
 */
export function playFast(bots: readonly Strategy[], rng: Prng, start = START): number[] {
	const n = bots.length;
	const wealth = Array<number>(n).fill(start);
	const alive = Array<boolean>(n).fill(true);
	const gifts = Array<number>(n).fill(0);
	const order: number[] = [];
	const random = () => rng.next();
	const view = { round: 0, n, n0: n, me: 0, wealth, alive, random };
	for (let round = 0; round < n - 1; round++) {
		view.round = round;
		view.n = n - round;
		for (let i = 0; i < n; i++) {
			if (!alive[i]) continue;
			view.me = i;
			let share: unknown;
			try {
				share = bots[i](view);
			} catch {
				share = 0;
			}
			gifts[i] = toCents(share, wealth[i]);
		}
		order.push(resolveRound(wealth, alive, gifts, rng).eliminated);
	}
	order.push(alive.indexOf(true));
	return order;
}
