<!--
	The trace–determinant plane: the parabola Δ = τ²/4, the named regions and
	one dot per equilibrium's Jacobian. In matrix mode the one dot can be
	dragged, or moved with the arrow keys, and the page rewrites the matrix.
-->
<script lang="ts">
	import { formatTick, niceTicks } from '#lib/plot.js';
	import { Axis } from '#lib/ui/index.js';

	let {
		points,
		selected = null,
		onselect,
		draggable = false,
		onmove,
		label
	}: {
		points: { trace: number; det: number; name: string }[];
		selected?: number | null;
		onselect?: (i: number) => void;
		draggable?: boolean;
		/** A drag or key moved the dot; `done` is true on release. */
		onmove?: (trace: number, det: number, done: boolean) => void;
		label: string;
	} = $props();

	const LEFT = 40;
	const RIGHT = 8;
	const TOP = 8;
	const BOTTOM = 42;

	let width = $state(320);
	const pw = $derived(Math.max(120, width - LEFT - RIGHT));
	const ph = $derived(Math.round(pw * 0.75));
	const height = $derived(ph + TOP + BOTTOM);

	/** Half-range of τ; Δ runs over ±R²/4 so the parabola meets the top corners. */
	let frozen: number | null = null;
	const R = $derived.by(() => {
		if (frozen !== null) return frozen;
		let r = 4;
		for (const p of points) {
			if (!Number.isFinite(p.trace) || !Number.isFinite(p.det)) continue;
			r = Math.max(r, 1.25 * Math.abs(p.trace), 2.5 * Math.sqrt(Math.abs(p.det)));
		}
		const step = 10 ** Math.floor(Math.log10(r));
		return Math.ceil(r / step) * step;
	});
	const D = $derived((R * R) / 4);

	const sx = $derived((t: number) => LEFT + ((t + R) / (2 * R)) * pw);
	const sy = $derived((d: number) => TOP + ((D - d) / (2 * D)) * ph);
	const clampX = (v: number) => Math.min(LEFT + pw, Math.max(LEFT, v));
	const clampY = (v: number) => Math.min(TOP + ph, Math.max(TOP, v));

	const parabola = $derived.by(() => {
		let d = '';
		for (let i = 0; i <= 60; i++) {
			const t = -R + (2 * R * i) / 60;
			d += `${i ? 'L' : 'M'}${sx(t).toFixed(1)} ${sy((t * t) / 4).toFixed(1)}`;
		}
		return d;
	});

	let svg = $state<SVGSVGElement>();
	let dragging = false;

	function world(e: PointerEvent): [number, number] {
		const rect = svg!.getBoundingClientRect();
		const px = ((e.clientX - rect.left) * width) / rect.width;
		const py = ((e.clientY - rect.top) * height) / rect.height;
		let t = -R + ((px - LEFT) / pw) * 2 * R;
		let d = D - ((py - TOP) / ph) * 2 * D;
		// Snap to the borders within 6 pixels, so a drag can land on a centre, a line or the parabola.
		const tPx = (2 * R) / pw;
		const dPx = (2 * D) / ph;
		if (Math.abs(t) < 6 * tPx) t = 0;
		if (Math.abs(d) < 6 * dPx) d = 0;
		else if (Math.abs(d - (t * t) / 4) < 6 * dPx) d = (t * t) / 4;
		const round = (v: number, px: number) => {
			const s = 10 ** Math.floor(Math.log10(px));
			return Math.round(v / s) * s;
		};
		return [t === 0 ? 0 : round(t, tPx), d === 0 || d === (t * t) / 4 ? d : round(d, dPx)];
	}

	function down(e: PointerEvent) {
		if (!draggable) return;
		e.stopPropagation();
		dragging = true;
		frozen = R;
		(e.currentTarget as Element).setPointerCapture(e.pointerId);
	}
	function move(e: PointerEvent) {
		if (!dragging) return;
		onmove?.(...world(e), false);
	}
	function up(e: PointerEvent) {
		if (!dragging) return;
		dragging = false;
		onmove?.(...world(e), true);
		frozen = null;
	}

	function key(e: KeyboardEvent, i: number) {
		if (!draggable) {
			if (e.key === 'Enter' || e.key === ' ') {
				e.preventDefault();
				onselect?.(i);
			}
			return;
		}
		const p = points[i];
		const step = e.shiftKey ? 1 : 0.1;
		const r1 = (v: number) => Math.round(v * 10) / 10;
		const moves: Record<string, [number, number]> = {
			ArrowLeft: [-step, 0],
			ArrowRight: [step, 0],
			ArrowUp: [0, step],
			ArrowDown: [0, -step]
		};
		if (!(e.key in moves)) return;
		e.preventDefault();
		const [dt, dd] = moves[e.key];
		onmove?.(r1(p.trace + dt), r1(p.det + dd), true);
	}

	/** The selected dot is drawn last, so it sits on top of any it overlaps. */
	const order = $derived(
		points.map((_, i) => i).sort((a, b) => Number(a === selected) - Number(b === selected))
	);
	const fmt = (v: number) => Number(v.toPrecision(3)).toString().replace('-', '−');
	const regions = $derived([
		{ t: 0, d: -0.55 * D, text: 'Saddles' },
		{ t: -0.72 * R, d: 0.06 * D, text: 'Stable nodes' },
		{ t: 0.72 * R, d: 0.06 * D, text: 'Unstable nodes' },
		{ t: -0.5 * R, d: 0.62 * D, text: 'Stable spirals' },
		{ t: 0.5 * R, d: 0.62 * D, text: 'Unstable spirals' }
	]);
</script>

<div class="tracedet" bind:clientWidth={width}>
	<svg
		bind:this={svg}
		viewBox="0 0 {width} {height}"
		{width}
		{height}
		role="group"
		aria-label={label}
		onpointermove={move}
		onpointerup={up}
		onpointercancel={up}
	>
		<rect class="well" x={LEFT} y={TOP} width={pw} height={ph} />
		<Axis
			side="bottom"
			ticks={niceTicks(-R, R, 4)}
			scale={sx}
			at={TOP + ph}
			from={LEFT}
			to={LEFT + pw}
			format={formatTick}
			title="Trace τ"
		/>
		<Axis
			side="left"
			ticks={niceTicks(-D, D, 4)}
			scale={sy}
			at={LEFT}
			from={TOP}
			to={TOP + ph}
			format={formatTick}
		/>
		<line class="zero" x1={LEFT} x2={LEFT + pw} y1={sy(0)} y2={sy(0)} />
		<line class="zero" x1={sx(0)} x2={sx(0)} y1={TOP} y2={sy(0)} />
		<path class="parabola" d={parabola} />
		{#each regions as r (r.text)}
			<text class="region" x={sx(r.t)} y={sy(r.d)} text-anchor="middle">{r.text}</text>
		{/each}
		<text class="region" x={sx(0) + 4} y={TOP + 12}>Centres</text>
		<text class="axis-name" x={LEFT + 4} y={TOP + 12}>Δ</text>
		{#each order as i (i)}
			{@const p = points[i]}
			{@const cx = clampX(sx(p.trace))}
			{@const cy = clampY(sy(p.det))}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex (the role is slider or button) -->
			<g
				class="dot"
				class:selected={selected === i || draggable}
				class:draggable
				transform="translate({cx.toFixed(1)} {cy.toFixed(1)})"
				role={draggable ? 'slider' : 'button'}
				tabindex="0"
				aria-label="{p.name}: trace {fmt(p.trace)}, determinant {fmt(p.det)}{draggable
					? '. Arrow keys move it.'
					: ''}"
				aria-valuetext={draggable ? `trace ${fmt(p.trace)}, determinant ${fmt(p.det)}` : undefined}
				aria-valuenow={draggable ? p.trace : undefined}
				aria-pressed={draggable ? undefined : selected === i}
				data-testid="tracedet-dot"
				onpointerdown={(e) => (draggable ? down(e) : onselect?.(i))}
				onkeydown={(e) => key(e, i)}
			>
				<circle class="hit" r="14" />
				<circle class="mark" r="6" />
			</g>
		{/each}
	</svg>
</div>

<style>
	.tracedet {
		width: 100%;
		min-width: 0;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		touch-action: none;
		user-select: none;
	}
	.well {
		fill: var(--sunken);
	}
	.zero {
		stroke: var(--border-strong);
	}
	.parabola {
		fill: none;
		stroke: var(--text-muted);
		stroke-width: 1.5;
		stroke-dasharray: 5 3;
	}
	.region {
		fill: var(--text-muted);
		font-size: 11px;
	}
	.axis-name {
		fill: var(--text-muted);
		font-size: 12px;
	}
	.dot {
		cursor: pointer;
		outline: none;
	}
	.dot.draggable {
		cursor: grab;
	}
	.hit {
		fill: transparent;
	}
	.mark {
		fill: var(--surface);
		stroke: var(--text);
		stroke-width: 2;
	}
	.dot.selected .mark {
		fill: var(--accent);
	}
	.dot:focus-visible .mark {
		stroke: var(--accent);
		stroke-width: 3;
	}
</style>
