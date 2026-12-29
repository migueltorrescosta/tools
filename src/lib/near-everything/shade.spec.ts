import { expect, it } from 'vitest';
import { ALL, FEWER, ONE_MISSING, shade, UNJUDGED } from './shade';

const kind = (within: number, ...metres: number[]) => ({
	within,
	distances: Uint16Array.from(metres)
});

it('shades by how many kinds are within their own distance', () => {
	const judged = Uint8Array.from([1, 1, 1, 1, 0]);
	const s = shade(judged, [
		kind(500, 100, 500, 900, 900, 0),
		kind(300, 300, 301, 300, 900, 0),
		kind(1000, 0, 0, 0, 0, 0)
	]);
	expect([...s.cells]).toEqual([ALL, ONE_MISSING, ONE_MISSING, FEWER, UNJUDGED]);
	// Shares are of the four judged cells.
	expect([s.all, s.oneMissing, s.missing]).toEqual([0.25, 0.5, [0.25, 0.25, 0]]);
});

it('has no "one missing" with a single kind', () => {
	const s = shade(Uint8Array.from([1, 1]), [kind(500, 100, 900)]);
	expect([...s.cells]).toEqual([ALL, FEWER]);
	expect(s.oneMissing).toBe(0);
});

it('copes with an area without streets', () => {
	expect(shade(new Uint8Array(3), [kind(500, 1, 1, 1)]).all).toBe(0);
});
