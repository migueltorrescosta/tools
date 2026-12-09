/**
 * Formula syntax trees for Phase Planes: a trimmed fork of Information Pricing's
 * (`src/lib/information-pricing/formula`) with arithmetic, powers and the
 * elementary functions only. No DOM or Svelte imports.
 */

/** A character range `[start, end)` in the formula text. */
export interface Span {
	start: number;
	end: number;
}

/** A located error: `[start, end)` is the offending text. */
export interface FormulaError extends Span {
	message: string;
}

export type BinaryOp = '+' | '-' | '*' | '/' | '^';

/** Whitelisted functions, all of one argument. `log` is the natural log, as in NumPy. */
export const FUNCTION_NAMES = [
	'sin',
	'cos',
	'tan',
	'asin',
	'acos',
	'atan',
	'sinh',
	'cosh',
	'tanh',
	'exp',
	'ln',
	'log',
	'sqrt',
	'abs',
	'sign'
] as const;
export type FnName = (typeof FUNCTION_NAMES)[number];

/** Named constants; never parameters. */
export const CONSTANTS: ReadonlyMap<string, number> = new Map([
	['pi', Math.PI],
	['e', Math.E]
]);

export type Node = Span &
	(
		| { kind: 'num'; value: number }
		| { kind: 'sym'; name: string }
		| { kind: 'neg'; arg: Node }
		| { kind: 'binary'; op: BinaryOp; left: Node; right: Node }
		| { kind: 'call'; fn: FnName; arg: Node }
	);

export const MAX_FORMULA_LENGTH = 1000;
export const MAX_DEPTH = 64;

const FNS: ReadonlySet<string> = new Set(FUNCTION_NAMES);
export const isFunction = (name: string): name is FnName => FNS.has(name);

/** Names of every symbol in the tree, constants included, in first-seen order. */
export function symbols(node: Node, out: Set<string> = new Set()): Set<string> {
	switch (node.kind) {
		case 'num':
			break;
		case 'sym':
			out.add(node.name);
			break;
		case 'neg':
		case 'call':
			symbols(node.arg, out);
			break;
		case 'binary':
			symbols(node.left, out);
			symbols(node.right, out);
			break;
	}
	return out;
}
