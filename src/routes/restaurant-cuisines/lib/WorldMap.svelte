<!--
	The share of one cuisine per country. A pointer names, outlines and picks countries here; the
	country list and the highest shares below do the same by keyboard and screen reader. `words`
	stand on the open sea where there is room, else under the map; `over` is a message on it.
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
		/** A country's name and share. */
		readout: (cc: string) => [name: string, share: string];
		/** The headline: in the empty Pacific where there is room, else under the map. */
		words: Snippet;
		/** A message over the middle of the map. */
		over?: Snippet;
	} = $props();

	const uid = $props.id();
	/** The country under the pointer, and where that is in the map's box. */
	let pointed = $state<{ cc: string; x: number; y: number } | null>(null);
	const read = $derived(readout(chosen));
	const tip = $derived(pointed && shares.size ? readout(pointed.cc) : null);

	const shapes = Object.entries(
		outlines.shapes as Record<string, { d: string; dot?: number[] }>
	).map(([cc, s]) => ({ cc, ...s }));
	const pointedShape = $derived(shapes.find((s) => s.cc === pointed?.cc));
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
				? `Over ${from * 100}%`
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
			onpointermove={(e) => {
				// A finger picks; only a mouse or pen points.
				if (e.pointerType === 'touch') return;
				const cc = under(e);
				const box = e.currentTarget.getBoundingClientRect();
				pointed = cc ? { cc, x: e.clientX - box.left, y: e.clientY - box.top } : null;
			}}
			onpointerleave={() => (pointed = null)}
		>
			<!-- Hatched, so that "no data" is not one more shade. Drawn in screen pixels. -->
			<pattern
				id="{uid}-hatch"
				width="6"
				height="6"
				patternUnits="userSpaceOnUse"
				patternTransform="scale({view.width / width} {view.height / height}) rotate(45)"
			>
				<rect class="hatch-ground" width="6" height="6" />
				<rect class="hatch-line" width="1.5" height="6" />
			</pattern>
			{#each shapes as s (s.cc)}
				<path
					d={s.d}
					class={step(s.cc)}
					style:fill={shares.size && !shares.has(s.cc) ? `url(#${uid}-hatch)` : undefined}
					data-cc={s.cc}
				/>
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
			{#if pointedShape}<path d={pointedShape.d} class="pointed" />{/if}
			{#if chosenShape}
				<path d={chosenShape.d} class="chosen" />
				{#if chosenShape.dot}
					<ellipse cx={chosenShape.dot[0]} cy={chosenShape.dot[1]} {...round(5)} class="chosen" />
				{/if}
			{/if}
		</svg>
		{#if tip && pointed}
			<!-- Beside the pointer, towards the middle of the map. -->
			<p
				class="tip"
				aria-hidden="true"
				data-testid="map-tip"
				style:left="{pointed.x}px"
				style:top="{pointed.y}px"
				style:translate="{pointed.x > width / 2 ? 'calc(-100% - 10px)' : '14px'}
				{pointed.y > height / 2 ? 'calc(-100% - 8px)' : '14px'}"
			>
				{tip[0]} <strong>{tip[1]}</strong>
			</p>
		{/if}
		{#if over}<div class="over">{@render over()}</div>{/if}
	</div>
	<div class="words">
		{@render words()}
		{#if shares.size}
			<p class="readout">
				<span aria-live="polite" data-testid="readout"
					>{read[0]}<span class="sr-only">:</span> <strong>{read[1]}</strong></span
				>
				<span class="hint">Pick a country</span>
			</p>
		{/if}
	</div>
	<ul class="legend" aria-label="Share of the places that say what they serve">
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
			color-mix(in oklab, var(--data-1) 18%, var(--surface)),
			color-mix(in oklab, var(--data-1) 40%, var(--surface))
		);
	}
	.s2 {
		--shade: light-dark(
			color-mix(in oklab, var(--data-1) 34%, var(--surface)),
			color-mix(in oklab, var(--data-1) 72%, var(--surface))
		);
	}
	.s3 {
		--shade: light-dark(color-mix(in oklab, var(--data-1) 54%, var(--surface)), var(--data-1));
	}
	.s4 {
		--shade: light-dark(
			color-mix(in oklab, var(--data-1) 78%, var(--surface)),
			color-mix(in oklab, var(--data-1) 74%, var(--text))
		);
	}
	.s5 {
		--shade: light-dark(
			color-mix(in oklab, var(--data-1) 92%, var(--text)),
			color-mix(in oklab, var(--data-1) 48%, var(--text))
		);
	}
	.s6 {
		--shade: light-dark(
			color-mix(in oklab, var(--data-1) 45%, var(--text)),
			color-mix(in oklab, var(--data-1) 20%, var(--text))
		);
	}
	.none {
		--shade: color-mix(in oklab, var(--text-muted) 38%, var(--surface));
	}
	.hatch-ground {
		fill: color-mix(in oklab, var(--text-muted) 12%, var(--surface));
	}
	.hatch-line {
		fill: color-mix(in oklab, var(--text-muted) 60%, var(--surface));
	}
	.swatch.none {
		background: repeating-linear-gradient(
			-45deg,
			color-mix(in oklab, var(--text-muted) 60%, var(--surface)) 0 1.5px,
			color-mix(in oklab, var(--text-muted) 12%, var(--surface)) 1.5px 4.5px
		);
	}

	/* Before the data arrives: pale land, no judgement on any country. */
	.pending svg {
		opacity: 0.5;
	}
	.pending .legend {
		visibility: hidden;
	}
	.words {
		min-height: 7.5rem;
	}
	.wrap {
		position: relative;
		display: grid;
		gap: var(--sp-2);
		min-width: 0;
	}
	.readout {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--sp-3);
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
	.map {
		position: relative;
	}
	.map > .tip {
		position: absolute;
		z-index: 2;
		width: max-content;
		margin: 0;
		padding: var(--sp-1) var(--sp-2);
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
		pointer-events: none;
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
	/* On one screen the map fills its box. */
	@media (min-width: 64rem) {
		.wrap {
			flex: 1;
			grid-template: minmax(0, 1fr) / minmax(0, 1fr);
			grid-auto-rows: auto;
			min-height: 17rem;
		}
		svg {
			position: absolute;
			inset: 0;
			aspect-ratio: auto;
		}
		.words {
			display: flex;
			justify-content: space-between;
			align-items: end;
			gap: var(--sp-3);
			min-height: 0;
		}
		.readout {
			flex: none;
		}
	}
	/* With room for them, the words and the legend sit on the open sea. Narrower, or in a wide font,
	   they would run into the Americas and Australia. */
	@media (min-width: 75rem) {
		.words {
			position: absolute;
			left: 0;
			bottom: 0;
			z-index: 1;
			display: block;
			width: 23%;
			pointer-events: none;
		}
		.words :global(button) {
			pointer-events: auto;
		}
		.legend {
			position: absolute;
			left: 36%;
			bottom: 0;
			z-index: 1;
			pointer-events: none;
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
	.pointed {
		fill: none;
		stroke: var(--text);
		stroke-width: 1.5px;
		pointer-events: none;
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
