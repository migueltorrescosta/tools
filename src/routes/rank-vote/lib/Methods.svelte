<script lang="ts">
	// One counting method's full count, picked from the methods that fit the ballots.
	import { DataTable, Select, type Column } from '#lib/ui/index.js';
	import type { Profile } from '#lib/rank-vote/ballots.js';
	import type { MethodId, Outcome } from '#lib/rank-vote/count.js';
	import { fmt, type CondorcetResult, type IRVResult } from '#lib/rank-vote/methods.js';
	import { headToHead } from '#lib/rank-vote/charts.js';
	import Matrix from './Matrix.svelte';
	import Rounds from './Rounds.svelte';

	let {
		profile,
		outcomes,
		shown = $bindable('plurality')
	}: { profile: Profile; outcomes: Outcome[]; shown?: MethodId } = $props();

	const names = (idx: number[]) => idx.map((i) => profile.choices[i]).join(' and ');
	let outcome = $derived(outcomes.find((o) => o.method.id === shown) ?? outcomes[0]);

	type ResultRow = { index: number; rank: string; text: string; score: string };
	let resultColumns = $derived<Column<ResultRow>[]>([
		{ key: 'rank', label: 'Rank', align: 'right' },
		{ key: 'text', label: 'Option' },
		...(outcome.method.score
			? [{ key: 'score' as const, label: outcome.method.score, align: 'right' as const }]
			: [])
	]);
	let resultRows = $derived(
		outcome.result.results.map((r) => ({
			index: r.index,
			rank: String(r.rank),
			text: r.text,
			score:
				r.display ??
				(r.eliminatedRound ? `out R${r.eliminatedRound} (${fmt(r.score)})` : fmt(r.score))
		}))
	);
	let rounds = $derived((outcome.result as IRVResult).rounds ?? []);
	// The full grid of pairs backs the methods that read it
	const PAIRWISE = ['copeland', 'minimax', 'schulze', 'ranked-pairs', 'kemeny'];
	let pairs = $derived(PAIRWISE.includes(outcome.method.id) ? headToHead(profile) : null);
	let condorcet = $derived(
		outcome.method.id === 'copeland' ? (outcome.result as CondorcetResult) : null
	);
	const half = (r: { counts: number[] }) => ({
		value: r.counts.reduce((a, b) => a + b, 0) / 2,
		label: 'Half the votes still counting'
	});
</script>

<div class="stack">
	<Select
		label="Show the count for"
		options={outcomes.map((o) => ({ value: o.method.id, label: o.method.name }))}
		bind:value={shown}
	/>
	<p class="rv-note">
		{outcome.method.rule}.
		<a href={outcome.method.ref} target="_blank" rel="noopener">How {outcome.method.name} works</a>
	</p>
	<DataTable
		caption={outcome.method.name}
		hideCaption
		columns={resultColumns}
		rows={resultRows}
		rowKey={(r) => r.index}
	/>
	<Rounds
		choices={profile.choices}
		{rounds}
		line={half}
		caption="{outcome.method.name} per round"
		bars={['irv', 'two-round'].includes(outcome.method.id)}
	/>
	{#if pairs}<Matrix matrix={pairs} choices={profile.choices} />{/if}
	{#if outcome.result.tie}
		<p class="rv-note">
			Tie: {names(outcome.result.tie)}. A tie for last place could not be broken, and how it is
			broken changes the winner.
		</p>
	{/if}
	{#if condorcet}
		<p class="rv-note">
			{#if condorcet.condorcetWinner !== null}
				Condorcet winner: {profile.choices[condorcet.condorcetWinner]}
			{:else if condorcet.cycle}
				No Condorcet winner: the head-to-head wins go round in a circle.
			{:else}
				No Condorcet winner: some head-to-head contests are tied.
			{/if}
		</p>
	{/if}
</div>

<style>
	.rv-note {
		margin: 0;
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
</style>
