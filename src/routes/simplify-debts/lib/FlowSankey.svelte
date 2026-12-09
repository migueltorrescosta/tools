<script lang="ts">
	import { dataColour } from '#lib/plot.js';
	import type { Payment } from '#lib/simplify-debts.js';

	/**
	 * Payers on the left, receivers on the right, ribbon width is the amount.
	 * Both sides stack in order of first appearance in `payments`, which
	 * `settle` orders so that no two ribbons cross.
	 */
	let {
		names,
		payments,
		format
	}: { names: readonly string[]; payments: readonly Payment[]; format: (n: number) => string } =
		$props();

	let width = $state(0);
	const NODE = 8;
	const GAP = 10;
	const MIN_ROW = 26;
	/** Height of one name label, the least room a node gets. */
	const LABEL = 16;

	const layout = $derived.by(() => {
		const out = new Map<number, number>();
		const inn = new Map<number, number>();
		for (const p of payments) {
			out.set(p.from, (out.get(p.from) ?? 0) + p.amount);
			inn.set(p.to, (inn.get(p.to) ?? 0) + p.amount);
		}
		const payers = [...out.keys()];
		const receivers = [...inn.keys()];
		const sum = [...out.values()].reduce((a, b) => a + b, 0) || 1;
		const rows = Math.max(payers.length, receivers.length);
		const H0 = Math.max(120, rows * MIN_ROW + (rows - 1) * GAP);
		const k = (H0 - GAP * (rows - 1)) / sum;
		// Each node gets a slot at least one label tall, so small amounts never stack labels.
		const slot = (i: number, tot: Map<number, number>) => Math.max(tot.get(i)! * k, LABEL);
		const need = (ids: number[], tot: Map<number, number>) =>
			ids.reduce((s, i) => s + slot(i, tot), 0) + GAP * (ids.length - 1);
		const H = Math.max(H0, need(payers, out), need(receivers, inn));
		// Spread each side over the full height; extra space goes into the gaps.
		const place = (ids: number[], tot: Map<number, number>) => {
			const used = ids.reduce((s, i) => s + slot(i, tot), 0);
			const gap = ids.length > 1 ? (H - used) / (ids.length - 1) : 0;
			// `next` is where the node's next ribbon starts; `colour` follows the node's order.
			const pos = new Map<number, { y: number; h: number; next: number; colour: string }>();
			let top = ids.length > 1 ? 0 : (H - used) / 2;
			ids.forEach((i, n) => {
				const h = tot.get(i)! * k;
				const y = top + (slot(i, tot) - h) / 2;
				pos.set(i, { y, h, next: y, colour: dataColour(n) });
				top += slot(i, tot) + gap;
			});
			return pos;
		};
		const L = place(payers, out);
		const R = place(receivers, inn);
		const label = Math.min(130, width * 0.3);
		const x0 = label + NODE;
		const x1 = width - label - NODE;
		const xm = (x0 + x1) / 2;
		const ribbons = payments.map((p) => {
			const h = p.amount * k;
			const from = L.get(p.from)!;
			const to = R.get(p.to)!;
			const a = from.next;
			const b = to.next;
			from.next += h;
			to.next += h;
			const d = `M${x0},${a}C${xm},${a} ${xm},${b} ${x1},${b}L${x1},${b + h}C${xm},${b + h} ${xm},${a + h} ${x0},${a + h}Z`;
			return { p, d, colour: from.colour };
		});
		return { payers, receivers, L, R, out, inn, ribbons, H, label, x0, x1 };
	});
</script>

<div class="wrap" bind:clientWidth={width}>
	{#if width > 0}
		<svg
			{width}
			height={layout.H + 18}
			viewBox="0 -18 {width} {layout.H + 18}"
			role="img"
			aria-label="Payments: people who pay on the left, people paid on the right"
		>
			<text x={layout.label} y="-6" class="head">Pays</text>
			<text x={width - layout.label} y="-6" class="head" text-anchor="end">Receives</text>
			{#each layout.ribbons as r, i (i)}
				<path d={r.d} class="ribbon" style:--c={r.colour}>
					<title>{names[r.p.from]} pays {names[r.p.to]} {format(r.p.amount)}</title>
				</path>
			{/each}
			{#each layout.payers as i (i)}
				{@const n = layout.L.get(i)!}
				<rect
					x={layout.x0 - NODE}
					y={n.y}
					width={NODE}
					height={Math.max(n.h, 1)}
					style:fill={n.colour}
				/>
				<text x={layout.label - 6} y={n.y + n.h / 2 + 4} text-anchor="end" class="name"
					>{names[i]} <tspan class="amt">{format(layout.out.get(i)!)}</tspan></text
				>
			{/each}
			{#each layout.receivers as i (i)}
				{@const n = layout.R.get(i)!}
				<rect x={layout.x1} y={n.y} width={NODE} height={Math.max(n.h, 1)} class="recv" />
				<text x={width - layout.label + 6} y={n.y + n.h / 2 + 4} class="name"
					>{names[i]} <tspan class="amt">{format(layout.inn.get(i)!)}</tspan></text
				>
			{/each}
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
	.ribbon {
		fill: var(--c);
		fill-opacity: 0.45;
		stroke: var(--c);
		stroke-opacity: 0.8;
		stroke-width: 0.5;
	}
	.ribbon:hover {
		fill-opacity: 0.75;
	}
	.recv {
		fill: var(--text-muted);
	}
	.name {
		font-size: var(--text-sm);
		fill: var(--text);
	}
	.amt {
		fill: var(--text-muted);
		font-variant-numeric: tabular-nums;
	}
	.head {
		font-size: var(--text-xs);
		fill: var(--text-muted);
	}
</style>
