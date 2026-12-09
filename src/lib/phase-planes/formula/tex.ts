/**
 * Syntax tree to TeX for the KaTeX echo of the system and its Jacobian. Only
 * numbers, identifiers (already `[A-Za-z0-9_]`) and fixed TeX reach the output.
 */
import type { Node } from './ast';

const GREEK = new Set([
	'alpha',
	'beta',
	'gamma',
	'delta',
	'epsilon',
	'zeta',
	'eta',
	'theta',
	'iota',
	'kappa',
	'lambda',
	'mu',
	'nu',
	'xi',
	'rho',
	'sigma',
	'tau',
	'phi',
	'chi',
	'psi',
	'omega',
	'Gamma',
	'Delta',
	'Theta',
	'Lambda',
	'Sigma',
	'Phi',
	'Omega'
]);

const paren = (s: string) => `\\left(${s}\\right)`;

/** A number in TeX: `1e6` as `10^{6}`. */
export function texNumber(value: number): string {
	if (Number.isNaN(value)) return '\\mathrm{NaN}';
	if (!Number.isFinite(value)) return value > 0 ? '\\infty' : '-\\infty';
	const s = String(Number(value.toPrecision(6)));
	const e = s.indexOf('e');
	if (e >= 0) {
		const mantissa = s.slice(0, e);
		const exponent = s.slice(e + 1).replace('+', '');
		return mantissa === '1' ? `10^{${exponent}}` : `${mantissa} \\times 10^{${exponent}}`;
	}
	return s;
}

/** A symbol: one letter italic, Greek names as letters, `pi` as π, other names upright. */
export function texSymbol(name: string): string {
	if (!/^[A-Za-z0-9_]+$/.test(name)) throw new Error('not an identifier');
	if (name === 'pi') return '\\pi';
	if (GREEK.has(name)) return `\\${name}`;
	const sub = /^([A-Za-z]+)_?([0-9]+)$/.exec(name);
	if (sub && (sub[1].length === 1 || GREEK.has(sub[1]))) return `${texSymbol(sub[1])}_{${sub[2]}}`;
	return /^[A-Za-z]$/.test(name) ? name : `\\mathrm{${name.replace(/_/g, '\\_')}}`;
}

/** Binding power of a node's outermost operator (atoms are 10). */
function power(n: Node): number {
	if (n.kind === 'neg') return 8;
	if (n.kind === 'num' && n.value < 0) return 8;
	if (n.kind !== 'binary') return 10;
	return n.op === '^' ? 9 : n.op === '*' || n.op === '/' ? (n.op === '/' ? 10 : 7) : 6;
}

const operand = (n: Node, min: number) => (power(n) < min ? paren(tex(n)) : tex(n));

/** Whether `a·b` can be written as juxtaposition `a b`. */
function juxtapose(l: Node, r: Node): boolean {
	return l.kind === 'num' && r.kind !== 'num' && !(r.kind === 'neg');
}

/** TeX for a whole formula. */
export function tex(node: Node): string {
	switch (node.kind) {
		case 'num':
			return texNumber(node.value);
		case 'sym':
			return texSymbol(node.name);
		case 'neg':
			return `-${operand(node.arg, 7)}`;
		case 'call': {
			const a = tex(node.arg);
			switch (node.fn) {
				case 'abs':
					return `\\left|${a}\\right|`;
				case 'sqrt':
					return `\\sqrt{${a}}`;
				case 'sign':
					return `\\operatorname{sgn}${paren(a)}`;
				case 'asin':
				case 'acos':
				case 'atan':
					return `\\arc${node.fn.slice(1)}${paren(a)}`;
				case 'log':
					return `\\ln${paren(a)}`;
				default:
					return `\\${node.fn}${paren(a)}`;
			}
		}
		case 'binary': {
			const { op, left, right } = node;
			if (op === '/') return `\\frac{${tex(left)}}{${tex(right)}}`;
			if (op === '^') {
				const base = power(left) < 10 || left.kind === 'call' ? paren(tex(left)) : tex(left);
				return `{${base}}^{${tex(right)}}`;
			}
			if (op === '*') {
				const l = operand(left, 7);
				const r = operand(right, 8);
				return juxtapose(left, right) ? `${l} ${r}` : `${l} \\cdot ${r}`;
			}
			return `${operand(left, 6)} ${op} ${operand(right, 7)}`;
		}
	}
}
