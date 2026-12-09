<!-- How each model's score changes as more of the data is fitted. -->
<script lang="ts">
	import { linePath } from '#lib/plot.js';
	import Frame from './Frame.svelte';

	export interface SweepLine {
		key: string;
		name: string;
		colour: string;
		/** One value per cut-off, NaN while it is computing. */
		values: number[];
	}

	let {
		xs,
		lines,
		current,
		marker,
		xTitle,
		yTitle
	}: {
		/** The last x fitted at each cut-off. */
		xs: readonly number[];
		lines: readonly SweepLine[];
		/** x of the cut-off shown above. */
		current: number;
		/** The true turning point, for generated data. */
		marker: number | null;
		xTitle: string;
		yTitle: string;
	} = $props();

	const domain = $derived.by((): [number, number] => {
		const lo = Math.min(...xs, marker ?? Infinity);
		const hi = Math.max(...xs, marker ?? -Infinity);
		const pad = (hi - lo) * 0.03 || 1;
		return [lo - pad, hi + pad];
	});
	const label = $derived(
		`${yTitle} of ${lines.map((l) => l.name).join(', ')} against the last x fitted, at ${xs.length} cut-offs.`
	);
</script>

<Frame x={domain} y={[0, 1]} {xTitle} {yTitle} {label} height={220}>
	{#snippet children({ sx, sy, box })}
		{#if marker !== null}
			<line class="marker" x1={sx(marker)} x2={sx(marker)} y1={box.top} y2={box.bottom} />
			<text class="marker-label" x={sx(marker) + 4} y={box.top + 12}>true turning point</text>
		{/if}
		<line class="current" x1={sx(current)} x2={sx(current)} y1={box.top} y2={box.bottom} />
		{#each lines as l (l.key)}
			<path
				class="line"
				d={linePath(
					xs.map((v) => sx(v)),
					l.values.map((v) => sy(v))
				)}
				style:stroke={l.colour}
			/>
			{#each l.values as v, i (i)}
				{#if Number.isFinite(v)}<circle
						cx={sx(xs[i])}
						cy={sy(v)}
						r="3"
						style:fill={l.colour}
					/>{/if}
			{/each}
		{/each}
	{/snippet}
</Frame>

<style>
	.line {
		fill: none;
		stroke-width: 2;
	}
	.current {
		stroke: var(--text);
		stroke-width: 1.5;
	}
	.marker {
		stroke: var(--text-muted);
		stroke-dasharray: 5 4;
	}
	.marker-label {
		fill: var(--text-muted);
		font-size: 11px;
	}
</style>
