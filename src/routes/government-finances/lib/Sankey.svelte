<!--
	Revenue groups flow into one pooled budget and out to spending functions. Taxes are not
	earmarked, so no ribbon links a tax to a function. Below 600px it becomes two ranked lists.
	Nodes are buttons: picking one chooses that category in the comparison charts below.
-->
<script lang="ts">
	import {
		per100,
		ribbon,
		stack,
		type Flows,
		type FlowNode,
		type Side
	} from '#lib/government-finances/view.js';

	let {
		flows,
		format,
		selected,
		onselect
	}: {
		flows: Flows;
		/** Million EUR → the label's value in the chosen unit. */
		format: (millions: number) => string;
		/** The picked category on each side, outlined. */
		selected: Record<Side, string>;
		onselect: (side: Side, id: string) => void;
	} = $props();

	const W = 760;
	const H = 400;
	const NODE = 12;
	const GAP = 6;
	const LINE = 30;
	const LABEL = 214;
	const xLeft = LABEL;
	const xMid = (W - NODE) / 2;
	const xRight = W - LABEL - NODE;

	const left = $derived(stack(flows.sources, flows.total, H, GAP, LINE));
	const right = $derived(stack(flows.uses, flows.total, H, GAP, LINE));
	// The middle node spans the whole height without gaps; each side's ribbons stack into it.
	const midScale = $derived(H / flows.total);
	const into = $derived.by(() => {
		let y = 0;
		return left.map((n) => {
			const r = { y, h: n.value * midScale };
			y += r.h;
			return r;
		});
	});
	const outOf = $derived.by(() => {
		let y = 0;
		return right.map((n) => {
			const r = { y, h: n.value * midScale };
			y += r.h;
			return r;
		});
	});

	const pickable = (n: FlowNode) => !n.balance && !n.rest;
	const sideOf = (isLeft: boolean): Side => (isLeft ? 'revenue' : 'spending');

	function key(e: KeyboardEvent, side: Side, id: string) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			onselect(side, id);
		}
	}

	const share = (n: FlowNode) => `${Math.round(per100(n.value, flows.total))} of every €100`;
</script>

<div class="gf-sankey" data-testid="sankey">
	<svg viewBox="0 0 {W} {H}" role="group" aria-label="Where the money comes from and where it goes">
		<defs>
			<pattern
				id="gf-hatch"
				width="6"
				height="6"
				patternUnits="userSpaceOnUse"
				patternTransform="rotate(45)"
			>
				<rect width="6" height="6" class="gf-hatch-bg" />
				<line x1="0" y1="0" x2="0" y2="6" class="gf-hatch-line" />
			</pattern>
		</defs>

		{#each left as n, k (n.id)}
			<path
				class="gf-ribbon revenue"
				class:balance={n.balance}
				d={ribbon(xLeft + NODE, n.y, n.h, xMid, into[k].y, into[k].h)}
			/>
		{/each}
		{#each right as n, k (n.id)}
			<path
				class="gf-ribbon spending"
				class:balance={n.balance}
				d={ribbon(xMid + NODE, outOf[k].y, outOf[k].h, xRight, n.y, n.h)}
			/>
		{/each}

		<rect class="gf-node mid" x={xMid} y={0} width={NODE} height={H} />

		{#each [left, right] as nodes, s (s)}
			{@const isLeft = s === 0}
			{@const side = sideOf(isLeft)}
			{#each nodes as n (n.id)}
				{@const x = isLeft ? xLeft : xRight}
				{@const tx = isLeft ? xLeft - 6 : xRight + NODE + 6}
				{@const anchor = isLeft ? 'end' : 'start'}
				{@const picked = selected[side] === n.id}
				{#if pickable(n)}
					<g
						class="gf-pick"
						class:picked
						role="button"
						tabindex="0"
						aria-pressed={picked}
						aria-label="{n.label}: {format(n.value)}, {share(n)}"
						onclick={() => onselect(side, n.id)}
						onkeydown={(e) => key(e, side, n.id)}
					>
						<rect
							class="gf-hit"
							x={isLeft ? 0 : xRight + NODE}
							y={n.labelY - LINE / 2}
							width={LABEL}
							height={LINE}
						/>
						<rect class="gf-node {side}" {x} y={n.y} width={NODE} height={n.h} />
						<text x={tx} y={n.labelY - 2} text-anchor={anchor}
							><tspan class="gf-label">{n.label}</tspan><tspan class="gf-value" x={tx} dy="14"
								>{format(n.value)}</tspan
							></text
						>
					</g>
				{:else}
					<g>
						<rect
							class="gf-node {side}"
							class:balance={n.balance}
							{x}
							y={n.y}
							width={NODE}
							height={n.h}
						/>
						<text x={tx} y={n.labelY - 2} text-anchor={anchor}
							><tspan class="gf-label">{n.label}</tspan><tspan class="gf-value" x={tx} dy="14"
								>{format(n.value)}</tspan
							></text
						>
					</g>
				{/if}
			{/each}
		{/each}
	</svg>

	<!-- Phones: the same flows as two ranked lists; nothing is lost, since revenue is pooled. -->
	<div class="gf-lists">
		{#each [flows.sources, flows.uses] as nodes, s (s)}
			{@const side = sideOf(s === 0)}
			<div class="gf-list">
				<h3>{s === 0 ? 'Where it comes from' : 'Where it goes'}</h3>
				<ul>
					{#each nodes as n (n.id)}
						{@const picked = selected[side] === n.id}
						<li>
							{#if pickable(n)}
								<button
									type="button"
									class="gf-row"
									class:picked
									aria-pressed={picked}
									onclick={() => onselect(side, n.id)}
								>
									<span class="gf-row-text"
										><span>{n.label}</span><span class="gf-value">{format(n.value)}</span></span
									>
									<span class="gf-bar {side}" style="width: {per100(n.value, flows.total)}%"></span>
								</button>
							{:else}
								<div class="gf-row">
									<span class="gf-row-text"
										><span>{n.label}</span><span class="gf-value">{format(n.value)}</span></span
									>
									<span
										class="gf-bar {side}"
										class:balance={n.balance}
										style="width: {per100(n.value, flows.total)}%"
									></span>
								</div>
							{/if}
						</li>
					{/each}
				</ul>
			</div>
		{/each}
	</div>
</div>

<style>
	svg {
		display: block;
		width: 100%;
		margin-top: var(--sp-4);
		height: auto;
		font-size: 12.5px;
		overflow: visible;
	}

	.gf-ribbon {
		opacity: 0.28;
	}
	.gf-ribbon.revenue {
		fill: var(--data-1);
	}
	.gf-ribbon.spending {
		fill: var(--data-3);
	}
	.gf-ribbon.balance {
		fill: url(#gf-hatch);
		opacity: 0.6;
	}

	.gf-node.revenue {
		fill: var(--data-1);
	}
	.gf-node.spending {
		fill: var(--data-3);
	}
	.gf-node.mid {
		fill: var(--text-muted);
	}
	.gf-node.balance {
		fill: url(#gf-hatch);
		stroke: var(--text-muted);
	}
	.gf-hatch-bg {
		fill: var(--surface);
	}
	.gf-hatch-line {
		stroke: var(--text-muted);
		stroke-width: 2;
	}

	text {
		fill: var(--text);
	}
	.gf-value {
		fill: var(--text-muted);
		font-variant-numeric: tabular-nums;
	}

	.gf-pick {
		cursor: pointer;
		outline: none;
	}
	.gf-hit {
		fill: transparent;
	}
	.gf-pick:hover .gf-label,
	.gf-pick.picked .gf-label {
		fill: var(--accent);
		text-decoration: underline;
	}
	.gf-pick.picked .gf-node,
	.gf-pick:focus-visible .gf-node {
		stroke: var(--accent);
		stroke-width: 3;
	}
	.gf-pick:focus-visible .gf-hit {
		stroke: var(--focus-ring);
		stroke-width: 2;
	}

	.gf-lists {
		display: none;
	}

	@media (max-width: 600px) {
		svg {
			display: none;
		}
		.gf-lists {
			display: grid;
			gap: var(--sp-4);
			margin-top: var(--sp-4);
		}
	}

	.gf-list h3 {
		margin: 0 0 var(--sp-1);
		font-size: var(--text-sm);
		font-weight: 600;
		color: var(--text-muted);
	}
	.gf-list ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.gf-row {
		display: grid;
		gap: 2px;
		width: 100%;
		min-height: 44px;
		padding: var(--sp-1) 0;
		border: 0;
		background: none;
		color: var(--text);
		font: inherit;
		font-size: var(--text-sm);
		text-align: left;
	}
	button.gf-row {
		cursor: pointer;
	}
	button.gf-row.picked .gf-row-text > span:first-child {
		color: var(--accent);
		font-weight: 600;
	}
	.gf-row-text {
		display: flex;
		justify-content: space-between;
		gap: var(--sp-2);
	}
	.gf-row-text .gf-value {
		color: var(--text-muted);
		font-variant-numeric: tabular-nums;
	}
	.gf-bar {
		display: block;
		height: 6px;
		min-width: 2px;
		border-radius: 3px;
	}
	.gf-bar.revenue {
		background: var(--data-1);
	}
	.gf-bar.spending {
		background: var(--data-3);
	}
	.gf-bar.balance {
		background: repeating-linear-gradient(45deg, var(--text-muted) 0 2px, transparent 2px 5px);
	}
</style>
