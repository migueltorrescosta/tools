<!--
	The share of one cuisine per country. A pointer reads and picks countries here; the country
	list and the ranking beside it do the same by keyboard and screen reader.
-->
<script lang="ts">
	import outlines from '#lib/restaurant-cuisines/outlines.json';
	import { formatShare, SHARE_STEPS, stepOf } from '#lib/restaurant-cuisines/data.js';

	let {
		shares,
		chosen,
		label,
		onpick,
		onpoint
	}: {
		/** The shown countries' shares; the rest are grey. */
		shares: ReadonlyMap<string, number>;
		chosen: string;
		/** What the map shows, for screen readers. */
		label: string;
		onpick: (cc: string) => void;
		/** The country under the pointer, or null. */
		onpoint: (cc: string | null) => void;
	} = $props();

	const shapes = Object.entries(
		outlines.shapes as Record<string, { d: string; dot?: number[] }>
	).map(([cc, s]) => ({ cc, ...s }));
	const chosenShape = $derived(shapes.find((s) => s.cc === chosen));

	// The open Pacific left of Hawaii is cut, which gives a phone a larger map.
	const LEFT = 190;
	const RIGHT = 1950;
	let width = $state(1000);
	const px = $derived((RIGHT - LEFT) / width);
	const step = (cc: string) => (shares.has(cc) ? `s${stepOf(shares.get(cc)!)}` : 'none');
	const under = (e: Event) =>
		(e.target as Element).closest<SVGElement>('[data-cc]')?.dataset.cc ?? null;

	const legend = SHARE_STEPS.map((from, i) => ({
		i,
		text:
			i === SHARE_STEPS.length - 1
				? `${from * 100}% or more`
				: i === 0
					? `Under ${SHARE_STEPS[1] * 100}%`
					: `${from * 100}–${SHARE_STEPS[i + 1] * 100}%`
	}));
</script>

<div class="map" bind:clientWidth={width} data-testid="world-map">
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
	<svg
		viewBox="{LEFT} 0 {RIGHT - LEFT} {outlines.height}"
		role="img"
		aria-label={label}
		onclick={(e) => {
			const cc = under(e);
			if (cc) onpick(cc);
		}}
		onpointerover={(e) => onpoint(under(e))}
		onpointerleave={() => onpoint(null)}
	>
		{#each shapes as s (s.cc)}
			<path d={s.d} class={step(s.cc)} data-cc={s.cc} />
		{/each}
		<!-- Countries too small to see, once they have a share to show. -->
		{#each shapes as s (s.cc)}
			{#if s.dot && shares.has(s.cc)}
				<circle
					cx={s.dot[0]}
					cy={s.dot[1]}
					r={(width < 600 ? 2.5 : 4) * px}
					class={step(s.cc)}
					data-cc={s.cc}
				/>
			{/if}
		{/each}
		{#if chosenShape}
			<path d={chosenShape.d} class="chosen" />
			{#if chosenShape.dot}
				<circle cx={chosenShape.dot[0]} cy={chosenShape.dot[1]} r={5 * px} class="chosen" />
			{/if}
		{/if}
	</svg>
</div>
<ul class="legend" aria-label="Share of tagged places">
	{#each legend as l (l.i)}
		<li><span class="swatch s{l.i}"></span>{l.text}</li>
	{/each}
	<li><span class="swatch none"></span>Not enough data</li>
</ul>

<style>
	/* One hue, from the surface through full strength towards the text colour; a country without data is grey. */
	.s0 {
		--shade: color-mix(in oklab, var(--data-1) 5%, var(--surface));
	}
	.s1 {
		--shade: color-mix(in oklab, var(--data-1) 20%, var(--surface));
	}
	.s2 {
		--shade: color-mix(in oklab, var(--data-1) 40%, var(--surface));
	}
	.s3 {
		--shade: color-mix(in oklab, var(--data-1) 65%, var(--surface));
	}
	.s4 {
		--shade: var(--data-1);
	}
	.s5 {
		--shade: color-mix(in oklab, var(--data-1) 60%, var(--text));
	}
	.none {
		--shade: color-mix(in oklab, var(--text-muted) 38%, var(--surface));
	}

	.map {
		margin-top: var(--sp-3);
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	path,
	circle {
		fill: var(--shade);
		stroke: var(--text-muted);
		stroke-width: 0.5px;
		vector-effect: non-scaling-stroke;
		cursor: pointer;
	}
	.chosen {
		fill: none;
		stroke: var(--accent);
		stroke-width: 2px;
		pointer-events: none;
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-1) var(--sp-3);
		margin: var(--sp-2) 0 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: var(--sp-1);
	}
	.swatch {
		width: 16px;
		height: 12px;
		background: var(--shade);
		border: 1px solid var(--text-muted);
		border-radius: 2px;
	}
</style>
