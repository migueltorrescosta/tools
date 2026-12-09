/**
 * A planar system ẋ = f(x, y), ẏ = g(x, y) from formula text: parsed, its free
 * symbols turned into parameters, compiled to closures and differentiated
 * exactly for the Jacobian. No DOM imports.
 */
import { CONSTANTS, isFunction, symbols, type FormulaError, type Node } from './formula/ast';
import { compile } from './formula/compile';
import { depends, derivative } from './formula/diff';
import { parse } from './formula/parse';
import type { Mat2 } from './linear';
import type { Field } from './ode';

export interface Parsed {
	ok: true;
	f: Node;
	g: Node;
	/** ∂f/∂x, ∂f/∂y, ∂g/∂x, ∂g/∂y. */
	jacobian: [Node, Node, Node, Node];
	/** Free symbols other than x, y, pi and e, in order of first use. */
	params: string[];
	/** The Jacobian has no x or y: the system is affine, so its equilibria are exact. */
	affine: boolean;
}

export interface ParseFailure {
	ok: false;
	f?: FormulaError;
	g?: FormulaError;
}

/** Problems a symbol can have; null when it can be a parameter. */
function symbolProblem(name: string): string | null {
	if (isFunction(name)) return `"${name}" is a function: write ${name}(…)`;
	if (name === 't') return 'The system must not depend on time t';
	return null;
}

function check(text: string): { ast: Node } | { error: FormulaError } {
	const r = parse(text);
	if (!r.ok) return { error: r.error };
	const bad = findSymbol(r.ast, (n) => symbolProblem(n) !== null);
	if (bad && bad.kind === 'sym')
		return { error: { message: symbolProblem(bad.name)!, start: bad.start, end: bad.end } };
	return { ast: r.ast };
}

function findSymbol(node: Node, test: (name: string) => boolean): Node | null {
	switch (node.kind) {
		case 'num':
			return null;
		case 'sym':
			return test(node.name) ? node : null;
		case 'neg':
		case 'call':
			return findSymbol(node.arg, test);
		case 'binary':
			return findSymbol(node.left, test) ?? findSymbol(node.right, test);
	}
}

/** Parse both right-hand sides; errors point into the text that caused them. */
export function parseSystem(fText: string, gText: string): Parsed | ParseFailure {
	const f = check(fText);
	const g = check(gText);
	if ('error' in f || 'error' in g)
		return {
			ok: false,
			f: 'error' in f ? f.error : undefined,
			g: 'error' in g ? g.error : undefined
		};
	const names = symbols(g.ast, symbols(f.ast));
	const params = [...names].filter((n) => n !== 'x' && n !== 'y' && !CONSTANTS.has(n));
	const jacobian: [Node, Node, Node, Node] = [
		derivative(f.ast, 'x'),
		derivative(f.ast, 'y'),
		derivative(g.ast, 'x'),
		derivative(g.ast, 'y')
	];
	const affine = jacobian.every((n) => !depends(n, 'x') && !depends(n, 'y'));
	return { ok: true, f: f.ast, g: g.ast, jacobian, params, affine };
}

/** A parsed system with its parameter values bound. */
export interface Bound {
	field: Field;
	/** The Jacobian matrix at (x, y). */
	jacobian: (x: number, y: number) => Mat2;
}

/** Compile the system with `values` for its parameters (missing ones read as 0). */
export function bind(p: Parsed, values: Readonly<Record<string, number>>): Bound {
	const slots = new Map<string, number>([
		['x', 0],
		['y', 1]
	]);
	p.params.forEach((n, i) => slots.set(n, i + 2));
	const env = new Float64Array(2 + p.params.length);
	p.params.forEach((n, i) => (env[i + 2] = values[n] ?? 0));
	const f = compile(p.f, slots);
	const g = compile(p.g, slots);
	const [fx, fy, gx, gy] = p.jacobian.map((n) => compile(n, slots));
	return {
		field: (x, y, out) => {
			env[0] = x;
			env[1] = y;
			out[0] = f(env);
			out[1] = g(env);
		},
		jacobian: (x, y) => {
			env[0] = x;
			env[1] = y;
			return [fx(env), fy(env), gx(env), gy(env)];
		}
	};
}
