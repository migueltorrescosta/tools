import type { InfoTopic } from '#lib/ui/info.js';

/** The ⓘ texts of Government Finances; How it works (#how) holds the method. */
export const HELP = {
	flows: {
		title: 'Reading the flows',
		text: [
			'Revenue on the left pools into one budget, then pays for spending on the right.',
			'Taxes are not earmarked, so no tax is tied to one purpose.',
			'Tap a category to compare it below; tap a function to see its parts.'
		],
		points: ['Hatched: borrowing, a surplus, or interest on debt'],
		more: true
	},
	unit: {
		title: 'Units',
		text: [
			'Amounts divide by households, people or GDP, so countries of any size compare.',
			'PPS is a euro adjusted for price levels, so it buys the same everywhere.'
		],
		more: true
	},
	compare: {
		title: 'Comparing',
		text: [
			'The ranking compares one year across countries in that year’s euros.',
			'The line follows the years in today’s euros, so inflation does not count as growth.'
		],
		more: true
	}
} satisfies Record<string, InfoTopic>;
