import type { InfoTopic } from '#lib/ui/index.js';

/** The ⓘ texts of Rank Vote, one per panel at most. */
export const HELP = {
	ballot: {
		title: 'Ranked vote',
		text: [
			'Each voter ranks all the choices instead of picking one.',
			'You share one link and count the short codes voters send back.'
		],
		more: { href: '#how', label: 'More in How it works' }
	},
	link: {
		title: 'Vote link',
		text: [
			'The ballot lives in the link, so there is no account or server.',
			'Each voter ranks the choices and sends you back a short vote code.'
		]
	},
	votes: {
		title: 'Vote lines',
		text: [
			'Each line is a name and a code, a code alone, or a whole message a voter sent.',
			'A later line for the same name replaces the earlier vote.',
			'Votes are saved in this browser only.'
		]
	},
	methods: {
		title: 'Counting methods',
		text: [
			'The winner beats every other choice head to head; when none does, instant runoff decides.'
		],
		points: [
			'First Past The Post: most first choices',
			'Instant Runoff: last place drops out, round by round',
			'Borda Count: high places on every ballot',
			'Copeland: best head-to-head record'
		],
		more: { href: '#how', label: 'More in How it works' }
	}
} satisfies Record<string, InfoTopic>;
