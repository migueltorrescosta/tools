import type { TestSpec } from './bayes';

/**
 * Real tests with published sensitivity and specificity. Numbers are exactly as their
 * sources give them; `prevalence` is null when the source has no screening rate to offer,
 * and the page then keeps the prevalence the reader set.
 */
export interface Preset {
	id: string;
	label: string;
	sensitivity: number;
	specificity: number;
	prevalence: number | null;
	/** Where the numbers come from and what they assume, one or two short sentences. */
	note: string;
	/** Index into the page's references. */
	source: string;
}

export const PRESETS: readonly Preset[] = [
	{
		id: 'mammo',
		label: 'Screening mammogram (US)',
		sensitivity: 0.869,
		specificity: 0.889,
		// Cancers found (5.1) plus cancers missed (0.8) per 1,000 screens.
		prevalence: 0.0059,
		note: 'Digital screening in US community practice, 2007–2013: 5.1 cancers found and 0.8 missed per 1,000 screens. Sensitivity 95 % CI 86.3–87.6 %, specificity 88.8–88.9 %.',
		source: 'Lehman et al. 2017'
	},
	{
		id: 'covid-sym',
		label: 'Rapid COVID test, with symptoms',
		sensitivity: 0.73,
		specificity: 0.991,
		prevalence: 0.05,
		note: 'Average over 49 brands. The 5 % prevalence is the review’s own example for people with symptoms. Sensitivity 95 % CI 69.3–76.4 %.',
		source: 'Dinnes et al. 2022'
	},
	{
		id: 'covid-asym',
		label: 'Rapid COVID test, no symptoms',
		sensitivity: 0.547,
		specificity: 0.997,
		prevalence: 0.005,
		note: 'Average over brands. The 0.5 % prevalence is the review’s own example for people without symptoms. Sensitivity 95 % CI 47.7–61.6 %.',
		source: 'Dinnes et al. 2022'
	},
	{
		id: 'psa',
		label: 'PSA blood test, 4.1 ng/mL cut-off',
		sensitivity: 0.205,
		specificity: 0.938,
		prevalence: null,
		note: 'Men 55 and over with a PSA of 3.0 or lower at the start, any prostate cancer. The source gives no screening prevalence: set the one for your group.',
		source: 'Thompson et al. 2005'
	},
	{
		id: 'hiv',
		label: 'Rapid HIV test (Determine Ag/Ab Combo)',
		sensitivity: 0.885,
		specificity: 0.991,
		prevalence: null,
		note: 'Pooled over 17 studies; 95 % credible intervals 80.1–93.4 % and 97.3–99.8 %. Set the prevalence for the people tested: reactive rapid tests are always confirmed.',
		source: 'Smallwood et al. 2016'
	},
	{
		id: 'casscells',
		label: 'Classic puzzle: 1 in 1,000, 5 % false alarms',
		sensitivity: 1,
		specificity: 0.95,
		prevalence: 0.001,
		note: 'The 1978 question to Harvard doctors; the question gave no sensitivity, so it is taken as 100 %. The most common answer was 95 %.',
		source: 'Casscells et al. 1978'
	},
	{
		id: 'gigerenzer',
		label: 'Classic puzzle: mammography, 1 %',
		sensitivity: 0.8,
		specificity: 0.904,
		prevalence: 0.01,
		note: 'The textbook mammography problem used to test Bayesian reasoning: 1 % prevalence, 80 % sensitivity, 9.6 % false alarms.',
		source: 'Gigerenzer & Hoffrage 1995'
	}
];

/** The numbers a preset sets, with the prevalence kept when the preset leaves it open. */
export function applyPreset(preset: Preset, current: TestSpec): TestSpec {
	return {
		prevalence: preset.prevalence ?? current.prevalence,
		sensitivity: preset.sensitivity,
		specificity: preset.specificity
	};
}

/** The preset whose numbers match `t`, if any (prevalence only for presets that set it). */
export function matchPreset(t: TestSpec): Preset | null {
	const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
	return (
		PRESETS.find(
			(p) =>
				near(p.sensitivity, t.sensitivity) &&
				near(p.specificity, t.specificity) &&
				(p.prevalence === null || near(p.prevalence, t.prevalence))
		) ?? null
	);
}
