<!--
	One square per person, grouped by outcome (Ancker et al. 2010: grouped beats scattered).
	Each outcome is one SVG path, so 10,000 squares stay light.
-->
<script lang="ts">
	import type { Counts } from '#lib/test-results/bayes.js';
	import { whole } from '#lib/test-results/format.js';
	import { OUTCOMES } from './outcomes';

	let { counts, positivesOnly }: { counts: Counts; positivesOnly: boolean } = $props();

	/** The most squares drawn. */
	const MAX = 10_000;
	const PITCH = 10;

	const shown = $derived(
		OUTCOMES.filter((o) => !positivesOnly || o.key === 'tp' || o.key === 'fp').map((o) => ({
			...o,
			k: counts[o.key]
		}))
	);
	const total = $derived(shown.reduce((a, o) => a + o.k, 0));
	const cols = $derived(Math.min(100, Math.max(5, Math.ceil(Math.sqrt(total * 1.6)))));
	const rows = $derived(Math.max(1, Math.ceil(total / cols)));
	const size = $derived(cols > 60 ? 9 : 8);

	const paths = $derived.by(() => {
		if (total > MAX) return [];
		let i = 0;
		return shown.map((o) => {
			let d = '';
			for (let j = 0; j < o.k; j++, i++) {
				const x = (i % cols) * PITCH;
				const y = Math.floor(i / cols) * PITCH;
				d += `M${x} ${y}h${size}v${size}h-${size}z`;
			}
			return { key: o.key, colour: o.colour, d };
		});
	});

	const label = $derived(
		`${whole(total)} squares, one per ${positivesOnly ? 'person who tests positive' : 'person'}: ` +
			shown.map((o) => `${whole(o.k)} ${o.short}`).join(', ') +
			'.'
	);
</script>

<figure class="icons" data-testid="icon-array" data-total={total}>
	{#if total === 0}
		<p class="hint">Nobody tests positive.</p>
	{:else if total > MAX}
		<p class="hint">
			{whole(total)} people are too many to draw. Show only those who test positive, or pick fewer people.
		</p>
	{:else}
		<svg
			viewBox="0 0 {cols * PITCH} {rows * PITCH}"
			style:max-width="{cols * 16}px"
			role="img"
			aria-label={label}
		>
			{#each paths as p (p.key)}<path d={p.d} fill={p.colour} />{/each}
		</svg>
	{/if}
	<ul class="key" aria-label="Key">
		{#each shown as o (o.key)}
			<li>
				<svg viewBox="0 0 10 10" aria-hidden="true"
					><rect width="10" height="10" fill={o.colour} /></svg
				>
				<span><strong>{whole(o.k)}</strong> {o.label.toLowerCase()} ({o.short})</span>
			</li>
		{/each}
	</ul>
</figure>

<style>
	.icons {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
		min-width: 0;
	}
	.icons > svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.key {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-1) var(--sp-3);
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
	}
	.key li {
		display: inline-flex;
		align-items: center;
		gap: var(--sp-1);
		font-variant-numeric: tabular-nums;
	}
	.key svg {
		width: 10px;
		height: 10px;
		flex: none;
	}
</style>
