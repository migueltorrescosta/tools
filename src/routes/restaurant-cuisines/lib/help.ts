import type { InfoTopic } from '#lib/ui/info.js';

/** The ⓘ texts of What Restaurants Serve; How it works (#how) holds the method. */
export const HELP = {
	scope: {
		title: 'Chains',
		text: [
			'A chain is a place whose brand is linked to Wikidata in OpenStreetMap.',
			'Independent only leaves chains out; small chains without that link still count as independent.'
		]
	},
	shares: {
		title: 'Reading the shares',
		text: [
			'A share counts the places in OpenStreetMap that say what they serve.',
			'One place can serve several cuisines, so shares add up to more than 100%.',
			'Pick a cuisine to see it on the map.'
		],
		more: true
	},
	distinctive: {
		title: 'What stands out',
		text: [
			'Each dot is a cuisine; above the dashed line it is more common here than in the average country.',
			'Pick a dot to see that cuisine on the map.'
		],
		more: true
	}
} satisfies Record<string, InfoTopic>;
