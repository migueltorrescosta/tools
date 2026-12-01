import type { InfoTopic } from '#lib/ui/index.js';

/** The ⓘ texts of /implicit-association, held to INFO_LIMITS by src/lib/ui/help.spec.ts. */
export const HELP = {
	test: {
		title: 'Brief IAT',
		text: [
			'You sort words or faces while two categories share a key.',
			'Pairs you sort faster may hint at associations you would not say out loud.'
		],
		more: { href: '#how', label: 'More in How it works' }
	},
	result: {
		title: 'D-score',
		text: [
			'D compares your speed with each group on the same key as the first attribute.',
			'Positive means the first group goes with it more easily; zero means no difference.'
		],
		more: { href: '#how', label: 'More in How it works' }
	},
	chart: {
		title: 'Reading the chart',
		text: [
			'Each row is one comparison, averaged over your counted runs.',
			'A name leans toward the end it goes with, and a longer row means a stronger link.',
			'Hover a row for its numbers.'
		]
	},
	builder: {
		title: 'Groups and attributes',
		text: [
			'Groups are what you compare, like Tea and Coffee.',
			'Attributes are what they might go with, like Morning and Night.',
			'The first attribute shares a key with each group in turn.'
		]
	}
} satisfies Record<string, InfoTopic>;
