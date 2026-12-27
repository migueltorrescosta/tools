import { expect, it } from 'vitest';
import { isFresh } from './store.js';

it('keeps an answer for a week', () => {
	const day = 24 * 60 * 60 * 1000;
	const saved = { at: 100 * day, data: {} };
	expect(isFresh(saved, 106.9 * day)).toBe(true);
	expect(isFresh(saved, 107 * day)).toBe(false);
	// A clock set back would otherwise keep it for longer.
	expect(isFresh(saved, 99 * day)).toBe(false);
});
