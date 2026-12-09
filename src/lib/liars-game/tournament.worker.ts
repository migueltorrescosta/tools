/// <reference lib="webworker" />
/** Runs a tournament off the main thread, reporting progress. Needs no eval. */
import { runTournament, type Entry, type TournamentResult } from './tournament';

export type ToTournamentWorker = { entries: Entry[]; games: number; seed: number };
export type FromTournamentWorker =
	| { type: 'progress'; done: number }
	| { type: 'done'; result: TournamentResult }
	| { type: 'error'; message: string };

const post = (m: FromTournamentWorker) =>
	(self as unknown as DedicatedWorkerGlobalScope).postMessage(m);

self.onmessage = (e: MessageEvent<ToTournamentWorker>) => {
	try {
		const { entries, games, seed } = e.data;
		const result = runTournament(entries, games, seed, (done) => post({ type: 'progress', done }));
		post({ type: 'done', result });
	} catch (err) {
		post({ type: 'error', message: err instanceof Error ? err.message : String(err) });
	}
};
