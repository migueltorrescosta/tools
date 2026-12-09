/**
 * Pratt parser from formula text to a syntax tree with character spans, forked
 * from Information Pricing's and trimmed to arithmetic. Binding powers, loosest
 * first: `+ -`, `* /`, unary minus, `^` (right). So `-x^2` is `-(x^2)`.
 */
import {
	isFunction,
	MAX_DEPTH,
	MAX_FORMULA_LENGTH,
	type BinaryOp,
	type FormulaError,
	type Node
} from './ast';
import { tokenise, type Token } from './tokenise';

export type ParseResult = { ok: true; ast: Node } | { ok: false; error: FormulaError };

const NEG = 8;
const POW = 9;

/** Left binding power of each infix operator. */
const INFIX: ReadonlyMap<string, number> = new Map([
	['+', 6],
	['-', 6],
	['*', 7],
	['/', 7],
	['^', POW]
]);

class ParseError extends Error {
	constructor(
		message: string,
		readonly start: number,
		readonly end: number
	) {
		super(message);
	}
}

const describe = (t: Token) => (t.kind === 'eof' ? 'end of formula' : `"${t.text}"`);

/** Parse one formula. Never throws. */
export function parse(text: string): ParseResult {
	if (text.length > MAX_FORMULA_LENGTH) {
		const error = `Formula is longer than ${MAX_FORMULA_LENGTH} characters`;
		return { ok: false, error: { message: error, start: MAX_FORMULA_LENGTH, end: text.length } };
	}
	const { tokens, error } = tokenise(text);
	let pos = 0;
	let depth = 0;
	const peek = () => tokens[pos];
	const fail = (message: string, t: Token = peek()): never => {
		// A tokeniser error at the eof we stopped on is the better message.
		if (t.kind === 'eof' && error) throw new ParseError(error.message, error.start, error.end);
		throw new ParseError(message, t.start, t.kind === 'eof' ? t.start : t.end);
	};
	const isOp = (t: Token, op: string) => t.kind === 'op' && t.text === op;
	const expect = (op: string, context: string) => {
		const t = peek();
		if (!isOp(t, op)) fail(`Expected "${op}" ${context}, found ${describe(t)}`);
		pos++;
		return t;
	};
	const infixPower = (t: Token): number => (t.kind === 'op' ? (INFIX.get(t.text) ?? 0) : 0);

	function expression(minPower: number): Node {
		if (++depth > MAX_DEPTH) fail(`Formula is nested more than ${MAX_DEPTH} levels deep`);
		let left = prefix();
		for (;;) {
			const t = peek();
			const power = infixPower(t);
			if (power === 0) {
				if (t.kind !== 'eof' && !isOp(t, ')'))
					fail(`Expected an operator, found ${describe(t)} (write * to multiply)`);
				break;
			}
			if (power <= minPower) break;
			pos++;
			// ^ is right-associative: its right side may hold another ^.
			const right = expression(t.text === '^' ? POW - 1 : power);
			left = {
				kind: 'binary',
				op: t.text as BinaryOp,
				left,
				right,
				start: left.start,
				end: right.end
			};
		}
		depth--;
		return left;
	}

	function prefix(): Node {
		const t = peek();
		if (t.kind === 'num') {
			pos++;
			return { kind: 'num', value: t.value, start: t.start, end: t.end };
		}
		if (isOp(t, '-') || isOp(t, '+')) {
			pos++;
			const arg = expression(NEG);
			if (t.text === '+') return { ...arg, start: t.start };
			return { kind: 'neg', arg, start: t.start, end: arg.end };
		}
		if (isOp(t, '(')) {
			pos++;
			const inner = expression(0);
			const close = expect(')', 'to close "("');
			return { ...inner, start: t.start, end: close.end };
		}
		if (t.kind === 'ident') {
			pos++;
			if (!isOp(peek(), '(')) return { kind: 'sym', name: t.text, start: t.start, end: t.end };
			if (!isFunction(t.text)) return fail(`Unknown function "${t.text}"`, t);
			const fn = t.text;
			pos++;
			if (isOp(peek(), ')')) fail(`${fn} takes 1 argument, got 0`);
			const arg = expression(0);
			const close = expect(')', `to close ${fn}(`);
			return { kind: 'call', fn, arg, start: t.start, end: close.end };
		}
		if (t.kind === 'eof' && !error && pos === 0) fail('Formula is empty');
		return fail(`Expected a number, symbol or "(", found ${describe(t)}`);
	}

	try {
		const ast = expression(0);
		const t = peek();
		if (t.kind !== 'eof') fail(isOp(t, ')') ? 'Unmatched ")"' : `Unexpected ${describe(t)}`);
		if (error) throw new ParseError(error.message, error.start, error.end);
		return { ok: true, ast };
	} catch (e) {
		if (e instanceof ParseError)
			return { ok: false, error: { message: e.message, start: e.start, end: e.end } };
		throw e;
	}
}
