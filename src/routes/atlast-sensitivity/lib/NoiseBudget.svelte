<script lang="ts">
	import { dataColour } from '#lib/plot.js';
	import type { Budget } from '#lib/atlast-sensitivity/instruments.js';

	/** Where the noise comes from: a stacked bar of the parts, with their values and shares. */
	let { budget }: { budget: Budget } = $props();

	const parts = $derived.by(() => {
		if (budget.kind === 'coherent')
			return [
				{ label: 'Receiver', value: budget.receiver },
				{ label: 'Atmosphere', value: budget.atmosphere },
				{ label: 'Warm spillover', value: budget.spillover },
				{ label: 'Cosmic background', value: budget.cmb }
			];
		if (budget.kind === 'kid')
			return [
				{ label: 'Photon arrival', value: budget.photon },
				{ label: 'Photon bunching', value: budget.bunching },
				{ label: 'Recombination', value: budget.recombination }
			];
		return [];
	});
	const total = $derived(parts.reduce((s, p) => s + p.value, 0));
	const finite = $derived(Number.isFinite(total) && total > 0);
	const fmtK = (k: number) => (k >= 100 ? `${Math.round(k)} K` : `${Number(k.toPrecision(2))} K`);
</script>

{#if budget.kind === 'empirical'}
	<p class="note">
		This camera's noise comes from a fit measured at the Sardinia Radio Telescope, so it has no
		breakdown.
	</p>
{:else if !finite}
	<p class="note">The sky is opaque here, so no signal gets through.</p>
{:else}
	<div class="budget" data-testid="noise-budget">
		<div
			class="bar"
			role="img"
			aria-label="Noise shares: {parts
				.map((p) => `${p.label} ${Math.round((100 * p.value) / total)}%`)
				.join(', ')}"
		>
			{#each parts as p, i (p.label)}
				{#if p.value / total >= 0.003}
					<span style:flex-grow={p.value / total} style:background={dataColour(i)}></span>
				{/if}
			{/each}
		</div>
		<ul class="legend">
			{#each parts as p, i (p.label)}
				<li>
					<span class="swatch" style:background={dataColour(i)}></span>
					<span class="label">{p.label}</span>
					<span class="value"
						>{budget.kind === 'coherent' ? `${fmtK(p.value)} · ` : ''}{Math.round(
							(100 * p.value) / total
						)}%</span
					>
				</li>
			{/each}
		</ul>
		<p class="note">
			{#if budget.kind === 'coherent'}
				Parts of the system temperature, each scaled up by what the atmosphere absorbs.
			{:else}
				Shares of the detector's noise power.
			{/if}
		</p>
	</div>
{/if}

<style>
	.budget {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}
	.bar {
		display: flex;
		gap: 2px;
		height: 20px;
	}
	.bar span {
		flex-basis: 0;
		min-width: 2px;
	}
	.bar span:first-child {
		border-radius: 4px 0 0 4px;
	}
	.bar span:last-child {
		border-radius: 0 4px 4px 0;
	}
	.bar span:only-child {
		border-radius: 4px;
	}
	.legend {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
		gap: var(--sp-1) var(--sp-3);
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
	}
	.legend li {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
	}
	.swatch {
		width: 10px;
		height: 10px;
		border-radius: 2px;
		flex: none;
	}
	.value {
		margin-left: auto;
		color: var(--text-muted);
		font-family: var(--font-mono);
	}
	.note {
		margin: 0;
		font-size: var(--text-sm);
		color: var(--text-muted);
	}
</style>
