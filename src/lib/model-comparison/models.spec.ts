import { describe, expect, it } from 'vitest';
import { generate, parseData, trueMean } from './data';
import { MODELS, MODEL_IDS } from './models';

const s = { x0: 1790, sx: 160, xMax: 1950, sy: 1.5e8 };

describe('models', () => {
	it.each(MODEL_IDS)('%s: fromUser inverts toUser', (id) => {
		const m = MODELS[id];
		const theta = m.params.map((_, j) => 0.3 + 0.2 * j);
		const back = m.fromUser(m.toUser(theta, s), s);
		back.forEach((v, j) => expect(v).toBeCloseTo(theta[j], 9));
	});

	it('the user formula gives the same curve as the standardised one', () => {
		// Logistic K/(1 + e^{−r(x−c)}) at x = c is K/2.
		const spec = {
			model: 'logistic' as const,
			params: [4, 0.5, 6],
			n: 10,
			xMin: 0,
			xMax: 10,
			noise: 'gaussian' as const,
			sigma: 0,
			seed: 1
		};
		expect(trueMean(spec, 6)).toBeCloseTo(2, 12);
		expect(trueMean({ ...spec, model: 'exponential', params: [2, 0.1] }, 10)).toBeCloseTo(
			2 * Math.E,
			12
		);
		expect(trueMean({ ...spec, model: 'power', params: [3, 2], xMin: 1 }, 4)).toBeCloseTo(48, 9);
		expect(trueMean({ ...spec, model: 'gompertz', params: [1, 1, 5] }, 5)).toBeCloseTo(
			Math.exp(-1),
			12
		);
		expect(trueMean({ ...spec, model: 'quadratic', params: [1, 2, 3] }, 2)).toBeCloseTo(17, 12);
	});

	it('generates noiseless data on the curve, sorted by x', () => {
		const d = generate({
			model: 'linear',
			params: [1, 2],
			n: 5,
			xMin: 0,
			xMax: 4,
			noise: 'gaussian',
			sigma: 0,
			seed: 1
		});
		expect(d.x).toEqual([0, 1, 2, 3, 4]);
		expect(d.y).toEqual([1, 3, 5, 7, 9]);
	});
});

describe('parseData', () => {
	it('reads a header and sorts by x', () => {
		const p = parseData('t,v\n3,1\n1,2\n2,3\n4,4\n5,5\n6,6\nx,7');
		expect(p.problems).toEqual([]);
		expect(p.columns).toEqual(['t', 'v']);
		expect(p.skipped).toBe(1);
		expect(p.data!.x).toEqual([1, 2, 3, 4, 5, 6]);
		expect(p.data!.y).toEqual([2, 3, 1, 4, 5, 6]);
	});
	it('takes a first row of numbers as data', () => {
		const p = parseData('1;2\n2;4\n3;6\n4;8\n5;10\n6;12');
		expect(p.data!.x).toHaveLength(6);
	});
	it('picks other columns and reports problems', () => {
		expect(parseData('a,b,c\n1,2,3', 0, 2).problems).toContain(
			'Give at least 6 rows with numbers in both columns.'
		);
		expect(parseData('a\n1').problems).toEqual(['Give two columns: x and y.']);
		expect(parseData('').problems).toEqual(['Paste or upload some data.']);
	});
});
