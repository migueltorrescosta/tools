/** The bundled atmosphere table, read from disk for the node specs (shared, decoded once). */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decodeAtmosphere, type Atmosphere } from './atmosphere.js';

let cached: Atmosphere | undefined;

export function testAtmosphere(): Atmosphere {
	cached ??= decodeAtmosphere(
		new Uint8Array(
			gunzipSync(readFileSync(new URL('../data/atlast-atmosphere.bin', import.meta.url)))
		)
	);
	return cached;
}
