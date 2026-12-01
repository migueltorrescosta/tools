import type { InfoTopic } from '#lib/ui/index.js';

/** The Wordle Solver's one ⓘ, beside the instruction line (owner, 2026-12-01). */
export const HELP = {
	play: {
		title: 'Playing the suggestions',
		text: [
			'Play every suggestion exactly as shown, starting with RAISE.',
			'The tree is for Normal mode, so Hard Mode may reject some words.'
		]
	}
} satisfies Record<string, InfoTopic>;
