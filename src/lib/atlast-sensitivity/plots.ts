/**
 * What the plots need, computed off the main thread by plots.worker.ts: the result against
 * frequency for the generic receiver and the chosen instrument, and against weather and
 * elevation at the chosen frequency.
 */
import type { Atmosphere } from './atmosphere.js';
import { coverage, fits, instrument } from './instruments.js';
import { effectiveSefd, sweep, type Setup } from './sensitivity.js';

/** Percentiles (rows) and elevations (columns) of the weather × elevation grid, steps of 5. */
export const GRID_PERCENTILES = Array.from({ length: 19 }, (_, i) => 5 + 5 * i);
export const GRID_ELEVATIONS = Array.from({ length: 13 }, (_, i) => 25 + 5 * i);

export interface Curve {
	f: Float64Array;
	sefd: Float64Array;
}

export interface PlotData {
	/** Generic receiver over 30–950 GHz (empty when the bandwidth doesn't fit). */
	generic: Curve;
	/** The chosen instrument, one curve per stretch of its coverage (empty for the generic one). */
	chosen: Curve[];
	/** Effective SEFD, row-major by percentile then elevation; empty when the band doesn't fit. */
	grid: Float64Array;
}

export function plotData(atm: Atmosphere, setup: Setup): PlotData {
	const generic = sweep(atm, { ...setup, instrument: 'Default' }, 30, 950);
	const inst = instrument(setup.instrument);
	const chosen =
		inst.id === 'Default' ||
		!(setup.bandwidth >= inst.bandwidth[0] && setup.bandwidth <= inst.bandwidth[1])
			? []
			: coverage(inst).map(([lo, hi]) => sweep(atm, setup, lo, hi));
	const grid = new Float64Array(
		fits(inst, setup.fGHz, setup.bandwidth) ? GRID_PERCENTILES.length * GRID_ELEVATIONS.length : 0
	);
	if (grid.length)
		GRID_PERCENTILES.forEach((percentile, r) =>
			GRID_ELEVATIONS.forEach((elevation, c) => {
				grid[r * GRID_ELEVATIONS.length + c] = effectiveSefd(atm, {
					...setup,
					percentile,
					elevation
				});
			})
		);
	return { generic, chosen, grid };
}

export interface PlotRequest {
	id: number;
	setup: Setup;
	/** Where the page loaded the atmosphere table from. */
	atmosphereUrl: string;
}
export type PlotResponse = { id: number; data: PlotData } | { id: number; error: string };
