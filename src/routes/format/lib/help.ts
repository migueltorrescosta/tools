import type { InfoTopic } from '#lib/ui/info.js';

/** The Format Checker's ⓘ texts. */
export const HELP = {
	content: {
		title: 'What gets checked',
		text: [
			'Each format is checked against its own rules, and you see the first problem only.',
			'Markdown accepts any text, so it gets lint checks for links and tags instead.'
		],
		more: true
	}
} satisfies Record<string, InfoTopic>;
