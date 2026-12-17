<!--
	Every country's value for one category in one year, largest first: a dot per country on a
	shared scale, the chosen country in the accent colour and the EU-27 average as a dashed line.
	Drawn at the container's pixel width so the names stay readable on a phone.
-->
<script lang="ts">
	import { linear, niceTicks } from '#lib/plot.js';
	import { shortName, type RankRow } from '#lib/government-finances/view.js';

	let {
		rows,
		chosen,
		eu,
		format,
		tick,
		label
	}: {
		rows: RankRow[];
		chosen: string;
		eu: { value: number; members: number } | null;
		format: (v: number) => string;
		/** A short axis label. */
		tick: (v: number) => string;
		/** What is ranked, for screen readers. */
		label: string;
	} = $props();

	let width = $state(720);
	const ROW = 17;
	const TOP = 22;
	const NAME = $derived(width < 480 ? 84 : 104);
	const VALUE = 72;
	const height = $derived(TOP + rows.length * ROW + 6);

	const max = $derived(Math.max(eu?.value ?? 0, ...rows.map((r) => r.value), 0));
	const min = $derived(Math.min(0, ...rows.map((r) => r.value)));
	const x = $derived(linear(min, max || 1, NAME + 8, width - VALUE));
	const ticks = $derived(niceTicks(min, max || 1, width < 480 ? 3 : 5));
</script>

<div class="gf-rank" bind:clientWidth={width} data-testid="rank-chart">
	<svg {width} {height} role="img" aria-label={label}>
		{#each ticks as t (t)}
			<line class="grid" x1={x(t)} x2={x(t)} y1={TOP - 6} y2={height - 4} />
			<text class="tick" x={x(t)} y={12} text-anchor="middle">{tick(t)}</text>
		{/each}
		{#if eu}
			<line class="eu" x1={x(eu.value)} x2={x(eu.value)} y1={TOP - 6} y2={height - 4} />
		{/if}
		{#each rows as r, k (r.id)}
			{@const y = TOP + k * ROW + ROW / 2}
			{@const me = r.id === chosen}
			<g class:me data-testid={me ? 'rank-chosen' : undefined}>
				<text class="name" x={NAME} y={y + 4} text-anchor="end">{shortName(r.id, r.name)}</text>
				<line class="stem" x1={x(Math.max(0, min))} x2={x(r.value)} y1={y} y2={y} />
				<circle cx={x(r.value)} cy={y} r={me ? 5 : 3.5} />
				{#if me}<text class="val" x={x(r.value) + 9} y={y + 4}>{format(r.value)}</text>{/if}
			</g>
		{/each}
	</svg>
	{#if eu}
		<p class="gf-key">
			<svg width="18" height="10" aria-hidden="true"
				><line x1="1" x2="17" y1="5" y2="5" class="eu" /></svg
			>
			EU average {format(eu.value)}{eu.members < 27
				? ` (${eu.members} of 27 members with data)`
				: ''}
		</p>
	{/if}
</div>

<style>
	.gf-rank {
		width: 100%;
	}
	svg {
		display: block;
		font-size: 12px;
	}
	.grid {
		stroke: var(--border);
	}
	.tick {
		fill: var(--text-muted);
		font-size: 11px;
	}
	.eu {
		stroke: var(--text);
		stroke-width: 1.5;
		stroke-dasharray: 4 3;
	}
	.name {
		fill: var(--text-muted);
	}
	.stem {
		stroke: var(--border-strong);
		stroke-width: 1;
		opacity: 0.6;
	}
	circle {
		fill: var(--text-muted);
	}
	.me .name,
	.me .val {
		fill: var(--text);
		font-weight: 700;
	}
	.me circle {
		fill: var(--accent);
	}
	.me .stem {
		stroke: var(--accent);
		opacity: 1;
		stroke-width: 2;
	}
	.gf-key {
		display: flex;
		align-items: center;
		gap: var(--sp-1);
		margin: var(--sp-1) 0 0;
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
</style>
