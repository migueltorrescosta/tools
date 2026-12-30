import { browserStorage, readJson } from '#lib/persist-gate.js';
import type { Count, Country, Dataset } from './data.js';

/** The last answer, folded. Raise the version when `Dataset` or the vocabulary changes. */
const KEY = 'restaurant-cuisines-v1';
const WEEK = 7 * 24 * 60 * 60 * 1000;

export interface Saved {
	/** When QLever answered, in ms. */
	at: number;
	data: Dataset;
}

const isRecord = (x: unknown): x is Record<string, unknown> =>
	typeof x === 'object' && x !== null && !Array.isArray(x);
const isCount = (x: unknown): x is Count =>
	Array.isArray(x) && x.length === 2 && x.every(Number.isInteger);
const isCountry = (x: unknown): x is Country =>
	isRecord(x) &&
	[x.places, x.tagged, x.home, x.unnamed].every(isCount) &&
	isRecord(x.cuisines) &&
	Object.values(x.cuisines).every(isCount);

/** The saved answer, or null when any part of it is not one. */
export function parseSaved(saved: unknown): Saved | null {
	if (!isRecord(saved) || typeof saved.at !== 'number' || !isRecord(saved.data)) return null;
	const countries = Object.values(saved.data);
	return countries.length && countries.every(isCountry) ? (saved as unknown as Saved) : null;
}

export const readSaved = (): Saved | null => parseSaved(readJson(browserStorage(), KEY));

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
