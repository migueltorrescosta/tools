<!--
	The share of one cuisine per country. A pointer reads and picks countries here; the country
	list and the ranking beside it do the same by keyboard and screen reader.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import outlines from '#lib/restaurant-cuisines/outlines.json';
	import { formatShare, SHARE_STEPS, stepOf } from '#lib/restaurant-cuisines/data.js';

	let {
		shares,
		chosen,
		label,
		onpick,
		readout,
		words,
		over
	}: {
		/** The shown countries' shares; the rest are grey. */
		shares: ReadonlyMap<string, number>;
		chosen: string;
		/** What the map shows, for screen readers. */
		label: string;
		onpick: (cc: string) => void;
		/** The name and share of the country under the pointer, or of the chosen one. */
		readout: (cc: string) => [name: string, share: string];
		/** The headline: in the empty Pacific where there is room, else under the map. */
		words: Snippet;
		/** A message over the middle of the map. */
		over?: Snippet;
	} = $props();

	let pointed = $state<string | null>(null);
	const read = $derived(readout(pointed ?? chosen));

	const shapes = Object.entries(
		outlines.shapes as Record<string, { d: string; dot?: number[] }>
	).map(([cc, s]) => ({ cc, ...s }));
	const chosenShape = $derived(shapes.find((s) => s.cc === chosen));

	// The map fills whatever box it gets, so its width never depends on the height: longitude and
	// latitude are stretched apart. Cut off: the open Pacific east of 180°, and what lies north of
	// 72.5° N and south of 54.5° S.
	const at = (degrees: number) => degrees * outlines.scale;
	const view = {
		x: at(180 - 169),
		y: at(outlines.north - 72.5),
		width: at(180 + 169),
		height: at(72.5 + 54.5)
	};
	let width = $state(1000);
	let height = $state(400);
	/** A dot's radii for `r` px, round however the map is stretched. */
	const round = (r: number) => ({ rx: (r * view.width) / width, ry: (r * view.height) / height });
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

<div class="wrap" class:pending={!shares.size}>
	<div class="map" bind:clientWidth={width} bind:clientHeight={height} data-testid="world-map">
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
		<svg
			viewBox="{view.x} {view.y} {view.width} {view.height}"
			preserveAspectRatio="none"
			role="img"
			aria-label={label}
			onclick={(e) => {
				const cc = under(e);
				if (cc) onpick(cc);
			}}
			onpointerover={(e) => (pointed = under(e))}
			onpointerleave={() => (pointed = null)}
		>
			{#each shapes as s (s.cc)}
				<path d={s.d} class={step(s.cc)} data-cc={s.cc} />
			{/each}
			<!-- Countries too small to see, once they have a share to show. -->
			{#each shapes as s (s.cc)}
				{#if s.dot && shares.has(s.cc)}
					<ellipse
						cx={s.dot[0]}
						cy={s.dot[1]}
						{...round(width < 600 ? 2.5 : 4)}
						class={step(s.cc)}
						data-cc={s.cc}
					/>
				{/if}
			{/each}
			{#if chosenShape}
				<path d={chosenShape.d} class="chosen" />
				{#if chosenShape.dot}
					<ellipse cx={chosenShape.dot[0]} cy={chosenShape.dot[1]} {...round(5)} class="chosen" />
				{/if}
			{/if}
		</svg>
		{#if over}<div class="over">{@render over()}</div>{/if}
	</div>
	<div class="words">
		{@render words()}
		{#if shares.size}
			<p class="readout" data-testid="readout">
				<span>{read[0]}</span><span class="sr-only">: </span><strong>{read[1]}</strong>
			</p>
		{/if}
	</div>
	<ul class="legend" aria-label="Share of tagged places">
		{#each legend as l (l.i)}
			<li><span class="swatch s{l.i}"></span>{l.text}</li>
		{/each}
		<li><span class="swatch none"></span>Not enough data</li>
	</ul>
</div>

<style>
	/* One hue, darker on light and lighter on dark, in even steps of lightness; a country without
	   data is grey. */
	.s0 {
		--shade: color-mix(in oklab, var(--data-1) 5%, var(--surface));
	}
	.s1 {
		--shade: light-dark(
			color-mix(in oklab, var(--data-1) 20%, var(--surface)),
			color-mix(in oklab, var(--data-1) 45%, var(--surface))
		);
	}
	.s2 {
		--shade: light-dark(
			color-mix(in oklab, var(--data-1) 40%, var(--surface)),
			color-mix(in oklab, var(--data-1) 80%, var(--surface))
		);
	}
	.s3 {
		--shade: light-dark(
			color-mix(in oklab, var(--data-1) 65%, var(--surface)),
			color-mix(in oklab, var(--data-1) 88%, var(--text))
		);
	}
	.s4 {
		--shade: light-dark(var(--data-1), color-mix(in oklab, var(--data-1) 55%, var(--text)));
	}
	.s5 {
		--shade: light-dark(
			color-mix(in oklab, var(--data-1) 60%, var(--text)),
			color-mix(in oklab, var(--data-1) 22%, var(--text))
		);
	}
	.none {
		--shade: color-mix(in oklab, var(--text-muted) 38%, var(--surface));
	}

	/* Before the data arrives: pale land, no judgement on any country. */
	.pending svg {
		opacity: 0.5;
	}
	.pending .legend {
		visibility: hidden;
	}
	.words {
		min-height: 6.5rem;
	}
	.wrap {
		position: relative;
		display: grid;
		gap: var(--sp-2);
		min-width: 0;
	}
	.readout {
		display: flex;
		gap: var(--sp-2);
		margin: var(--sp-1) 0 0;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	/* The message shares the map's cell, so a long one makes room instead of being cut. */
	.map {
		display: grid;
		min-width: 0;
	}
	.map > :global(*) {
		grid-area: 1 / 1;
	}
	svg {
		display: block;
		width: 100%;
		aspect-ratio: 2.1;
		height: 100%;
	}
	.over {
		place-self: center;
		z-index: 1;
		max-width: min(100%, 34rem);
		margin: var(--sp-2);
		padding: var(--sp-3);
		border-radius: var(--radius);
		background: color-mix(in oklab, var(--surface) 90%, transparent);
	}
	/* On one screen the map fills its box; the words and the legend sit on the open sea. */
	@media (min-width: 64rem) {
		.wrap {
			flex: 1;
			grid-template: minmax(0, 1fr) / minmax(0, 1fr);
			min-height: 17rem;
		}
		.map {
			position: relative;
		}
		svg {
			position: absolute;
			inset: 0;
			aspect-ratio: auto;
		}
		.words,
		.legend {
			position: absolute;
			z-index: 1;
			pointer-events: none;
		}
		.words :global(button) {
			pointer-events: auto;
		}
		.words {
			left: 0;
			bottom: 0;
			width: 23%;
			min-height: 0;
		}
		.legend {
			left: 36%;
			bottom: 0;
		}
	}
	path,
	ellipse {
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
		margin: 0;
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
