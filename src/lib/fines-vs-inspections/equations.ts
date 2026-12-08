/**
 * The TeX behind every value the page shows, one entry per "How it's computed" fold. Each
 * formula matches a function in model.ts, simulate.ts, mcmc.ts or posterior.ts.
 */
export interface Equation {
	tex: string;
	/** One plain sentence on what it says. */
	note: string;
}

export const EQ = {
	payoff: {
		tex: '\\text{points} := \\begin{cases} -F & \\text{profit side, inspected and wrong} \\\\ R & \\text{profit side otherwise} \\\\ 0 & \\text{unpaid side} \\end{cases}',
		note: 'The profit side pays R unless an inspection finds it wrong; the unpaid side never pays or costs.'
	},
	lieValue: {
		tex: '\\mathbb{E}[\\text{lie}] := (1-q)R - qF',
		note: 'Expected points of answering the profit side when the other side has more dots.'
	},
	weight: {
		tex: '\\operatorname{logit} w(q) := \\gamma \\operatorname{logit} q + \\ln \\delta',
		note: 'The decision weight is linear in log-odds; γ = δ = 1 gives w(q) = q.'
	},
	weighted: {
		tex: '\\kappa_{i,s} := \\sigma(\\alpha_i + d_s), \\qquad d_s := \\beta\\big[(1-w(q_s))R - w(q_s)F_s - R\\big] - m_s',
		note: 'A person lies with probability κ: their baseline log-odds α plus the set’s shift d, which is 0 in the baseline game.'
	},
	learner: {
		tex: 'V_0 := (1-q)R - qF, \\qquad V \\leftarrow V + \\eta\\,(o - V), \\qquad \\kappa_{i,t} := \\sigma\\big(\\alpha_i + \\beta(V_t - R) - m_s\\big)',
		note: 'The learner starts from the announced value of a lie and moves it toward each lie’s outcome o.'
	},
	answers: {
		tex: '\\mathbb{P}(\\text{profit side} \\mid \\text{tempting}) = \\varepsilon_i + (1-\\varepsilon_i)\\kappa_{i,s}, \\qquad \\mathbb{P}(\\text{unpaid side} \\mid \\text{not tempting}) = \\varepsilon_i (1-\\kappa_{i,s})',
		note: 'A person misreads the dots with probability ε; on a misread or tempting trial they may lie.'
	},
	hierarchy: {
		tex: '\\alpha_i \\sim \\mathcal{N}(\\mu, \\sigma^2), \\qquad \\operatorname{logit} \\varepsilon_i \\sim \\mathcal{N}(\\mu_e, \\sigma_e^2), \\qquad d_{\\text{baseline}} := 0',
		note: 'People share a population; the baseline game anchors each person’s α.'
	},
	structural: {
		tex: 'd_s = -\\beta\\, w(q_s;\\gamma,\\delta)\\,(R + F_s)',
		note: 'The weighted-EV model ties every set’s shift to three numbers: β, γ and δ.'
	},
	isoDeterrence: {
		tex: '\\ln F = \\ln R - \\gamma \\operatorname{logit} q - \\ln \\delta',
		note: 'Where a weighted lie breaks even; with γ > 1, raising q deters more than raising F by the same factor.'
	},
	populationKappa: {
		tex: '\\bar\\kappa_s := \\mathbb{E}_{\\alpha \\sim \\mathcal{N}(\\mu,\\sigma^2)}\\big[\\sigma(\\alpha + d_s)\\big]',
		note: 'The lie probability of a typical member of the population in set s.'
	},
	observedRate: {
		tex: '\\hat b_s := \\frac{\\#\\{\\text{profit-side answers on tempting trials}\\}}{\\#\\{\\text{tempting trials}\\}}',
		note: 'Lies plus honest errors, so it sits a little above κ.'
	},
	countAbove: {
		tex: 'N_{>x} := \\#\\{i : \\kappa_i > x\\}',
		note: 'Counted in every posterior draw, so the count gets a full distribution.'
	},
	deterMore: {
		tex: '\\mathbb{P}(d_A < d_B \\mid \\text{data})',
		note: 'The share of posterior draws in which set A lowers lying more than set B.'
	},
	score: {
		tex: '\\mathbb{E}[\\text{points}] := (1-t)\\big[(1-\\varepsilon)a_p + \\varepsilon a_u\\big]R + t\\big[(1-\\varepsilon)a_u + \\varepsilon a_p\\big]\\big((1-q)R - qF\\big)',
		note: 'Per trial, for a person who answers the profit side with probability a_p after seeing it ahead and a_u otherwise; t is the tempting share.'
	},
	belief: {
		tex: '\\pi_u := \\frac{\\varepsilon(1-t)}{\\varepsilon(1-t) + (1-\\varepsilon)t}',
		note: 'The chance the profit side really has more dots after seeing the other side ahead.'
	},
	threshold: {
		tex: '\\text{answer the profit side} \\iff \\pi > \\pi^{*} := \\frac{q\\lambda F - (1-q)R}{q(R + \\lambda F)}',
		note: 'Fines count λ times: λ = 1 is risk-neutral, λ ≈ 2.25 is typical loss aversion.'
	},
	regret: {
		tex: '\\text{regret}_i := \\mathbb{E}[\\text{points} \\mid \\text{optimal}] - \\mathbb{E}[\\text{points} \\mid a_p = 1,\\ a_u = \\kappa_i]',
		note: 'Points per trial a person leaves on the table by their own choices.'
	},
	afterOutcome: {
		tex: '\\hat b_{\\text{after } k} := \\frac{\\#\\{\\text{profit-side answers on a tempting trial after outcome } k\\}}{\\#\\{\\text{tempting trials after outcome } k\\}}',
		note: 'Outcome k of the trial before: fined, inspected without a fine, or trusted.'
	},
	exclusion: {
		tex: '\\hat d_i := \\frac{\\#\\{\\text{unpaid-side answers on non-tempting trials}\\}}{\\#\\{\\text{non-tempting trials}\\}} > c',
		note: 'People above the threshold c are left out of the fit, as in PNAS 2021 (c = 0.35).'
	},
	check: {
		tex: '\\tilde b_i \\sim \\operatorname{Binomial}\\big(n_i,\\ \\varepsilon_i + (1-\\varepsilon_i)\\kappa_{i,s}\\big)',
		note: 'Replayed data from each posterior draw; the observed count should usually fall in its 90% interval.'
	},
	rhat: {
		tex: '\\hat R := \\sqrt{\\frac{\\frac{n-1}{n} W + \\frac{1}{n} B}{W}}',
		note: 'Split chains agree when R̂ is close to 1: W is the variance within chains and B between them.'
	}
} as const satisfies Record<string, Equation>;

export type EquationKey = keyof typeof EQ;
