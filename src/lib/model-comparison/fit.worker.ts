/// <reference lib="webworker" />
/** Fits every model to the first m points and posts the comparison. */
import { compareAt, type Comparison, type FitSettings } from './compare';
import type { Dataset } from './data';
import type { Scales } from './models';

export type ToFitWorker = { data: Dataset; scales: Scales; settings: FitSettings; m: number };
export type FromFitWorker =
	{ type: 'done'; m: number; result: Comparison } | { type: 'error'; m: number; message: string };

self.onmessage = (e: MessageEvent<ToFitWorker>) => {
	const { data, scales, settings, m } = e.data;
	try {
		const result = compareAt(data, m, scales, settings);
		(self as unknown as DedicatedWorkerGlobalScope).postMessage({ type: 'done', m, result });
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		(self as unknown as DedicatedWorkerGlobalScope).postMessage({ type: 'error', m, message });
	}
};
