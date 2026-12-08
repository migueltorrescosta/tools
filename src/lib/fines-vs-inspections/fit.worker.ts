/// <reference lib="webworker" />
/** Runs the descriptive fit, then the structural fit, reporting progress. */
import { fit, type Draws, type FitInput, type FitOptions } from './mcmc';

export type ToFitWorker = { input: FitInput; options: Omit<FitOptions, 'mode'> };
export type FromFitWorker =
	| { type: 'progress'; step: string; fraction: number }
	| { type: 'done'; descriptive: Draws; structural: Draws }
	| { type: 'error'; message: string };

const post = (m: FromFitWorker, transfer: Transferable[] = []) =>
	(self as unknown as DedicatedWorkerGlobalScope).postMessage(m, transfer);

const buffers = (d: Draws): ArrayBuffer[] =>
	[
		d.alpha,
		d.errorLogit,
		d.effect,
		d.mu,
		d.sigma,
		d.muError,
		d.sigmaError,
		d.beta,
		d.gamma,
		d.delta
	].map((a) => a.buffer as ArrayBuffer);

self.onmessage = (e: MessageEvent<ToFitWorker>) => {
	try {
		const { input, options } = e.data;
		const descriptive = fit(input, { ...options, mode: 'descriptive' }, (f) =>
			post({ type: 'progress', step: 'Fitting rates per set', fraction: f / 2 })
		);
		const structural = fit(input, { ...options, mode: 'structural' }, (f) =>
			post({ type: 'progress', step: 'Fitting the weighted-EV model', fraction: 0.5 + f / 2 })
		);
		post({ type: 'done', descriptive, structural }, [
			...buffers(descriptive),
			...buffers(structural)
		]);
	} catch (err) {
		post({ type: 'error', message: err instanceof Error ? err.message : String(err) });
	}
};
