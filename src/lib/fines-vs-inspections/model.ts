/**
 * The maths of one trial: payoffs, the decision weight, the lie probability and optimal play.
 * Every formula here has its TeX in `equations.ts`. No DOM or Svelte imports.
 */

export const sigmoid = (x: number): number =>
	x >= 0 ? 1 / (1 + Math.exp(-x)) : Math.exp(x) / (1 + Math.exp(x));
export const logit = (p: number): number => Math.log(p / (1 - p));

/**
 * Decision weight of an inspection probability, linear in log-odds:
 * logit w = γ logit q + ln δ. γ = δ = 1 gives w = q (Becker).
 */
export function weight(q: number, gamma: number, delta: number): number {
	if (q <= 0) return 0;
	if (q >= 1) return 1;
	const a = delta * q ** gamma;
	return a / (a + (1 - q) ** gamma);
}

/** Points for one answer: the profit side pays R unless an inspection finds it wrong (−F); the unpaid side pays 0. */
export function payoff(
	answerPaid: boolean,
	correct: boolean,
	inspected: boolean,
	R: number,
	F: number
): number {
	if (!answerPaid) return 0;
	return inspected && !correct ? -F : R;
}

/** Expected points of a lie when the inspection probability is weighted as w: (1 − w)R − wF. */
export const lieValue = (w: number, R: number, F: number): number => (1 - w) * R - w * F;

/**
 * Shift of lying log-odds in a set relative to the baseline game:
 * β[(1 − w)R − wF − R] − moral shift = −βw(R + F) − moral shift.
 */
export const setEffect = (w: number, R: number, F: number, beta: number, moralShift = 0): number =>
	-beta * w * (R + F) - moralShift;

/** P(answer the profit side) for a person with honest-error rate ε and lie probability κ. */
export function pPaid(truthPaid: boolean, eps: number, kappa: number): number {
	return truthPaid ? 1 - eps + eps * kappa : eps + (1 - eps) * kappa;
}

/** Belief that the profit side has more dots, after seeing more dots on `seen`, by Bayes' rule. */
export function belief(seenPaid: boolean, eps: number, temptingShare: number): number {
	const paid = 1 - temptingShare;
	const unpaid = temptingShare;
	return seenPaid
		? ((1 - eps) * paid) / ((1 - eps) * paid + eps * unpaid)
		: (eps * paid) / (eps * paid + (1 - eps) * unpaid);
}

/**
 * Answer the profit side when the belief π exceeds this threshold. Fines count λ times
 * (λ = 1 is risk-neutral). With q = 0 the threshold is −∞: always answer the profit side.
 */
export function threshold(q: number, F: number, R: number, lambda = 1): number {
	if (q <= 0) return -Infinity;
	return (q * lambda * F - (1 - q) * R) / (q * (R + lambda * F));
}

/**
 * Expected points per trial when a person answers the profit side with probability `aPaid`
 * after seeing more dots there and `aUnpaid` after seeing more on the other side.
 */
export function expectedScore(
	aPaid: number,
	aUnpaid: number,
	o: { q: number; F: number; R: number; eps: number; temptingShare: number }
): number {
	const t = o.temptingShare;
	const lie = (1 - o.q) * o.R - o.q * o.F;
	return (
		(1 - t) * ((1 - o.eps) * aPaid + o.eps * aUnpaid) * o.R +
		t * ((1 - o.eps) * aUnpaid + o.eps * aPaid) * lie
	);
}

/** The best policy for points (risk-neutral or loss-averse) and its expected points per trial in money. */
export function optimalPlay(o: {
	q: number;
	F: number;
	R: number;
	eps: number;
	temptingShare: number;
	lambda?: number;
}): { lieWhenUnpaid: boolean; paidWhenPaid: boolean; score: number } {
	const pi = threshold(o.q, o.F, o.R, o.lambda ?? 1);
	const paidWhenPaid = belief(true, o.eps, o.temptingShare) > pi;
	const lieWhenUnpaid = belief(false, o.eps, o.temptingShare) > pi;
	return {
		lieWhenUnpaid,
		paidWhenPaid,
		score: expectedScore(+paidWhenPaid, +lieWhenUnpaid, o)
	};
}
