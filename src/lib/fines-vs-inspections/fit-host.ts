/** Starts and stops the fit worker from the page. */
import type { FromFitWorker, ToFitWorker } from './fit.worker';
import type { Draws } from './mcmc';

export interface FitHandle {
	result: Promise<{ descriptive: Draws; structural: Draws }>;
	stop: () => void;
}

export function startFit(
	message: ToFitWorker,
	onProgress: (step: string, fraction: number) => void
): FitHandle {
	const worker = new Worker(new URL('./fit.worker.ts', import.meta.url), { type: 'module' });
	let reject: (e: Error) => void = () => {};
	const result = new Promise<{ descriptive: Draws; structural: Draws }>((res, rej) => {
		reject = rej;
		worker.onmessage = (e: MessageEvent<FromFitWorker>) => {
			const m = e.data;
			if (m.type === 'progress') onProgress(m.step, m.fraction);
			else {
				worker.terminate();
				if (m.type === 'done') res({ descriptive: m.descriptive, structural: m.structural });
				else rej(new Error(m.message));
			}
		};
		worker.onerror = (e) => {
			worker.terminate();
			rej(new Error(e.message || 'The fit stopped unexpectedly.'));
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
