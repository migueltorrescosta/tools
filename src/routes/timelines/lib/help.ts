import type { InfoTopic } from '#lib/ui/info.js';

/** The ⓘ beside a topic's description, keyed by timeline id; most topics need none. */
export const HELP = {
	'public-holidays': {
		title: 'Public holidays',
		text: [
			'You see the nationwide holidays of each EU country; regional ones are left out.',
			'“(de facto)” marks a customary day off, not a statutory holiday.'
		],
		more: true
	},
	'llm-breakthroughs': {
		title: 'LLM rows',
		text: ['Each row says what the work introduced.', 'The ✦ line says what it made possible.']
	}
} satisfies Record<string, InfoTopic>;
