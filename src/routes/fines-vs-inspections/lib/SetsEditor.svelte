<!-- The parameter sets: one row each, with the value of a lie computed as you type. -->
<script lang="ts">
	import { lieValue, weight } from '#lib/fines-vs-inspections/model.js';
	import { DEFAULT_SET_BEHAVIOUR } from '#lib/fines-vs-inspections/presets.js';
	import { BASELINE, type ParamSet, type Population } from '#lib/fines-vs-inspections/types.js';
	import type { Snippet } from 'svelte';
	import { Alert, Button, Field, NumberInput, Panel, ScrollEdges } from '#lib/ui/index.js';
	import EqFold from './EqFold.svelte';
	import { num } from './format';
	import { HELP } from './help';

	let {
		sets = $bindable(),
		population,
		problems,
		tail
	}: {
		sets: ParamSet[];
		population: Population;
		problems: string[];
		/** The page's closing lines, when this is its last box. */
		tail?: Snippet;
	} = $props();

	function add() {
		sets.push({
			label: `Set ${sets.length + 1}`,
			q: 0.5,
			F: sets.at(-1)?.F ?? 10,
			...DEFAULT_SET_BEHAVIOUR
		});
	}
	const learner = $derived(population.behaviour === 'learner');
</script>

<Panel title="Parameter sets" info={HELP.sets}>
	<ScrollEdges>
		<table class="sets" data-testid="sets">
			<thead>
				<tr>
					<th scope="col">Label</th>
					<th scope="col">q</th>
					<th scope="col">Fine F</th>
					{#if !learner}<th scope="col">γ</th><th scope="col">δ</th>{/if}
					<th scope="col">Moral shift</th>
					<th scope="col" class="out">Value of a lie</th>
					{#if !learner}<th scope="col" class="out">Weight w(q)</th>{/if}
					<th scope="col"><span class="sr-only">Remove</span></th>
				</tr>
			</thead>
			<tbody>
				{#each sets as set, i (i)}
					{@const w = weight(set.q, set.gamma, set.delta)}
					<tr>
						<td>
							<Field label="Label of set {i + 1}" hideLabel>
								{#snippet children(props)}
									<input
										class="control label"
										value={set.label}
										oninput={(e) => (set.label = e.currentTarget.value)}
										{...props}
									/>
								{/snippet}
							</Field>
						</td>
						<td
							><NumberInput
								hideLabel
								label="q of {set.label}"
								value={set.q}
								onchange={(v) => (set.q = v)}
							/></td
						>
						<td
							><NumberInput
								hideLabel
								label="Fine of {set.label}"
								value={set.F}
								onchange={(v) => (set.F = v)}
							/></td
						>
						{#if !learner}
							<td
								><NumberInput
									hideLabel
									label="γ of {set.label}"
									value={set.gamma}
									onchange={(v) => (set.gamma = v)}
								/></td
							>
							<td
								><NumberInput
									hideLabel
									label="δ of {set.label}"
									value={set.delta}
									onchange={(v) => (set.delta = v)}
								/></td
							>
						{/if}
						<td
							><NumberInput
								hideLabel
								label="Moral shift of {set.label}"
								value={set.moralShift}
								onchange={(v) => (set.moralShift = v)}
							/></td
						>
						<td class="out">{num(lieValue(set.q, population.R, set.F))}</td>
						{#if !learner}<td class="out">{num(w, 3)}</td>{/if}
						<td>
							<Button
								variant="ghost"
								size="sm"
								tooltip="Remove {set.label}"
								aria-label="Remove {set.label}"
								disabled={sets.length <= 1}
								onclick={() => sets.splice(i, 1)}><span aria-hidden="true">✕</span></Button
							>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</ScrollEdges>
	<div class="row">
		<Button size="sm" onclick={add} data-testid="add-set">Add set</Button>
		<span class="hint">Everyone plays a {BASELINE} game without inspection first.</span>
	</div>
	{#each problems as p, i (i)}<Alert tone="warning" live={false}>{p}</Alert>{/each}
	<EqFold
		keys={learner
			? ['payoff', 'lieValue', 'learner']
			: ['payoff', 'lieValue', 'weight', 'weighted', 'isoDeterrence']}
		summary={learner ? 'payoff, value of a lie, learning' : 'payoff, value of a lie, weighting'}
	/>
	{@render tail?.()}
</Panel>

<style>
	.sets {
		/* The hidden labels (sr-only, absolutely placed) stay inside the scrolled table. */
		position: relative;
		border-collapse: collapse;
		width: 100%;
		font-size: var(--text-sm);
	}
	th {
		text-align: left;
		font-weight: 600;
		padding: 0 var(--sp-1) var(--sp-1) 0;
		white-space: nowrap;
	}
	td {
		padding: 2px var(--sp-1) 2px 0;
		vertical-align: top;
	}
	td :global(input.control) {
		width: 6.5rem;
	}
	td :global(input.label) {
		width: 8rem;
	}
	.out {
		text-align: right;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
		padding-top: 8px;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--sp-2);
		margin: var(--sp-2) 0;
	}
</style>
