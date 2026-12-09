<script lang="ts">
	import type { Payment } from '#lib/simplify-debts.js';

	/** People on a circle, an arrow per payment; arrow width is the amount. */
	let {
		names,
		balances,
		payments,
		format
	}: {
		names: readonly string[];
		balances: readonly number[];
		payments: readonly Payment[];
		format: (n: number) => string;
	} = $props();

	const S = 460;
	const R = 170;
	const ids = $derived(
		names.map((_, i) => i).filter((i) => payments.some((p) => p.from === i || p.to === i))
	);
	const pos = $derived(
		new Map(
			ids.map((id, k) => {
				const t = (2 * Math.PI * k) / ids.length - Math.PI / 2;
				return [id, { x: S / 2 + R * Math.cos(t), y: S / 2 + R * Math.sin(t) }];
			})
		)
	);
	const max = $derived(Math.max(1, ...payments.map((p) => p.amount)));
</script>

<svg viewBox="0 0 {S} {S}" role="img" aria-label="Payments as arrows between people">
	<defs>
		<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
			<path d="M0,0 L10,5 L0,10 z" class="head" />
		</marker>
	</defs>
	{#each payments as p, i (i)}
		{@const a = pos.get(p.from)!}
		{@const b = pos.get(p.to)!}
		{@const len = Math.hypot(b.x - a.x, b.y - a.y)}
		{@const ux = (b.x - a.x) / len}
		{@const uy = (b.y - a.y) / len}
		<line
			x1={a.x + ux * 26}
			y1={a.y + uy * 26}
			x2={b.x - ux * 28}
			y2={b.y - uy * 28}
			stroke-width={1.5 + 6 * (p.amount / max)}
			marker-end="url(#arrow)"
			class="edge"
		/>
		<text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 4} text-anchor="middle" class="amt"
			>{format(p.amount)}</text
		>
	{/each}
	{#each ids as id (id)}
		{@const c = pos.get(id)!}
		<circle cx={c.x} cy={c.y} r="24" class={balances[id] > 0 ? 'owes' : 'owed'} />
		<text x={c.x} y={c.y + 4} text-anchor="middle" class="name">{names[id]}</text>
	{/each}
</svg>

<style>
	svg {
		width: 100%;
		max-width: 460px;
		height: auto;
		display: block;
		margin: 0 auto;
	}
	.edge {
		stroke: var(--text-muted);
	}
	.head {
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
	.name {
		font-size: 12px;
		fill: var(--text);
	}
	.amt {
		font-size: 12px;
		fill: var(--text);
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 4px;
		font-variant-numeric: tabular-nums;
	}
</style>
