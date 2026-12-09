<!--
	Lines over rounds: one series per player or bot, x the round, y any value. Hand-rolled SVG.
-->
<script lang="ts" module>
	export interface Series {
		key: string | number;
		label: string;
		colour: string;
		/** One value per round from round 0; shorter series stop early. */
		values: readonly number[];
		/** Drawn thicker, e.g. you. */
		strong?: boolean;
		dashed?: boolean;
	}
</script>

<script lang="ts">
	import { formatTick, linePath, linear, niceTicks } from '#lib/plot.js';
	import { Axis, Legend } from '#lib/ui/index.js';

	let {
		series,
		rounds,
		yMax,
		xTitle,
		yTitle,
		label,
		legend,
		format = formatTick,
		height = 260
	}: {
		series: readonly Series[];
		/** The last round on the x axis. */
		rounds: number;
		yMax: number;
		xTitle: string;
		yTitle: string;
		/** What the chart shows, for screen readers. */
		label: string;
		/** What the legend keys. */
		legend: string;
		format?: (v: number) => string;
		height?: number;
	} = $props();

	let shown = $state(640);
	const W = $derived(Math.round(Math.min(768, Math.max(300, shown))));
	const box = $derived({ left: 56, right: W - 16, top: 12, bottom: height - 44 });
	const sx = $derived(linear(0, Math.max(1, rounds), box.left, box.right));
	const sy = $derived(linear(0, yMax, box.bottom, box.top));
	const xTicks = $derived(
		niceTicks(0, Math.max(1, rounds), Math.min(8, Math.max(1, rounds))).filter(Number.isInteger)
	);
</script>

<div class="frame" bind:clientWidth={shown}>
	<svg viewBox="0 0 {W} {height}" role="img" aria-label={label}>
		<Axis
			side="bottom"
			ticks={xTicks}
			scale={sx}
			at={box.bottom}
			from={box.left}
			to={box.right}
			format={(v) => String(v)}
			title={xTitle}
			grid={[box.top, box.bottom]}
		/>
		<Axis
			side="left"
			ticks={niceTicks(0, yMax, 5)}
			scale={sy}
			at={box.left}
			from={box.bottom}
			to={box.top}
			{format}
			title={yTitle}
			grid={[box.left, box.right]}
		/>
		{#each series as s (s.key)}
			<path
				d={linePath(
					s.values.map((_, i) => sx(i)),
					s.values.map((v) => sy(v))
				)}
				stroke={s.colour}
				stroke-width={s.strong ? 3.5 : 2}
				stroke-dasharray={s.dashed ? '5 4' : undefined}
				fill="none"
				stroke-linejoin="round"
			/>
			{#if s.values.length === 1}
				<circle cx={sx(0)} cy={sy(s.values[0])} r="3" fill={s.colour} />
			{/if}
		{/each}
	</svg>
	<Legend
		label={legend}
		items={series.map((s) => ({ key: s.key, label: s.label, colour: s.colour, dashed: s.dashed }))}
	/>
</div>

<style>
	.frame {
		max-width: 48rem;
		min-width: 0;
		display: grid;
		gap: var(--sp-2);
	}
	svg {
		width: 100%;
		height: auto;
		display: block;
		overflow: visible;
	}
</style>
