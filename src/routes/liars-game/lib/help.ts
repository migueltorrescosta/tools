import type { InfoTopic } from '#lib/ui/index.js';

/** Liar's Game's ⓘ texts. */
export const HELP = {
	rules: {
		title: 'Rules',
		text: [
			'Everyone starts with ¥100 and secretly gives part of it each round.',
			'The smallest giver is out, and their whole wealth joins the pot.',
			'The pot is split equally among the rest; the last player in wins.'
		]
	},
	bots: {
		title: 'Bots',
		text: [
			'Each bot gives a share of its wealth, by its rule.',
			'Copies play the same rule in separate seats.',
			'Changing a parameter makes a custom bot.'
		]
	},
	safe: {
		title: 'Safe gift',
		text: [
			'Nobody can give more than they have.',
			'Giving 1¢ more than the poorest other player’s wealth means you can’t be the smallest giver.'
		]
	},
	ranking: {
		title: 'Win rate and position',
		text: [
			'Win rate is the share of games a copy wins.',
			'Mean position runs from 0, out first, to 1, the winner.',
			'A bot can last long and never win.'
		],
		more: true
	}
} satisfies Record<string, InfoTopic>;
