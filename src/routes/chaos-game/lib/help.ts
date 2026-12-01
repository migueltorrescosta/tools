import type { InfoTopic } from '#lib/ui/index.js';

/** The Chaos Game's ⓘ texts, one per panel, field or section that needs one. */
export const HELP = {
	game: {
		title: 'Chaos game',
		text: [
			'Start anywhere and jump part of the way towards a random point.',
			'Repeat millions of times, mark each landing, and a fractal appears.'
		],
		more: { href: '#how', label: 'More in How it works' }
	},
	ratio: {
		title: 'Jump ratio',
		text: [
			'How far each jump goes towards the picked point: ½ is halfway.',
			"Copies touch picks the ratio where a regular polygon's copies just meet."
		]
	},
	rule: {
		title: 'Next point',
		text: ['Which points the next jump may head for.'],
		points: [
			'Never twice: not the same point again.',
			'No neighbour: not the point before or after the last one.'
		]
	},
	shapes: {
		title: 'Shapes',
		text: [
			'Click a shape to load it.',
			'With Challenge mode on, a click starts a try: rebuild the faint shape behind your game.',
			'The match ignores position and size.'
		]
	},
	perPoint: {
		title: 'Per-point options',
		text: [
			'Weight sets how often a point is picked.',
			'Ratio and turn change the jumps towards that point.',
			'A matrix replaces both with any affine map.'
		]
	},
	colour: {
		title: 'Colour and contrast',
		text: [
			'Density shades each pixel by how often you land there.',
			'By point colours it by the points whose jumps landed there.',
			'Contrast brings out faint regions.'
		]
	}
} satisfies Record<string, InfoTopic>;
