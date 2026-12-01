/**
 * The AM atmosphere model the AtLAST Sensitivity Calculator uses: zenith opacity and the
 * atmosphere's physical temperature at the AtLAST site, every 10 MHz from 30 to 1000 GHz, for
 * five water-vapour percentiles. The tables come from upstream (MIT, see LICENSE-atlast.md) and
 * are packed by scripts/atlast-sensitivity/atmosphere.py.
 */

export interface Atmosphere {
	/** First grid frequency and step, GHz. */
	f0: number;
	df: number;
	/** Number of grid frequencies. */
	n: number;
	/** Water-vapour profile percentiles of the columns, ascending. */
	percentiles: number[];
	/** Zenith opacity, one array per percentile. */
	tau: Float64Array[];
	/** Physical atmosphere temperature T_rj / (1 − e^(−τ)), K, one array per percentile. */
	tAtm: Float64Array[];
}

/** Precipitable water vapour (mm) at each percentile, from upstream's weather docs. */
export const PWV_MM: Record<number, number> = { 5: 0.16, 25: 0.38, 50: 0.75, 75: 1.81, 95: 5.21 };

/** Unpacks the (already gunzipped) bytes written by scripts/atlast-sensitivity/atmosphere.py. */
export function decodeAtmosphere(bytes: Uint8Array): Atmosphere {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const magic = String.fromCharCode(...bytes.subarray(0, 4));
	if (magic !== 'ATM1') throw new Error('Not an atmosphere table');
	const n = view.getUint32(4, true);
	const m = view.getUint32(8, true);
	const f0 = view.getFloat64(12, true);
	const df = view.getFloat64(20, true);
	let at = 28;
	const percentiles: number[] = [];
	for (let j = 0; j < m; j++, at += 8) percentiles.push(view.getFloat64(at, true));

	const table = (): Float64Array[] => {
		const lo = view.getFloat64(at, true);
		const hi = view.getFloat64(at + 8, true);
		at += 16;
		const high = bytes.subarray(at, at + m * n);
		const low = bytes.subarray(at + m * n, at + 2 * m * n);
		at += 2 * m * n;
		const scale = (hi - lo) / 65535;
		const out: Float64Array[] = [];
		for (let j = 0; j < m; j++) {
			const col = new Float64Array(n);
			let q = 0;
			for (let i = 0; i < n; i++) {
				const z = (high[j * n + i] << 8) | low[j * n + i];
				q += z & 1 ? -((z + 1) >> 1) : z >> 1;
				col[i] = Math.exp(lo + q * scale);
			}
			out.push(col);
		}
		return out;
	};
	const tau = table();
	const tRj = table();
	// Upstream rescales the Rayleigh-Jeans sky temperature at zenith to the physical temperature
	// of the atmosphere before interpolating (ALMA Memo 602, around eq. 7-9).
	const tAtm = tRj.map((col, j) => col.map((t, i) => t / -Math.expm1(-tau[j][i])));
	return { f0, df, n, percentiles, tau, tAtm };
}

/** Gunzips `bytes` when they start with the gzip magic number, else returns them as they are. */
export async function gunzip(bytes: Uint8Array): Promise<Uint8Array> {
	if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes;
	const stream = new Blob([bytes as BlobPart])
		.stream()
		.pipeThrough(new DecompressionStream('gzip'));
	return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** First and last grid frequency, GHz. */
export const gridRange = (atm: Atmosphere): [number, number] => [
	atm.f0,
	atm.f0 + (atm.n - 1) * atm.df
];

/**
 * Zenith opacity and atmosphere temperature at `fGHz` and `percentile`, linear in both like
 * upstream's RegularGridInterpolator. Both are clamped to the grid.
 */
export function atmosphereAt(
	atm: Atmosphere,
	fGHz: number,
	percentile: number
): { tauZ: number; tAtm: number } {
	const x = Math.min(Math.max((fGHz - atm.f0) / atm.df, 0), atm.n - 1);
	const i = Math.min(Math.floor(x), atm.n - 2);
	const u = x - i;
	const ps = atm.percentiles;
	const p = Math.min(Math.max(percentile, ps[0]), ps[ps.length - 1]);
	let j = 0;
	while (j < ps.length - 2 && p > ps[j + 1]) j++;
	const v = (p - ps[j]) / (ps[j + 1] - ps[j]);
	const bilinear = (cols: Float64Array[]) =>
		(1 - v) * ((1 - u) * cols[j][i] + u * cols[j][i + 1]) +
		v * ((1 - u) * cols[j + 1][i] + u * cols[j + 1][i + 1]);
	return { tauZ: bilinear(atm.tau), tAtm: bilinear(atm.tAtm) };
}

/** Precipitable water vapour (mm) at a percentile, interpolated in log PWV between the profiles. */
export function pwvAt(percentile: number): number {
	const ps = Object.keys(PWV_MM).map(Number);
	const p = Math.min(Math.max(percentile, ps[0]), ps[ps.length - 1]);
	let j = 0;
	while (j < ps.length - 2 && p > ps[j + 1]) j++;
	const v = (p - ps[j]) / (ps[j + 1] - ps[j]);
	return Math.exp((1 - v) * Math.log(PWV_MM[ps[j]]) + v * Math.log(PWV_MM[ps[j + 1]]));
}

/** Water vapour at a percentile, e.g. "0.38 mm"; "≈" marks values between the five profiles. */
export function formatPwv(percentile: number): string {
	const mm = `${pwvAt(percentile).toFixed(2)} mm`;
	return percentile in PWV_MM ? mm : `≈${mm}`;
}
