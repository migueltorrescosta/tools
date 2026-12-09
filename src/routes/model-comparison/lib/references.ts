import type { Reference } from '#lib/ui/index.js';

/** The work behind Model Comparison: a short reference, its link, and what it changed here. */
export const REFERENCES: readonly Reference[] = [
	{
		cite: 'Kass, R. E. & Raftery, A. E. (1995).',
		title: 'Bayes factors.',
		venue: 'Journal of the American Statistical Association 90(430).',
		href: 'https://doi.org/10.1080/01621459.1995.10476572',
		impact: 'Evidence, Bayes factors, and their sensitivity to priors.'
	},
	{
		cite: 'Vehtari, A., Gelman, A. & Gabry, J. (2017).',
		title: 'Practical Bayesian model evaluation using leave-one-out cross-validation and WAIC.',
		venue: 'Statistics and Computing 27(5).',
		href: 'https://doi.org/10.1007/s11222-016-9696-4',
		impact: 'PSIS-LOO, ΔELPD and its standard error.'
	},
	{
		cite: 'Vehtari, A., Simpson, D., Gelman, A., Yao, Y. & Gabry, J. (2024).',
		title: 'Pareto smoothed importance sampling.',
		venue: 'Journal of Machine Learning Research 25(72).',
		href: 'https://jmlr.org/papers/v25/19-556.html',
		impact: 'Smoothed weights and the k̂ check that triggers the sampler.'
	},
	{
		cite: 'Zhang, J. & Stephens, M. A. (2009).',
		title: 'A new and efficient estimation method for the generalized Pareto distribution.',
		venue: 'Technometrics 51(3).',
		href: 'https://doi.org/10.1198/tech.2009.08017',
		impact: 'The tail fit behind k̂.'
	},
	{
		cite: 'Yao, Y., Vehtari, A., Simpson, D. & Gelman, A. (2018).',
		title: 'Using stacking to average Bayesian predictive distributions.',
		venue: 'Bayesian Analysis 13(3).',
		href: 'https://doi.org/10.1214/17-BA1091',
		impact: 'Stacking weights.'
	},
	{
		cite: 'Gronau, Q. F. et al. (2017).',
		title: 'A tutorial on bridge sampling.',
		venue: 'Journal of Mathematical Psychology 81.',
		href: 'https://doi.org/10.1016/j.jmp.2017.09.005',
		impact: 'Evidence from sampler draws when importance sampling fails.'
	},
	{
		cite: 'Haario, H., Saksman, E. & Tamminen, J. (2001).',
		title: 'An adaptive Metropolis algorithm.',
		venue: 'Bernoulli 7(2).',
		href: 'https://doi.org/10.2307/3318737',
		impact: 'The fallback sampler.'
	},
	{
		cite: 'Hurvich, C. M. & Tsai, C.-L. (1989).',
		title: 'Regression and time series model selection in small samples.',
		venue: 'Biometrika 76(2).',
		href: 'https://doi.org/10.1093/biomet/76.2.297',
		impact: 'AICc.'
	},
	{
		cite: 'Schwarz, G. (1978).',
		title: 'Estimating the dimension of a model.',
		venue: 'Annals of Statistics 6(2).',
		href: 'https://doi.org/10.1214/aos/1176344136',
		impact: 'BIC.'
	},
	{
		cite: 'Castro, M., Ares, S., Cuesta, J. A. & Manrubia, S. (2020).',
		title: 'The turning point and end of an expanding epidemic cannot be precisely forecast.',
		venue: 'PNAS 117(42).',
		href: 'https://doi.org/10.1073/pnas.2007868117',
		impact: 'Why growth curves can’t be told apart before their turn.'
	},
	{
		cite: 'Pearl, R. & Reed, L. J. (1920).',
		title:
			'On the rate of growth of the population of the United States since 1790 and its mathematical representation.',
		venue: 'PNAS 6(6).',
		href: 'https://doi.org/10.1073/pnas.6.6.275',
		impact: 'The logistic fit to the census example.'
	},
	{
		cite: 'Pearl, R. (1927).',
		title: 'The growth of populations.',
		venue: 'Quarterly Review of Biology 2(4).',
		href: 'https://doi.org/10.1086/394288',
		impact: 'Reproduces Carlson’s yeast counts, the yeast example.'
	}
];
