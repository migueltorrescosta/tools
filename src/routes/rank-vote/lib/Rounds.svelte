<script lang="ts">
	// A round-by-round count: one round's bars (picked with the arrows, the last
	// round first) and, folded, every round as a table.
	import { Button, DataTable, type Column } from '#lib/ui/index.js';
	import { roundBars } from '#lib/rank-vote/charts.js';
	import { fmt, type Round } from '#lib/rank-vote/methods.js';
	import Bars from './Bars.svelte';

	let {
		choices,
		rounds,
		line,
		caption,
		bars = true
	}: {
		choices: string[];
		rounds: Round[];
		/** The line across a round's bars (majority, quota). */
		line: (round: Round) => { value: number; label: string };
		/** Names the rounds table. */
		caption: string;
		/** Off for counts whose rounds are not votes per choice (Borda points, last places). */
		bars?: boolean;
	} = $props();

	// New votes or a new method open on the last round; the arrows move it
	let round = $derived(rounds.length - 1);
	let shown = $derived(Math.max(0, Math.min(round, rounds.length - 1)));

	type RoundRow = Record<string, string | number>;
	let columns = $derived<Column<RoundRow>[]>([
		{ key: 'choice', label: 'Option' },
		...rounds.map((_, r) => ({ key: `r${r}`, label: `R${r + 1}`, align: 'right' as const }))
	]);
	let rows = $derived<RoundRow[]>(
		choices.map((choice, c) => {
			const row: RoundRow = { index: c, choice };
			rounds.forEach((rd, r) => {
				const gone = rounds
					.slice(0, r)
					.some((p) => p.eliminated.includes(c) || p.elected?.includes(c));
				const mark = rd.eliminated.includes(c)
					? ' (out)'
					: rd.elected?.includes(c)
						? ' (elected)'
						: '';
				row[`r${r}`] = gone ? '' : `${fmt(rd.counts[c])}${mark}`;
			});
			return row;
		})
	);
</script>

{#if rounds.length > 1}
	{#if bars}
		<div class="rv-round-picker">
			<Button
				size="sm"
				variant="ghost"
				disabled={shown === 0}
				aria-label="Previous round"
				tooltip="Previous round"
				onclick={() => (round = shown - 1)}>←</Button
			>
			<span aria-live="polite">Round {shown + 1} of {rounds.length}</span>
			<Button
				size="sm"
				variant="ghost"
				disabled={shown === rounds.length - 1}
				aria-label="Next round"
				tooltip="Next round"
				onclick={() => (round = shown + 1)}>→</Button
			>
		</div>
		<Bars chart={roundBars(choices, rounds, shown, line(rounds[shown]))} caption={false} />
	{/if}
	<details class="rv-rounds">
		<summary>Every round</summary>
		<DataTable {caption} hideCaption {columns} {rows} rowKey={(r) => r.index} />
	</details>
{/if}

<style>
	.rv-round-picker {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		font-size: var(--text-sm);
	}

	.rv-rounds {
		font-size: var(--text-sm);
	}

	.rv-rounds summary {
		cursor: pointer;
		color: var(--text-muted);
		margin-bottom: var(--sp-1);
	}
</style>
