<script lang="ts">
	import { Axis } from '#lib/ui/index.js';
	import Tip from './Tip.svelte';
	import { decadeTicks, logScale, timeTicks } from './chart.js';

	/**
	 * Sensitivity against on-source time on log axes: noise falls as 1/√t, so the line drops one
	 * decade for every two decades of time. The current setup is marked.
	 */
	let {
		sigmaAt,
		tSec,
		formatSigma,
		formatTime
	}: {
		/** Sensitivity (Jy or K) after `t` seconds. */
		sigmaAt: (t: number) => number;
		/** The setup's on-source time. */
		tSec: number;
		formatSigma: (v: number) => string;
		formatTime: (s: number) => string;
	} = $props();

	let width = $state(360);
	const W = $derived(Math.max(260, width));
	const M = { left: 64, right: 12, top: 10, bottom: 40 };
	const H = 230;
	const t0 = $derived(Math.min(1, tSec / 10));
	const t1 = $derived(Math.max(1e6, tSec * 10));
	const sx = $derived(logScale(t0, t1, M.left, W - M.right));
	const s0 = $derived(sigmaAt(t1));
	const s1 = $derived(sigmaAt(t0));
	const finite = $derived(Number.isFinite(s0) && Number.isFinite(s1) && s0 > 0);
	const sy = $derived(logScale(s0, s1, H - M.bottom, M.top));
	const xTicks = $derived(timeTicks(t0, t1, W < 420 ? 4 : 6));
	const yTicks = $derived(finite ? decadeTicks(s0, s1) : []);

	let hoverX = $state<number | null>(null);
	let svg = $state<SVGSVGElement>();
	const hoverT = $derived(
		hoverX === null
			? null
			: 10 ** (Math.log10(t0) + ((hoverX - M.left) / (W - M.right - M.left)) * Math.log10(t1 / t0))
	);
</script>

<div class="canvas" bind:clientWidth={width}>
	{#if finite}
		<svg
			bind:this={svg}
			viewBox="0 0 {W} {H}"
			width={W}
			height={H}
			role="img"
			aria-label="Sensitivity against on-source time: {formatSigma(
				sigmaAt(tSec)
			)} after {formatTime(tSec)}; four times the time halves the noise."
			onpointermove={(e) => {
				const r = svg?.getBoundingClientRect();
				const px = r ? ((e.clientX - r.left) / r.width) * W : 0;
				hoverX = px >= M.left && px <= W - M.right ? px : null;
			}}
			onpointerleave={() => (hoverX = null)}
		>
			<Axis
				side="left"
				ticks={yTicks}
				scale={sy}
				at={M.left}
				from={H - M.bottom}
				to={M.top}
				format={formatSigma}
				grid={[M.left, W - M.right]}
			/>
			<Axis
				side="bottom"
				ticks={xTicks}
				scale={sx}
				at={H - M.bottom}
				from={M.left}
				to={W - M.right}
				format={formatTime}
				title="On-source time"
				grid={[M.top, H - M.bottom]}
			/>
			<line class="line" x1={sx(t0)} y1={sy(s1)} x2={sx(t1)} y2={sy(s0)} />
			{#if hoverX !== null}
				<line class="cross" x1={hoverX} x2={hoverX} y1={M.top} y2={H - M.bottom} />
			{/if}
			<circle class="marker" cx={sx(tSec)} cy={sy(sigmaAt(tSec))} r="5" />
		</svg>
		{#if hoverT !== null && hoverX !== null}
			<Tip x={hoverX} y={sy(sigmaAt(hoverT))} width={W}>
				<strong>{formatTime(hoverT)}</strong>
				<div>{formatSigma(sigmaAt(hoverT))}</div>
			</Tip>
		{/if}
	{:else}
		<p class="note">No signal gets through at this setup.</p>
	{/if}
</div>

<style>
	.canvas {
		position: relative;
		width: 100%;
		min-width: 0;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.line {
		stroke: var(--data-1);
		stroke-width: 2;
		stroke-linecap: round;
	}
	.marker {
		fill: var(--data-4);
		stroke: var(--surface);
		stroke-width: 2;
	}
	.cross {
		stroke: var(--text-muted);
		stroke-width: 1;
		pointer-events: none;
	}
	.note {
		margin: 0;
		font-size: var(--text-sm);
		color: var(--text-muted);
	}
</style>
