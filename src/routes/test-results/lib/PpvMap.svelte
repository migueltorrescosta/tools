<!--
	The chance a positive is right (PPV) over prevalence (log scale) and specificity
	("nines" scale), at the current sensitivity, with lines where it reaches 50 % and 90 %.
-->
<script lang="ts">
	import { Axis } from '#lib/ui/index.js';
	import { linePath, linear } from '#lib/plot.js';
	import { nines, ppv, specificityFor, type TestSpec } from '#lib/test-results/bayes.js';
	import { percent } from '#lib/test-results/format.js';
	import { PREVALENCE_RANGE } from '#lib/test-results/state.js';

	let { test }: { test: TestSpec } = $props();

	const X0 = Math.log10(PREVALENCE_RANGE.min);
	const X1 = Math.log10(PREVALENCE_RANGE.max);
	/** 50 % to 99.9999 % specificity. */
	const Y0 = Math.log10(2);
	const Y1 = 6;
	const NX = 44;
	const NY = 36;

	let width = $state(600);
	const W = $derived(Math.max(280, Math.min(760, width)));
	const H = $derived(Math.round(Math.min(380, Math.max(260, W * 0.62))));
	const M = { top: 10, right: 14, bottom: 46, left: 78 };
	const sx = $derived(linear(X0, X1, M.left, W - M.right));
	const sy = $derived(linear(Y0, Y1, H - M.bottom, M.top));

	const se = $derived(test.sensitivity);
	const cells = $derived.by(() => {
		const out: { x: number; y: number; w: number; h: number; o: number }[] = [];
		const dx = (X1 - X0) / NX;
		const dy = (Y1 - Y0) / NY;
		for (let j = 0; j < NY; j++)
			for (let i = 0; i < NX; i++) {
				const p = 10 ** (X0 + (i + 0.5) * dx);
				const sp = 1 - 10 ** -(Y0 + (j + 0.5) * dy);
				const v = ppv({ prevalence: p, sensitivity: se, specificity: sp });
				const xa = sx(X0 + i * dx);
				const ya = sy(Y0 + (j + 1) * dy);
				out.push({
					x: xa,
					y: ya,
					w: sx(X0 + (i + 1) * dx) - xa + 0.4,
					h: sy(Y0 + j * dy) - ya + 0.4,
					o: Number.isFinite(v) ? v : 0
				});
			}
		return out;
	});

	/** Where the PPV reaches `target`: specificity as a function of prevalence. */
	function contour(target: number): { d: string; end: [number, number] | null } {
		const xs: number[] = [];
		const ys: number[] = [];
		let end: [number, number] | null = null;
		for (let i = 0; i <= 120; i++) {
			const lx = X0 + ((X1 - X0) * i) / 120;
			const sp = specificityFor(target, 10 ** lx, se);
			const k = sp > 0 && sp < 1 ? nines(sp) : NaN;
			const ok = k >= Y0 && k <= Y1;
			xs.push(ok ? sx(lx) : NaN);
			ys.push(ok ? sy(k) : NaN);
			if (ok && !end) end = [sx(lx), sy(k)];
		}
		return { d: linePath(xs, ys), end };
	}
	const lines = $derived(se > 0 ? [0.5, 0.9].map((t) => ({ t, ...contour(t) })) : []);

	const here = $derived({
		x: sx(Math.log10(test.prevalence)),
		y: sy(Math.min(Y1, Math.max(Y0, test.specificity >= 1 ? Y1 : nines(test.specificity))))
	});
	const herePpv = $derived(ppv(test));

	const X_TICKS = [-6, -5, -4, -3, -2, -1];
	const X_LABEL: Record<number, string> = {
		[-6]: '1 in 1M',
		[-5]: '1 in 100k',
		[-4]: '1 in 10k',
		[-3]: '1 in 1k',
		[-2]: '1 in 100',
		[-1]: '1 in 10'
	};
	const xTicks = $derived(W < 420 ? X_TICKS.filter((t) => t % 2 === 0) : X_TICKS);
	const Y_TICKS = [Y0, 1, 2, 3, 4, 5, 6];
	const yFormat = (k: number) => percent(1 - 10 ** -k);

	const summary = $derived(
		`Map of the chance that a positive is right, over prevalence from 1 in a million to 1 in 2 and specificity from 50 % to 99.9999 %, at ${percent(se)} sensitivity. ` +
			`It rises with both. Your test sits at ${percent(herePpv)}.`
	);
	const uid = $props.id();
</script>

<figure class="map" bind:clientWidth={width} data-testid="ppv-map">
	<svg viewBox="0 0 {W} {H}" width={W} height={H} role="img" aria-label={summary}>
		<clipPath id="clip-{uid}">
			<rect x={M.left} y={M.top} width={W - M.left - M.right} height={H - M.top - M.bottom} />
		</clipPath>
		<g clip-path="url(#clip-{uid})">
			{#each cells as c, i (i)}
				<rect x={c.x} y={c.y} width={c.w} height={c.h} class="cell" fill-opacity={c.o} />
			{/each}
			{#each lines as l (l.t)}
				<path class="contour" d={l.d} />
			{/each}
		</g>
		{#each lines as l (l.t)}
			{#if l.end}
				<text class="contour-label" x={l.end[0] + 4} y={l.end[1] - 5}>{percent(l.t)}</text>
			{/if}
		{/each}
		<circle class="here" cx={here.x} cy={here.y} r="6" />
		<Axis
			side="bottom"
			ticks={xTicks}
			scale={sx}
			at={H - M.bottom}
			from={M.left}
			to={W - M.right}
			format={(t) => X_LABEL[t] ?? ''}
			title="Prevalence (log scale)"
		/>
		<Axis
			side="left"
			ticks={Y_TICKS}
			scale={sy}
			at={M.left}
			from={M.top}
			to={H - M.bottom}
			format={yFormat}
			title="Specificity"
		/>
	</svg>
	<div class="scale" aria-hidden="true">
		<span>0%</span><span class="bar"></span><span>100% of positives are right</span>
	</div>
</figure>

<style>
	.map {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
		min-width: 0;
	}
	svg {
		display: block;
		max-width: 100%;
		height: auto;
		overflow: visible;
	}
	.cell {
		fill: var(--data-1);
	}
	.contour {
		fill: none;
		stroke: var(--text);
		stroke-width: 1.5;
		stroke-dasharray: 5 3;
	}
	.contour-label {
		fill: var(--text);
		font-size: 11px;
		font-weight: 600;
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 3px;
	}
	.here {
		fill: var(--accent);
		stroke: var(--surface);
		stroke-width: 2;
	}
	.scale {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
	.bar {
		width: 8rem;
		height: 10px;
		border-radius: 2px;
		background: linear-gradient(to right, transparent, var(--data-1));
		border: 1px solid var(--border);
	}
</style>
