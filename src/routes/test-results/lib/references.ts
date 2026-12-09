import type { Reference } from '#lib/ui/index.js';

/** The sources behind Test Results: the presets' numbers first, then the ideas. */
export const REFERENCES: readonly Reference[] = [
	{
		cite: 'Lehman, C. D. et al. (2017).',
		title:
			'National performance benchmarks for modern screening digital mammography: update from the Breast Cancer Surveillance Consortium.',
		venue: 'Radiology, 283(1), 49–58.',
		href: 'https://doi.org/10.1148/radiol.2016161174',
		impact: 'Mammogram preset: sensitivity, specificity, cancers found and missed, PPV 4.4 %.'
	},
	{
		cite: 'Dinnes, J. et al. (2022).',
		title: 'Rapid, point-of-care antigen tests for diagnosis of SARS-CoV-2 infection.',
		venue: 'Cochrane Database of Systematic Reviews, CD013705.pub3.',
		href: 'https://doi.org/10.1002/14651858.CD013705.pub3',
		impact: 'Rapid COVID presets, with and without symptoms, and their example prevalences.'
	},
	{
		cite: 'Thompson, I. M. et al. (2005).',
		title:
			'Operating characteristics of prostate-specific antigen in men with an initial PSA level of 3.0 ng/mL or lower.',
		venue: 'JAMA, 294(1), 66–70.',
		href: 'https://doi.org/10.1001/jama.294.1.66',
		impact: 'PSA preset: 20.5 % sensitivity and 93.8 % specificity at 4.1 ng/mL.'
	},
	{
		cite: 'Smallwood, M. et al. (2016).',
		title:
			'Evaluation of a rapid point of care test for detecting acute and established HIV infection, and examining the role of study quality on diagnostic accuracy: a Bayesian meta-analysis.',
		venue: 'PLOS ONE, 11(2), e0149592.',
		href: 'https://doi.org/10.1371/journal.pone.0149592',
		impact: 'Rapid HIV preset: pooled sensitivity and specificity of Determine Combo.'
	},
	{
		cite: 'Casscells, W., Schoenberger, A. & Graboys, T. B. (1978).',
		title: 'Interpretation by physicians of clinical laboratory results.',
		venue: 'New England Journal of Medicine, 299(18), 999–1001.',
		href: 'https://doi.org/10.1056/NEJM197811022991808',
		impact: 'The 1-in-1,000 puzzle to which 95 % was the most common answer.'
	},
	{
		cite: 'Gigerenzer, G. & Hoffrage, U. (1995).',
		title: 'How to improve Bayesian reasoning without instruction: frequency formats.',
		venue: 'Psychological Review, 102(4), 684–704.',
		href: 'https://doi.org/10.1037/0033-295X.102.4.684',
		impact: 'Counts of people beat percentages, so the page leads with them.'
	},
	{
		cite: 'Galesic, M., Garcia-Retamero, R. & Gigerenzer, G. (2009).',
		title: 'Using icon arrays to communicate medical risks: overcoming low numeracy.',
		venue: 'Health Psychology, 28(2), 210–216.',
		href: 'https://doi.org/10.1037/a0014474',
		impact: 'Why the picture shows one square per person, grouped by outcome.'
	},
	{
		cite: 'Deeks, J. J. & Altman, D. G. (2004).',
		title: 'Diagnostic tests 4: likelihood ratios.',
		venue: 'BMJ, 329(7458), 168–169.',
		href: 'https://doi.org/10.1136/bmj.329.7458.168',
		impact: 'Likelihood ratios and post-test odds in the clinicians’ fold.'
	}
];
