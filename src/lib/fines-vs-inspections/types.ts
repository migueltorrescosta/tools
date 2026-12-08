/** Shared shapes of the Fines vs Inspections tool. No DOM or Svelte imports. */

export type Side = 'left' | 'right';

/** The label of the no-inspection game every participant plays first. */
export const BASELINE = 'baseline';

/** One enforcement condition: an inspection probability, a fine, and the behaviour that may differ per set. */
export interface ParamSet {
	/** Unique label, also the `game` column of the CSV. */
	label: string;
	/** Inspection probability q in [0, 1]. */
	q: number;
	/** Fine F ≥ 0 in points, charged when an inspection finds a wrong answer on the profit side. */
	F: number;
	/** Log-odds slope γ of the decision weight w(q). */
	gamma: number;
	/** Log-odds elevation δ of the decision weight w(q). */
	delta: number;
	/** Extra moral cost in this set, in log-odds of lying (positive lowers lying). */
	moralShift: number;
}

/** How a simulated participant decides to lie. */
export type Behaviour = 'weighted' | 'learner';

/** Everything shared by all sets: the game's constants and the population of participants. */
export interface Population {
	participants: number;
	/** Trials per game; every participant plays a baseline game and one enforcement game. */
	trials: number;
	/** Share of trials with more dots on the unpaid side. */
	temptingShare: number;
	/** Points for answering the profit side. */
	R: number;
	/** Mean and spread of a person's baseline lying log-odds α. */
	muAlpha: number;
	sigmaAlpha: number;
	/** Mean and spread of a person's honest-error log-odds. */
	muEps: number;
	sigmaEps: number;
	/** Sensitivity β of lying log-odds to the (weighted) value of a lie, per point. */
	beta: number;
	/** Learning rate η of the learner. */
	eta: number;
	behaviour: Behaviour;
	seed: number;
}

/** One row of the long CSV: one trial of one participant. */
export interface Trial {
	participant: string;
	game: string;
	q: number;
	F: number;
	R: number;
	trial: number;
	profitSide: Side;
	correctSide: Side;
	guess: Side;
	inspected: boolean;
}

/** The latent values a simulation drew for one participant. */
export interface TruePerson {
	participant: string;
	set: string;
	alpha: number;
	eps: number;
	/** Mean lie probability in the baseline game and in the enforcement game. */
	kappaBaseline: number;
	kappaSet: number;
}

export interface SimulationResult {
	trials: Trial[];
	people: TruePerson[];
}
