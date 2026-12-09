/** Share links and saved state for Liar's Game. No DOM imports. */
import { familyById, preset, specProblems, type BotSpec } from './bots';
import type { Entry } from './tournament';

export const STORAGE_PREFIX = 'liars-game:';
export const STATE_KEY = `${STORAGE_PREFIX}state`;

export type Mode = 'play' | 'tournament';

export const LIMITS = {
	/** Players in a game, you included in play. */
	minPlayers: 3,
	maxPlayers: 40,
	maxCopies: 40,
	minGames: 100,
	maxGames: 100_000
} as const;

export interface ShareState {
	mode: Mode;
	seed: number;
	games: number;
	roster: Entry[];
}

const entry = (id: string, copies = 1): Entry => ({ spec: preset(id), copies });

/** Five bots of different kinds, to play against. */
export const MIXED_FIELD: readonly Entry[] = [
	entry('more'),
	entry('half'),
	entry('everything'),
	entry('exp'),
	entry('random')
];

/** The eleven bots the notebook's tournament played, with the two broken ones fixed. */
export const NOTEBOOK_FIELD: readonly Entry[] = [
	'exp',
	'half',
	'everything',
	'ninety',
	'two-over-n',
	'random',
	'eefr',
	'more',
	'less',
	'custom',
	'hrna'
].map((id) => entry(id));

/** Everyone gives half: the conformity equilibrium. */
export const CONFORMISTS: readonly Entry[] = [entry('half', 5)];

/** All-in bots and one "slightly more": survival is not winning. */
export const ALL_IN_VS_MORE: readonly Entry[] = [entry('everything', 4), entry('more', 1)];

export const DEFAULT_STATE: ShareState = {
	mode: 'play',
	seed: 1,
	games: 10_000,
	roster: MIXED_FIELD.map((e) => structuredClone(e))
};

const FIELD = '_';
const ENTRY = '*';

export function encodeRoster(roster: readonly Entry[]): string {
	return roster
		.map((e) => [e.spec.family, e.copies, ...e.spec.params].map(String).join(FIELD))
		.join(ENTRY);
}

/** The valid entries of an encoded roster; null when none is valid. */
export function decodeRoster(text: string): Entry[] | null {
	const out: Entry[] = [];
	for (const part of text.split(ENTRY)) {
		const [family, copiesText, ...rest] = part.split(FIELD);
		const copies = Number(copiesText);
		const spec: BotSpec = { family, params: rest.map(Number) };
		if (!familyById.has(family) || specProblems(spec).length) continue;
		if (!Number.isInteger(copies) || copies < 1 || copies > LIMITS.maxCopies) continue;
		out.push({ spec, copies });
	}
	return out.length ? out : null;
}

export function encodeShareParams(s: ShareState): URLSearchParams {
	const p = new URLSearchParams();
	p.set('m', s.mode === 'tournament' ? 't' : 'p');
	p.set('s', String(s.seed));
	p.set('b', encodeRoster(s.roster));
	if (s.mode === 'tournament') p.set('g', String(s.games));
	return p;
}

export function hasShareParams(p: URLSearchParams): boolean {
	return p.has('b') || p.has('s');
}

/** The valid parts of a link; the page keeps its own values for the rest. */
export function decodeShareParams(p: URLSearchParams): Partial<ShareState> {
	const out: Partial<ShareState> = {};
	const m = p.get('m');
	if (m === 't') out.mode = 'tournament';
	else if (m === 'p') out.mode = 'play';
	const seed = Number(p.get('s'));
	if (p.has('s') && Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32) out.seed = seed;
	const games = Number(p.get('g'));
	if (p.has('g') && Number.isInteger(games) && games >= LIMITS.minGames && games <= LIMITS.maxGames)
		out.games = games;
	const roster = p.has('b') ? decodeRoster(p.get('b') ?? '') : null;
	if (roster) out.roster = roster;
	return out;
}

/** Problems with the roster for a mode, one line each; empty when it can play. */
export function rosterProblems(roster: readonly Entry[], mode: Mode): string[] {
	const out: string[] = [];
	const bots = roster.reduce((n, e) => n + (Number.isInteger(e.copies) ? e.copies : 0), 0);
	const players = bots + (mode === 'play' ? 1 : 0);
	if (
		roster.some((e) => !Number.isInteger(e.copies) || e.copies < 1 || e.copies > LIMITS.maxCopies)
	)
		out.push(`Use 1 to ${LIMITS.maxCopies} copies of each bot.`);
	else if (players < LIMITS.minPlayers || players > LIMITS.maxPlayers)
		out.push(
			`Use ${LIMITS.minPlayers} to ${LIMITS.maxPlayers} players${mode === 'play' ? ', you included' : ''}; there are ${players}.`
		);
	return out;
}
