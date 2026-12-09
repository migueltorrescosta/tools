import type { InfoTopic } from '#lib/ui/index.js';

/** Phase Planes' ⓘ texts, one per panel or field that needs one. */
export const HELP = {
	system: {
		title: 'System',
		text: [
			'Type the right-hand sides of ẋ and ẏ in x and y.',
			'Any other name becomes a parameter with a slider.'
		],
		points: [
			'Operators: + − * / ^ and parentheses.',
			'Functions: sin, cos, tan, exp, ln, sqrt, abs and more.',
			'Constants: pi and e.'
		]
	},
	portrait: {
		title: 'Phase portrait',
		text: [
			'Arrows show the direction of motion; darker arrows move faster.',
			'Nullclines are where ẋ or ẏ is zero; equilibria sit where they cross.'
		],
		more: true
	},
	equilibria: {
		title: 'Equilibria',
		text: [
			'Each equilibrium gets its type from the Jacobian’s eigenvalues.',
			'When an eigenvalue has zero real part, the nonlinear terms decide, so no type is given.'
		],
		more: true
	},
	traceDet: {
		title: 'Trace–determinant plane',
		text: [
			'Each dot is a Jacobian at its trace τ and determinant Δ.',
			'The parabola Δ = τ²/4 separates nodes from spirals.'
		]
	},
	accuracy: {
		title: 'Accuracy',
		text: [
			'Trajectories use the Dormand–Prince 5(4) method with this relative tolerance.',
			'Each direction stops at the time limit, or earlier on escape or at an equilibrium.'
		]
	}
} satisfies Record<string, InfoTopic>;
