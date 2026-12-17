<!--
	One category over the years: the chosen country as a solid line, the EU-27 average dashed,
	and the chosen year marked. Gaps in the data stay gaps. Drawn at the container's width.
-->
<script lang="ts">
	import { linear, niceTicks } from '#lib/plot.js';
	import Axis from '#lib/ui/Axis.svelte';
	import type { Series } from '#lib/government-finances/schema.js';

	let {
		firstYear,
		country,
		eu,
		year,
		format: tick,
		label
	}: {
		firstYear: number;
		country: Series;
		eu: Series;
		year: number;
		/** A short axis label. */
		format: (v: number) => string;
		/** What is drawn, for screen readers. */
		label: string;
	} = $props();

	let width = $state(720);
	const H = 220;
	const L = $derived(width < 480 ? 52 : 64);
	const R = 12;
	const T = 10;
	const B = 26;

	const values = $derived([...country, ...eu].filter((v): v is number => v !== null));
	const lo = $derived(Math.min(0, ...values));
	const hi = $derived(Math.max(...values, 0) * 1.05 || 1);
	const lastYear = $derived(firstYear + country.length - 1);
	const x = $derived(linear(firstYear, lastYear, L, width - R));
	const y = $derived(linear(lo, hi, H - B, T));
	const yTicks = $derived(niceTicks(lo, hi, 4));
	const xTicks = $derived(
		niceTicks(firstYear, lastYear, width < 480 ? 3 : 6).filter(Number.isInteger)
	);

	/** Path with a break wherever a year is missing. */
	function path(s: Series): string {
		let d = '';
		let pen = false;
		s.forEach((v, i) => {
			if (v === null) {
				pen = false;
				return;
			}
			d += `${pen ? 'L' : 'M'}${x(firstYear + i).toFixed(1)},${y(v).toFixed(1)}`;
			pen = true;
		});
		return d;
	}

	const i = $derived(year - firstYear);
	const now = $derived(country[i] ?? null);
</script>

<div class="gf-trend" bind:clientWidth={width} data-testid="trend-chart">
	<svg {width} height={H} role="img" aria-label={label}>
		<Axis
			side="left"
			ticks={yTicks}
			scale={y}
			at={L}
			from={T}
			to={H - B}
			format={tick}
			grid={[L, width - R]}
		/>
		<Axis
			side="bottom"
			ticks={xTicks}
			scale={x}
			at={H - B}
			from={L}
			to={width - R}
			format={String}
		/>
		<line class="year" x1={x(year)} x2={x(year)} y1={T} y2={H - B} />
		<path class="eu" d={path(eu)} />
		<path class="me" d={path(country)} />
		{#each country as v, k (k)}
			{#if v !== null && (country[k - 1] ?? null) === null && (country[k + 1] ?? null) === null}
				<circle class="lone" cx={x(firstYear + k)} cy={y(v)} r="2.5" />
			{/if}
		{/each}
		{#if now !== null}<circle class="now" cx={x(year)} cy={y(now)} r="5" />{/if}
	</svg>
</div>

<style>
	.gf-trend {
		width: 100%;
	}
	svg {
		display: block;
		font-size: 11px;
	}
	.me {
		fill: none;
		stroke: var(--accent);
		stroke-width: 2.5;
	}
	.eu {
		fill: none;
		stroke: var(--text);
		stroke-width: 1.5;
		stroke-dasharray: 4 3;
	}
	.year {
		stroke: var(--border-strong);
		stroke-dasharray: 2 3;
	}
	.now,
	.lone {
		fill: var(--accent);
	}
</style>
