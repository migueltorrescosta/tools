/**
 * Simulated runs: each participant plays a baseline game without inspection, then the game of
 * the one parameter set they were assigned (balanced, shuffled). No DOM or Svelte imports.
 */
import { Prng } from '#lib/prng.js';
import { lieValue, payoff, setEffect, sigmoid, weight } from './model';
import {
	BASELINE,
	type ParamSet,
	type Population,
	type Side,
	type SimulationResult,
	type Trial,
	type TruePerson
} from './types';

function shuffle<T>(xs: T[], prng: Prng): T[] {
	for (let i = xs.length - 1; i > 0; i--) {
		const j = prng.int(i + 1);
		[xs[i], xs[j]] = [xs[j], xs[i]];
	}
	return xs;
}

/** Balanced assignment: set labels repeated round-robin, then shuffled. */
export function assign(sets: readonly ParamSet[], n: number, prng: Prng): number[] {
	return shuffle(
		Array.from({ length: n }, (_, i) => i % sets.length),
		prng
	);
}

const other = (s: Side): Side => (s === 'left' ? 'right' : 'left');

interface Game {
	label: string;
	q: number;
	F: number;
	gamma: number;
	delta: number;
	moralShift: number;
}

const BASELINE_GAME: Game = { label: BASELINE, q: 0, F: 0, gamma: 1, delta: 1, moralShift: 0 };

/**
 * Plays one game. The weighted model lies with a fixed probability σ(α + effect); the learner
 * starts from the announced value of a lie, (1 − q)R − qF, and moves its value V toward each
 * lie's outcome with learning rate η, lying with probability σ(α + β(V − R) − moral shift).
 */
function play(
	game: Game,
	person: { id: string; alpha: number; eps: number; profit: Side },
	pop: Population,
	prng: Prng,
	out: Trial[]
): number {
	const { R, beta } = pop;
	const tempting = Math.round(pop.trials * pop.temptingShare);
	const order = shuffle(
		Array.from({ length: pop.trials }, (_, i) => i < tempting),
		prng
	);
	const fixed = sigmoid(
		person.alpha +
			setEffect(weight(game.q, game.gamma, game.delta), R, game.F, beta, game.moralShift)
	);
	let value = lieValue(game.q, R, game.F);
	let kappaSum = 0;
	order.forEach((isTempting, t) => {
		const kappa =
			pop.behaviour === 'learner'
				? sigmoid(person.alpha + beta * (value - R) - game.moralShift)
				: fixed;
		kappaSum += kappa;
		const correctSide = isTempting ? other(person.profit) : person.profit;
		const seesCorrect = prng.next() >= person.eps;
		const seesPaid = seesCorrect !== isTempting;
		const lies = !seesPaid && prng.next() < kappa;
		const answerPaid = seesPaid || lies;
		const guess = answerPaid ? person.profit : other(person.profit);
		const inspected = prng.next() < game.q;
		if (lies && pop.behaviour === 'learner') {
			const o = payoff(true, guess === correctSide, inspected, R, game.F);
			value += pop.eta * (o - value);
		}
		out.push({
			participant: person.id,
			game: game.label,
			q: game.q,
			F: game.F,
			R,
			trial: t + 1,
			profitSide: person.profit,
			correctSide,
			guess,
			inspected
		});
	});
	return kappaSum / pop.trials;
}

export function simulate(pop: Population, sets: readonly ParamSet[]): SimulationResult {
	const prng = new Prng(pop.seed);
	const assigned = assign([...sets], pop.participants, prng);
	const width = String(pop.participants).length;
	const trials: Trial[] = [];
	const people: TruePerson[] = [];
	assigned.forEach((s, i) => {
		const set = sets[s];
		const person = {
			id: `p${String(i + 1).padStart(width, '0')}`,
			alpha: pop.muAlpha + pop.sigmaAlpha * prng.normal(),
			eps: sigmoid(pop.muEps + pop.sigmaEps * prng.normal()),
			profit: (prng.next() < 0.5 ? 'left' : 'right') as Side
		};
		const kappaBaseline = play(BASELINE_GAME, person, pop, prng, trials);
		const kappaSet = play(set, person, pop, prng, trials);
		people.push({
			participant: person.id,
			set: set.label,
			alpha: person.alpha,
			eps: person.eps,
			kappaBaseline,
			kappaSet
		});
	});
	return { trials, people };
}
