/**
 * Syntax tree to a nested closure over a slot array: CSP-safe (no `new Function`)
 * and a few tens of nanoseconds per node. Symbols resolve to slots by name;
 * `pi` and `e` are constants unless a slot shadows them.
 */
import { CONSTANTS, type FnName, type Node } from './ast';

/** A compiled formula: reads its symbols from `env` by slot. */
export type Compiled = (env: Float64Array) => number;

const FN: Record<FnName, (v: number) => number> = {
	sin: Math.sin,
	cos: Math.cos,
	tan: Math.tan,
	asin: Math.asin,
	acos: Math.acos,
	atan: Math.atan,
	sinh: Math.sinh,
	cosh: Math.cosh,
	tanh: Math.tanh,
	exp: Math.exp,
	ln: Math.log,
	log: Math.log,
	sqrt: Math.sqrt,
	abs: Math.abs,
	sign: Math.sign
};

/** Compile `node` with `slots` naming the index of each symbol in `env`. Throws on an unknown symbol. */
export function compile(node: Node, slots: ReadonlyMap<string, number>): Compiled {
	switch (node.kind) {
		case 'num': {
			const v = node.value;
			return () => v;
		}
		case 'sym': {
			const i = slots.get(node.name);
			if (i !== undefined) return (env) => env[i];
			const c = CONSTANTS.get(node.name);
			if (c !== undefined) return () => c;
			throw new Error(`Unknown symbol "${node.name}"`);
		}
		case 'neg': {
			const a = compile(node.arg, slots);
			return (env) => -a(env);
		}
		case 'call': {
			const a = compile(node.arg, slots);
			const f = FN[node.fn];
			return (env) => f(a(env));
		}
		case 'binary': {
			const l = compile(node.left, slots);
			const r = compile(node.right, slots);
			switch (node.op) {
				case '+':
					return (env) => l(env) + r(env);
				case '-':
					return (env) => l(env) - r(env);
				case '*':
					return (env) => l(env) * r(env);
				case '/':
					return (env) => l(env) / r(env);
				case '^':
					if (node.right.kind === 'num' && node.right.value === 2)
						return (env) => {
							const v = l(env);
							return v * v;
						};
					return (env) => l(env) ** r(env);
			}
		}
	}
}
