import type { Reference } from '#lib/ui/index.js';

/** The work behind the Multi-Armed Bandit: a short reference, its link, and what it changed here. */
export const REFERENCES: readonly Reference[] = [
	{
		cite: 'Thompson, W. R. (1933).',
		title: 'On the likelihood that one unknown probability exceeds another.',
		venue: 'Biometrika 25.',
		href: 'https://doi.org/10.2307/2332286',
		impact: 'Thompson sampling: pull each arm with its chance of being best.'
	},
	{
		cite: 'Lai, T. L. & Robbins, H. (1985).',
		title: 'Asymptotically efficient adaptive allocation rules.',
		venue: 'Advances in Applied Mathematics 6.',
		href: 'https://doi.org/10.1016/0196-8858(85)90002-8',
		impact: 'The ln t lower bound drawn as the dashed line.'
	},
	{
		cite: 'Auer, P., Cesa-Bianchi, N. & Fischer, P. (2002).',
		title: 'Finite-time analysis of the multiarmed bandit problem.',
		venue: 'Machine Learning 47.',
		href: 'https://doi.org/10.1023/A:1013689704352',
		impact: 'UCB1 and ε-greedy as raced here.'
	},
	{
		cite: 'Kaufmann, E., Korda, N. & Munos, R. (2012).',
		title: 'Thompson sampling: an asymptotically optimal finite-time analysis.',
		venue: 'arXiv:1205.4217.',
		href: 'https://arxiv.org/abs/1205.4217',
		impact: 'Why Thompson sampling meets the Lai–Robbins line for Bernoulli arms.'
	},
	{
		cite: 'Lattimore, T. & Szepesvári, C. (2020).',
		title: 'Bandit Algorithms.',
		venue: 'Cambridge University Press.',
		href: 'https://doi.org/10.1017/9781108571401',
		impact: 'Pseudo-regret and the regret bounds used throughout.'
	}
];
