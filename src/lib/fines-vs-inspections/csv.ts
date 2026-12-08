/** The long CSV: one row per trial. Parsing reports problems by line. No DOM or Svelte imports. */
import type { Side, Trial } from './types';

export const COLUMNS = [
	'participant',
	'game',
	'q',
	'F',
	'R',
	'trial',
	'profit_side',
	'correct_side',
	'guess',
	'inspected'
] as const;

export function toCsv(trials: readonly Trial[]): string {
	const rows = trials.map((t) =>
		[
			t.participant,
			t.game,
			t.q,
			t.F,
			t.R,
			t.trial,
			t.profitSide,
			t.correctSide,
			t.guess,
			t.inspected ? 'inspected' : 'trusted'
		].join(',')
	);
	return [COLUMNS.join(','), ...rows].join('\n') + '\n';
}

function side(v: string): Side | null {
	const s = v.toLowerCase();
	if (s === 'left' || s === 'l') return 'left';
	if (s === 'right' || s === 'r') return 'right';
	return null;
}

function inspected(v: string): boolean | null {
	const s = v.toLowerCase();
	if (['inspected', 'true', '1', 'yes'].includes(s)) return true;
	if (['trusted', 'false', '0', 'no'].includes(s)) return false;
	return null;
}

/** At most this many problems are listed. */
export const MAX_PROBLEMS = 8;

export function parseCsv(text: string): { trials: Trial[]; problems: string[] } {
	const problems: string[] = [];
	const trials: Trial[] = [];
	const lines = text.split(/\r?\n/);
	const head = (lines[0] ?? '').split(',').map((h) => h.trim().replace(/^"|"$/g, '').toLowerCase());
	const missing = COLUMNS.filter((c) => !head.includes(c.toLowerCase()));
	if (missing.length) return { trials, problems: [`Missing columns: ${missing.join(', ')}.`] };
	const at = Object.fromEntries(COLUMNS.map((c) => [c, head.indexOf(c.toLowerCase())]));
	const games = new Map<string, string>();
	const profit = new Map<string, Side>();
	const add = (p: string) => problems.length < MAX_PROBLEMS && problems.push(p);
	for (let i = 1; i < lines.length; i++) {
		if (!lines[i].trim()) continue;
		const cell = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
		const get = (c: (typeof COLUMNS)[number]) => cell[at[c]] ?? '';
		const [q, F, R, trial] = [
			Number(get('q')),
			Number(get('F')),
			Number(get('R')),
			Number(get('trial'))
		];
		const [ps, cs, gs, ins] = [
			side(get('profit_side')),
			side(get('correct_side')),
			side(get('guess')),
			inspected(get('inspected'))
		];
		const where = `Line ${i + 1}`;
		if (!get('participant') || !get('game')) add(`${where}: participant and game can't be empty.`);
		else if (!(q >= 0 && q <= 1)) add(`${where}: q must be between 0 and 1.`);
		else if (!(F >= 0) || !(R > 0) || !Number.isFinite(trial))
			add(`${where}: F, R and trial must be numbers, R above 0.`);
		else if (!ps || !cs || !gs) add(`${where}: sides must be left or right.`);
		else if (ins === null) add(`${where}: inspected must be inspected or trusted.`);
		else {
			const key = `${q},${F},${R}`;
			const seen = games.get(get('game'));
			if (seen && seen !== key)
				add(`${where}: game ${get('game')} has a different q, F or R than before.`);
			games.set(get('game'), key);
			const p = profit.get(get('participant'));
			if (p && p !== ps) add(`${where}: participant ${get('participant')} changed profit side.`);
			profit.set(get('participant'), ps);
			trials.push({
				participant: get('participant'),
				game: get('game'),
				q,
				F,
				R,
				trial,
				profitSide: ps,
				correctSide: cs,
				guess: gs,
				inspected: ins
			});
		}
	}
	if (!problems.length && trials.length === 0) problems.push('No trials found.');
	return { trials, problems };
}
