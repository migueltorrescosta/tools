<!-- "How it's computed": the equations behind the value above it, each with one plain sentence. -->
<script lang="ts">
	import { EQ, type EquationKey } from '#lib/fines-vs-inspections/equations.js';
	import { renderTex } from '#lib/tex.js';
	import { Fold } from '#lib/ui/index.js';
	import Tex from '#lib/ui/Tex.svelte';

	let { keys, summary }: { keys: readonly EquationKey[]; summary?: string } = $props();
	let open = $state(false);
</script>

<Fold label="How it's computed" {summary} bind:open>
	{#if open}
		<dl class="eqs">
			{#each keys as k (k)}
				<dt><Tex html={renderTex(EQ[k].tex, true)} /></dt>
				<dd>{EQ[k].note}</dd>
			{/each}
		</dl>
	{/if}
</Fold>

<style>
	.eqs {
		display: grid;
		gap: var(--sp-1);
		margin: var(--sp-2) 0 0;
	}
	dt {
		overflow-x: auto;
		max-width: 100%;
	}
	dd {
		margin: 0 0 var(--sp-2);
		color: var(--text-muted);
		font-size: var(--text-sm);
	}
</style>
