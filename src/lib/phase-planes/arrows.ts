/** The direction field: a grid of equal-length arrows, each with its log speed. */
import type { Box, Field } from './ode';

export interface Arrow {
	x: number;
	y: number;
	/** Unit direction. */
	ux: number;
	uy: number;
	speed: number;
}

export interface ArrowGrid {
	arrows: Arrow[];
	/** Smallest and largest finite non-zero speed, for the legend. */
	min: number;
	max: number;
}

/** Arrows at the centres of an `n`-across grid of square cells over `box`. */
export function arrowGrid(field: Field, box: Box, n = 20): ArrowGrid {
	const w = box.maxX - box.minX;
	const h = box.maxY - box.minY;
	const cell = w / n;
	const ny = Math.max(1, Math.round(h / cell));
	const out = new Float64Array(2);
	const arrows: Arrow[] = [];
	let min = Infinity;
	let max = 0;
	for (let j = 0; j < ny; j++)
		for (let i = 0; i < n; i++) {
			const x = box.minX + (i + 0.5) * cell;
			const y = box.minY + (j + 0.5) * (h / ny);
			field(x, y, out);
			const speed = Math.hypot(out[0], out[1]);
			if (!Number.isFinite(speed) || speed === 0) continue;
			arrows.push({ x, y, ux: out[0] / speed, uy: out[1] / speed, speed });
			min = Math.min(min, speed);
			max = Math.max(max, speed);
		}
	return { arrows, min: Number.isFinite(min) ? min : 0, max };
}

/** Position of `speed` on the log scale from `min` to `max`, in [0, 1]. */
export function speedLevel(speed: number, min: number, max: number): number {
	if (!(max > min) || !(min > 0)) return 1;
	const u = Math.log(speed / min) / Math.log(max / min);
	return Math.min(1, Math.max(0, u));
}
