/** Pieces of street kept in memory: about two large areas. */
export const KEEP = 1_500_000;

/** The streets of the areas searched last. The oldest go once all together are over KEEP. */
export class StreetCache<T extends { network: { edgeCount: number } }> {
	private areas = new Map<string, T>();

	get(area: string): T | undefined {
		return this.areas.get(area);
	}

	set(area: string, streets: T): void {
		this.areas.delete(area);
		this.areas.set(area, streets);
		let pieces = 0;
		for (const [name, { network }] of [...this.areas].reverse()) {
			pieces += network.edgeCount;
			if (pieces > KEEP && name !== area) this.areas.delete(name);
		}
	}
}
