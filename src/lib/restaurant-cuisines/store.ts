import { browserStorage, readJson } from '#lib/persist-gate.js';
import type { Dataset } from './data.js';

/** The last answer, folded. Raise the version when `Dataset` or the vocabulary changes. */
const KEY = 'restaurant-cuisines-v1';
const WEEK = 7 * 24 * 60 * 60 * 1000;

export interface Saved {
	/** When QLever answered, in ms. */
	at: number;
	data: Dataset;
}

export function readSaved(): Saved | null {
	const saved = readJson<Saved>(browserStorage(), KEY);
	return saved && typeof saved.at === 'number' && saved.data && typeof saved.data === 'object'
		? saved
		: null;
}

export function save(saved: Saved): void {
	try {
		browserStorage()?.setItem(KEY, JSON.stringify(saved));
	} catch {
		// Quota or privacy mode: the next visit asks again.
	}
}

export function clearSaved(): void {
	try {
		browserStorage()?.removeItem(KEY);
	} catch {
		// Blocked storage holds nothing.
	}
}

export const isFresh = ({ at }: Saved, now = Date.now()): boolean => now - at < WEEK && at <= now;
