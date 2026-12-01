/**
 * Fetches and decodes the atmosphere table once per page or worker. The page imports the asset's
 * URL (`#lib/data/atlast-atmosphere.bin?url`) and hands it to the worker, so the bundle holds one
 * copy and the browser downloads it once.
 */
import { decodeAtmosphere, gunzip, type Atmosphere } from './atmosphere.js';

let pending: Promise<Atmosphere> | undefined;

export function loadAtmosphere(url: string): Promise<Atmosphere> {
	pending ??= fetch(url)
		.then((r) => {
			if (!r.ok) throw new Error(`Atmosphere table: HTTP ${r.status}`);
			return r.arrayBuffer();
		})
		.then((buf) => gunzip(new Uint8Array(buf)))
		.then(decodeAtmosphere);
	pending.catch(() => (pending = undefined));
	return pending;
}
