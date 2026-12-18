<!--
	The layered flows: revenue items → bases → types → the pooled budget → functions → economic
	types (or a function's sub-functions). Taxes are not earmarked, so nothing ties a tax to a
	function; the budget pools them. Layout in #lib/government-finances/sankey.ts. Below 900px
	it becomes nested lists. Nodes with a category are buttons that pick it for the charts below.
-->
<script lang="ts">
	import {
		FONT,
		layout,
		W,
		type Model,
		type Placed,
		type SNode
	} from '#lib/government-finances/sankey.js';
	import { per100, type Side } from '#lib/government-finances/view.js';

	let {
		model,
		format,
		selected,
		onselect
	}: {
		model: Model;
		/** Million EUR → the label's value in the chosen unit. */
		format: (millions: number) => string;
		/** The picked category on each side, outlined. */
		selected: Record<Side, string>;
		onselect: (side: Side, id: string) => void;
	} = $props();

	const L = $derived(layout(model, format));
	const picked = (n: SNode) => !!n.pick && selected[n.pick.side] === n.pick.id;

	function key(e: KeyboardEvent, n: SNode) {
		if (n.pick && (e.key === 'Enter' || e.key === ' ')) {
			e.preventDefault();
			onselect(n.pick.side, n.pick.id);
		}
	}

	/** The colour family a node is drawn in. */
	const tone = (n: SNode) =>
		n.kind === 'pool' || n.kind === 'gap'
			? 'neutral'
			: (n.family ?? (n.kind === 'etype' ? 'etype' : 'fn'));
	const SIZES = {
		total: [FONT.totalName, FONT.totalValue],
		sub: [FONT.subName, FONT.subValue],
		leaf: [FONT.leafName, FONT.leafValue]
	};
	const lineHeight = (p: Placed, value: boolean) => SIZES[p.text.tier][value ? 1 : 0] * 1.3;

	// Nested lists: revenue as a tree (types › bases › items), functions, then the last column.
	const kids = (id: string) => model.nodes.filter((n) => n.parent === id);
	const revenueTypes = $derived(model.nodes.filter((n) => n.col === 3));
	const functions = $derived(model.nodes.filter((n) => n.col === 5));
	const types = $derived(
		model.nodes.filter((n) => n.kind === 'etype').sort((a, b) => b.value - a.value)
	);
</script>

<div class="gf-sankey" data-testid="sankey">
	<svg
		viewBox="0 0 {W} {L.height}"
		role="group"
		aria-label="Where the money comes from and where it goes"
	>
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

		{#each L.heads as h (h.text)}
			<text class="gf-head" x={h.x} y={12} text-anchor="middle">{h.text}</text>
		{/each}

		{#each L.ribbons as r (r.link.from + '>' + r.link.to)}
			<path
				class="gf-ribbon {r.link.family ?? 'fn'}"
				class:cross={r.link.cross}
				class:hatch={r.link.hatch}
				d={r.d}
			/>
		{/each}

		{#each L.nodes as p (p.id)}
			{#snippet body()}
				<rect
					class="gf-node {tone(p)}"
					class:rest={p.rest}
					class:hatch={p.hatch}
					x={p.x}
					y={p.y}
					width={p.w}
					height={p.h}
				/>
				<text
					class="gf-label {p.text.tier} {tone(p)}"
					x={p.text.x}
					y={p.text.y}
					text-anchor={p.text.place === 'above' || p.text.place === 'top'
						? 'middle'
						: p.text.place === 'left'
							? 'end'
							: 'start'}
				>
					{#each p.text.name as line, j (j)}
						<tspan
							class="gf-name"
							x={p.text.x}
							dy={j === 0 ? lineHeight(p, false) * 0.8 : lineHeight(p, false)}>{`${line} `}</tspan
						>
					{/each}
					{#each p.text.values as line, j (j)}
						<tspan class="gf-value" x={p.text.x} dy={lineHeight(p, true)}>{`${line} `}</tspan>
					{/each}
				</text>
			{/snippet}
			{#if p.pick}
				<g
					class="gf-pick"
					class:picked={picked(p)}
					role="button"
					tabindex="0"
					aria-pressed={picked(p)}
					aria-label={[...p.text.name, ...p.text.values].join(' ')}
					onclick={() => p.pick && onselect(p.pick.side, p.pick.id)}
					onkeydown={(e) => key(e, p)}
				>
					{@render body()}
				</g>
			{:else}
				<g>{@render body()}</g>
			{/if}
		{/each}
	</svg>

	<!-- Narrow screens: the same layers as nested lists. -->
	<div class="gf-lists">
		{#snippet row(n: SNode, depth: number, of: number)}
			{#snippet inner()}
				<span class="gf-row-text"
					><span class="gf-row-name">{n.label}</span><span class="gf-row-value"
						>{format(n.value)}</span
					></span
				>
				<span class="gf-bar {tone(n)}" class:hatch={n.hatch} style="width: {per100(n.value, of)}%"
				></span>
			{/snippet}
			<li style="--depth: {depth}">
				{#if n.pick}
					<button
						type="button"
						class="gf-row"
						class:picked={picked(n)}
						aria-pressed={picked(n)}
						onclick={() => n.pick && onselect(n.pick.side, n.pick.id)}>{@render inner()}</button
					>
				{:else}
					<div class="gf-row">{@render inner()}</div>
				{/if}
			</li>
		{/snippet}
		<div class="gf-list">
			<h3>Where it comes from</h3>
			<ul>
				{#each revenueTypes as t (t.id)}
					{@render row(t, 0, model.revenue)}
					{#each kids(t.id) as b (b.id)}
						{@render row(b, 1, model.revenue)}
						{#each kids(b.id) as it (it.id)}
							{@render row(it, 2, model.revenue)}
						{/each}
					{/each}
				{/each}
			</ul>
		</div>
		<div class="gf-list">
			<h3>Where it goes</h3>
			<ul>
				{#each functions as f (f.id)}
					{@render row(f, 0, model.spending)}
					{#if model.last === 'subs'}
						{#each kids(f.id) as sf (sf.id)}
							{@render row(sf, 1, model.spending)}
						{/each}
					{/if}
				{/each}
			</ul>
		</div>
		{#if types.length}
			<div class="gf-list">
				<h3>By economic type</h3>
				<ul>
					{#each types as t (t.id)}
						{@render row(t, 0, model.spending)}
					{/each}
				</ul>
			</div>
		{/if}
	</div>
</div>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
		margin-top: var(--sp-4);
		overflow: visible;
	}

	.gf-head {
		font-size: 11px;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		fill: var(--text-muted);
	}

	/* Families: revenue in blues, functions green, economic types teal; totals neutral. */
	.taxes {
		--c: var(--data-1);
	}
	.contributions {
		--c: var(--data-5);
	}
	.other {
		--c: var(--data-8);
	}
	.fn {
		--c: var(--data-3);
	}
	.etype {
		--c: var(--data-10);
	}
	.neutral {
		--c: var(--text-muted);
	}

	.gf-ribbon {
		fill: var(--c);
		opacity: 0.32;
	}
	.gf-ribbon.cross {
		fill: var(--data-10);
		opacity: 0.2;
	}
	.gf-ribbon.hatch {
		fill: url(#gf-hatch);
		opacity: 0.55;
	}

	.gf-node {
		fill: var(--c);
	}
	.gf-node.rest {
		opacity: 0.55;
	}
	.gf-node.hatch {
		fill: url(#gf-hatch);
		stroke: var(--c);
		stroke-width: 1;
	}
	.gf-hatch-bg {
		fill: var(--surface);
	}
	.gf-hatch-line {
		stroke: var(--text-muted);
		stroke-width: 2;
	}

	/* Labels sit on a halo of the surface colour, so ribbons behind them never hurt reading. */
	.gf-label {
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 4px;
		stroke-linejoin: round;
		fill: var(--text);
	}
	.gf-label.total .gf-name {
		font-size: 15px;
		font-weight: 700;
	}
	.gf-label.total .gf-value {
		font-size: 22px;
		font-weight: 700;
		fill: var(--text);
	}
	.gf-label.sub .gf-name {
		font-size: 13px;
		font-weight: 700;
		fill: color-mix(in oklab, var(--c) 60%, var(--text));
	}
	.gf-label.sub .gf-value {
		font-size: 12.5px;
	}
	.gf-label.leaf .gf-name {
		font-size: 12px;
		font-weight: 600;
	}
	.gf-label.leaf .gf-value {
		font-size: 11.5px;
	}
	.gf-value {
		fill: var(--text-muted);
		font-variant-numeric: tabular-nums;
	}

	.gf-pick {
		cursor: pointer;
		outline: none;
	}
	.gf-pick:hover .gf-name,
	.gf-pick.picked .gf-name {
		fill: var(--accent);
		text-decoration: underline;
	}
	.gf-pick.picked .gf-node,
	.gf-pick:focus-visible .gf-node {
		stroke: var(--accent);
		stroke-width: 3;
	}

	.gf-lists {
		display: none;
	}

	@media (max-width: 900px) {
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
	.gf-list li {
		padding-left: calc(var(--depth) * var(--sp-4));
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
	button.gf-row.picked .gf-row-name {
		color: var(--accent);
		font-weight: 600;
	}
	.gf-row-text {
		display: flex;
		justify-content: space-between;
		gap: var(--sp-2);
	}
	.gf-row-value {
		color: var(--text-muted);
		font-variant-numeric: tabular-nums;
	}
	.gf-bar {
		display: block;
		height: 6px;
		min-width: 2px;
		border-radius: 3px;
		background: var(--c);
	}
	.gf-bar.hatch {
		background: repeating-linear-gradient(45deg, var(--text-muted) 0 2px, transparent 2px 5px);
	}
</style>
