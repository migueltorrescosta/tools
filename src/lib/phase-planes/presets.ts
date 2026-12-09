/** The preset systems: a linear gallery and classic nonlinear models (Strogatz ch. 5–7). */
import type { Mat2 } from './linear';

export interface Param {
	name: string;
	value: number;
	min: number;
	max: number;
}

/** The square view: centre and half-width. */
export interface View {
	cx: number;
	cy: number;
	r: number;
}

export type Mode = 'equations' | 'matrix';

export interface Preset {
	id: string;
	name: string;
	mode: Mode;
	f: string;
	g: string;
	params: Param[];
	/** Matrix mode only. */
	matrix?: Mat2;
	view: View;
	/** Starting points of trajectories drawn with the preset. */
	seeds: [number, number][];
}

const term = (k: number, v: string, first: boolean): string => {
	if (k === 0) return '';
	const sign = k < 0 ? (first ? '-' : ' - ') : first ? '' : ' + ';
	const a = Math.abs(k);
	return `${sign}${a === 1 ? '' : `${a}*`}${v}`;
};

/** The right-hand sides of ẋ = A (x, y)ᵀ as formula text. */
export function matrixSystem(A: Mat2): [string, string] {
	const row = (k1: number, k2: number) => {
		const s = term(k1, 'x', true) + term(k2, 'y', k1 === 0);
		return s || '0';
	};
	return [row(A[0], A[1]), row(A[2], A[3])];
}

const linear = (id: string, name: string, A: Mat2, seeds: [number, number][]): Preset => {
	const [f, g] = matrixSystem(A);
	return {
		id,
		name,
		mode: 'matrix',
		f,
		g,
		params: [],
		matrix: A,
		view: { cx: 0, cy: 0, r: 3 },
		seeds
	};
};

export const PRESETS: readonly Preset[] = [
	{
		id: 'pendulum',
		name: 'Damped pendulum',
		mode: 'equations',
		f: 'y',
		g: '-sin(x) - b*y',
		params: [{ name: 'b', value: 0.25, min: 0, max: 2 }],
		view: { cx: 0, cy: 0, r: 7 },
		seeds: [
			[-6, 3],
			[-6, 3.6]
		]
	},
	{
		id: 'lotka-volterra',
		name: 'Lotka–Volterra predator and prey',
		mode: 'equations',
		f: 'alpha*x - beta*x*y',
		g: 'delta*x*y - gamma*y',
		params: [
			{ name: 'alpha', value: 1, min: 0, max: 3 },
			{ name: 'beta', value: 0.5, min: 0, max: 3 },
			{ name: 'delta', value: 0.5, min: 0, max: 3 },
			{ name: 'gamma', value: 1, min: 0, max: 3 }
		],
		view: { cx: 2.5, cy: 2.5, r: 3 },
		seeds: [[1, 1]]
	},
	{
		id: 'competition',
		name: 'Rabbits and sheep',
		mode: 'equations',
		f: 'x*(3 - x - 2*y)',
		g: 'y*(2 - x - y)',
		params: [],
		view: { cx: 1.5, cy: 1.5, r: 2 },
		seeds: [
			[0.5, 2.5],
			[2.5, 0.3]
		]
	},
	{
		id: 'van-der-pol',
		name: 'Van der Pol oscillator',
		mode: 'equations',
		f: 'y',
		g: 'mu*(1 - x^2)*y - x',
		params: [{ name: 'mu', value: 1, min: 0, max: 10 }],
		view: { cx: 0, cy: 0, r: 4 },
		seeds: [[0.1, 0]]
	},
	{
		id: 'sir',
		name: 'SIR epidemic',
		mode: 'equations',
		f: '-beta*x*y',
		g: 'beta*x*y - gamma*y',
		params: [
			{ name: 'beta', value: 0.8, min: 0, max: 1 },
			{ name: 'gamma', value: 0.2, min: 0, max: 1 }
		],
		view: { cx: 0.5, cy: 0.5, r: 0.55 },
		seeds: [[0.99, 0.01]]
	},
	{
		id: 'duffing',
		name: 'Duffing double well',
		mode: 'equations',
		f: 'y',
		g: 'x - x^3 - delta*y',
		params: [{ name: 'delta', value: 0.2, min: 0, max: 2 }],
		view: { cx: 0, cy: 0, r: 2 },
		seeds: [[-1.8, 1]]
	},
	{
		id: 'selkov',
		name: 'Sel’kov glycolysis',
		mode: 'equations',
		f: '-x + a*y + x^2*y',
		g: 'b - a*y - x^2*y',
		params: [
			{ name: 'a', value: 0.08, min: 0, max: 0.2 },
			{ name: 'b', value: 0.6, min: 0, max: 1.5 }
		],
		view: { cx: 1.5, cy: 1.5, r: 1.6 },
		seeds: [[0.2, 0.2]]
	},
	{
		id: 'hopf',
		name: 'Hopf normal form',
		mode: 'equations',
		f: 'mu*x - y - x*(x^2 + y^2)',
		g: 'x + mu*y - y*(x^2 + y^2)',
		params: [{ name: 'mu', value: 0.5, min: -1, max: 1 }],
		view: { cx: 0, cy: 0, r: 2 },
		seeds: [
			[0.05, 0],
			[1.8, 1.8]
		]
	},
	{
		id: 'conservative',
		name: 'Conservative: sin y and cos x',
		mode: 'equations',
		f: 'sin(y)',
		g: 'cos(x)',
		params: [],
		view: { cx: 0, cy: 0, r: 4 },
		seeds: [[1.2, 0]]
	},
	{
		id: 'semi-stable',
		name: 'Semi-stable point',
		mode: 'equations',
		f: '(1 - x^2)*(x + y)',
		g: 'x^2 + y^2 - 1',
		params: [],
		view: { cx: 0, cy: 0, r: 2 },
		seeds: [
			[1, 0.05],
			[1, -0.05]
		]
	},
	linear('saddle', 'Linear: saddle', [1, 1, 4, -2], [[1, 1]]),
	linear('centre', 'Linear: centre', [0, 2, -2, 0], [[1, 0]]),
	linear('degenerate', 'Linear: degenerate node', [-1, 1, 0, -1], [[1, 2]]),
	linear('line', 'Linear: line of equilibria', [-1, 1, 1, -1], [[2, 0]])
];

export const DEFAULT_PRESET = PRESETS[0];
