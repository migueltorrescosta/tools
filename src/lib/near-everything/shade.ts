/** What a cell is shaded as. */
export const UNJUDGED = 0;
export const FEWER = 1;
export const ONE_MISSING = 2;
export const ALL = 3;

export interface Shading {
	/** One of the constants above for each cell. */
	cells: Uint8Array;
	/** How many cells have a street near them, and what share of those each number below is. */
	judged: number;
	all: number;
	oneMissing: number;
	/** For each kind, the share of judged cells where it is the only one missing. */
	missing: number[];
}

/**
 * Shades each cell by how many kinds are within their own distance of it. With a single kind,
 * "one missing" would be everywhere else, so it is not told apart.
 */
export function shade(
	judged: Uint8Array,
	kinds: readonly { distances: Uint16Array; within: number }[]
): Shading {
	const cells = new Uint8Array(judged.length);
	const missing = kinds.map(() => 0);
	let total = 0;
	let all = 0;
	for (let c = 0; c < cells.length; c++) {
		if (!judged[c]) continue;
		total++;
		let short = 0;
		let which = 0;
		for (let k = 0; k < kinds.length && short < 2; k++)
			if (kinds[k].distances[c] > kinds[k].within) {
				short++;
				which = k;
			}
		if (!short) {
			all++;
			cells[c] = ALL;
		} else if (short === 1 && kinds.length > 1) {
			missing[which]++;
			cells[c] = ONE_MISSING;
		} else cells[c] = FEWER;
	}
	const share = (n: number) => (total ? n / total : 0);
	return {
		cells,
		judged: total,
		all: share(all),
		oneMissing: share(missing.reduce((a, b) => a + b, 0)),
		missing: missing.map(share)
	};
}
