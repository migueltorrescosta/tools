<script lang="ts">
	// The Results step. One winner: the answer with the charts and each method's
	// winner, then one method's full count. Several seats: the same for STV.
	// A one-line summary of the votes opens it.
	import { tick } from 'svelte';
	import { Answer, Button, Info, Panel, SegmentedControl } from '#lib/ui/index.js';
	import type { Profile } from '#lib/rank-vote/ballots.js';
	import type { MethodId, Outcome } from '#lib/rank-vote/count.js';
	import Charts from './Charts.svelte';
	import Methods from './Methods.svelte';
	import Seats from './Seats.svelte';
	import { HELP } from './help.js';

	let {
		profile,
		outcomes,
		answer,
		summary
	}: {
		profile: Profile;
		outcomes: Outcome[];
		answer: { headline: string; detail: string } | null;
		/** The votes in one line: how many, of what, from where. */
		summary: string;
	} = $props();

	const names = (idx: number[]) => idx.map((i) => profile.choices[i]).join(' and ');

	// Winners, each with the methods that elect them, most methods first
	let groups = $derived.by(() => {
		const byWinner = new Map<string, { winners: number[]; methods: Outcome[] }>();
		for (const o of outcomes) {
			const key = [...o.winners].sort((a, b) => a - b).join(',');
			const g = byWinner.get(key) ?? { winners: o.winners, methods: [] };
			g.methods.push(o);
			byWinner.set(key, g);
		}
		return [...byWinner.values()].sort((a, b) => b.methods.length - a.methods.length);
	});

	// How many methods elect the headline's winner
	let agreement = $derived.by(() => {
		const top = groups[0];
		if (!top || top.winners.length > 1) return '';
		return top.methods.length === outcomes.length
			? 'Every counting method agrees.'
			: `${top.methods.length} of ${outcomes.length} counting methods pick ${names(top.winners)}.`;
	});

	const VIEWS = [
		{ value: 'one', label: 'One winner' },
		{ value: 'seats', label: 'Several seats' }
	] as const;
	let view = $state<'one' | 'seats'>('one');

	let shown = $state<MethodId>('plurality');
	let countBox = $state<HTMLElement>();
	async function show(id: MethodId) {
		shown = id;
		await tick();
		countBox?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}
</script>

<div class="stack">
	<p class="hint" data-testid="votes-summary">{summary}</p>
	{#if profile.choices.length > 2}
		<SegmentedControl legend="Winners" hideLegend options={VIEWS} bind:value={view} />
	{/if}
	{#if view === 'seats' && profile.choices.length > 2}
		<Seats {profile} />
	{:else}
		<Panel>
			<div class="stack">
				<Answer headline={answer?.headline ?? 'No votes yet'} level={3}>
					<span role="status" data-testid="answer">{answer?.detail ?? ''}</span>{#if answer}<Info
							topic={HELP.methods}
						/>{/if}
				</Answer>
				{#if agreement}<p class="hint" data-testid="agreement">{agreement}</p>{/if}
				<Charts {profile} />
				<section class="stack" aria-labelledby="rv-winners-title">
					<h4 id="rv-winners-title">Winner by counting method</h4>
					<ul class="rv-winners" aria-label="Winners by method">
						{#each groups as g (g.methods[0].method.id)}
							<li>
								<strong
									>{g.winners.length > 1 ? `Tie: ${names(g.winners)}` : names(g.winners)}</strong
								>
								<span class="rv-count">· {g.methods.length} of {outcomes.length} methods</span>
								<span class="rv-method-links">
									{#each g.methods as o, k (o.method.id)}<Button
											variant="link"
											tooltip="Show the full count"
											onclick={() => show(o.method.id)}>{o.method.name}</Button
										>{k < g.methods.length - 1 ? ', ' : ''}{/each}
								</span>
							</li>
						{/each}
					</ul>
				</section>
			</div>
		</Panel>

		<div bind:this={countBox} class="rv-anchor">
			<Panel title="Count by method" level={3}>
				<Methods {profile} {outcomes} bind:shown />
			</Panel>
		</div>
	{/if}
</div>

<style>
	h4 {
		margin: 0;
		font-size: var(--text-base);
	}

	.rv-winners {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--sp-2);
	}

	.rv-count {
		color: var(--text-muted);
		font-size: var(--text-sm);
	}

	.rv-method-links {
		display: block;
		font-size: var(--text-sm);
	}

	.rv-anchor {
		scroll-margin-top: var(--sp-5);
	}
</style>
