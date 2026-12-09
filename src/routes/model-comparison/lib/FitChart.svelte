<!-- The data, each model's posterior median curve and 90% credible band, past the data too. -->
<script lang="ts">
	import { linePath } from '#lib/plot.js';
	import Frame from './Frame.svelte';

	export interface Curve {
		key: string;
		name: string;
		colour: string;
		lo: ArrayLike<number>;
		mid: ArrayLike<number>;
		hi: ArrayLike<number>;
	}

	let {
		x,
		y,
		used,
		grid,
		curves,
		xEnd,
		truth,
		xTitle,
		yTitle
	}: {
		x: readonly number[];
		y: readonly number[];
		/** Points fitted: the first `used` by x. */
		used: number;
		grid: ArrayLike<number>;
		curves: readonly Curve[];
		/** Right end of the x axis. */
		xEnd: number;
		truth: { x: number[]; y: number[] } | null;
		xTitle: string;
		yTitle: string;
	} = $props();

	const xDomain = $derived.by((): [number, number] => {
		const lo = x[0];
		const hi = Math.max(xEnd, x[x.length - 1]);
		const pad = (hi - lo) * 0.02 || 1;
		return [lo - pad, hi + pad];
	});

	/** y range of the data and of the medians inside the x range (bands may run off it). */
	const yDomain = $derived.by((): [number, number] => {
		let lo = Math.min(...y);
		let hi = Math.max(...y);
		for (const c of curves)
			for (let g = 0; g < grid.length; g++)
				if (grid[g] <= xEnd && Number.isFinite(c.mid[g])) {
					lo = Math.min(lo, c.mid[g]);
					hi = Math.max(hi, c.mid[g]);
				}
		// Keep runaway extrapolations from flattening the data.
		const span = Math.max(...y) - Math.min(...y) || 1;
		lo = Math.max(lo, Math.min(...y) - 1.5 * span);
		hi = Math.min(hi, Math.max(...y) + 1.5 * span);
		if (Math.min(...y) >= 0 && lo > 0) lo = 0;
		const pad = (hi - lo) * 0.05 || 1;
		return [lo - (lo === 0 ? 0 : pad), hi + pad];
	});

	function band(c: Curve, sx: (v: number) => number, sy: (v: number) => number): string {
		const pts: string[] = [];
		for (let g = 0; g < grid.length; g++)
			if (Number.isFinite(c.hi[g])) pts.push(`${sx(grid[g]).toFixed(1)},${sy(c.hi[g]).toFixed(1)}`);
		for (let g = grid.length - 1; g >= 0; g--)
			if (Number.isFinite(c.lo[g])) pts.push(`${sx(grid[g]).toFixed(1)},${sy(c.lo[g]).toFixed(1)}`);
		return pts.join(' ');
	}

	const label = $derived(
		`${y.length} data points (${used} fitted) with the posterior median and 90% band of ${curves
			.map((c) => c.name)
			.join(', ')}.`
	);
</script>

<Frame x={xDomain} y={yDomain} {xTitle} {yTitle} {label} height={300}>
	{#snippet children({ sx, sy, box, clip })}
		{#if used < x.length || xEnd > x[x.length - 1]}
			{@const edge = sx(x[used - 1])}
			<rect
				class="beyond"
				x={edge}
				y={box.top}
				width={box.right - edge}
				height={box.bottom - box.top}
			/>
			<line class="edge" x1={edge} x2={edge} y1={box.top} y2={box.bottom} />
		{/if}
		<g clip-path={clip}>
			{#each curves as c (c.key)}
				<polygon class="band" points={band(c, sx, sy)} style:fill={c.colour} />
			{/each}
			{#if truth}
				<path class="truth" d={linePath(truth.x.map(sx), truth.y.map(sy))} />
			{/if}
			{#each curves as c (c.key)}
				<path
					class="mid"
					d={linePath(
						Array.from(grid, (g) => sx(g)),
						Array.from(c.mid, (v) => sy(v))
					)}
					style:stroke={c.colour}
				/>
			{/each}
			{#each x as xi, i (i)}
				<circle class="point" class:unused={i >= used} cx={sx(xi)} cy={sy(y[i])} r="3" />
			{/each}
		</g>
	{/snippet}
</Frame>

<style>
	.beyond {
		fill: var(--surface-2);
		opacity: 0.6;
	}
	.edge {
		stroke: var(--border-strong);
		stroke-dasharray: 3 3;
	}
	.band {
		opacity: 0.16;
		stroke: none;
	}
	.mid {
		fill: none;
		stroke-width: 2;
	}
	.truth {
		fill: none;
		stroke: var(--text-muted);
		stroke-width: 1.5;
		stroke-dasharray: 5 4;
	}
	.point {
		fill: var(--text);
		stroke: var(--surface);
		stroke-width: 1;
	}
	.point.unused {
		fill: var(--surface);
		stroke: var(--text-muted);
		stroke-width: 1.5;
	}
</style>
