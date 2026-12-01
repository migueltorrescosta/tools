/** The split tool's ⓘ texts (docs/design.md, "Help"); the method is in How it works. */
import type { InfoTopic } from '#lib/ui/index.js';

export const HELP = {
	price: {
		title: 'Rough price',
		text: [
			'Your best guess is enough.',
			"It sets the first proposal, and everyone's picks correct it."
		]
	},
	start: {
		title: 'Claiming items',
		text: [
			'Claims give the first proposal a head start; rounds can still change who gets what.',
			'Each bar compares what you claimed with a fair share.',
			'A shared item counts for everyone who claimed it.'
		]
	},
	round: {
		title: 'Rounds',
		text: [
			'Each group comes with an amount to pay or receive.',
			"You're done when everyone picks a different group: then nobody would rather swap."
		],
		points: ['Over-demanded: two or more people picked it', 'Unclaimed: nobody picked it'],
		more: { href: '#how', label: 'More in How it works' }
	}
} satisfies Record<string, InfoTopic>;
