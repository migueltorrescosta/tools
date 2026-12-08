<!--
	A plot frame: axes, grid and two scales, linear or log. The marks are drawn by `children`,
	which gets the scales, so each chart keeps only what it plots.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { formatTick, linear, niceTicks } from '#lib/plot.js';
	import { Axis } from '#lib/ui/index.js';

	export type Scale = (v: number) => number;
	export interface AxisSpec {
		domain: [number, number];
		title: string;
		log?: boolean;
		format?: (v: number) => string;
	}

	let {
		x,
		y,
		label,
		height = 260,
		diagonal = false,
		children
	}: {
		x: AxisSpec;
		y: AxisSpec;
		/** What the chart shows, for screen readers. */
		label: string;
		height?: number;
		/** A dashed y = x line, for charts of one quantity against another. */
		diagonal?: boolean;
		children: Snippet<
			[{ sx: Scale; sy: Scale; box: { left: number; right: number; top: number; bottom: number } }]
		>;
	} = $props();

	// Draw at the width it is shown, so text keeps its size on a phone and on a wide screen.
	let shown = $state(640);
	const W = $derived(Math.round(Math.min(768, Math.max(300, shown))));
	const box = $derived({ left: 56, right: W - 16, top: 12, bottom: height - 44 });
	const scale = (a: AxisSpec, r0: number, r1: number): Scale => {
		if (!a.log) return linear(a.domain[0], a.domain[1], r0, r1);
		const f = linear(Math.log10(a.domain[0]), Math.log10(a.domain[1]), r0, r1);
		return (v) => f(Math.log10(Math.max(v, a.domain[0] / 1e6)));
	};
	const ticks = (a: AxisSpec) => {
		if (!a.log) return niceTicks(a.domain[0], a.domain[1], 5);
		const out: number[] = [];
		for (let e = Math.floor(Math.log10(a.domain[0])); e <= Math.ceil(Math.log10(a.domain[1])); e++)
			for (const m of [1, 3]) {
				const v = m * 10 ** e;
				if (v >= a.domain[0] && v <= a.domain[1]) out.push(v);
			}
		return out;
	};
	const sx = $derived(scale(x, box.left, box.right));
	const sy = $derived(scale(y, box.bottom, box.top));
</script>

<div class="frame" bind:clientWidth={shown}>
	<svg class="chart" viewBox="0 0 {W} {height}" role="img" aria-label={label}>
		<Axis
			side="bottom"
			ticks={ticks(x)}
			scale={sx}
			at={box.bottom}
			from={box.left}
			to={box.right}
			format={x.format ?? formatTick}
			title={x.title}
			grid={[box.top, box.bottom]}
		/>
		<Axis
			side="left"
			ticks={ticks(y)}
			scale={sy}
			at={box.left}
			from={box.bottom}
			to={box.top}
			format={y.format ?? formatTick}
			title={y.title}
			grid={[box.left, box.right]}
		/>
		{#if diagonal}
			{@const end = Math.min(x.domain[1], y.domain[1])}
			<line class="diag" x1={sx(x.domain[0])} y1={sy(y.domain[0])} x2={sx(end)} y2={sy(end)} />
		{/if}
		{@render children({ sx, sy, box })}
	</svg>
</div>

<style>
	.frame {
		max-width: 48rem;
		min-width: 0;
	}
	.diag {
		stroke: var(--border-strong);
		stroke-dasharray: 4 4;
	}
	.chart {
		width: 100%;
		height: auto;
		display: block;
		overflow: visible;
	}
</style>
