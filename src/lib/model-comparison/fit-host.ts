/**
 * Runs the fits on a small pool of workers: the fit to all the data first,
 * then the cut-offs of the sweep, each result reported as it arrives.
 */
import { defaultWorkerCount } from '#lib/worker-pool.js';
import type { Comparison, FitSettings } from './compare';
import type { Dataset } from './data';
import type { FromFitWorker, ToFitWorker } from './fit.worker';
import type { Scales } from './models';

export interface FitHandle {
	/** Resolves when every cut-off is done (or rejects with the first error). */
	done: Promise<void>;
	stop: () => void;
}

export function startFits(
	data: Dataset,
	scales: Scales,
	settings: FitSettings,
	/** Points per fit, the first one shown first. */
	counts: readonly number[],
	onResult: (m: number, result: Comparison) => void
): FitHandle {
	const queue = [...counts];
	const workers: Worker[] = [];
	let left = queue.length;
	let finished = false;
	let resolve: () => void = () => {};
	let reject: (e: Error) => void = () => {};
	const done = new Promise<void>((res, rej) => {
		resolve = res;
		reject = rej;
	});
	const end = (e?: Error) => {
		if (finished) return;
		finished = true;
		for (const w of workers) w.terminate();
		if (e) reject(e);
		else resolve();
	};
	function next(w: Worker) {
		const m = queue.shift();
		if (m === undefined) return;
		const msg: ToFitWorker = { data, scales, settings, m };
		w.postMessage(msg);
	}
	const size = Math.max(1, Math.min(defaultWorkerCount(), counts.length));
	for (let i = 0; i < size; i++) {
		const w = new Worker(new URL('./fit.worker.ts', import.meta.url), { type: 'module' });
		w.onmessage = (e: MessageEvent<FromFitWorker>) => {
			const r = e.data;
			if (r.type === 'error') return end(new Error(r.message));
			onResult(r.m, r.result);
			left--;
			if (left === 0) end();
			else next(w);
		};
		w.onerror = (e) => end(new Error(e.message || 'The fit stopped unexpectedly.'));
		workers.push(w);
		next(w);
	}
	return { done, stop: () => end(new Error('stopped')) };
}
