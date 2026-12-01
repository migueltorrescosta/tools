import type { InfoTopic } from '#lib/ui/info.js';

export const HELP = {
	graph: {
		title: 'Reading the graph',
		text: [
			'Each box is an equation, and each label on an arrow is the fact that takes one to the next.',
			'"corrected" marks a step that differs from the paper, and "added" one the paper skips.',
			'A fact with a grey outline is corrected.'
		],
		more: { href: '#how', label: 'More in How it works' }
	}
} satisfies Record<string, InfoTopic>;
