import type { InfoTopic } from '#lib/ui/info.js';

/** The ⓘ texts of Near Everything; How it works (#how) holds the method. */
export const HELP = {
	kinds: {
		title: 'What to be near',
		text: [
			'Type a kind of place, or any OpenStreetMap tag, such as shop=bakery.',
			'Press a picked kind to set its longest walk or remove it.'
		],
		more: true
	},
	walk: {
		title: 'Longest walk',
		text: [
			'The walk along streets, from a spot to the nearest one.',
			'Hills are ignored. 500 m takes most people six or seven minutes.'
		],
		more: true
	},
	shading: {
		title: 'Reading the map',
		text: [
			'Inside the dashed line, the colour is full where all you picked is within its longest walk.',
			'It is striped where one thing is missing.',
			'Point at a spot to see which.'
		]
	}
} satisfies Record<string, InfoTopic>;
