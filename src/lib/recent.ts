import { browserStorage, readJson } from './persist-gate.js';

/** Recently opened tools (paths), newest first, kept in this browser only. */
const KEY = 'recent-tools';
const MAX = 5;

export function readRecent(): string[] {
	const list = readJson<unknown>(browserStorage(), KEY);
	return Array.isArray(list) ? list.filter((p): p is string => typeof p === 'string') : [];
}

export function pushRecent(path: string): void {
	const storage = browserStorage();
	if (!storage) return;
	try {
		storage.setItem(
			KEY,
			JSON.stringify([path, ...readRecent().filter((p) => p !== path)].slice(0, MAX))
		);
	} catch {
		// Quota or privacy mode: no recents.
	}
}
