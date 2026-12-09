<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { browserStorage, clearSaved, createPersistGate } from '#lib/persist-gate.js';
	import {
		autoPopulation,
		counts as countsOf,
		countsMislead,
		fromNines,
		lrNegative,
		lrPositive,
		nines,
		npv,
		odds,
		ppv
	} from '#lib/test-results/bayes.js';
	import { oneIn, percent, ratio, whole } from '#lib/test-results/format.js';
	import { applyPreset, matchPreset, PRESETS } from '#lib/test-results/presets.js';
	import {
		DEFAULT_STATE,
		PREVALENCE_RANGE,
		STATE_KEY,
		STORAGE_PREFIX,
		decodeShareParams,
		encodeShareParams,
		hasShareParams,
		type Population,
		type ShareState
	} from '#lib/test-results/state.js';
	import { renderTex } from '#lib/tex.js';
	import {
		Answer,
		Fold,
		PageHeader,
		Panel,
		References,
		SegmentedControl,
		Select,
		ShareActions
	} from '#lib/ui/index.js';
	import Tex from '#lib/ui/Tex.svelte';
	import FrequencyTree from './lib/FrequencyTree.svelte';
	import IconArray from './lib/IconArray.svelte';
	import PercentField from './lib/PercentField.svelte';
	import PpvMap from './lib/PpvMap.svelte';
	import { HELP } from './lib/help';
	import { REFERENCES } from './lib/references';

	let prevalence = $state(DEFAULT_STATE.prevalence);
	let sensitivity = $state(DEFAULT_STATE.sensitivity);
	let specificity = $state(DEFAULT_STATE.specificity);
	let population = $state<Population>(DEFAULT_STATE.population);
	let positivesOnly = $state(DEFAULT_STATE.positivesOnly);

	const test = $derived({ prevalence, sensitivity, specificity });
	const preset = $derived(matchPreset(test));
	const n = $derived(population === 'auto' ? autoPopulation(test) : population);
	const c = $derived(countsOf(test, n));
	const pos = $derived(c.tp + c.fp);
	const neg = $derived(c.fn + c.tn);
	const sick = $derived(c.tp + c.fn);
	const positive = $derived(ppv(test));
	const negative = $derived(npv(test));
	/** The exact chance to give when the rounded counts mislead about it, PPV first. */
	const exactChance = $derived(
		countsMislead(positive, c.tp, pos)
			? positive
			: countsMislead(negative, c.tn, neg)
				? negative
				: null
	);

	function pickPreset(id: string) {
		const found = PRESETS.find((p) => p.id === id);
		if (!found) return;
		const next = applyPreset(found, test);
		prevalence = next.prevalence;
		sensitivity = next.sensitivity;
		specificity = next.specificity;
	}

	/** Slider values rounded to 3 significant figures, so a drag gives readable numbers. */
	const sig3 = (v: number) => Number(v.toPrecision(3));

	// --- Share and persistence ---
	const storage = browserStorage();
	const persist = createPersistGate(storage);
	const shareState = $derived<ShareState>({
		prevalence,
		sensitivity,
		specificity,
		population,
		positivesOnly
	});
	const DEFAULT_PARAMS = encodeShareParams(DEFAULT_STATE).toString();
	let shareUrl = $state('');
	let hydrated = $state(false);
	let routerReady = false;
	let touched = false;

	$effect(() => {
		const params = encodeShareParams(shareState).toString();
		if (!persist.isOpen) return;
		const url = untrack(() => new URL(page.url.href));
		url.search = params;
		shareUrl = url.toString();
		if (params !== DEFAULT_PARAMS) touched = true;
		if (!touched) return;
		persist.write(STATE_KEY, params);
		if (routerReady) goto(url, { shallow: true, replace: true });
	});

	function apply(s: Partial<ShareState>) {
		if (s.prevalence !== undefined) prevalence = s.prevalence;
		if (s.sensitivity !== undefined) sensitivity = s.sensitivity;
		if (s.specificity !== undefined) specificity = s.specificity;
		if (s.population !== undefined) population = s.population;
		if (s.positivesOnly !== undefined) positivesOnly = s.positivesOnly;
	}

	function clearAll() {
		if (storage) clearSaved(storage, STORAGE_PREFIX);
		window.location.replace(page.url.pathname);
	}

	onMount(() => {
		const params = new URLSearchParams(page.url.search);
		const saved = storage?.getItem(STATE_KEY);
		if (hasShareParams(params)) apply(decodeShareParams(params));
		else if (saved) apply(decodeShareParams(new URLSearchParams(saved)));
		persist.open();
		hydrated = true;
		// A macrotask runs after SvelteKit starts the router
		const t = setTimeout(() => (routerReady = true));
		return () => clearTimeout(t);
	});

	// --- Text ---
	const headline = $derived(
		pos === 0
			? `None of the ${whole(n)} people test positive`
			: `${positive < 0.5 ? 'Only ' : ''}${whole(c.tp)} of ${whole(pos)} positives have it`
	);
	const POPULATIONS: { value: string; label: string }[] = [
		{ value: 'auto', label: 'Auto' },
		{ value: '1000', label: '1,000' },
		{ value: '10000', label: '10,000' },
		{ value: '100000', label: '100,000' },
		{ value: '1000000', label: '1 million' }
	];
	let populationChoice = $derived(String(population));
	$effect(() => {
		const v = populationChoice;
		untrack(() => {
			const next: Population = v === 'auto' ? 'auto' : (Number(v) as Population);
			if (next !== population) population = next;
		});
	});
	let view = $derived(positivesOnly ? 'positives' : 'everyone');
	$effect(() => {
		const v = view;
		untrack(() => (positivesOnly = v === 'positives'));
	});

	const PRESET_OPTIONS = [
		{ value: 'custom', label: 'Your own numbers' },
		...PRESETS.map((p) => ({ value: p.id, label: p.label }))
	];

	const TEX = {
		ppv: renderTex(
			String.raw`\text{PPV} = \frac{p\,\text{se}}{p\,\text{se} + (1-p)(1-\text{sp})}`,
			true
		),
		npv: renderTex(
			String.raw`\text{NPV} = \frac{(1-p)\,\text{sp}}{(1-p)\,\text{sp} + p\,(1-\text{se})}`,
			true
		),
		lr: renderTex(
			String.raw`\text{LR}^{+} = \frac{\text{se}}{1-\text{sp}},\quad \text{LR}^{-} = \frac{1-\text{se}}{\text{sp}}`,
			true
		),
		odds: renderTex(String.raw`\text{post-test odds} = \frac{p}{1-p}\times\text{LR}`, true)
	};
	const ppvOneIn = $derived(positive > 0 && positive <= 0.5 ? ` (${oneIn(positive)})` : '');
	const lrPos = $derived(lrPositive(test));
	const lrNeg = $derived(lrNegative(test));
	const preOdds = $derived(odds(prevalence));
</script>

<div class="container" data-hydrated={hydrated || undefined}>
	<PageHeader path="/test-results">
		{#snippet actions()}<ShareActions
				url={shareUrl}
				onClear={clearAll}
				description="the prevalence, sensitivity and specificity"
			/>{/snippet}
	</PageHeader>

	<div class="layout">
		<Panel title="Your test">
			<div class="stack">
				<Select
					label="Test"
					options={PRESET_OPTIONS}
					value={preset?.id ?? 'custom'}
					onchange={(e) => pickPreset(e.currentTarget.value)}
					data-testid="preset"
				/>
				{#if preset}
					<p class="hint" data-testid="preset-note">{preset.note} Source: {preset.source}.</p>
				{/if}
				<PercentField
					label="Prevalence"
					value={prevalence}
					onchange={(v) => (prevalence = v)}
					min={PREVALENCE_RANGE.min}
					max={PREVALENCE_RANGE.max}
					toSlider={Math.log10}
					fromSlider={(s) => sig3(10 ** s)}
					hint="{oneIn(prevalence)} people like you have the condition before testing."
					info={HELP.prevalence}
					oneIn
					testId="prevalence"
				/>
				<PercentField
					label="Sensitivity"
					value={sensitivity}
					onchange={(v) => (sensitivity = v)}
					min={0}
					max={1}
					toSlider={(v) => v * 100}
					fromSlider={(s) => sig3(s / 100)}
					sliderStep={0.1}
					hint="Of people who have it, the share who test positive."
					testId="sensitivity"
				/>
				<PercentField
					label="Specificity"
					value={specificity}
					onchange={(v) => (specificity = v)}
					min={0}
					max={1}
					toSlider={(v) => (v >= 1 ? 6 : Math.max(0, nines(v)))}
					fromSlider={(s) => 1 - sig3(1 - fromNines(s))}
					hint="Of people who don't, the share who test negative."
					info={HELP.specificity}
					testId="specificity"
				/>
				<SegmentedControl legend="People" options={POPULATIONS} bind:value={populationChoice} />
			</div>
		</Panel>

		<Panel title="What a result means">
			<div class="stack" aria-live="polite">
				<Answer {headline} data-testid="answer">
					Of {whole(n)} people like you, {whole(sick)} have the condition and {whole(pos)} test positive:
					{whole(c.tp)} rightly and {whole(c.fp)}
					{c.fp === 1 ? 'false alarm' : 'false alarms'}.
				</Answer>
				<dl class="facts">
					<div>
						<dt>If you test positive</dt>
						<dd data-testid="ppv">
							<strong>{percent(positive)}</strong> chance you have it{ppvOneIn}
						</dd>
					</div>
					<div>
						<dt>If you test negative</dt>
						<dd data-testid="npv">
							<strong>{percent(negative)}</strong> chance you don't; {whole(c.fn)} of {whole(neg)}
							negatives {c.fn === 1 ? 'is' : 'are'} missed
						</dd>
					</div>
				</dl>
				{#if exactChance !== null}
					<p class="hint" data-testid="rounding">
						Counts are rounded to whole people; the exact chance is {percent(exactChance)}.
					</p>
				{/if}
				<p class="hint">Educational, not a diagnosis: talk to a doctor about your own result.</p>
			</div>
		</Panel>
	</div>

	<Panel title="Who tests positive">
		<div class="pictures">
			<FrequencyTree counts={c} />
			<div class="stack">
				<SegmentedControl
					legend="Show"
					options={[
						{ value: 'everyone', label: 'Everyone' },
						{ value: 'positives', label: 'Only those who test positive' }
					]}
					bind:value={view}
				/>
				<IconArray counts={c} {positivesOnly} />
			</div>
		</div>
	</Panel>

	<Panel title="How good must a test be?" info={HELP.heatmap}>
		<div class="stack">
			<p class="hint">
				For a rare condition, only a test that almost never flags a healthy person gives positives
				you can trust. Missing a few sick people changes little.
			</p>
			<PpvMap {test} />

			<Fold label="For clinicians" summary="formulas, likelihood ratios" data-testid="clinicians">
				<p>
					With prevalence (pre-test probability) <em>p</em>, sensitivity <em>se</em> and specificity
					<em>sp</em>:
				</p>
				<div class="tex"><Tex html={TEX.ppv} /></div>
				<div class="tex"><Tex html={TEX.npv} /></div>
				<div class="tex"><Tex html={TEX.lr} /></div>
				<div class="tex"><Tex html={TEX.odds} /></div>
				<dl class="numbers" data-testid="lr">
					<div>
						<dt>LR+</dt>
						<dd>{ratio(lrPos)}</dd>
					</div>
					<div>
						<dt>LR−</dt>
						<dd>{ratio(lrNeg)}</dd>
					</div>
					<div>
						<dt>Pre-test odds</dt>
						<dd>{ratio(preOdds)}</dd>
					</div>
					<div>
						<dt>Post-test odds, positive</dt>
						<dd>{ratio(preOdds * lrPos)}</dd>
					</div>
					<div>
						<dt>Post-test odds, negative</dt>
						<dd>{ratio(preOdds * lrNeg)}</dd>
					</div>
					<div>
						<dt>PPV / NPV</dt>
						<dd>{percent(positive)} / {percent(negative)}</dd>
					</div>
				</dl>
				<p class="hint">
					Sensitivity and specificity change with the setting (spectrum bias), and each comes with a
					confidence interval; the preset notes give them. Counts are rounded to whole people.
				</p>
			</Fold>

			<details class="how" id="how" data-testid="how">
				<summary>How it works</summary>
				<p>
					Picture {whole(n)} people like you. The prevalence says how many have the condition. The sensitivity
					says how many of them test positive; the specificity says how many of the rest test negative.
					Everyone else who tests positive is a false alarm.
				</p>
				<p>
					When a condition is rare, the healthy far outnumber the sick, so even a small share of
					false alarms among them can swamp the true positives. That is why a positive screening
					result often means a small chance, and why positives are confirmed with a second test.
				</p>
				<p>
					Prevalence is the number to get right: it depends on who is tested and why. The details
					are in the
					<a href="https://github.com/migueltorrescosta/tools/blob/main/docs/test-results.md"
						>docs</a
					>.
				</p>
			</details>

			<References references={REFERENCES} />
		</div>
	</Panel>
</div>

<style>
	.container {
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
	}
	.layout {
		display: grid;
		gap: var(--sp-3);
		align-items: start;
	}
	@media (min-width: 960px) {
		.layout {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.pictures {
		display: grid;
		gap: var(--sp-4);
		align-items: start;
	}
	@media (min-width: 960px) {
		.pictures {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	.facts {
		display: grid;
		gap: var(--sp-2);
		margin: 0;
	}
	.facts dt {
		font-size: var(--text-sm);
		color: var(--text-muted);
	}
	.facts dd {
		margin: 0;
		font-variant-numeric: tabular-nums;
	}
	.tex {
		max-width: 100%;
		overflow-x: auto;
	}
	.numbers {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
		gap: var(--sp-2) var(--sp-3);
		margin: 0;
	}
	.numbers dt {
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
	.numbers dd {
		margin: 0;
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
	}
</style>
