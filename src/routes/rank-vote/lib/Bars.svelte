<script lang="ts">
	// Sorted horizontal bars with the value printed on each, an optional line
	// (majority, quota) and, in round charts, the part gained that round.
	import { Legend } from '#lib/ui/index.js';
	import { fmt } from '#lib/rank-vote/methods.js';
	import type { BarChart } from '#lib/rank-vote/charts.js';

	let { chart, caption = true }: { chart: BarChart; caption?: boolean } = $props();

	// Each bar has the full width under its name and value
	const pct = (v: number) => `${(100 * v) / chart.max}%`;
	const share = (v: number) => `${Math.round((100 * v) / chart.max)}%`;
	const label = (v: number) =>
		chart.unit === 'score'
			? fmt(Math.round(v * 100) / 100)
			: chart.unit === 'share'
				? `${share(v)} (${fmt(v)})`
				: `${fmt(v)} (${share(v)})`;
	let gains = $derived(chart.bars.some((b) => b.gained));
</script>

<figure class="rv-bars">
	{#if caption}<figcaption>{chart.title}</figcaption>{/if}
	{#if gains}
		<Legend
			label="Bar parts"
			items={[
				{ key: 'held', label: 'Held', colour: 'var(--data-1)' },
				{ key: 'gained', label: 'Gained this round', colour: 'var(--data-2)' }
			]}
		/>
	{/if}
	<ul>
		{#each chart.bars as bar (bar.index)}
			<li class:out={bar.out}>
				<span class="name">{bar.label}</span>
				<span class="value"
					>{bar.value ? label(bar.value) : ''}{bar.elected
						? `${bar.value ? ' · ' : ''}elected`
						: bar.out
							? `${bar.value ? ' · ' : ''}out`
							: ''}</span
				>
				<span class="track">
					{#if bar.value}
						<span class="fill" style:width={pct(bar.value - (bar.gained ?? 0))}></span>
						{#if bar.gained}<span class="gain" style:width={pct(bar.gained)}></span>{/if}
					{/if}
					{#if chart.line}
						<span class="line" style:left={pct(chart.line.value)} aria-hidden="true"></span>
					{/if}
				</span>
			</li>
		{/each}
	</ul>
	{#if chart.line}
		<p class="key">
			<span class="swatch" aria-hidden="true"></span>{chart.line.label}: {fmt(chart.line.value)}
		</p>
	{/if}
</figure>

<style>
	figure {
		margin: 0;
		display: grid;
		gap: var(--sp-1);
		min-width: 0;
	}
	figcaption {
		font-size: var(--text-sm);
		font-weight: 600;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--sp-2);
	}
	li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) max-content;
		gap: 2px var(--sp-2);
		align-items: baseline;
	}
	.name {
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
	}
	.track {
		grid-column: 1 / -1;
		position: relative;
		display: flex;
		gap: 2px;
		height: 0.75rem;
	}
	.fill,
	.gain {
		flex: none;
		height: 100%;
		border-radius: 0 4px 4px 0;
	}
	.fill {
		background: var(--data-1);
	}
	.gain {
		background: var(--data-2);
	}
	.out .fill {
		opacity: 0.4;
	}
	.out .name {
		color: var(--text-muted);
	}
	.line {
		position: absolute;
		top: -3px;
		bottom: -3px;
		border-left: 1px dashed var(--text-muted);
	}
	.value,
	.key {
		font-size: var(--text-xs);
		color: var(--text-muted);
		font-variant-numeric: tabular-nums;
	}
	.key {
		margin: 0;
		display: flex;
		align-items: center;
		gap: var(--sp-1);
	}
	.swatch {
		display: inline-block;
		height: 0.9rem;
		border-left: 1px dashed var(--text-muted);
	}
</style>
