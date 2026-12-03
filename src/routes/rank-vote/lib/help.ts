import type { InfoTopic } from '#lib/ui/index.js';

/** The ⓘ texts of Rank Vote, one per panel at most. */
export const HELP = {
	ballot: {
		title: 'Ranked vote',
		text: [
			'Each voter ranks all the options instead of picking one.',
			'You share one link and count the short codes voters send back.'
		],
		more: true
	},
	votes: {
		title: 'Vote lines',
		text: [
			'Each line is a name and a code, a code alone, or a whole message a voter sent.',
			'A later line for the same name replaces the earlier vote.',
			'Votes are saved in this browser only.'
		]
	},
	methods: {
		title: 'Counting methods',
		text: [
			'For ranked votes, the option that beats every other head to head wins. When none does, instant runoff decides.',
			'Pick a method name to see its full count.'
		],
		more: true
	},
	file: {
		title: 'Vote file',
		text: [
			'Pick a file of votes from a form, a spreadsheet or another voting tool.',
			'You check how it was read before anything is counted.',
			'The file stays in this browser.'
		],
		more: true
	},
	check: {
		title: 'Checking the file',
		text: [
			'Compare the first ballots with the file. If one is read wrong, change the format or a column below.'
		]
	},
	formats: {
		title: 'File formats',
		text: ['Pick another format when the guess is wrong.'],
		points: [
			'Table: a row per voter, or a count column',
			'BLT: OpenSTV and OpaVote files',
			'PrefLib: .soc, .soi, .toc, .toi and .cat',
			'Preference lines: ABIF or "12: A > B > C"'
		]
	},
	headToHead: {
		title: 'Head to head',
		text: [
			'Each row pits one option against every other, one pair at a time.',
			'✓ beats, = ties, ✗ loses to. The percent is the share of voters on its side.'
		]
	},
	stv: {
		title: 'Several seats',
		text: [
			'Fill several seats with the single transferable vote (STV).',
			'Each rule moves surplus and losing votes its own way, with the Droop quota.'
		],
		more: true
	}
} satisfies Record<string, InfoTopic>;
