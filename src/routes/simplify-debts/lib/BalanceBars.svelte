<script lang="ts">
	/** Diverging bars: owes (+) to the right in red, is owed (−) to the left in green. */
	let {
		names,
		balances,
		format
	}: { names: readonly string[]; balances: readonly number[]; format: (n: number) => string } =
		$props();

	const W = 640;
	const ROW = 28;
	const LABEL = 120;
	const VALUE = 90;
	const max = $derived(Math.max(1, ...balances.map(Math.abs)));
	const mid = LABEL + VALUE + (W - LABEL - 2 * VALUE) / 2;
	const half = (W - LABEL - 2 * VALUE) / 2;
	const H = $derived(balances.length * ROW + 24);
</script>

<svg
	viewBox="0 0 {W} {H}"
	role="img"
	aria-label="Balances: bars to the right owe money, bars to the left are owed money"
>
	<text x={mid - 6} y="12" text-anchor="end" class="axis">← is owed</text>
	<text x={mid + 6} y="12" class="axis">owes →</text>
	{#each balances as b, i (i)}
		{@const y = 20 + i * ROW}
		{@const w = (Math.abs(b) / max) * half}
		<text x={LABEL - 8} y={y + ROW / 2 + 4} text-anchor="end" class="name">{names[i]}</text>
		<rect
			x={b >= 0 ? mid : mid - w}
			y={y + 4}
			width={Math.max(w, b === 0 ? 0 : 1)}
			height={ROW - 8}
			rx="3"
			class={b > 0 ? 'owes' : 'owed'}
		/>
		<text
			x={b >= 0 ? mid + w + 6 : mid - w - 6}
			y={y + ROW / 2 + 4}
			text-anchor={b >= 0 ? 'start' : 'end'}
			class="value">{b > 0 ? '+' : b < 0 ? '−' : ''}{format(Math.abs(b))}</text
		>
	{/each}
	<line x1={mid} x2={mid} y1="16" y2={H} class="zero" />
</svg>

<style>
	svg {
		width: 100%;
		height: auto;
		display: block;
	}
	.name,
	.value {
		font-size: 13px;
		fill: var(--text);
	}
	.value {
		font-variant-numeric: tabular-nums;
	}
	.axis {
		font-size: 11px;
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
