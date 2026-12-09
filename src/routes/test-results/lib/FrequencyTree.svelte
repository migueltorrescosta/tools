<!--
	A natural-frequency tree: everyone, split by whether they have the condition, then by
	the result. Branch widths follow the counts; the leaves carry the picture's colours.
-->
<script lang="ts">
	import type { Counts } from '#lib/test-results/bayes.js';
	import { whole } from '#lib/test-results/format.js';
	import { OUTCOMES } from './outcomes';

	let { counts }: { counts: Counts } = $props();

	const W = 400;
	const H = 190;
	const LEVEL = [20, 88, 152];
	const sick = $derived(counts.tp + counts.fn);
	const healthy = $derived(counts.fp + counts.tn);
	const width = (k: number) => (k > 0 ? 1.5 + 10 * Math.sqrt(k / counts.n) : 0.75);

	const mids = [W * 0.25, W * 0.75];
	const leaves = $derived(
		OUTCOMES.map((o, i) => ({
			...o,
			x: W * (0.125 + 0.25 * i),
			parent: mids[i < 2 ? 0 : 1],
			k: counts[o.key],
			sign: i % 2 === 0 ? 'positive' : 'negative'
		}))
	);
	const label = $derived(
		`Of ${whole(counts.n)} people, ${whole(sick)} have the condition: ${whole(counts.tp)} test positive and ${whole(counts.fn)} negative. ` +
			`${whole(healthy)} don't: ${whole(counts.fp)} test positive and ${whole(counts.tn)} negative.`
	);
</script>

<figure class="tree" data-testid="tree">
	<svg viewBox="0 0 {W} {H}" role="img" aria-label={label}>
		{#each [sick, healthy] as k, i (i)}
			<line
				class="branch"
				x1={W / 2}
				y1={LEVEL[0] + 14}
				x2={mids[i]}
				y2={LEVEL[1] - 20}
				stroke-width={width(k)}
			/>
		{/each}
		{#each leaves as leaf (leaf.key)}
			<line
				class="branch"
				x1={leaf.parent}
				y1={LEVEL[1] + 14}
				x2={leaf.x}
				y2={LEVEL[2] - 20}
				stroke-width={width(leaf.k)}
				style:stroke={leaf.colour}
			/>
		{/each}
		<text x={W / 2} y={LEVEL[0]} class="count">{whole(counts.n)} people</text>
		<text x={mids[0]} y={LEVEL[1]} class="count">{whole(sick)} have it</text>
		<text x={mids[1]} y={LEVEL[1]} class="count">{whole(healthy)} don't</text>
		{#each leaves as leaf (leaf.key)}
			<text x={leaf.x} y={LEVEL[2]} class="count">{whole(leaf.k)}</text>
			<text x={leaf.x} y={LEVEL[2] + 17} class="sub">test {leaf.sign}</text>
			<text x={leaf.x} y={LEVEL[2] + 33} class="tag">{leaf.short}</text>
		{/each}
	</svg>
</figure>

<style>
	.tree {
		margin: 0;
		min-width: 0;
	}
	svg {
		display: block;
		width: 100%;
		max-width: 30rem;
		height: auto;
		overflow: visible;
	}
	.branch {
		stroke: var(--border-strong);
		stroke-linecap: round;
	}
	text {
		text-anchor: middle;
		fill: var(--text);
		font-size: 15px;
	}
	.count {
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.sub,
	.tag {
		fill: var(--text-muted);
		font-size: 13px;
	}
	.tag {
		font-style: italic;
	}
</style>
