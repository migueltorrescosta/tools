<script lang="ts">
	/** Diverging bars: is owed (+) to the right in green, owes (−) to the left in red. */
	let {
		names,
		balances,
		format
	}: { names: readonly string[]; balances: readonly number[]; format: (n: number) => string } =
		$props();

	let width = $state(0);
	const ROW = 24;
	const TOP = 18;
	const LABEL = $derived(Math.min(110, width * 0.25));
	const VALUE = 64;
	const half = $derived(Math.max(10, (width - LABEL - 2 * VALUE) / 2));
	const mid = $derived(LABEL + VALUE + half);
	const max = $derived(Math.max(1, ...balances.map(Math.abs)));
	const H = $derived(TOP + balances.length * ROW + 4);
</script>

<div class="wrap" bind:clientWidth={width}>
	{#if width > 0}
		<svg
			{width}
			height={H}
			viewBox="0 0 {width} {H}"
			role="img"
			aria-label="Balances: bars to the right are owed money, bars to the left owe money"
		>
			<text x={mid - 6} y="12" text-anchor="end" class="axis">← owes</text>
			<text x={mid + 6} y="12" class="axis">is owed →</text>
			{#each balances as b, i (i)}
				{@const y = TOP + i * ROW}
				{@const w = (Math.abs(b) / max) * half}
				<text x={LABEL - 6} y={y + ROW / 2 + 4} text-anchor="end" class="name"
					>{names[i] || '–'}</text
				>
				{#if b !== 0}
					<rect
						x={b > 0 ? mid : mid - w}
						y={y + 4}
						width={Math.max(w, 1)}
						height={ROW - 8}
						rx="2"
						class={b > 0 ? 'owed' : 'owes'}
					/>
				{/if}
				<text
					x={b >= 0 ? mid + w + 5 : mid - w - 5}
					y={y + ROW / 2 + 4}
					text-anchor={b >= 0 ? 'start' : 'end'}
					class="value">{b > 0 ? '+' : b < 0 ? '−' : ''}{format(Math.abs(b))}</text
				>
			{/each}
			<line x1={mid} x2={mid} y1={TOP - 2} y2={H} class="zero" />
		</svg>
	{/if}
</div>

<style>
	.wrap {
		width: 100%;
	}
	svg {
		display: block;
	}
	.name,
	.value {
		font-size: var(--text-sm);
		fill: var(--text);
	}
	.name {
		/* Long names are cut at the label column. */
		overflow: hidden;
	}
	.value {
		font-variant-numeric: tabular-nums;
	}
	.axis {
		font-size: var(--text-xs);
		fill: var(--text-muted);
	}
	.owes {
		fill: var(--danger-fill);
		stroke: var(--danger);
	}
	.owed {
		fill: var(--success-fill);
		stroke: var(--success);
	}
	.zero {
		stroke: var(--border-strong);
	}
</style>
