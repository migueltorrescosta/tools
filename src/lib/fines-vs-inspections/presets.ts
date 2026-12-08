/** The built-in parameter sets and population. No DOM or Svelte imports. */
import type { ParamSet, Population } from './types';

/** The ladder's inspection probabilities (owner's choice, w-v7vk). */
export const LADDER_Q = [0.06, 0.1, 0.33, 0.66, 0.9, 0.94] as const;

/** The value of a lie every ladder set keeps, in points (as in PNAS 2021). */
export const LADDER_EV = 0.1;

/** The fine that makes a lie worth `ev` points at inspection probability q: ((1 − q)R − ev)/q. */
export const fineForValue = (q: number, R: number, ev = LADDER_EV): number =>
	((1 - q) * R - ev) / q;

/** Default behaviour of a set: γ = 1.5 underweights rare inspections, as PNAS 2021 suggests. */
export const DEFAULT_SET_BEHAVIOUR = { gamma: 1.5, delta: 1, moralShift: 0 } as const;

export const DEFAULT_POPULATION: Population = {
	participants: 120,
	trials: 120,
	temptingShare: 2 / 3,
	R: 10,
	// PNAS 2021: about a third of tempting trials violated without enforcement.
	muAlpha: -0.6,
	sigmaAlpha: 1.2,
	// About 5% honest errors.
	muEps: -2.9,
	sigmaEps: 0.5,
	beta: 0.1,
	eta: 0.2,
	behaviour: 'weighted',
	seed: 2026
};

/** Equal-value ladder: six sets whose fine keeps a lie worth 0.1 points, F rounded to 0.01. */
export function ladder(R: number): ParamSet[] {
	return LADDER_Q.map((q) => ({
		label: `q ${Math.round(q * 100)}%`,
		q,
		F: Math.round(fineForValue(q, R) * 100) / 100,
		...DEFAULT_SET_BEHAVIOUR
	}));
}
