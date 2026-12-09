/** Starts and stops the tournament worker from the page. */
import type { Entry, TournamentResult } from './tournament';
import type { FromTournamentWorker, ToTournamentWorker } from './tournament.worker';

export interface TournamentHandle {
	result: Promise<TournamentResult>;
	stop: () => void;
}

export function startTournament(
	message: ToTournamentWorker & { entries: Entry[] },
	onProgress: (done: number) => void
): TournamentHandle {
	const worker = new Worker(new URL('./tournament.worker.ts', import.meta.url), {
		type: 'module'
	});
	let reject: (e: Error) => void = () => {};
	const result = new Promise<TournamentResult>((res, rej) => {
		reject = rej;
		worker.onmessage = (e: MessageEvent<FromTournamentWorker>) => {
			const m = e.data;
			if (m.type === 'progress') onProgress(m.done);
			else {
				worker.terminate();
				if (m.type === 'done') res(m.result);
				else rej(new Error(m.message));
			}
		};
		worker.onerror = (e) => {
			worker.terminate();
			rej(new Error(e.message || 'The tournament stopped unexpectedly.'));
		};
	});
	worker.postMessage(message);
	return {
		result,
		stop: () => {
			worker.terminate();
			reject(new Error('stopped'));
		}
	};
}
