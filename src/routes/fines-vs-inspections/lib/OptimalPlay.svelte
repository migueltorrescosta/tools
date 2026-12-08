<!--
	Where lying pays: over inspection probability and fine, the best answer after seeing more dots
	on the unpaid side, for a risk-neutral or loss-averse player who misreads the dots with chance ε.
-->
<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { belief, optimalPlay } from '#lib/fines-vs-inspections/model.js';
	import type { ParamSet } from '#lib/fines-vs-inspections/types.js';
	import { dataColour } from '#lib/plot.js';
	import { Alert, Answer, Legend, NumberInput, Panel } from '#lib/ui/index.js';
	import Chart from './Chart.svelte';
	import EqFold from './EqFold.svelte';
	import { num, pct } from './format';
	import { HELP } from './help';

	let {
		sets,
		R: initialR,
		temptingShare,
		tail
	}: {
		sets: readonly ParamSet[];
		R: number;
		temptingShare: number;
		/** The page's closing lines, when this is its last box. */
		tail?: Snippet;
	} = $props();

	// Starts from the simulation's R; changing it here explores without touching the simulation.
	let R = $state(untrack(() => initialR));
	let eps = $state(0.05);
	let lambda = $state(1);

	const ok = $derived(R > 0 && eps >= 0 && eps < 0.5 && lambda > 0);
	/**
	 * Lying (answering the profit side after seeing the other side ahead) pays below
	 * F = R(1 − q + π_u q) / (qλ(1 − π_u)); the profit side stops paying even when seen ahead above
	 * the same line with π_p in place of π_u.
	 */
	const edge = (q: number, pi: number) => (R * (1 - q + pi * q)) / (q * lambda * (1 - pi));
	const piU = $derived(belief(false, eps, temptingShare));
	const piP = $derived(belief(true, eps, temptingShare));
	const FMIN = 0.1;
	const FMAX = 1000;
	const qs = Array.from({ length: 99 }, (_, i) => (i + 1) / 100);
	const clampF = (f: number) => Math.min(FMAX, Math.max(FMIN, f));
	const verdicts = $derived(
		sets.map((s) => ({ s, play: optimalPlay({ q: s.q, F: s.F, R, eps, temptingShare, lambda }) }))
	);
	const paying = $derived(verdicts.filter((v) => v.play.lieWhenUnpaid).length);
</script>

<Panel title="Optimal play">
	<div class="stack" data-testid="optimal">
		<div class="inputs">
			<NumberInput label="Reward R" value={R} onchange={(v) => (R = v)} />
			<NumberInput label="Honest errors ε" value={eps} onchange={(v) => (eps = v)} />
			<NumberInput
				label="Loss aversion λ"
				value={lambda}
				onchange={(v) => (lambda = v)}
				info={HELP.lambda}
			/>
		</div>
		{#if !ok}
			<Alert tone="warning">Use R above 0, ε from 0 to 0.5 and λ above 0.</Alert>
		{:else}
			<Answer headline="Lying pays in {paying} of {sets.length} sets" data-testid="optimal-answer">
				{lambda === 1 ? 'A risk-neutral player' : `A player with loss aversion ${num(lambda)}`} who misreads
				{pct(eps)}
				of trials should answer the profit side after seeing more dots on the other side only below the
				line.
			</Answer>
			<Chart
				height={300}
				label="Regions of the best answer over inspection probability and fine, with the parameter sets"
				x={{ domain: [0, 1], title: 'inspection probability q', format: (v) => pct(v) }}
				y={{ domain: [FMIN, FMAX], log: true, title: 'fine F (points, log)' }}
			>
				{#snippet children({ sx, sy, box })}
					{@const lie = qs.map((q) => `${sx(q)},${sy(clampF(edge(q, piU)))}`).join(' L')}
					{@const honest = qs.map((q) => `${sx(q)},${sy(clampF(edge(q, piP)))}`).join(' L')}
					<path class="pays" d="M{sx(qs[0])},{box.bottom} L{lie} L{sx(qs.at(-1)!)},{box.bottom}Z" />
					<path class="never" d="M{sx(qs[0])},{box.top} L{honest} L{sx(qs.at(-1)!)},{box.top}Z" />
					<path class="line" d="M{lie}" />
					{#each verdicts as v, i (v.s.label)}
						<circle
							cx={sx(v.s.q)}
							cy={sy(clampF(v.s.F))}
							r="5"
							fill={dataColour(i)}
							stroke="var(--surface)"
							stroke-width="1.5"
						/>
					{/each}
				{/snippet}
			</Chart>
			<Legend
				label="Regions and sets"
				items={[
					{ key: 'pays', label: 'lying pays', colour: 'var(--success)' },
					{ key: 'never', label: 'never answer the profit side', colour: 'var(--danger)' },
					...sets.map((s, i) => ({ key: s.label, label: s.label, colour: dataColour(i) }))
				]}
			/>
			<EqFold keys={['belief', 'threshold', 'score']} summary="belief, threshold and points" />
		{/if}
	</div>
	{@render tail?.()}
</Panel>

<style>
	.stack {
		display: grid;
		gap: var(--sp-3);
	}
	.inputs {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-2);
	}
	.pays {
		fill: var(--success);
		opacity: 0.16;
	}
	.never {
		fill: var(--danger);
		opacity: 0.12;
	}
	.line {
		fill: none;
		stroke: var(--success);
		stroke-width: 2;
	}
</style>
