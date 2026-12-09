import type { InfoTopic } from '#lib/ui/index.js';

/** The Multi-Armed Bandit's ⓘ texts, one per panel or chart that needs one. */
export const HELP = {
	play: {
		title: 'The game',
		text: [
			'Each arm pays 1 with its own hidden chance, or 0.',
			'Pull to learn which arm pays best, and use it while you learn.',
			'The seed fixes the arms and every pull, so a shared link replays the same game.'
		]
	},
	regret: {
		title: 'Regret',
		text: [
			'Each pull costs the best arm’s chance minus the chance of the arm you pulled.',
			'Regret adds these up: luck doesn’t count, only choices.'
		],
		more: true
	},
	race: {
		title: 'Regret over time',
		text: [
			'The line is the mean over runs; the band holds the middle 80% of runs.',
			'The dashed line is the Lai–Robbins bound, which no sensible algorithm beats in the long run.'
		],
		more: true
	},
	posterior: {
		title: 'What each algorithm sees',
		text: [
			'Each curve is an arm’s Beta posterior, scaled to its peak; the tick is its true chance.',
			'The dot is what the algorithm ranks that arm by.'
		],
		points: [
			'Thompson sampling: a random draw from the curve.',
			'UCB1: the upper confidence bound.',
			'ε-greedy: the mean so far.'
		]
	}
} satisfies Record<string, InfoTopic>;
