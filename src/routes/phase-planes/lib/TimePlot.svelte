<!-- x(t) and y(t) of one trajectory on a shared time axis, with a pointer readout. -->
<script lang="ts">
	import { formatTick, linear, niceTicks } from '#lib/plot.js';
	import type { Trajectory } from '#lib/phase-planes/portrait.js';
	import { Axis, Legend } from '#lib/ui/index.js';

	let { trajectory }: { trajectory: Trajectory } = $props();

	const LEFT = 48;
	const RIGHT = 10;
	const TOP = 10;
	const BOTTOM = 36;
	const HEIGHT = 220;

	let width = $state(480);
	const pw = $derived(Math.max(120, width - LEFT - RIGHT));
	const ph = HEIGHT - TOP - BOTTOM;

	const tRange = $derived([trajectory.t[0], trajectory.t[trajectory.t.length - 1]] as const);
	const vRange = $derived.by(() => {
		let lo = Infinity;
		let hi = -Infinity;
		for (const a of [trajectory.x, trajectory.y])
			for (const v of a)
				if (Number.isFinite(v)) {
					lo = Math.min(lo, v);
					hi = Math.max(hi, v);
				}
		if (!(hi > lo)) return [lo - 1, hi + 1] as const;
		const pad = 0.05 * (hi - lo);
		return [lo - pad, hi + pad] as const;
	});
	const st = $derived(linear(tRange[0], tRange[1], LEFT, LEFT + pw));
	const sv = $derived(linear(vRange[0], vRange[1], TOP + ph, TOP));

	function path(vs: number[]): string {
		let d = '';
		const step = Math.max(1, Math.floor(vs.length / 2000));
		for (let i = 0; i < vs.length; i += step)
			d += `${i ? 'L' : 'M'}${st(trajectory.t[i]).toFixed(1)} ${sv(vs[i]).toFixed(1)}`;
		return d;
	}

	let hover = $state<number | null>(null);
	let svg = $state<SVGSVGElement>();
	function move(e: PointerEvent) {
		const rect = svg!.getBoundingClientRect();
		const px = ((e.clientX - rect.left) * width) / rect.width;
		const t = tRange[0] + ((px - LEFT) / pw) * (tRange[1] - tRange[0]);
		// Nearest sample by binary search: t increases along the trajectory.
		let lo = 0;
		let hi = trajectory.t.length - 1;
		while (hi - lo > 1) {
			const mid = (lo + hi) >> 1;
			if (trajectory.t[mid] < t) lo = mid;
			else hi = mid;
		}
		hover = Math.abs(trajectory.t[lo] - t) < Math.abs(trajectory.t[hi] - t) ? lo : hi;
	}
	const f3 = (v: number) => Number(v.toPrecision(3)).toString().replace('-', '−');
	const readout = $derived(
		hover === null
			? 'Point at the plot to read the values.'
			: `t = ${f3(trajectory.t[hover])}: x = ${f3(trajectory.x[hover])}, y = ${f3(trajectory.y[hover])}`
	);
</script>

<div class="timeplot" bind:clientWidth={width}>
	<Legend
		label="Series"
		items={[
			{ key: 'x', label: 'x(t)', colour: 'var(--data-1)' },
			{ key: 'y', label: 'y(t)', colour: 'var(--data-4)', dashed: true }
		]}
	/>
	<svg
		bind:this={svg}
		viewBox="0 0 {width} {HEIGHT}"
		{width}
		height={HEIGHT}
		role="img"
		aria-label="x and y against time t from {f3(tRange[0])} to {f3(tRange[1])}"
		data-testid="timeplot"
		onpointermove={move}
		onpointerleave={() => (hover = null)}
	>
		<Axis
			side="bottom"
			ticks={niceTicks(tRange[0], tRange[1], 6)}
			scale={st}
			at={TOP + ph}
			from={LEFT}
			to={LEFT + pw}
			format={formatTick}
			title="Time t"
			grid={[TOP, TOP + ph]}
		/>
		<Axis
			side="left"
			ticks={niceTicks(vRange[0], vRange[1], 4)}
			scale={sv}
			at={LEFT}
			from={TOP}
			to={TOP + ph}
			format={formatTick}
			grid={[LEFT, LEFT + pw]}
		/>
		{#if tRange[0] < 0 && tRange[1] > 0}
			<line class="now" x1={st(0)} x2={st(0)} y1={TOP} y2={TOP + ph} />
		{/if}
		<path class="x" d={path(trajectory.x)} />
		<path class="y" d={path(trajectory.y)} />
		{#if hover !== null}
			<line
				class="cursor"
				x1={st(trajectory.t[hover])}
				x2={st(trajectory.t[hover])}
				y1={TOP}
				y2={TOP + ph}
			/>
		{/if}
	</svg>
	<p class="readout">{readout}</p>
</div>

<style>
	.timeplot {
		display: flex;
		flex-direction: column;
		gap: var(--sp-1);
		min-width: 0;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	path {
		fill: none;
		stroke-width: 2;
	}
	.x {
		stroke: var(--data-1);
	}
	.y {
		stroke: var(--data-4);
		stroke-dasharray: 6 3;
	}
	.now {
		stroke: var(--border-strong);
		stroke-dasharray: 2 3;
	}
	.cursor {
		stroke: var(--text-muted);
	}
	.readout {
		margin: 0;
		font-size: var(--text-sm);
		color: var(--text-muted);
		font-variant-numeric: tabular-nums;
	}
</style>
