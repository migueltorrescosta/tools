import type { InfoTopic } from '#lib/ui/info.js';

/** The ⓘ texts of Company Trends; How it works (#how) holds the method. */
export const HELP = {
	chart: {
		title: 'Reading the chart',
		text: [
			'Each trail follows one company; its big dot is the chosen quarter.',
			'Estimated points come from press reports on private companies.'
		],
		points: [
			'Small dot: a quarter between annual figures',
			'Dashed line: missing years',
			'Triangle: a margin off the scale'
		],
		more: { href: '#how', label: 'More in How it works' }
	},
	currency: {
		title: 'Display currency',
		text: [
			'Figures convert at the ECB average rate of each fiscal year.',
			'So a company shown in its own currency matches its filings.'
		],
		more: { href: '#how', label: 'More in How it works' }
	}
} satisfies Record<string, InfoTopic>;
