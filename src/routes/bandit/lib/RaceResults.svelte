<!--
	The race: mean pseudo-regret with a band over runs and the Lai–Robbins line, then the share of
	pulls on the best arm.
-->
<script lang="ts">
	import { laiRobbins } from '#lib/bandit/instance.js';
	import { POLICY_NAMES } from '#lib/bandit/policies.js';
	import type { RaceSummary } from '#lib/bandit/simulate.js';
	import type { AxisMode } from '#lib/bandit/state.js';
	import { dataColour, linePath } from '#lib/plot.js';
	import { Answer, Legend, Panel, SegmentedControl } from '#lib/ui/index.js';
	import Frame from './Frame.svelte';
	import { HELP } from './help';

	let {
		summary,
		means,
		horizon,
		running,
		axis = $bindable()
	}: {
		summary: RaceSummary;
		means: readonly number[];
		horizon: number;
		running: boolean;
		axis: AxisMode;
	} = $props();

	const log = $derived(axis === 'log');
	const lr = $derived(laiRobbins(means));
	const bound = $derived(summary.times.map((t) => lr * Math.log(t)));
	const yMax = $derived(
		Math.max(1, ...summary.series.flatMap((s) => s.hi), ...(lr > 0 ? [bound.at(-1) ?? 0] : []))
	);
	const colour = (i: number) => dataColour(i);
	const ranked = $derived(
		[...summary.series].sort((a, b) => (a.mean.at(-1) ?? 0) - (b.mean.at(-1) ?? 0))
	);
	const fmt = (v: number) => v.toLocaleString('en', { maximumFractionDigits: 1 });
	const headline = $derived(
		ranked.length
			? `${POLICY_NAMES[ranked[0].id]} has the least regret: ${fmt(ranked[0].mean.at(-1) ?? 0)} after ${horizon.toLocaleString('en')} pulls`
			: ''
	);

	function band(sx: (v: number) => number, sy: (v: number) => number, lo: number[], hi: number[]) {
		const t = summary.times;
		const top = t.map((x, i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(hi[i]).toFixed(1)}`);
		const bottom = t.map((x, i) => `L${sx(x).toFixed(1)},${sy(lo[i]).toFixed(1)}`).reverse();
		return `${top.join('')}${bottom.join('')}Z`;
	}

	const legend = $derived([
		...summary.series.map((s, i) => ({ key: s.id, label: POLICY_NAMES[s.id], colour: colour(i) })),
		...(lr > 0
			? [{ key: 'lr', label: 'Lai–Robbins bound', colour: 'var(--text-muted)', dashed: true }]
			: [])
	]);
	const xs = $derived({
		domain: [log ? 1 : 0, horizon] as [number, number],
		title: 'Pulls',
		log
	});
	const regretLabel = $derived(
		`Mean pseudo-regret over ${summary.runs} runs against pulls. ` +
			ranked.map((s) => `${POLICY_NAMES[s.id]} ends at ${fmt(s.mean.at(-1) ?? 0)}`).join('; ') +
			(lr > 0 ? `; the Lai–Robbins bound reaches ${fmt(bound.at(-1) ?? 0)}.` : '.')
	);
	const shareLabel = $derived(
		'Share of pulls on the best arm so far. ' +
			summary.series
				.map((s) => `${POLICY_NAMES[s.id]} ends at ${Math.round((s.bestShare.at(-1) ?? 0) * 100)}%`)
				.join('; ')
	);
</script>

<Panel title="Race results" info={HELP.race}>
	<div class="results" data-testid="race-results">
		<Answer {headline} data-testid="race-answer">
			Mean over {summary.runs}
			{summary.runs === 1 ? 'run' : 'runs'}{running ? ' so far' : ''}, every algorithm on the same
			rewards in each run. Lower is better.
		</Answer>
		<div class="controls">
			<SegmentedControl
				legend="Pulls axis"
				options={[
					{ value: 'linear', label: 'Linear' },
					{ value: 'log', label: 'Log' }
				]}
				bind:value={axis}
			/>
		</div>
		<Legend items={legend} label="Algorithms" />
		<Frame x={xs} y={{ domain: [0, yMax], title: 'Pseudo-regret' }} label={regretLabel}>
			{#snippet children({ sx, sy })}
				{#each summary.series as s, i (s.id)}
					<path class="band" d={band(sx, sy, s.lo, s.hi)} fill={colour(i)} />
				{/each}
				{#if lr > 0}
					<path
						class="bound"
						d={linePath(
							summary.times.map(sx),
							bound.map((b) => sy(b))
						)}
					/>
				{/if}
				{#each summary.series as s, i (s.id)}
					<path
						class="line"
						d={linePath(summary.times.map(sx), s.mean.map(sy))}
						stroke={colour(i)}
					/>
				{/each}
			{/snippet}
		</Frame>
		<Frame
			x={xs}
			y={{ domain: [0, 1], title: 'On best arm', format: (v) => `${Math.round(v * 100)}%` }}
			label={shareLabel}
			height={200}
		>
			{#snippet children({ sx, sy })}
				{#each summary.series as s, i (s.id)}
					<path
						class="line"
						d={linePath(summary.times.map(sx), s.bestShare.map(sy))}
						stroke={colour(i)}
					/>
				{/each}
			{/snippet}
		</Frame>
	</div>
</Panel>

<style>
	.results {
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
	}
	.band {
		opacity: 0.15;
		stroke: none;
	}
	.line {
		fill: none;
		stroke-width: 2;
	}
	.bound {
		fill: none;
		stroke: var(--text-muted);
		stroke-width: 1.5;
		stroke-dasharray: 5 4;
	}
</style>
