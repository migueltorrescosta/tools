import type { InfoTopic } from '#lib/ui/info.js';

/** The ⓘ texts of What Restaurants Serve; How it works (#how) holds the method. */
export const HELP = {
	shares: {
		title: 'Reading the shares',
		text: [
			'A share counts the places in OpenStreetMap that say what they serve.',
			'One place can serve several cuisines, so shares add up to more than 100%.'
		],
		points: ['Regional, local: mapped without naming the cuisine'],
		more: true
	},
	distinctive: {
		title: 'What stands out',
		text: [
			'These cuisines are more common here than in the average country.',
			'The mark on each bar is that average.'
		],
		more: true
	}
} satisfies Record<string, InfoTopic>;
