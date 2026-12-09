import { describe, expect, it } from 'vitest';
import { classify, typeName, type Mat2 } from './linear';

/** A v = λ v for each real eigenpair. */
function expectEigenpairs(A: Mat2) {
	const c = classify(A);
	c.vectors.forEach((v, i) => {
		const l =
			c.vectors.length === 1
				? (c.re.find((r) => r !== 0 || c.kind !== 'line') ?? c.re[0])
				: c.re[i];
		const Av = [A[0] * v[0] + A[1] * v[1], A[2] * v[0] + A[3] * v[1]];
		expect(Av[0]).toBeCloseTo(l * v[0], 12);
		expect(Av[1]).toBeCloseTo(l * v[1], 12);
		expect(Math.hypot(...v)).toBeCloseTo(1, 14);
	});
	return c;
}

describe('classify: every region of the trace–determinant plane', () => {
	it('Δ < 0 is a saddle with one positive and one negative eigenvalue', () => {
		const c = expectEigenpairs([1, 1, 4, -2]);
		expect(c).toMatchObject({
			kind: 'saddle',
			stability: 'unstable',
			hyperbolic: true,
			trace: -1,
			det: -6
		});
		expect(c.re).toEqual([2, -3]);
		expect(c.vectors).toHaveLength(2);
		expect(typeName(c)).toBe('saddle');
	});

	it('Δ > 0, D > 0 is a node, stable when τ < 0', () => {
		const s = expectEigenpairs([-2, 0, 0, -1]);
		expect(s).toMatchObject({ kind: 'node', stability: 'stable', hyperbolic: true });
		expect(s.re).toEqual([-1, -2]);
		expect(s.vectors).toEqual([
			[0, 1],
			[1, 0]
		]);
		const u = expectEigenpairs([3, 1, 0, 1]);
		expect(u).toMatchObject({ kind: 'node', stability: 'unstable' });
		expect(u.re).toEqual([3, 1]);
		expect(typeName(u)).toBe('unstable node');
	});

	it('Δ > 0, D < 0 is a spiral with its rotation sense', () => {
		// The notebook playground: a=0, b=−2, c=2, d=2 → λ = 1 ± √3 i.
		const c = classify([0, -2, 2, 2]);
		expect(c).toMatchObject({
			kind: 'spiral',
			stability: 'unstable',
			rotation: 1,
			trace: 2,
			det: 4,
			disc: -12
		});
		expect(c.re).toEqual([1, 1]);
		expect(c.im[0]).toBeCloseTo(Math.sqrt(3), 14);
		expect(c.im[1]).toBeCloseTo(-Math.sqrt(3), 14);
		const s = classify([-1, 2, -2, -1]);
		expect(s).toMatchObject({ kind: 'spiral', stability: 'stable', rotation: -1 });
		expect(typeName(s)).toBe('stable spiral');
	});

	it('τ = 0, Δ > 0 is a centre: not hyperbolic', () => {
		const c = classify([0, 2, -2, 0]);
		expect(c).toMatchObject({
			kind: 'centre',
			stability: 'neutral',
			hyperbolic: false,
			rotation: -1
		});
		expect(c.im).toEqual([2, -2]);
	});

	it('a slider step that lands on τ = 0 to rounding still reads as a centre', () => {
		expect(classify([0.1 + 0.2 - 0.3, 1, -1, 0]).kind).toBe('centre');
	});

	it('D = 0 with A = λI is a star node', () => {
		const c = classify([-2, 0, 0, -2]);
		expect(c).toMatchObject({ kind: 'star', stability: 'stable', hyperbolic: true, vectors: [] });
		expect(c.re).toEqual([-2, -2]);
		expect(typeName(classify([1, 0, 0, 1]))).toBe('unstable star node');
	});

	it('D = 0 with A ≠ λI is a degenerate node with one eigenvector', () => {
		const c = expectEigenpairs([-1, 1, 0, -1]);
		expect(c).toMatchObject({ kind: 'degenerate-node', stability: 'stable', hyperbolic: true });
		expect(c.vectors).toEqual([[1, 0]]);
		expect(classify([3, -1, 1, 1])).toMatchObject({
			kind: 'degenerate-node',
			stability: 'unstable'
		});
	});

	it('Δ = 0, τ ≠ 0 is a line of equilibria (the notebook\'s "weird one")', () => {
		// A = [[−1, 1], [1, −1]]: λ = 0 along [1, 1], λ = −2 along [1, −1].
		const c = classify([-1, 1, 1, -1]);
		expect(c).toMatchObject({
			kind: 'line',
			stability: 'stable',
			hyperbolic: false,
			trace: -2,
			det: 0
		});
		expect(c.re).toEqual([0, -2]);
		expect(c.vectors[0][0]).toBeCloseTo(Math.SQRT1_2, 14);
		expect(c.vectors[0][1]).toBeCloseTo(Math.SQRT1_2, 14);
		expect(c.vectors[1][0] * c.vectors[1][1]).toBeCloseTo(-0.5, 14);
		expect(typeName(c)).toBe('attracting line of equilibria');
		expect(classify([1, 0, 0, 0])).toMatchObject({ kind: 'line', stability: 'unstable' });
	});

	it('Δ = 0, τ = 0, A ≠ 0 is a shear flow', () => {
		const c = classify([0, 1, 0, 0]);
		expect(c).toMatchObject({ kind: 'shear', hyperbolic: false, vectors: [[1, 0]] });
		expect(c.re).toEqual([0, 0]);
	});

	it('A = 0 fixes every point', () => {
		expect(classify([0, 0, 0, 0])).toMatchObject({
			kind: 'zero',
			stability: 'neutral',
			hyperbolic: false
		});
	});

	it('the tolerance scales with the matrix', () => {
		// Δ = 1e-8 against ‖A‖² ≈ 2e6: zero at the exact tolerance, not for a unit matrix.
		expect(classify([1000, 1000, 1000, 1000 + 1e-11]).kind).toBe('line');
		expect(classify([1e-4, 0, 0, 1e-4]).kind).toBe('star');
		expect(classify([1e-4, 0, 0, 1e-4], 1e-3).kind).toBe('zero');
	});
});
