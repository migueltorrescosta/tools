<!--
	A probability set two ways: a slider (on a scale that suits it, e.g. log or "nines")
	and a text box in percent. The prevalence box also takes "1 in 200".
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { Field, type InfoTopic } from '#lib/ui/index.js';

	let {
		label,
		value,
		onchange,
		min,
		max,
		toSlider,
		fromSlider,
		sliderStep = 0.01,
		hint,
		info,
		oneIn = false,
		testId
	}: {
		label: string;
		/** A fraction in [0, 1]. */
		value: number;
		onchange: (value: number) => void;
		/** Allowed range of the fraction. */
		min: number;
		max: number;
		toSlider: (v: number) => number;
		fromSlider: (s: number) => number;
		sliderStep?: number;
		hint?: string;
		info?: InfoTopic;
		/** Also accept "1 in N". */
		oneIn?: boolean;
		testId?: string;
	} = $props();

	const show = (v: number) => String(Number((v * 100).toPrecision(6)));
	function read(t: string): number {
		const s = t.trim().replace(/[\s,_%]/g, ' ');
		const m = oneIn ? /^1\s*in\s*([\d.\s]+)$/i.exec(s) : null;
		if (m) {
			const n = Number(m[1].replace(/\s/g, ''));
			return n > 0 ? 1 / n : NaN;
		}
		const c = s.replace(/\s/g, '');
		return c === '' ? NaN : Number(c) / 100;
	}

	let text = $state(untrack(() => show(value)));
	$effect(() => {
		const v = value;
		untrack(() => {
			if (!Object.is(read(text), v)) text = show(v);
		});
	});

	const lo = $derived(toSlider(min));
	const hi = $derived(toSlider(max));
	const parsed = $derived(read(text));
	const error = $derived(
		!Number.isFinite(parsed)
			? oneIn
				? 'Enter a percentage, like 0.5, or "1 in 200".'
				: 'Enter a percentage, like 99.5.'
			: parsed < min || parsed > max
				? `Enter a value from ${show(min)} to ${show(max)} %.`
				: undefined
	);
</script>

<Field {label} {hint} {info} {error}>
	{#snippet children(props)}
		<div class="pair">
			<input
				type="range"
				min={lo}
				max={hi}
				step={sliderStep}
				value={Math.min(hi, Math.max(lo, toSlider(value)))}
				oninput={(e) => onchange(fromSlider(Number(e.currentTarget.value)))}
				aria-label="{label} slider"
				aria-valuetext="{show(value)} %"
				data-testid={testId ? `${testId}-slider` : undefined}
			/>
			<span class="box">
				<input
					class="control num"
					type="text"
					inputmode="decimal"
					autocomplete="off"
					spellcheck="false"
					value={text}
					oninput={(e) => {
						text = e.currentTarget.value;
						const v = read(text);
						if (Number.isFinite(v) && v >= min && v <= max) onchange(v);
					}}
					{...props}
					data-testid={testId}
				/><span class="unit" aria-hidden="true">%</span>
			</span>
		</div>
	{/snippet}
</Field>

<style>
	.pair {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 7.5rem;
		gap: var(--sp-2);
		align-items: center;
	}
	input[type='range'] {
		width: 100%;
		min-height: var(--control-h);
		accent-color: var(--accent);
	}
	.box {
		position: relative;
		display: block;
	}
	.num {
		padding-right: 1.6rem;
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.unit {
		position: absolute;
		right: var(--sp-2);
		top: 50%;
		transform: translateY(-50%);
		color: var(--text-muted);
		pointer-events: none;
	}
</style>
