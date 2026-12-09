import type { InfoTopic } from '#lib/ui/index.js';

/** Model Comparison's ⓘ texts, one per panel, field or chart that needs one. */
export const HELP = {
	noise: {
		title: 'Noise',
		text: [
			'How the points scatter around the curve.',
			'Gaussian adds the same spread everywhere; multiplicative scales it with the curve, as for counts that grow.'
		]
	},
	priorScale: {
		title: 'Prior width',
		text: [
			'Multiplies the width of every curve parameter’s prior.',
			'Probabilities of models depend on it; predictions barely do.'
		],
		more: true
	},
	metrics: {
		title: 'Metrics',
		text: [
			'Probability asks which model made the data, if one of them did.',
			'LOO asks which predicts a left-out point best. AICc and BIC approximate these; R² only describes the fit.'
		],
		more: true
	},
	sweep: {
		title: 'When can you tell',
		text: [
			'Each point refits every model to the data up to that x.',
			'Where the lines separate, the data start to tell the models apart.'
		]
	},
	params: {
		title: 'Parameters',
		text: [
			'Median and 90% credible interval of each parameter, in your units.',
			'Not pinned down: the prior, not the data, sets it.'
		]
	}
} satisfies Record<string, InfoTopic>;
