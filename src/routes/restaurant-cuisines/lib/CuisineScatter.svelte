<!--
	Each cuisine's share in the country against its share in the average country, both on log
	scales; above the diagonal it is commoner here. A press picks the nearest dot. For the keyboard
	and screen readers the dots are one radio group: one tab stop, arrow keys move and pick.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import { formatShare, type CuisineRow } from '#lib/restaurant-cuisines/data.js';
	import { shortLabel } from '#lib/restaurant-cuisines/vocabulary.js';
	import { axisFor, isFree, logScale, placeLabels } from '#lib/restaurant-cuisines/scatter.js';

	let {
		rows,
		named,
		chosen,
		country,
		onpick
	}: {
		/** The first `named` rows always have their label. */
		rows: readonly CuisineRow[];
		named: number;
		chosen: string;
		/** The country's name inside a sentence. */
		country: string;
		onpick: (id: string) => void;
	} = $props();

	let width = $state(420);
	let height = $state(200);
	let svg = $state<SVGSVGElement>();
	let pointed = $state<string | null>(null);

	const plot = $derived({ left: 36, top: 16, right: width - 4, bottom: height - 32 });
	const xAxis = $derived(axisFor(rows.map((r) => r.average)));
	const yAxis = $derived(axisFor(rows.map((r) => r.share)));
	const x = $derived(logScale(xAxis, plot.left + 24, plot.right - 16));
	const y = $derived(logScale(yAxis, plot.bottom - 10, plot.top + 8));

	const measure = (() => {
		let pen: CanvasRenderingContext2D | null | undefined;
		return (text: string) => {
			pen ??=
				typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
			if (!pen || !svg) return text.length * 7;
			pen.font = `600 12px ${getComputedStyle(svg).fontFamily}`;
			return pen.measureText(text).width;
		};
	})();
	const dots = $derived(
		rows.map((r) => ({ x: x(r.average), y: y(r.share), width: measure(shortLabel(r.id)) }))
	);

	const labels = $derived(placeLabels(dots, plot, named));

	/** Where a share is `times` the average, clipped to the plot, with a place for its name. */
	function multiple(times: number, words: string) {
		const from = Math.max(xAxis.lo, yAxis.lo / times);
		const to = Math.min(xAxis.hi, yAxis.hi / times);
		if (from >= to) return null;
		const line = { x1: x(from), y1: y(from * times), x2: x(to), y2: y(to * times) };
		const [dx, dy] = [line.x2 - line.x1, line.y2 - line.y1];
		const length = Math.hypot(dx, dy);
		const [cos, sin] = [dx / length, dy / length];
		const turn = (Math.atan2(dy, dx) * 180) / Math.PI;
		const width = measure(words);
		// Under or over the line, wherever nothing else is; no words where there is no such place.
		const name = [0.85, 0.7, 0.55, 0.4, 0.25, 0.12]
			.flatMap((part) =>
				[13, -5].map((off) => ({
					x: line.x1 + part * dx - off * sin,
					y: line.y1 + part * dy + off * cos,
					turn
				}))
			)
			.find((at) => isFree(at, width, dots, labels, plot));
		return { line, words, name };
	}
	const same = $derived(multiple(1, 'same as average'));
	const tenfold = $derived(multiple(10, '10 × average'));

	const shown = $derived(rows.find((r) => r.id === pointed) ?? null);
	/** The radio group's one tab stop. */
	const stop = $derived(rows.some((r) => r.id === chosen) ? chosen : rows[0]?.id);
	const say = (r: CuisineRow) =>
		`${r.label}: ${formatShare(r.share)} in ${country}, ${formatShare(r.average)} in the average country`;

	/** The dot nearest the pointer, within a finger's reach. */
	function nearest(e: MouseEvent): string | null {
		const at = svg!.getBoundingClientRect();
		let best: string | null = null;
		let reach = 28;
		rows.forEach((r, i) => {
			const d = Math.hypot(dots[i].x - (e.clientX - at.left), dots[i].y - (e.clientY - at.top));
			if (d < reach) [best, reach] = [r.id, d];
		});
		return best;
	}

	/** Pick a dot and keep the focus on it: picked dots are drawn first, so it moves in the page. */
	async function pick(id: string) {
		onpick(id);
		await tick();
		svg?.querySelector<SVGElement>(`[data-id="${CSS.escape(id)}"]`)?.focus();
	}

	function onkeydown(e: KeyboardEvent) {
		// Alt with an arrow goes back in the browser.
		if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
		const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
		if (!step) return;
		e.preventDefault();
		// Left to right as drawn, so the arrows go where they point.
		const order = rows.map((r, i) => ({ id: r.id, x: dots[i].x })).sort((a, b) => a.x - b.x);
		const next =
			order[(order.findIndex((o) => o.id === stop) + step + order.length) % order.length];
		void pick(next.id);
	}
</script>

<p class="readout" data-testid="scatter-readout">
	{shown ? say(shown) : 'Above the dashed line: more common here than on average.'}
</p>
<div class="plot" bind:clientWidth={width} bind:clientHeight={height}>
	<!-- The keyboard route is on the dots; a press anywhere picks the nearest. -->
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
	<svg
		bind:this={svg}
		{width}
		{height}
		role="radiogroup"
		aria-label="Cuisines by share in {country} and in the average country"
		tabindex="-1"
		style:cursor={pointed ? 'pointer' : 'default'}
		onclick={(e) => {
			const id = nearest(e);
			if (id) void pick(id);
		}}
		onpointermove={(e) => (pointed = nearest(e))}
		onpointerleave={() => (pointed = null)}
		onfocusin={(e) => (pointed = (e.target as SVGElement).dataset.id ?? null)}
		onfocusout={() => (pointed = null)}
		{onkeydown}
	>
		<g aria-hidden="true">
			{#each xAxis.ticks as t (t)}
				<line
					class="grid"
					data-at="{t * 100}%"
					x1={x(t)}
					x2={x(t)}
					y1={plot.top}
					y2={plot.bottom}
				/>
				<text class="tick" x={x(t)} y={plot.bottom + 13} text-anchor="middle">{t * 100}%</text>
			{/each}
			{#each yAxis.ticks as t (t)}
				<line
					class="grid"
					data-at="{t * 100}%"
					x1={plot.left}
					x2={plot.right}
					y1={y(t)}
					y2={y(t)}
				/>
				<text class="tick" x={plot.left - 5} y={y(t) + 4} text-anchor="end">{t * 100}%</text>
			{/each}
			<text class="axis" x={0} y={11}>Share in {country} ↑</text>
			<text class="axis" x={plot.right} y={height - 4} text-anchor="end"
				>Share in the average country →</text
			>
			{#each [tenfold, same] as m (m?.words)}
				<!-- The line under the plot's title names the dashed line; the other one needs its words. -->
				{#if m && (m.name || m === same)}
					<line
						class="multiple"
						class:faint={m === tenfold}
						{...m.line}
						data-testid={m === same ? 'same' : 'tenfold'}
					/>
					{#if m.name}
						<text
							class="tick"
							text-anchor="middle"
							transform="translate({m.name.x} {m.name.y}) rotate({m.name.turn})">{m.words}</text
						>
					{/if}
				{/if}
			{/each}
		</g>
		{#each rows as r, i (r.id)}
			<g
				role="radio"
				aria-checked={r.id === chosen}
				aria-label={say(r)}
				tabindex={r.id === stop ? 0 : -1}
				data-id={r.id}
				class:on={r.id === chosen}
				class:lit={r.id === pointed}
			>
				{#if labels[i]?.away}
					<line class="lead" x1={dots[i].x} y1={dots[i].y} x2={labels[i].x} y2={labels[i].y - 4} />
				{/if}
				<circle cx={dots[i].x} cy={dots[i].y} r={r.id === chosen ? 6 : 4.5} />
				{#if labels[i]}
					<text x={labels[i].x} y={labels[i].y} text-anchor={labels[i].anchor}
						>{shortLabel(r.id)}</text
					>
				{/if}
			</g>
		{/each}
	</svg>
</div>

<style>
	.readout {
		margin: 0;
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
	.plot {
		position: relative;
		flex: 1;
		min-height: 13rem;
	}
	svg {
		position: absolute;
		inset: 0;
		font-size: 12px;
	}
	text {
		fill: var(--text);
		paint-order: stroke;
		stroke: color-mix(in oklab, var(--surface) 80%, transparent);
		stroke-width: 3px;
	}
	.tick,
	.axis {
		fill: var(--text-muted);
	}
	.grid {
		stroke: var(--border);
	}
	.multiple {
		stroke: var(--text-muted);
		stroke-width: 1.5;
		stroke-dasharray: 4 3;
	}
	.faint {
		stroke-width: 1;
		stroke-dasharray: none;
		opacity: 0.4;
	}
	.lead {
		stroke: var(--text-muted);
	}
	circle {
		fill: var(--data-1);
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.on text,
	.lit text {
		font-weight: 600;
	}
	.on circle {
		stroke: var(--accent);
		stroke-width: 3;
	}
	.lit circle {
		stroke: var(--text);
		stroke-width: 2;
	}
	g:focus {
		outline: none;
	}
	g:focus-visible circle {
		stroke: var(--focus-ring);
		stroke-width: 4;
	}
	@media (min-width: 64rem) {
		.plot {
			min-height: 0;
		}
	}
</style>
