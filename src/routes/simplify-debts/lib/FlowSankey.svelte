<script lang="ts">
	import type { Payment } from '#lib/simplify-debts.js';

	/** Payers on the left, receivers on the right; ribbon width is the amount. */
	let {
		names,
		payments,
		format
	}: { names: readonly string[]; payments: readonly Payment[]; format: (n: number) => string } =
		$props();

	const W = 640;
	const NODE = 12;
	const GAP = 14;
	const LABEL = 150;

	const layout = $derived.by(() => {
		const out = new Map<number, number>();
		const inn = new Map<number, number>();
		for (const p of payments) {
			out.set(p.from, (out.get(p.from) ?? 0) + p.amount);
			inn.set(p.to, (inn.get(p.to) ?? 0) + p.amount);
		}
		const payers = [...out.keys()].sort((a, z) => out.get(z)! - out.get(a)!);
		const receivers = [...inn.keys()].sort((a, z) => inn.get(z)! - inn.get(a)!);
		const sum = [...out.values()].reduce((a, b) => a + b, 0) || 1;
		const rows = Math.max(payers.length, receivers.length);
		const H = Math.max(160, rows * 34);
		const k = (H - GAP * (rows - 1)) / sum;
		const place = (ids: number[], tot: Map<number, number>) => {
			const extra = (H - ids.reduce((s, i) => s + tot.get(i)! * k, 0)) / Math.max(1, ids.length - 1);
			let y = 0;
			const pos = new Map<number, { y: number; h: number }>();
			for (const i of ids) {
				const h = tot.get(i)! * k;
				pos.set(i, { y, h });
				y += h + (ids.length > 1 ? extra : 0);
			}
			return pos;
		};
		const L = place(payers, out);
		const R = place(receivers, inn);
		const usedL = new Map<number, number>();
		const usedR = new Map<number, number>();
		const order = [...payments].sort(
			(a, z) =>
				payers.indexOf(a.from) - payers.indexOf(z.from) ||
				receivers.indexOf(a.to) - receivers.indexOf(z.to)
		);
		const x0 = LABEL + NODE;
		const x1 = W - LABEL - NODE;
		const xm = (x0 + x1) / 2;
		const ribbons = order.map((p) => {
			const h = p.amount * k;
			const a = L.get(p.from)!.y + (usedL.get(p.from) ?? 0);
			const b = R.get(p.to)!.y + (usedR.get(p.to) ?? 0);
			usedL.set(p.from, (usedL.get(p.from) ?? 0) + h);
			usedR.set(p.to, (usedR.get(p.to) ?? 0) + h);
			const d = `M${x0},${a} C${xm},${a} ${xm},${b} ${x1},${b} L${x1},${b + h} C${xm},${b + h} ${xm},${a + h} ${x0},${a + h} Z`;
			return { p, d, colour: payers.indexOf(p.from) };
		});
		return { payers, receivers, L, R, out, inn, ribbons, H };
	});
</script>

<svg
	viewBox="-2 -14 {W + 4} {layout.H + 20}"
	role="img"
	aria-label="Payments: payers on the left, receivers on the right"
>
	<text x={LABEL} y="-4" class="head">Pays</text>
	<text x={W - LABEL} y="-4" class="head" text-anchor="end">Receives</text>
	{#each layout.ribbons as r, i (i)}
		<path d={r.d} class="ribbon" style:--c="var(--data-{(r.colour % 12) + 1})">
			<title>{names[r.p.from]} pays {names[r.p.to]} {format(r.p.amount)}</title>
		</path>
	{/each}
	{#each layout.payers as i, k (i)}
		{@const n = layout.L.get(i)!}
		<rect x={LABEL} y={n.y} width={NODE} height={Math.max(n.h, 1)} style:fill="var(--data-{(k % 12) + 1})" />
		<text x={LABEL - 8} y={n.y + n.h / 2 + 4} text-anchor="end" class="name"
			>{names[i]} <tspan class="amt">{format(layout.out.get(i)!)}</tspan></text
		>
	{/each}
	{#each layout.receivers as i (i)}
		{@const n = layout.R.get(i)!}
		<rect x={W - LABEL - NODE} y={n.y} width={NODE} height={Math.max(n.h, 1)} class="recv" />
		<text x={W - LABEL + 8} y={n.y + n.h / 2 + 4} class="name"
			>{names[i]} <tspan class="amt">{format(layout.inn.get(i)!)}</tspan></text
		>
	{/each}
</svg>

<style>
	svg {
		width: 100%;
		height: auto;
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
		fill-opacity: 0.7;
	}
	.recv {
		fill: var(--text-muted);
	}
	.name {
		font-size: 13px;
		fill: var(--text);
	}
	.amt {
		fill: var(--text-muted);
		font-variant-numeric: tabular-nums;
	}
	.head {
		font-size: 11px;
		fill: var(--text-muted);
	}
</style>
