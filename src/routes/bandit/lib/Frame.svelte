<!--
	A plot frame: axes, grid and two scales, the x one linear or log. `children` draws the marks
	with the scales it gets.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { formatTick, linear, niceTicks } from '#lib/plot.js';
	import { Axis } from '#lib/ui/index.js';

	type Scale = (v: number) => number;

	let {
		x,
		y,
		label,
		height = 260,
		children
	}: {
		x: { domain: [number, number]; title: string; log?: boolean };
		y: { domain: [number, number]; title: string; format?: (v: number) => string };
		/** What the chart shows, for screen readers. */
		label: string;
		height?: number;
		children: Snippet<
			[{ sx: Scale; sy: Scale; box: { left: number; right: number; top: number; bottom: number } }]
		>;
	} = $props();

	// Drawn at the width it is shown, so text keeps its size on a phone and on a wide screen.
	let shown = $state(640);
	const W = $derived(Math.round(Math.min(768, Math.max(280, shown))));
	const box = $derived({ left: 52, right: W - 14, top: 10, bottom: height - 44 });
	const sx = $derived.by((): Scale => {
		if (!x.log) return linear(x.domain[0], x.domain[1], box.left, box.right);
		const f = linear(Math.log10(x.domain[0]), Math.log10(x.domain[1]), box.left, box.right);
		return (v) => f(Math.log10(Math.max(v, x.domain[0])));
	});
	const sy = $derived(linear(y.domain[0], y.domain[1], box.bottom, box.top));
	const xTicks = $derived.by(() => {
		if (!x.log) return niceTicks(x.domain[0], x.domain[1], W < 420 ? 4 : 6);
		const out: number[] = [];
		for (let v = 1; v <= x.domain[1]; v *= 10) if (v >= x.domain[0]) out.push(v);
		return out;
	});
	const fmtX = (v: number) => (v >= 1000 ? `${v / 1000}k` : formatTick(v));
</script>

<div class="frame" bind:clientWidth={shown}>
	<svg class="chart" viewBox="0 0 {W} {height}" role="img" aria-label={label}>
		<Axis
			side="bottom"
			ticks={xTicks}
			scale={sx}
			at={box.bottom}
			from={box.left}
			to={box.right}
			format={fmtX}
			title={x.title}
			grid={[box.top, box.bottom]}
		/>
		<Axis
			side="left"
			ticks={niceTicks(y.domain[0], y.domain[1], 4)}
			scale={sy}
			at={box.left}
			from={box.bottom}
			to={box.top}
			format={y.format ?? formatTick}
			title={y.title}
			grid={[box.left, box.right]}
		/>
		{@render children({ sx, sy, box })}
	</svg>
</div>

<style>
	.frame {
		max-width: 48rem;
		min-width: 0;
	}
	.chart {
		width: 100%;
		height: auto;
		display: block;
		overflow: visible;
	}
</style>
