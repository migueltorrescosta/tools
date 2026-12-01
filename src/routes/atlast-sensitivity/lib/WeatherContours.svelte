<script lang="ts">
	import { Axis } from '#lib/ui/index.js';
	import { linear } from '#lib/plot.js';
	import { pwvAt } from '#lib/atlast-sensitivity/atmosphere.js';
	import { GRID_ELEVATIONS, GRID_PERCENTILES } from '#lib/atlast-sensitivity/plots.js';
	import Tip from './Tip.svelte';
	import { contourSegments, durationLevels, niceLevels } from './contour.js';

	/**
	 * Contour lines of the result over elevation (x) and weather (y, driest at the bottom), with
	 * the chosen setup marked. Contours follow log values, so each line is a readable step.
	 */
	let {
		values,
		percentile,
		elevation,
		formatValue,
		kind
	}: {
		/** Row-major by GRID_PERCENTILES then GRID_ELEVATIONS; larger is worse. */
		values: ArrayLike<number>;
		percentile: number;
		elevation: number;
		formatValue: (v: number) => string;
		kind: 'time' | 'flux';
	} = $props();

	let width = $state(420);
	const W = $derived(Math.max(260, width));
	const M = { left: 96, right: 12, top: 10, bottom: 40 };
	const H = 270;
	const rows = GRID_PERCENTILES.length;
	const cols = GRID_ELEVATIONS.length;
	const E0 = GRID_ELEVATIONS[0];
	const E1 = GRID_ELEVATIONS[cols - 1];
	const P0 = GRID_PERCENTILES[0];
	const P1 = GRID_PERCENTILES[rows - 1];
	const sx = $derived(linear(E0, E1, M.left, W - M.right));
	const sy = linear(P0, P1, H - M.bottom, M.top);
	// Grid coordinates (column, row) to pixels; both grids are evenly spaced.
	const gx = $derived((c: number) => sx(E0 + (c / (cols - 1)) * (E1 - E0)));
	const gy = (r: number) => sy(P0 + (r / (rows - 1)) * (P1 - P0));

	/** log₁₀ of each value; opaque cells sit a decade above the worst finite one. */
	const logs = $derived.by(() => {
		let hi = -Infinity;
		for (let i = 0; i < values.length; i++)
			if (Number.isFinite(values[i])) hi = Math.max(hi, Math.log10(values[i]));
		return Array.from(values, (v) => (Number.isFinite(v) ? Math.log10(v) : hi + 1));
	});
	const finite = $derived(Array.from(values).filter((v) => Number.isFinite(v) && v > 0));
	const lo = $derived(Math.min(...finite));
	const hi = $derived(Math.max(...finite));
	const levels = $derived(kind === 'time' ? durationLevels(lo, hi) : niceLevels(lo, hi));

	/** Spots along the plot's width tried in turn for each line's label. */
	const SPOTS = [0.4, 0.65, 0.88, 0.25, 0.55, 0.75];
	const lines = $derived.by(() => {
		const placed: { x: number; y: number; w: number }[] = [];
		const clash = (x: number, y: number, w: number) =>
			placed.some((p) => Math.abs(p.x - x) < (p.w + w) / 2 + 2 && Math.abs(p.y - y) < 16);
		return levels.map((level, k) => {
			const segs = contourSegments(logs, rows, cols, Math.log10(level));
			const d = segs
				.map(
					(s) =>
						`M${gx(s.x1).toFixed(1)},${gy(s.y1).toFixed(1)}L${gx(s.x2).toFixed(1)},${gy(s.y2).toFixed(1)}`
				)
				.join('');
			const text = formatValue(level);
			// Monospace 11px: about 6.7px a character, plus padding.
			const w = text.length * 6.7 + 8;
			// The segment nearest each spot (staggered by line), first one clear of other labels;
			// no label when every spot clashes, as where lines bunch up.
			let label: { x: number; y: number; text: string; w: number } | null = null;
			for (let i = 0; i < SPOTS.length && segs.length && !label; i++) {
				const target = (cols - 1) * SPOTS[(i + k) % SPOTS.length];
				let best = segs[0];
				for (const s of segs)
					if (Math.abs((s.x1 + s.x2) / 2 - target) < Math.abs((best.x1 + best.x2) / 2 - target))
						best = s;
				// Kept inside the plot so it never meets the axis labels.
				const x = Math.min(
					Math.max(gx((best.x1 + best.x2) / 2), M.left + w / 2 + 2),
					W - M.right - w / 2
				);
				const y = gy((best.y1 + best.y2) / 2);
				if (!clash(x, y, w)) label = { x, y, text, w };
			}
			if (label) placed.push(label);
			return { level, d, label };
		});
	});

	/** Log-bilinear value at an elevation and percentile inside the grid. */
	function valueAt(e: number, p: number): number {
		const x = ((e - E0) / (E1 - E0)) * (cols - 1);
		const y = ((p - P0) / (P1 - P0)) * (rows - 1);
		const c = Math.min(Math.floor(x), cols - 2);
		const r = Math.min(Math.floor(y), rows - 2);
		const u = x - c;
		const v = y - r;
		const L = (rr: number, cc: number) => logs[rr * cols + cc];
		const l =
			(1 - v) * ((1 - u) * L(r, c) + u * L(r, c + 1)) +
			v * ((1 - u) * L(r + 1, c) + u * L(r + 1, c + 1));
		return 10 ** l;
	}

	let hover = $state<{ x: number; y: number; e: number; p: number } | null>(null);
	let svg = $state<SVGSVGElement>();
	function onMove(ev: PointerEvent) {
		const box = svg?.getBoundingClientRect();
		if (!box) return;
		const x = ((ev.clientX - box.left) / box.width) * W;
		const y = ((ev.clientY - box.top) / box.height) * H;
		if (x < M.left || x > W - M.right || y < M.top || y > H - M.bottom) {
			hover = null;
			return;
		}
		const e = E0 + ((x - M.left) / (W - M.right - M.left)) * (E1 - E0);
		const p = P0 + ((H - M.bottom - y) / (H - M.bottom - M.top)) * (P1 - P0);
		hover = { x, y, e, p };
	}
	const yTicks = [5, 25, 50, 75, 95];
	const uid = $props.id();
</script>

<div class="contours">
	<div class="canvas" bind:clientWidth={width}>
		<svg
			bind:this={svg}
			viewBox="0 0 {W} {H}"
			width={W}
			height={H}
			role="img"
			aria-label="{kind === 'time'
				? 'On-source time'
				: 'Noise'} by weather and elevation: from {formatValue(
				lo
			)} in the driest weather at the highest elevation to {formatValue(
				hi
			)} in the wettest at the lowest."
			onpointermove={onMove}
			onpointerleave={() => (hover = null)}
		>
			<Axis
				side="left"
				ticks={yTicks}
				scale={sy}
				at={M.left}
				from={H - M.bottom}
				to={M.top}
				format={(p) => `${p}% · ${pwvAt(p).toFixed(2)} mm`}
				grid={[M.left, W - M.right]}
			/>
			<Axis
				side="bottom"
				ticks={GRID_ELEVATIONS.filter((e) => e % 10 === 5)}
				scale={sx}
				at={H - M.bottom}
				from={M.left}
				to={W - M.right}
				format={(e) => `${e}°`}
				title="Elevation"
			/>
			<!-- The lines break under their labels. -->
			<mask id="labels-{uid}">
				<rect x="0" y="0" width={W} height={H} fill="white" />
				{#each lines as line (line.level)}
					{#if line.label}
						<rect
							x={line.label.x - line.label.w / 2}
							y={line.label.y - 8}
							width={line.label.w}
							height="16"
							rx="3"
							fill="black"
						/>
					{/if}
				{/each}
			</mask>
			<g mask="url(#labels-{uid})">
				{#each lines as line (line.level)}
					<path class="line" d={line.d} />
				{/each}
			</g>
			{#each lines as line (line.level)}
				{#if line.label}
					<text class="label" x={line.label.x} y={line.label.y + 3.5} text-anchor="middle"
						>{line.label.text}</text
					>
				{/if}
			{/each}
			<circle class="marker" cx={sx(elevation)} cy={sy(percentile)} r="5" />
			{#if hover}
				<line class="cross" x1={hover.x} x2={hover.x} y1={M.top} y2={H - M.bottom} />
				<line class="cross" x1={M.left} x2={W - M.right} y1={hover.y} y2={hover.y} />
			{/if}
		</svg>
		{#if hover}
			<Tip x={hover.x} y={hover.y} width={W}>
				<strong>{Math.round(hover.p)}% weather, {Math.round(hover.e)}°</strong>
				<div>{formatValue(valueAt(hover.e, hover.p))}</div>
				<div class="muted">{pwvAt(hover.p).toFixed(2)} mm of water vapour</div>
			</Tip>
		{/if}
	</div>
	<p class="key">
		Lines join setups with the same {kind === 'time' ? 'time' : 'noise'}. Weather is how often the
		sky is this dry, with its water vapour.
	</p>
</div>

<style>
	.contours {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
		min-width: 0;
	}
	.canvas {
		position: relative;
		width: 100%;
		min-width: 0;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		cursor: crosshair;
	}
	.line {
		fill: none;
		stroke: var(--data-1);
		stroke-width: 2;
		stroke-linecap: round;
	}
	.label {
		fill: var(--text);
		font-size: 11px;
		font-family: var(--font-mono);
		pointer-events: none;
	}
	.marker {
		fill: var(--data-4);
		stroke: var(--surface);
		stroke-width: 2;
		pointer-events: none;
	}
	.cross {
		stroke: var(--text-muted);
		stroke-width: 1;
		stroke-dasharray: 2 3;
		pointer-events: none;
	}
	.key {
		margin: 0;
		font-size: var(--text-sm);
		color: var(--text-muted);
	}
	.muted {
		color: var(--text-muted);
	}
</style>
