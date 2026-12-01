import type { InfoTopic } from '#lib/ui/index.js';

/** The Volt page's ⓘ texts (docs/design.md, "Help in three layers"). */
export const HELP = {
	country: {
		title: 'Country',
		text: [
			'The number after each option counts the named people on show.',
			'Council groups of unknown size aren’t counted.',
			'European Parliament gathers the MEPs of every country.'
		]
	},
	mandates: {
		title: 'Mandates',
		text: [
			'Each bar is one mandate, from its start date to its end date.',
			'Click a bar to open its source.'
		],
		more: { href: '#how', label: 'More in How it works' }
	}
} satisfies Record<string, InfoTopic>;
