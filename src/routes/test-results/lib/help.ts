import type { InfoTopic } from '#lib/ui/index.js';

/** Test Results' ⓘ texts, one per field or chart that needs one. */
export const HELP = {
	prevalence: {
		title: 'Prevalence',
		text: [
			'How many people like you have the condition before testing.',
			'It depends on who is tested: a screening of everyone is lower than a clinic visit with symptoms.'
		],
		more: true
	},
	specificity: {
		title: 'Specificity',
		text: [
			'The share of healthy people the test rightly clears.',
			'For rare conditions this number matters most: each missing nine adds false alarms.'
		]
	},
	heatmap: {
		title: 'Reading the map',
		text: [
			'Each square is the chance that a positive is right, at the current sensitivity.',
			'A stronger colour is more trustworthy. The dot is your test.'
		]
	}
} satisfies Record<string, InfoTopic>;
