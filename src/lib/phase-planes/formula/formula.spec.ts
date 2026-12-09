import { describe, expect, it } from 'vitest';
import type { Node } from './ast';
import { compile } from './compile';
import { derivative } from './diff';
import { parse } from './parse';
import { tex } from './tex';

const ast = (text: string): Node => {
	const r = parse(text);
	if (!r.ok) throw new Error(`${r.error.message} at ${r.error.start}`);
	return r.ast;
};
const error = (text: string) => {
	const r = parse(text);
	if (r.ok) throw new Error('parsed');
	return r.error;
};
const slots = new Map([
	['x', 0],
	['y', 1],
	['a', 2]
]);
const run = (text: string, x: number, y = 0, a = 0) =>
	compile(ast(text), slots)(new Float64Array([x, y, a]));

describe('parse', () => {
	it('binds powers tighter than unary minus and right to left', () => {
		expect(run('-x^2', 3)).toBe(-9);
		expect(run('2^3^2', 0)).toBe(512);
		expect(run('2**3', 0)).toBe(8);
		expect(run('1 - 2 - 3', 0)).toBe(-4);
		expect(run('8 / 4 / 2', 0)).toBe(1);
	});

	it('reads functions, constants and unary plus', () => {
		expect(run('sin(pi/2) + cos(0) + exp(0) + ln(e) + log(1)', 0)).toBeCloseTo(4, 15);
		expect(run('sqrt(abs(x)) * sign(x)', -4)).toBe(-2);
		expect(run('atan(1) * 4', 0)).toBeCloseTo(Math.PI, 15);
		expect(run('+x', 5)).toBe(5);
		expect(run('tanh(0) + sinh(0) + cosh(0) + asin(0) + acos(1) + tan(0)', 0)).toBe(1);
	});

	it('locates errors', () => {
		expect(error('2x')).toMatchObject({
			message: 'Malformed number "2x" (write 2*x)',
			start: 0,
			end: 2
		});
		expect(error('x y').message).toContain('write * to multiply');
		expect(error('foo(x)')).toMatchObject({ message: 'Unknown function "foo"', start: 0, end: 3 });
		expect(error('(x')).toMatchObject({ start: 2 });
		expect(error('x)').message).toBe('Unmatched ")"');
		expect(error('').message).toBe('Formula is empty');
		expect(error('x = 1').message).toBe('Unexpected character "="');
		expect(error('sin()').message).toBe('sin takes 1 argument, got 0');
	});
});

describe('compile', () => {
	it('lets a slot shadow a constant and rejects unknown symbols', () => {
		expect(compile(ast('e'), new Map([['e', 0]]))(new Float64Array([7]))).toBe(7);
		expect(() => compile(ast('q'), slots)).toThrow('Unknown symbol "q"');
	});
});

/** Central difference, to check the symbolic derivative. */
function numeric(text: string, name: 'x' | 'y', x: number, y: number, a = 0.7) {
	const h = 1e-6;
	return name === 'x'
		? (run(text, x + h, y, a) - run(text, x - h, y, a)) / (2 * h)
		: (run(text, x, y + h, a) - run(text, x, y - h, a)) / (2 * h);
}

describe('derivative', () => {
	const cases = [
		'x^3 - 2*x*y + a*y',
		'(1 - x^2)*(x + y)',
		'sin(x*y) + cos(x) / (1 + y^2)',
		'tan(x) + atan(y) + asin(x/3) + acos(y/3)',
		'sinh(x) * cosh(y) + tanh(x*y)',
		'exp(-x^2) * ln(2 + y^2) + log(3 + x)',
		'sqrt(1 + x^2) + abs(y - 3)',
		'(1 + x^2)^y + 2^x + (2 + y)^a',
		'-x / y'
	];
	it.each(cases)('matches central differences for %s', (text) => {
		const node = ast(text);
		for (const [x, y] of [
			[0.3, 1.1],
			[1.2, -0.4],
			[-0.8, 0.9]
		]) {
			for (const v of ['x', 'y'] as const) {
				const d = compile(derivative(node, v), slots)(new Float64Array([x, y, 0.7]));
				expect(d).toBeCloseTo(numeric(text, v, x, y), 5);
			}
		}
	});

	it('simplifies to readable trees', () => {
		expect(tex(derivative(ast('x^2 + 3*y'), 'x'))).toBe('2 x');
		expect(tex(derivative(ast('x^2 + 3*y'), 'y'))).toBe('3');
		expect(tex(derivative(ast('a*x - b*x*y'), 'x'))).toBe('a - b \\cdot y');
		expect(tex(derivative(ast('sin(x)'), 'x'))).toBe('\\cos\\left(x\\right)');
		expect(tex(derivative(ast('y'), 'x'))).toBe('0');
	});
});

describe('tex', () => {
	it('prints Greek names, fractions, powers and functions', () => {
		expect(tex(ast('alpha*x - beta*x*y'))).toBe('\\alpha \\cdot x - \\beta \\cdot x \\cdot y');
		expect(tex(ast('mu*(1 - x^2)*y - x'))).toBe(
			'\\mu \\cdot \\left(1 - {x}^{2}\\right) \\cdot y - x'
		);
		expect(tex(ast('-x/y'))).toBe('\\frac{-x}{y}');
		expect(tex(ast('2*sin(x)'))).toBe('2 \\sin\\left(x\\right)');
		expect(tex(ast('pi*x_1 + k2 + rate'))).toBe('\\pi \\cdot x_{1} + k_{2} + \\mathrm{rate}');
		expect(tex(ast('(x + y)^2'))).toBe('{\\left(x + y\\right)}^{2}');
		expect(tex(ast('x - (y - 1)'))).toBe('x - \\left(y - 1\\right)');
	});
});
