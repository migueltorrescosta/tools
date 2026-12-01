<script lang="ts">
	import { Axis, Legend } from '#lib/ui/index.js';
	import { linear, niceTicks } from '#lib/plot.js';
	import { atmosphereAt, type Atmosphere } from '#lib/atlast-sensitivity/atmosphere.js';
	import { INSTRUMENTS, coverage } from '#lib/atlast-sensitivity/instruments.js';
	import type { Curve, PlotData } from '#lib/atlast-sensitivity/plots.js';
	import type { Setup } from '#lib/atlast-sensitivity/sensitivity.js';
	import Tip from './Tip.svelte';
	import { bandPath, decadeTicks, envelope, logScale, timeTicks } from './chart.js';

	/**
	 * The result against frequency for the generic receiver and the chosen instrument, the
	 * atmosphere's transmission behind it on a 0–100% axis at the right, and each instrument's
	 * coverage as a strip. Clicking or arrow keys move the frequency.
	 */
	let {
		data,
		atm,
		setup,
		toValue,
		kind,
		formatValue,
		current,
		onpick,
		tall = false
	}: {
		data: PlotData | null;
		atm: Atmosphere | null;
		setup: Setup;
		/** The plotted quantity (seconds or Jy/K) from an effective SEFD at a frequency. */
		toValue: (sefd: number, fGHz: number) => number;
		kind: 'time' | 'flux';
		formatValue: (v: number) => string;
		/** The result at the chosen frequency, marked on the curve. */
		current: number;
		onpick: (fGHz: number) => void;
		tall?: boolean;
	} = $props();

	const F0 = 30;
	const F1 = 950;
	let width = $state(640);
	const W = $derived(Math.max(300, width));
	const M = { left: 100, right: 46, top: 10 };
	const hA = $derived(tall ? 380 : 220);
	const yA1 = $derived(M.top + hA);
	const ROW = 13;
	const yC0 = $derived(yA1 + 14);
	const yC1 = $derived(yC0 + ROW * INSTRUMENTS.length);
	const H = $derived(yC1 + 44);
	const sx = $derived(linear(F0, F1, M.left, W - M.right));
	/** Transmission, 0 to 1, on the right-hand axis over the result's height. */
	const sT = $derived(linear(0, 1, yA1, M.top));

	const chosenId = $derived(setup.instrument);
	const showChosen = $derived(chosenId !== 'Default' && !!data?.chosen.length);

	function values(c: Curve): Float64Array {
		const out = new Float64Array(c.f.length);
		for (let i = 0; i < c.f.length; i++) out[i] = toValue(c.sefd[i], c.f[i]);
		return out;
	}
	const genericValues = $derived(data ? values(data.generic) : new Float64Array(0));
	const chosenValues = $derived(data?.chosen.map(values) ?? []);

	/** y domain: from just under the best value to six (time) or three (flux) decades above it. */
	const domain = $derived.by((): [number, number] => {
		let lo = Infinity;
		let hi = 0;
		for (const vs of [genericValues, ...chosenValues])
			for (const v of vs)
				if (Number.isFinite(v) && v > 0) {
					if (v < lo) lo = v;
					if (v > hi) hi = v;
				}
		if (Number.isFinite(current) && current > 0) {
			lo = Math.min(lo, current);
			hi = Math.max(hi, current);
		}
		if (!(lo < Infinity)) return [1, 10];
		// Time grows as SEFD², so it needs twice the decades flux does.
		const span = kind === 'time' ? 1e6 : 1e3;
		return [lo / 1.4, Math.max(lo * 10, Math.min(hi * 1.4, lo * span))];
	});
	const sy = $derived(logScale(domain[0], domain[1], yA1, M.top));
	const yTicks = $derived(
		kind === 'time' ? timeTicks(domain[0], domain[1], tall ? 8 : 5) : decadeTicks(...domain)
	);
	const cap = $derived(domain[1] * 10);

	const genericPath = $derived(
		bandPath(
			envelope(data?.generic.f ?? [], (i) => genericValues[i], sx, cap),
			sy
		)
	);
	const chosenPaths = $derived(
		(data?.chosen ?? []).map((c, k) =>
			bandPath(
				envelope(c.f, (i) => chosenValues[k][i], sx, cap),
				sy
			)
		)
	);

	/** Transmission at the chosen weather and elevation, per pixel column. */
	const transmission = $derived.by(() => {
		if (!atm) return '';
		const n = Math.round((F1 - F0) / atm.df) + 1;
		const fs = new Float64Array(n);
		for (let i = 0; i < n; i++) fs[i] = F0 + i * atm.df;
		const air = 1 / Math.sin((setup.elevation * Math.PI) / 180);
		const cols = envelope(
			fs,
			(i) => Math.exp(-atmosphereAt(atm, fs[i], setup.percentile).tauZ * air),
			sx,
			1
		);
		return bandPath(cols, sT);
	});

	const xTicks = $derived(niceTicks(F0, F1, W < 480 ? 5 : 9).filter((t) => t >= F0 && t <= F1));
	const uid = $props.id();

	// --- Hover and picking ---
	let hoverX = $state<number | null>(null);
	let svg = $state<SVGSVGElement>();
	const toF = (px: number) => F0 + ((px - M.left) / (W - M.right - M.left)) * (F1 - F0);
	function localX(e: PointerEvent | MouseEvent): number | null {
		const r = svg?.getBoundingClientRect();
		if (!r) return null;
		const px = ((e.clientX - r.left) / r.width) * W;
		return px >= M.left && px <= W - M.right ? px : null;
	}
	function valueAt(c: Curve | undefined, vs: Float64Array | undefined, f: number): number | null {
		if (!c || !vs || !c.f.length) return null;
		const i = Math.round((f - c.f[0]) / 0.01);
		return i >= 0 && i < c.f.length ? vs[i] : null;
	}
	const hover = $derived.by(() => {
		if (hoverX === null || !data) return null;
		const f = toF(hoverX);
		const k = data.chosen.findIndex((c) => c.f.length && f >= c.f[0] && f <= c.f[c.f.length - 1]);
		const t = atm
			? Math.exp(
					-atmosphereAt(atm, f, setup.percentile).tauZ / Math.sin((setup.elevation * Math.PI) / 180)
				)
			: null;
		return {
			f,
			chosen: showChosen && k >= 0 ? valueAt(data.chosen[k], chosenValues[k], f) : null,
			generic: valueAt(data.generic, genericValues, f),
			t
		};
	});
	const pick = (f: number) => onpick(Math.round(Math.min(F1, Math.max(F0, f)) * 100) / 100);
	function onkey(e: KeyboardEvent) {
		const step = e.shiftKey ? 10 : 1;
		if (e.key === 'ArrowRight' || e.key === 'ArrowUp') pick(setup.fGHz + step);
		else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') pick(setup.fGHz - step);
		else if (e.key === 'Home') pick(F0);
		else if (e.key === 'End') pick(F1);
		else return;
		e.preventDefault();
	}
	const chosenName = $derived(INSTRUMENTS.find((i) => i.id === chosenId)?.name ?? '');
</script>

<div class="sweep">
	<Legend
		label="Curves"
		items={showChosen
			? [
					{ key: 'chosen', label: chosenName, colour: 'var(--data-1)' },
					{ key: 'generic', label: 'Generic receiver', colour: 'var(--data-8)' },
					{ key: 'sky', label: 'Sky lets through (right axis)', colour: 'var(--data-3)' }
				]
			: [
					{
						key: 'generic',
						label: kind === 'time' ? 'Time needed' : 'Noise',
						colour: 'var(--data-1)'
					},
					{ key: 'sky', label: 'Sky lets through (right axis)', colour: 'var(--data-3)' }
				]}
	/>
	<div class="canvas" bind:clientWidth={width}>
		<svg
			bind:this={svg}
			viewBox="0 0 {W} {H}"
			width={W}
			height={H}
			role="slider"
			tabindex="0"
			aria-label="Frequency, on a plot of the {kind === 'time'
				? 'on-source time'
				: 'sensitivity'} against frequency"
			aria-valuemin={F0}
			aria-valuemax={F1}
			aria-valuenow={setup.fGHz}
			aria-valuetext="{setup.fGHz} GHz"
			onpointermove={(e) => (hoverX = localX(e))}
			onpointerleave={() => (hoverX = null)}
			onclick={(e) => {
				const px = localX(e);
				if (px !== null) pick(toF(px));
			}}
			onkeydown={onkey}
		>
			<defs>
				<clipPath id="clip-{uid}">
					<rect x={M.left} y={M.top} width={W - M.left - M.right} height={hA} />
				</clipPath>
			</defs>

			<!-- Transmission, behind the result -->
			<path class="transmission" d={transmission} />
			{#each [0, 0.5, 1] as t (t)}
				<text class="right-label" x={W - M.right + 6} y={sT(t) + 4}>{t * 100}%</text>
			{/each}

			<!-- Result -->
			<Axis
				side="left"
				ticks={yTicks}
				scale={sy}
				at={M.left}
				from={yA1}
				to={M.top}
				format={formatValue}
				grid={[M.left, W - M.right]}
			/>
			<g clip-path="url(#clip-{uid})">
				<path class="band generic" class:solo={!showChosen} d={genericPath} />
				{#each chosenPaths as d, k (k)}<path class="band chosen" {d} />{/each}
			</g>
			<line class="now" x1={sx(setup.fGHz)} x2={sx(setup.fGHz)} y1={M.top} y2={yC1} />
			{#if Number.isFinite(current) && current > 0}
				<circle
					class="marker"
					cx={sx(setup.fGHz)}
					cy={Math.max(M.top, Math.min(yA1, sy(current)))}
					r="5"
				/>
			{/if}

			<!-- Instrument coverage -->
			{#each INSTRUMENTS as inst, r (inst.id)}
				{@const y = yC0 + r * ROW}
				<text
					class="row-label"
					class:on={inst.id === chosenId}
					x={M.left - 7}
					y={y + 9.5}
					text-anchor="end">{inst.name}</text
				>
				{#each coverage(inst) as [lo, hi] (lo)}
					<rect
						class="strip"
						class:on={inst.id === chosenId}
						x={sx(lo)}
						y={y + 3}
						width={Math.max(1.5, sx(Math.min(hi, F1)) - sx(lo))}
						height={ROW - 6}
						rx="2"
					/>
				{/each}
			{/each}

			<Axis
				side="bottom"
				ticks={xTicks}
				scale={sx}
				at={yC1 + 2}
				from={M.left}
				to={W - M.right}
				format={(v) => String(v)}
				title="Centre frequency (GHz)"
			/>

			{#if hoverX !== null}
				<line class="cross" x1={hoverX} x2={hoverX} y1={M.top} y2={yC1} />
			{/if}
		</svg>
		{#if hover}
			<Tip x={hoverX ?? 0} y={M.top + 20} width={W}>
				<strong>{hover.f.toFixed(1)} GHz</strong>
				{#if hover.chosen !== null}<div>{chosenName}: {formatValue(hover.chosen)}</div>{/if}
				{#if hover.generic !== null}<div>
						{showChosen ? 'Generic receiver: ' : ''}{formatValue(hover.generic)}
					</div>{/if}
				{#if hover.t !== null}<div class="muted">
						Sky lets through {Math.round(hover.t * 100)}%
					</div>{/if}
				<div class="muted">Click to use this frequency</div>
			</Tip>
		{/if}
	</div>
</div>

<style>
	.sweep {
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
		touch-action: pan-y;
	}
	svg:focus-visible {
		outline: 2px solid var(--focus-ring);
		outline-offset: 2px;
	}
	.band {
		stroke-width: 1.5;
		stroke-linejoin: round;
	}
	.generic {
		fill: var(--data-8);
		stroke: var(--data-8);
	}
	.chosen,
	.generic.solo {
		fill: var(--data-1);
		stroke: var(--data-1);
	}
	.transmission {
		fill: color-mix(in srgb, var(--data-3) 22%, transparent);
		stroke: color-mix(in srgb, var(--data-3) 70%, transparent);
		stroke-width: 1;
	}
	.right-label {
		fill: var(--data-3);
		font-size: 11px;
		font-family: var(--font-mono);
	}
	.marker {
		fill: var(--data-4);
		stroke: var(--surface);
		stroke-width: 2;
	}
	.now {
		stroke: var(--data-4);
		stroke-width: 1;
		stroke-dasharray: 3 3;
	}
	.cross {
		stroke: var(--text-muted);
		stroke-width: 1;
		pointer-events: none;
	}
	.row-label {
		fill: var(--text-muted);
		font-size: 10.5px;
		font-family: var(--font-sans);
	}
	.row-label.on {
		fill: var(--text);
		font-weight: 600;
	}
	.strip {
		fill: var(--border-strong);
	}
	.strip.on {
		fill: var(--data-1);
	}
	.muted {
		color: var(--text-muted);
	}
</style>
