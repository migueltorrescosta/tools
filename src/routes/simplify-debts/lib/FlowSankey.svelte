<script lang="ts">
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
		const H = Math.max(120, rows * MIN_ROW + (rows - 1) * GAP);
		const k = (H - GAP * (rows - 1)) / sum;
		// Spread each side over the full height; extra space goes into the gaps.
		const place = (ids: number[], tot: Map<number, number>) => {
			const used = ids.reduce((s, i) => s + tot.get(i)! * k, 0);
			const gap = ids.length > 1 ? (H - used) / (ids.length - 1) : 0;
			const pos = new Map<number, { y: number; h: number }>();
			let y = ids.length > 1 ? 0 : (H - used) / 2;
			for (const i of ids) {
				const h = tot.get(i)! * k;
				pos.set(i, { y, h });
				y += h + gap;
			}
			return pos;
		};
		const L = place(payers, out);
		const R = place(receivers, inn);
		const label = Math.min(130, width * 0.3);
		const x0 = label + NODE;
		const x1 = width - label - NODE;
		const xm = (x0 + x1) / 2;
		const usedL = new Map<number, number>();
		const usedR = new Map<number, number>();
		const ribbons = payments.map((p) => {
			const h = p.amount * k;
			const a = L.get(p.from)!.y + (usedL.get(p.from) ?? 0);
			const b = R.get(p.to)!.y + (usedR.get(p.to) ?? 0);
			usedL.set(p.from, (usedL.get(p.from) ?? 0) + h);
			usedR.set(p.to, (usedR.get(p.to) ?? 0) + h);
			const d = `M${x0},${a}C${xm},${a} ${xm},${b} ${x1},${b}L${x1},${b + h}C${xm},${b + h} ${xm},${a + h} ${x0},${a + h}Z`;
			return { p, d, colour: (payers.indexOf(p.from) % 12) + 1 };
		});
		return { payers, receivers, L, R, out, inn, ribbons, H, label };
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
				<path d={r.d} class="ribbon" style:--c="var(--data-{r.colour})">
					<title>{names[r.p.from]} pays {names[r.p.to]} {format(r.p.amount)}</title>
				</path>
			{/each}
			{#each layout.payers as i, k (i)}
				{@const n = layout.L.get(i)!}
				<rect
					x={layout.label}
					y={n.y}
					width={NODE}
					height={Math.max(n.h, 1)}
					style:fill="var(--data-{(k % 12) + 1})"
				/>
				<text x={layout.label - 6} y={n.y + n.h / 2 + 4} text-anchor="end" class="name"
					>{names[i]} <tspan class="amt">{format(layout.out.get(i)!)}</tspan></text
				>
			{/each}
			{#each layout.receivers as i (i)}
				{@const n = layout.R.get(i)!}
				<rect
					x={width - layout.label - NODE}
					y={n.y}
					width={NODE}
					height={Math.max(n.h, 1)}
					class="recv"
				/>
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
