import type { Reference } from '#lib/ui/index.js';

/** The work behind the information pricing tool: a short reference, its link, and what it changed here. */
export const REFERENCES: readonly Reference[] = [
	{
		cite: 'Raiffa, H. & Schlaifer, R. (1961).',
		title: 'Applied statistical decision theory.',
		venue: 'Division of Research, Harvard Business School.',
		href: 'https://archive.org/details/appliedstatistic0000raif',
		impact: 'Names opportunity loss and the value of perfect information.'
	},
	{
		cite: 'Howard, R. A. (1966).',
		title: 'Information value theory.',
		venue: 'IEEE Transactions on Systems Science and Cybernetics 2(1).',
		href: 'https://doi.org/10.1109/TSSC.1966.300074',
		impact: 'Information is worth what it saves on the decision, at most.'
	},
	{
		cite: 'Hubbard, D. W. (2010).',
		title: 'How to measure anything: Finding the value of "intangibles" in business (2nd ed.).',
		venue: 'Wiley.',
		href: 'https://doi.org/10.1002/9781118983836',
		impact: 'The pitch: price a measurement by the loss it removes.'
	},
	{
		cite: 'Strong, M. & Oakley, J. E. (2013).',
		title:
			'An efficient method for computing single-parameter partial expected value of perfect information.',
		venue: 'Medical Decision Making 33(6).',
		href: 'https://doi.org/10.1177/0272989X12465123',
		impact: 'Group scenarios by one input: one simulation prices it.'
	},
	{
		cite: 'Sadatsafavi, M., Bansback, N., Zafari, Z., Najafzadeh, M. & Marra, C. (2013).',
		title:
			'Need for speed: An efficient algorithm for calculation of single-parameter expected value of partial perfect information.',
		venue: 'Value in Health 16(2).',
		href: 'https://doi.org/10.1016/j.jval.2012.10.018',
		impact: 'Another take on grouping the samples you already have.'
	},
	{
		cite: 'Breiman, L., Friedman, J. H., Olshen, R. A. & Stone, C. J. (1984).',
		title: 'Classification and regression trees.',
		venue: 'Wadsworth (reissued by Routledge, 2017).',
		href: 'https://doi.org/10.1201/9781315139470',
		impact: 'The policy tree tries every cut on every input.'
	},
	{
		cite: 'Athey, S. & Wager, S. (2021).',
		title: 'Policy learning with observational data.',
		venue: 'Econometrica 89(1).',
		href: 'https://doi.org/10.3982/ECTA15732',
		impact: 'Learn a decision rule by its average regret.'
	},
	{
		cite: 'Zhou, Z., Athey, S. & Wager, S. (2023).',
		title: 'Offline multi-action policy learning: Generalization and optimization.',
		venue: 'Operations Research 71(1).',
		href: 'https://doi.org/10.1287/opre.2022.2271',
		impact: 'Shallow trees choosing among many decisions, checked on unseen scenarios.'
	},
	{
		cite: 'Felli, J. C. & Hazen, G. B. (1998).',
		title: 'Sensitivity analysis and the expected value of perfect information.',
		venue: 'Medical Decision Making 18(1).',
		href: 'https://doi.org/10.1177/0272989X9801800117',
		impact: 'An input can swing the outcome without changing the decision.'
	},
	{
		cite: 'Oakley, J. E. (2009).',
		title: 'Decision-theoretic sensitivity analysis for complex computer models.',
		venue: 'Technometrics 51(2).',
		href: 'https://doi.org/10.1198/TECH.2009.0014',
		impact: "Ask which inputs matter for the decision: the scatter's across axis."
	},
	{
		cite: 'Saltelli, A., Ratto, M., Andres, T., Campolongo, F., Cariboni, J., Gatelli, D., Saisana, M. & Tarantola, S. (2008).',
		title: 'Global sensitivity analysis: The primer.',
		venue: 'Wiley.',
		href: 'https://doi.org/10.1002/9780470725184',
		impact: "An input's effect is the spread of the output's average given it."
	},
	{
		cite: 'Plischke, E., Borgonovo, E. & Smith, C. L. (2013).',
		title: 'Global sensitivity measures from given data.',
		venue: 'European Journal of Operational Research 226(3).',
		href: 'https://doi.org/10.1016/j.ejor.2012.11.047',
		impact: 'Read that spread off the simulated scenarios by grouping them.'
	},
	{
		cite: 'Kelley, T. L. (1935).',
		title: 'An unbiased correlation ratio measure.',
		venue: 'Proceedings of the National Academy of Sciences 21(9).',
		href: 'https://doi.org/10.1073/pnas.21.9.554',
		impact: 'The correction that scores an irrelevant input about zero.'
	},
	{
		cite: 'Hörmann, W. (1993).',
		title: 'The generation of binomial random variates.',
		venue: 'Journal of Statistical Computation and Simulation 46(1–2).',
		href: 'https://doi.org/10.1080/00949659308811496',
		impact: 'Exact, fast binomial draws, even for many trials.'
	},
	{
		cite: 'Hörmann, W. (1993).',
		title: 'The transformed rejection method for generating Poisson random variables.',
		venue: 'Insurance: Mathematics and Economics 12(1).',
		href: 'https://doi.org/10.1016/0167-6687(93)90997-4',
		impact: 'Exact, fast Poisson draws, even for large means.'
	}
];
