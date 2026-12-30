import { expect, it } from 'vitest';
import { StreetCache } from './street-cache';

const streets = (edgeCount: number) => ({ network: { edgeCount } });

it('keeps about two large areas and drops the oldest', () => {
	const cache = new StreetCache<ReturnType<typeof streets>>();
	cache.set('a', streets(700_000));
	cache.set('b', streets(700_000));
	expect(cache.get('a')).toBeDefined();
	cache.set('c', streets(700_000));
	expect([cache.get('a'), !!cache.get('b'), !!cache.get('c')]).toEqual([undefined, true, true]);
});

it('keeps the newest whatever its size', () => {
	const cache = new StreetCache<ReturnType<typeof streets>>();
	cache.set('a', streets(9_000_000));
	expect(cache.get('a')).toBeDefined();
	cache.set('b', streets(10));
	expect(cache.get('a')).toBeUndefined();
});
