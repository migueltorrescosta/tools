import type { InfoTopic } from '#lib/ui/info.js';

/** The ⓘ texts of the information pricing page. */
export const HELP = {
	inputs: {
		title: 'Inputs',
		text: [
			"What you're unsure about, each with a distribution.",
			'Pick Fixed for a number you already know.'
		]
	},
	intermediates: {
		title: 'Intermediates',
		text: [
			'Named formulas that reuse inputs, other intermediates or the decision.',
			'Use them to break up a long reward.'
		]
	},
	decisions: {
		title: 'Decisions',
		text: [
			'The options you choose between and the reward to maximise.',
			'In the label template, the decision symbol in braces stands for each value.'
		]
	},
	dataflow: {
		title: 'Dataflow',
		text: [
			'How the numbers feed each other, from the inputs down to the reward.',
			'A picked box lights up what it uses and what uses it.'
		]
	},
	evpi: {
		title: 'Perfect information',
		text: [
			'What knowing the future before you decide is worth.',
			"It's the best decision's average loss against the best pick in each scenario."
		],
		more: { href: '#how', label: 'More in How it works' }
	},
	inputsByValue: {
		title: 'Inputs by value',
		text: [
			'What learning each input before you decide saves you, best first.',
			'Each row shows its spread and how each decision fares across it.'
		]
	},
	intermediatesByValue: {
		title: 'Intermediates by value',
		text: [
			"Worked out from the inputs, so their value overlaps with the inputs' and doesn't add up with them."
		]
	},
	losses: {
		title: 'Loss distributions',
		text: [
			'How much each decision leaves on the table against the best pick, scenario by scenario.'
		]
	},
	policyTree: {
		title: 'Policy tree',
		text: [
			'A rule of thumb: a few splits on the inputs, each ending in the decision to pick.',
			"It's scored on scenarios it didn't learn from."
		],
		more: { href: '#how', label: 'More in How it works' }
	},
	minImpurityDecrease: {
		title: 'Min impurity decrease',
		text: ["The smallest share of the tree's loss a split must cut to be kept."]
	},
	valueOfInformation: {
		title: 'Value of information',
		text: [
			'What knowing each input first saves, as you learn it more finely.',
			'The scatter adds how much of your profit swings with each input.'
		]
	}
} satisfies Record<string, InfoTopic>;
