import type { InfoTopic } from '#lib/ui/info.js';

/** Every ⓘ on /ancilla-mzi; the method and the formulas stay in How it works and docs/ancilla-mzi.md. */
export const HELP = {
	answer: {
		title: 'The answer',
		text: [
			"R is the ancilla scheme's quantum Fisher information over the best MZI's.",
			'Above 1, the ancilla helps.',
			'Significant means the gain clears the numerical uncertainty δR.'
		],
		more: { href: '#how', label: 'More in How it works' }
	},
	noise: {
		title: 'Noise',
		text: [
			"The MZI's particles get the same noise as the ancilla scheme's.",
			"When the ancilla's noise differs, the MZI's particles split the same way."
		]
	},
	accounting: {
		title: 'Accounting overrides',
		text: [
			'Each override breaks one fairness rule on purpose.',
			'Leave them at their defaults for a fair test.'
		]
	},
	budget: {
		title: 'Precision and speed',
		text: [
			'More steps, rounds and iterations give a more trustworthy optimum, but run slower.',
			'Seed fixes the random starts, so a rerun repeats them.'
		]
	},
	cutoff: {
		title: 'Pseudomode cutoff',
		text: [
			'This setup runs the Lorentzian bath as explicit pseudomodes.',
			'A higher cutoff is more exact, but slower.'
		]
	},
	convergence: {
		title: 'Convergence plot',
		text: [
			"Each line is one optimiser seed's best QFI so far.",
			'The thick line is the best seed.',
			'Flat lines mark the MZI optimum and the bounds.'
		]
	},
	controls: {
		title: 'Best controls',
		text: [
			'Each bar is one control of the best scheme, against its bound.',
			'A control at its bound (⚑) might do better with a looser one.'
		]
	}
} satisfies Record<string, InfoTopic>;
