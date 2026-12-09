<!--
	The phase portrait in SVG: direction arrows coloured by speed, nullclines,
	separatrices, trajectories and equilibrium markers, with equal axes. Click
	or tap to start a trajectory, drag to pan, wheel or pinch to zoom; the
	keyboard pans with the arrows, zooms with + and −, and starts a trajectory
	at the centre with Enter.
-->
<script module lang="ts">
	/** Speed levels of the arrows, slow to fast. */
	export const LEVELS = 5;
	export const markerShape = (e: Equilibrium): 'stable' | 'unstable' | 'saddle' | 'open' =>
		!e.type.hyperbolic
			? 'open'
			: e.type.kind === 'saddle'
				? 'saddle'
				: e.type.stability === 'stable'
					? 'stable'
					: 'unstable';
	import type { Equilibrium } from '#lib/phase-planes/equilibria.js';
</script>

<script lang="ts">
	import { formatTick, niceTicks } from '#lib/plot.js';
	import { speedLevel, type ArrowGrid } from '#lib/phase-planes/arrows.js';
	import type { Separatrix, Trajectory } from '#lib/phase-planes/portrait.js';
	import type { View } from '#lib/phase-planes/presets.js';
	import { RADIUS_RANGE } from '#lib/phase-planes/state.js';
	import { typeName } from '#lib/phase-planes/linear.js';
	import { Axis } from '#lib/ui/index.js';

	const uid = $props.id();

	let {
		view,
		arrows,
		nullclines,
		equilibria,
		selected = null,
		onselect,
		trajectories,
		separatrices,
		layers,
		label,
		onseed,
		onview
	}: {
		view: View;
		arrows: ArrowGrid | null;
		/** Zero contours of ẋ and ẏ as flat segment lists. */
		nullclines: { f: number[]; g: number[] } | null;
		equilibria: Equilibrium[];
		selected?: number | null;
		onselect?: (i: number) => void;
		trajectories: Trajectory[];
		separatrices: Separatrix[];
		layers: { arrows: boolean; nullclines: boolean; separatrices: boolean };
		label: string;
		onseed: (x: number, y: number) => void;
		onview: (v: View) => void;
	} = $props();

	const LEFT = 44;
	const RIGHT = 8;
	const TOP = 8;
	const BOTTOM = 30;

	let width = $state(480);
	const side = $derived(Math.max(160, width - LEFT - RIGHT));
	const height = $derived(side + TOP + BOTTOM);

	const sx = $derived((x: number) => LEFT + ((x - (view.cx - view.r)) / (2 * view.r)) * side);
	const sy = $derived((y: number) => TOP + ((view.cy + view.r - y) / (2 * view.r)) * side);
	const toWorld = (px: number, py: number): [number, number] => [
		view.cx - view.r + ((px - LEFT) / side) * 2 * view.r,
		view.cy + view.r - ((py - TOP) / side) * 2 * view.r
	];

	const xTicks = $derived(niceTicks(view.cx - view.r, view.cx + view.r, side < 300 ? 4 : 6));
	const yTicks = $derived(niceTicks(view.cy - view.r, view.cy + view.r, side < 300 ? 4 : 6));

	const r1 = (v: number) => Math.round(v * 10) / 10;

	/** One path per speed level. */
	const arrowPaths = $derived.by(() => {
		const out: string[] = Array(LEVELS).fill('');
		if (!arrows) return out;
		const cell = side / 20;
		const len = 0.62 * cell;
		const head = Math.min(5, 0.22 * cell);
		for (const a of arrows.arrows) {
			const k = Math.min(
				LEVELS - 1,
				Math.floor(speedLevel(a.speed, arrows.min, arrows.max) * LEVELS)
			);
			const cx = sx(a.x);
			const cy = sy(a.y);
			// Screen y points down.
			const ux = a.ux;
			const uy = -a.uy;
			const x0 = cx - (ux * len) / 2;
			const y0 = cy - (uy * len) / 2;
			const x1 = cx + (ux * len) / 2;
			const y1 = cy + (uy * len) / 2;
			const hx1 = x1 - head * (ux * 0.87 - uy * 0.5);
			const hy1 = y1 - head * (uy * 0.87 + ux * 0.5);
			const hx2 = x1 - head * (ux * 0.87 + uy * 0.5);
			const hy2 = y1 - head * (uy * 0.87 - ux * 0.5);
			out[k] +=
				`M${r1(x0)} ${r1(y0)}L${r1(x1)} ${r1(y1)}M${r1(hx1)} ${r1(hy1)}L${r1(x1)} ${r1(y1)}L${r1(hx2)} ${r1(hy2)}`;
		}
		return out;
	});

	function segments(seg: number[]): string {
		let d = '';
		for (let i = 0; i + 3 < seg.length; i += 4)
			d += `M${r1(sx(seg[i]))} ${r1(sy(seg[i + 1]))}L${r1(sx(seg[i + 2]))} ${r1(sy(seg[i + 3]))}`;
		return d;
	}

	/** A polyline, broken where it runs far outside the plot. */
	function line(xs: number[], ys: number[]): string {
		let d = '';
		let pen = false;
		const far = 4 * side;
		for (let i = 0; i < xs.length; i++) {
			const px = sx(xs[i]);
			const py = sy(ys[i]);
			if (
				!Number.isFinite(px) ||
				!Number.isFinite(py) ||
				Math.abs(px) > far ||
				Math.abs(py) > far
			) {
				pen = false;
				continue;
			}
			d += `${pen ? 'L' : 'M'}${r1(px)} ${r1(py)}`;
			pen = true;
		}
		return d;
	}

	/** An arrowhead halfway along the forward part, so the direction of time shows. */
	function midArrow(t: Trajectory): string | null {
		const i0 = t.t.indexOf(0);
		const end = t.t.length - 1;
		if (end - i0 < 4) return null;
		const i = i0 + Math.floor((end - i0) / 2);
		const ax = sx(t.x[i]);
		const ay = sy(t.y[i]);
		const bx = sx(t.x[i + 1]);
		const by = sy(t.y[i + 1]);
		const n = Math.hypot(bx - ax, by - ay);
		if (!(n > 0) || ax < LEFT || ax > LEFT + side || ay < TOP || ay > TOP + side) return null;
		const ux = (bx - ax) / n;
		const uy = (by - ay) / n;
		const s = 7;
		return `M${r1(ax - s * (ux * 0.87 - uy * 0.5))} ${r1(ay - s * (uy * 0.87 + ux * 0.5))}L${r1(ax)} ${r1(ay)}L${r1(ax - s * (ux * 0.87 + uy * 0.5))} ${r1(ay - s * (uy * 0.87 - ux * 0.5))}`;
	}

	// --- Pointer: tap to seed, drag to pan, pinch or wheel to zoom ---
	let svg = $state<SVGSVGElement>();
	const pointers = new Map<number, [number, number]>();
	let downAt: [number, number] | null = null;
	let moved = false;
	let startView: View | null = null;
	let pinchStart = 0;

	function local(e: PointerEvent | WheelEvent): [number, number] {
		const rect = svg!.getBoundingClientRect();
		return [
			((e.clientX - rect.left) * width) / rect.width,
			((e.clientY - rect.top) * height) / rect.height
		];
	}

	function down(e: PointerEvent) {
		if (e.button !== 0) return;
		(e.currentTarget as Element).setPointerCapture(e.pointerId);
		pointers.set(e.pointerId, local(e));
		startView = { ...view };
		if (pointers.size === 1) {
			downAt = local(e);
			moved = false;
		} else if (pointers.size === 2) {
			const [a, b] = [...pointers.values()];
			pinchStart = Math.hypot(a[0] - b[0], a[1] - b[1]);
			moved = true;
		}
	}

	function move(e: PointerEvent) {
		if (!pointers.has(e.pointerId) || !startView) return;
		pointers.set(e.pointerId, local(e));
		if (pointers.size === 2) {
			const [a, b] = [...pointers.values()];
			const dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
			if (pinchStart > 0 && dist > 0)
				onview(clampView({ ...startView, r: (startView.r * pinchStart) / dist }));
			return;
		}
		if (!downAt) return;
		const [px, py] = local(e);
		if (!moved && Math.hypot(px - downAt[0], py - downAt[1]) < 5) return;
		moved = true;
		const k = (2 * startView.r) / side;
		onview({
			...startView,
			cx: startView.cx - (px - downAt[0]) * k,
			cy: startView.cy + (py - downAt[1]) * k
		});
	}

	function up(e: PointerEvent) {
		if (!pointers.has(e.pointerId)) return;
		pointers.delete(e.pointerId);
		if (pointers.size === 0) {
			if (!moved && downAt) {
				const [px, py] = local(e);
				if (px >= LEFT && px <= LEFT + side && py >= TOP && py <= TOP + side)
					onseed(...toWorld(px, py));
			}
			downAt = null;
			startView = null;
		} else {
			downAt = null;
		}
	}

	const clampView = (v: View): View => ({
		...v,
		r: Math.min(RADIUS_RANGE.max, Math.max(RADIUS_RANGE.min, v.r))
	});

	/** Zoom by `factor` about the screen point (px, py). */
	function zoomAt(factor: number, px: number, py: number) {
		const [wx, wy] = toWorld(px, py);
		const r = Math.min(RADIUS_RANGE.max, Math.max(RADIUS_RANGE.min, view.r * factor));
		const k = r / view.r;
		onview({ cx: wx + (view.cx - wx) * k, cy: wy + (view.cy - wy) * k, r });
	}

	$effect(() => {
		if (!svg) return;
		const el = svg;
		const wheel = (e: WheelEvent) => {
			e.preventDefault();
			const [px, py] = local(e);
			zoomAt(Math.exp(Math.max(-0.5, Math.min(0.5, e.deltaY * 0.002))), px, py);
		};
		el.addEventListener('wheel', wheel, { passive: false });
		return () => el.removeEventListener('wheel', wheel);
	});

	let focused = $state(false);
	function key(e: KeyboardEvent) {
		if (e.target !== svg) return;
		const step = 0.1 * view.r;
		const pans: Record<string, [number, number]> = {
			ArrowLeft: [-step, 0],
			ArrowRight: [step, 0],
			ArrowUp: [0, step],
			ArrowDown: [0, -step]
		};
		if (e.key in pans) {
			e.preventDefault();
			const [dx, dy] = pans[e.key];
			onview({ ...view, cx: view.cx + dx, cy: view.cy + dy });
		} else if (e.key === '+' || e.key === '=') {
			e.preventDefault();
			onview(clampView({ ...view, r: view.r / 1.25 }));
		} else if (e.key === '-' || e.key === '_') {
			e.preventDefault();
			onview(clampView({ ...view, r: view.r * 1.25 }));
		} else if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			onseed(view.cx, view.cy);
		}
	}

	function eqKey(e: KeyboardEvent, i: number) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			onselect?.(i);
		}
	}

	const fmt = (v: number) => Number(v.toPrecision(3)).toString().replace('-', '−');
	const sel = $derived(selected !== null ? equilibria[selected] : undefined);
	/** Eigenvector lines through the selected equilibrium. */
	const eigenLines = $derived.by(() => {
		if (!sel) return [];
		const L = 0.18 * view.r;
		return sel.type.vectors.map((v) => [
			sx(sel.x - L * v[0]),
			sy(sel.y - L * v[1]),
			sx(sel.x + L * v[0]),
			sy(sel.y + L * v[1])
		]);
	});
</script>

<div class="portrait" bind:clientWidth={width}>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (role="application": keys pan, zoom and start a trajectory) -->
	<svg
		bind:this={svg}
		viewBox="0 0 {width} {height}"
		{width}
		{height}
		role="application"
		aria-label={label}
		aria-describedby="{uid}-keys"
		tabindex="0"
		data-testid="portrait"
		onpointerdown={down}
		onpointermove={move}
		onpointerup={up}
		onpointercancel={up}
		onkeydown={key}
		onfocus={() => (focused = true)}
		onblur={() => (focused = false)}
	>
		<defs>
			<clipPath id="{uid}-clip"><rect x={LEFT} y={TOP} width={side} height={side} /></clipPath>
		</defs>
		<rect class="well" x={LEFT} y={TOP} width={side} height={side} />
		<Axis
			side="bottom"
			ticks={xTicks}
			scale={sx}
			at={TOP + side}
			from={LEFT}
			to={LEFT + side}
			format={formatTick}
			grid={[TOP, TOP + side]}
		/>
		<Axis
			side="left"
			ticks={yTicks}
			scale={sy}
			at={LEFT}
			from={TOP}
			to={TOP + side}
			format={formatTick}
			grid={[LEFT, LEFT + side]}
		/>
		<g clip-path="url(#{uid}-clip)">
			{#if layers.arrows}
				{#each arrowPaths as d, k (k)}
					<path class="arrow level-{k}" {d} />
				{/each}
			{/if}
			{#if layers.nullclines && nullclines}
				<path class="null-f" d={segments(nullclines.f)} data-testid="nullcline-x" />
				<path class="null-g" d={segments(nullclines.g)} data-testid="nullcline-y" />
			{/if}
			{#if layers.separatrices}
				{#each separatrices as s, i (i)}
					<path class="sep {s.kind}" d={line(s.x, s.y)} data-testid="separatrix" />
				{/each}
			{/if}
			{#each trajectories as t, i (i)}
				<path
					class="orbit"
					class:current={i === trajectories.length - 1}
					d={line(t.x, t.y)}
					data-testid="trajectory"
				/>
				{@const head = midArrow(t)}
				{#if head}<path class="orbit-head" d={head} />{/if}
				<circle class="seed" cx={sx(t.seed[0])} cy={sy(t.seed[1])} r="3" />
			{/each}
			{#each eigenLines as [x1, y1, x2, y2], i (i)}
				<line class="eigen" {x1} {y1} {x2} {y2} />
			{/each}
			{#each equilibria as e, i (i)}
				{@const shape = markerShape(e)}
				<g
					class="eq {shape}"
					class:selected={selected === i}
					transform="translate({r1(sx(e.x))} {r1(sy(e.y))})"
					role="button"
					tabindex="0"
					aria-label="Equilibrium at ({fmt(Math.abs(e.x) < 1e-6 * view.r ? 0 : e.x)}, {fmt(
						Math.abs(e.y) < 1e-6 * view.r ? 0 : e.y
					)}): {e.type.hyperbolic ? typeName(e.type) : 'non-hyperbolic'}"
					aria-pressed={selected === i}
					data-testid="equilibrium"
					onpointerdown={(ev) => {
						ev.stopPropagation();
						onselect?.(i);
					}}
					onkeydown={(ev) => eqKey(ev, i)}
				>
					<circle class="hit" r="14" />
					{#if shape === 'saddle'}
						<rect x="-5" y="-5" width="10" height="10" />
					{:else if shape === 'open'}
						<path d="M0 -7L7 0L0 7L-7 0Z" />
					{:else}
						<circle r="5.5" />
					{/if}
				</g>
			{/each}
			{#if focused}
				<g class="crosshair" aria-hidden="true">
					<line
						x1={LEFT + side / 2 - 8}
						x2={LEFT + side / 2 + 8}
						y1={TOP + side / 2}
						y2={TOP + side / 2}
					/>
					<line
						x1={LEFT + side / 2}
						x2={LEFT + side / 2}
						y1={TOP + side / 2 - 8}
						y2={TOP + side / 2 + 8}
					/>
				</g>
			{/if}
		</g>
		<text class="axis-name" x={LEFT + side - 4} y={TOP + side - 6} text-anchor="end">x</text>
		<text class="axis-name" x={LEFT + 6} y={TOP + 14}>y</text>
	</svg>
	<p id="{uid}-keys" class="sr-only">
		Arrow keys pan, plus and minus zoom, Enter starts a trajectory at the centre.
	</p>
</div>

<style>
	.portrait {
		width: 100%;
		min-width: 0;
	}

	svg {
		display: block;
		width: 100%;
		height: auto;
		touch-action: none;
		user-select: none;
		cursor: crosshair;
		border-radius: var(--radius);
	}

	svg:focus-visible {
		outline: 2px solid var(--focus-ring);
		outline-offset: 2px;
	}

	.well {
		fill: var(--sunken);
	}

	.arrow {
		fill: none;
		stroke-width: 1.3;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	/* Slow to fast: one hue, fainter to stronger */
	.level-0 {
		stroke: color-mix(in oklab, var(--data-1) 30%, var(--sunken));
	}
	.level-1 {
		stroke: color-mix(in oklab, var(--data-1) 47%, var(--sunken));
	}
	.level-2 {
		stroke: color-mix(in oklab, var(--data-1) 64%, var(--sunken));
	}
	.level-3 {
		stroke: color-mix(in oklab, var(--data-1) 82%, var(--sunken));
	}
	.level-4 {
		stroke: var(--data-1);
	}

	.null-f,
	.null-g {
		fill: none;
		stroke-width: 2;
	}
	.null-f {
		stroke: var(--data-2);
	}
	.null-g {
		stroke: var(--data-3);
		stroke-dasharray: 6 4;
	}

	.sep {
		fill: none;
		stroke: var(--data-6);
		stroke-width: 1.8;
	}
	.sep.stable {
		stroke-dasharray: 2 3;
	}

	.orbit {
		fill: none;
		stroke: var(--data-4);
		stroke-width: 1.6;
		opacity: 0.75;
	}
	.orbit.current {
		stroke-width: 2.4;
		opacity: 1;
	}
	.orbit-head {
		fill: none;
		stroke: var(--data-4);
		stroke-width: 2;
	}
	.seed {
		fill: var(--data-4);
	}

	.eigen {
		stroke: var(--text);
		stroke-width: 1.5;
		stroke-dasharray: 4 3;
	}

	.eq {
		cursor: pointer;
		outline: none;
	}
	.eq .hit {
		fill: transparent;
	}
	.eq :is(rect, path, circle:not(.hit)) {
		stroke: var(--text);
		stroke-width: 2;
		fill: var(--surface);
	}
	.eq.stable circle:not(.hit) {
		fill: var(--text);
	}
	.eq.selected :is(rect, path, circle:not(.hit)),
	.eq:focus-visible :is(rect, path, circle:not(.hit)) {
		stroke: var(--accent);
		stroke-width: 3;
	}

	.crosshair line {
		stroke: var(--accent);
		stroke-width: 1.5;
	}

	.axis-name {
		fill: var(--text-muted);
		font-size: 12px;
		font-style: italic;
	}
</style>
