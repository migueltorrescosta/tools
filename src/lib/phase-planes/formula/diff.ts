/**
 * Exact symbolic derivatives of formula trees, simplified enough to read in TeX
 * (constants folded, 0 and 1 dropped). Derived nodes carry an empty span.
 */
import type { BinaryOp, FnName, Node } from './ast';

const at = { start: 0, end: 0 };
export const num = (value: number): Node => ({ kind: 'num', value, ...at });
const isNum = (n: Node, v?: number) => n.kind === 'num' && (v === undefined || n.value === v);
const call = (fn: FnName, arg: Node): Node => ({ kind: 'call', fn, arg, ...at });

export function neg(a: Node): Node {
	if (a.kind === 'num') return num(-a.value);
	if (a.kind === 'neg') return a.arg;
	return { kind: 'neg', arg: a, ...at };
}

/** A binary node with the obvious simplifications. */
export function bin(op: BinaryOp, l: Node, r: Node): Node {
	if (l.kind === 'num' && r.kind === 'num') {
		const v =
			op === '+'
				? l.value + r.value
				: op === '-'
					? l.value - r.value
					: op === '*'
						? l.value * r.value
						: op === '/'
							? l.value / r.value
							: l.value ** r.value;
		// Keep fractions like 1/3 symbolic; fold anything exact.
		if (Number.isFinite(v) && (op !== '/' || Number.isInteger(v))) return num(v);
	}
	switch (op) {
		case '+':
			if (isNum(l, 0)) return r;
			if (isNum(r, 0)) return l;
			if (r.kind === 'neg') return bin('-', l, r.arg);
			if (r.kind === 'num' && r.value < 0) return bin('-', l, num(-r.value));
			break;
		case '-':
			if (isNum(r, 0)) return l;
			if (isNum(l, 0)) return neg(r);
			if (r.kind === 'neg') return bin('+', l, r.arg);
			break;
		case '*':
			if (isNum(l, 0) || isNum(r, 0)) return num(0);
			if (isNum(l, 1)) return r;
			if (isNum(r, 1)) return l;
			if (isNum(l, -1)) return neg(r);
			if (isNum(r, -1)) return neg(l);
			if (l.kind === 'neg') return neg(bin('*', l.arg, r));
			if (r.kind === 'neg') return neg(bin('*', l, r.arg));
			// Numbers first: x*2 reads as 2x.
			if (r.kind === 'num') return bin('*', r, l);
			if (l.kind === 'num' && r.kind === 'binary' && r.op === '*' && r.left.kind === 'num')
				return bin('*', num(l.value * r.left.value), r.right);
			break;
		case '/':
			if (isNum(l, 0)) return num(0);
			if (isNum(r, 1)) return l;
			if (l.kind === 'neg') return neg(bin('/', l.arg, r));
			break;
		case '^':
			if (isNum(r, 0)) return num(1);
			if (isNum(r, 1)) return l;
			break;
	}
	return { kind: 'binary', op, left: l, right: r, ...at };
}

/** True when `node` mentions `name`. */
export function depends(node: Node, name: string): boolean {
	switch (node.kind) {
		case 'num':
			return false;
		case 'sym':
			return node.name === name;
		case 'neg':
		case 'call':
			return depends(node.arg, name);
		case 'binary':
			return depends(node.left, name) || depends(node.right, name);
	}
}

/** d(fn(u))/du, as a tree in u. */
function outer(fn: FnName, u: Node): Node {
	const sq = (a: Node) => bin('^', a, num(2));
	switch (fn) {
		case 'sin':
			return call('cos', u);
		case 'cos':
			return neg(call('sin', u));
		case 'tan':
			return bin('/', num(1), sq(call('cos', u)));
		case 'asin':
			return bin('/', num(1), call('sqrt', bin('-', num(1), sq(u))));
		case 'acos':
			return neg(bin('/', num(1), call('sqrt', bin('-', num(1), sq(u)))));
		case 'atan':
			return bin('/', num(1), bin('+', num(1), sq(u)));
		case 'sinh':
			return call('cosh', u);
		case 'cosh':
			return call('sinh', u);
		case 'tanh':
			return bin('/', num(1), sq(call('cosh', u)));
		case 'exp':
			return call('exp', u);
		case 'ln':
		case 'log':
			return bin('/', num(1), u);
		case 'sqrt':
			return bin('/', num(1), bin('*', num(2), call('sqrt', u)));
		case 'abs':
			return call('sign', u);
		case 'sign':
			return num(0);
	}
}

/** The exact partial derivative of `node` with respect to the symbol `name`. */
export function derivative(node: Node, name: string): Node {
	if (!depends(node, name)) return num(0);
	switch (node.kind) {
		case 'num':
			return num(0);
		case 'sym':
			return num(1);
		case 'neg':
			return neg(derivative(node.arg, name));
		case 'call': {
			const du = derivative(node.arg, name);
			return bin('*', outer(node.fn, node.arg), du);
		}
		case 'binary': {
			const { op, left: u, right: v } = node;
			const du = derivative(u, name);
			const dv = derivative(v, name);
			switch (op) {
				case '+':
				case '-':
					return bin(op, du, dv);
				case '*':
					return bin('+', bin('*', du, v), bin('*', u, dv));
				case '/':
					if (!depends(v, name)) return bin('/', du, v);
					return bin('/', bin('-', bin('*', du, v), bin('*', u, dv)), bin('^', v, num(2)));
				case '^':
					if (!depends(v, name)) {
						// n u^(n-1) u'
						const n1 = v.kind === 'num' ? num(v.value - 1) : bin('-', v, num(1));
						return bin('*', bin('*', v, bin('^', u, n1)), du);
					}
					if (!depends(u, name)) return bin('*', bin('*', node, call('ln', u)), dv);
					// u^v (v' ln u + v u'/u)
					return bin(
						'*',
						node,
						bin('+', bin('*', dv, call('ln', u)), bin('/', bin('*', v, du), u))
					);
			}
		}
	}
}
