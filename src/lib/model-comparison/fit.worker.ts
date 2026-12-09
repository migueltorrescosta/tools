/// <reference lib="webworker" />
/** Fits every model to the first m points and posts the comparison. */
import { compareAt, type Comparison, type FitSettings } from './compare';
import type { Dataset } from './data';

export type ToFitWorker = { data: Dataset; settings: FitSettings; m: number };
export type FromFitWorker =
	{ type: 'done'; m: number; result: Comparison } | { type: 'error'; m: number; message: string };

self.onmessage = (e: MessageEvent<ToFitWorker>) => {
	const { data, settings, m } = e.data;
	try {
		const result = compareAt(data, m, settings);
		(self as unknown as DedicatedWorkerGlobalScope).postMessage({ type: 'done', m, result });
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		(self as unknown as DedicatedWorkerGlobalScope).postMessage({ type: 'error', m, message });
	}
};
