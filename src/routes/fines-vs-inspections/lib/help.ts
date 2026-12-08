import type { InfoTopic } from '#lib/ui/info.js';

/** The ⓘ texts of the Fines vs Inspections page. */
export const HELP = {
	sets: {
		title: 'Parameter sets',
		text: [
			'Each participant plays one set after the baseline game.',
			'γ above 1 makes rare inspections feel rarer than they are.',
			'A positive moral shift makes lying feel costlier in that set.'
		],
		more: true
	},
	behaviour: {
		title: 'Behaviour',
		text: [
			'Weighted EV lies at a fixed rate set by the weighted value of a lie.',
			'Learner updates its value of lying after each lie and its outcome.'
		],
		more: true
	},
	query: {
		title: 'Cheat count',
		text: [
			'κ is the chance a person picks the profit side when they see more dots on the other side.',
			'The count is taken in every posterior draw.'
		]
	},
	lambda: {
		title: 'Loss aversion',
		text: ['1 weighs a fine like a reward. About 2.25 is typical: losses hurt twice as much.']
	}
} satisfies Record<string, InfoTopic>;
