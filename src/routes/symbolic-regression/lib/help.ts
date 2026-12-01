import type { InfoTopic } from '#lib/ui/info.js';

/** The ⓘ texts of Symbolic Regression; the method is in How it works and docs/symbolic-regression.md. */
export const HELP = {
	validation: {
		title: 'Validation share',
		text: [
			'The rows held back, picked at random by the seed, to score each equation.',
			'The search never fits constants to them.'
		]
	},
	inputs: {
		title: 'Inputs',
		text: ['Choose how each column enters the search.'],
		points: [
			'Exclude leaves it out.',
			'Include uses its values as numbers.',
			'Categorical lets an equation test which group a row is in.'
		]
	},
	complexity: {
		title: 'Complexity',
		text: [
			'The size of the equation: each constant, input and operator counts one.',
			'Simpler equations are easier to read and often generalise better.'
		]
	},
	valR2: {
		title: 'Validation R²',
		text: [
			"How much of the target's spread the equation explains on the held-back rows.",
			'1 is a perfect fit; 0 is no better than guessing the mean.'
		]
	},
	score: {
		title: 'Score',
		text: [
			'How fast the error falls for each term added over the next simpler equation.',
			'High means the extra terms pay off.'
		]
	},
	equations: {
		title: 'Equations by complexity',
		text: [
			'The best fit to the training rows at each size, simplest first.',
			'The one marked best balances accuracy against size.'
		],
		more: { href: '#how', label: 'More in How it works' }
	},
	pareto: {
		title: 'Complexity against R²',
		text: [
			'Each point is one equation, coloured from red for a poor fit to green for a good one.',
			'Hover a point to preview it; click it to select it.'
		]
	}
} satisfies Record<string, InfoTopic>;
