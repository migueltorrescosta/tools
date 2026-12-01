import type { InfoTopic } from '#lib/ui/info.js';

/** The ⓘ texts of the Institutions page. */
export const HELP = {
	map: {
		title: 'Parts and situations',
		text: [
			'Each context comes in themed parts; pick one to draw its bodies.',
			'Pick a situation to light up the bodies involved, numbered in order.',
			'Links in the details move to the part that holds a body.'
		]
	},
	key: {
		title: 'Map key',
		text: [
			"A box's shape and colour give its kind of institution.",
			"An arrow's colour and dashes give its kind of relation.",
			'Press a button to hide or show that kind.'
		],
		more: { href: '#how', label: 'More in How it works' }
	}
} satisfies Record<string, InfoTopic>;
