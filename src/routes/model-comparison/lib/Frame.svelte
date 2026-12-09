<!--
	A plot frame: axes, grid and linear scales; the marks are drawn by `children`,
	which gets the scales and the plot box (clip the marks to it with `clip`).
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { formatTick, linear, niceTicks } from '#lib/plot.js';
	import { Axis } from '#lib/ui/index.js';

	type Scale = (v: number) => number;
	export interface Box {
		left: number;
		right: number;
		top: number;
		bottom: number;
	}

	const uid = $props.id();

	let {
		x,
		y,
		xTitle,
		yTitle,
		label,
		height = 280,
		children
	}: {
		x: [number, number];
		y: [number, number];
		xTitle: string;
		yTitle: string;
		/** What the chart shows, for screen readers. */
		label: string;
		height?: number;
		children: Snippet<[{ sx: Scale; sy: Scale; box: Box; clip: string }]>;
	} = $props();

	// Draw at the width it is shown, so text keeps its size on a phone and on a wide screen.
	let shown = $state(640);
	const W = $derived(Math.round(Math.min(900, Math.max(300, shown))));
	const box = $derived({ left: 58, right: W - 12, top: 10, bottom: height - 44 });
	const sx = $derived(linear(x[0], x[1], box.left, box.right));
	const sy = $derived(linear(y[0], y[1], box.bottom, box.top));
	const clip = `clip-${uid}`;
</script>

<div class="frame" bind:clientWidth={shown}>
	<svg class="chart" viewBox="0 0 {W} {height}" role="img" aria-label={label}>
		<defs>
			<clipPath id={clip}>
				<rect x={box.left} y={box.top} width={box.right - box.left} height={box.bottom - box.top} />
			</clipPath>
		</defs>
		<Axis
			side="bottom"
			ticks={niceTicks(x[0], x[1], W < 420 ? 4 : 6)}
			scale={sx}
			at={box.bottom}
			from={box.left}
			to={box.right}
			format={formatTick}
			title={xTitle}
			grid={[box.top, box.bottom]}
		/>
		<Axis
			side="left"
			ticks={niceTicks(y[0], y[1], 5)}
			scale={sy}
			at={box.left}
			from={box.bottom}
			to={box.top}
			format={formatTick}
			title={yTitle}
			grid={[box.left, box.right]}
		/>
		{@render children({ sx, sy, box, clip: `url(#${clip})` })}
	</svg>
</div>

<style>
	.frame {
		min-width: 0;
	}
	.chart {
		width: 100%;
		height: auto;
		display: block;
		overflow: visible;
	}
</style>
