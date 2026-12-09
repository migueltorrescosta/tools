<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { browserStorage, clearSaved, createPersistGate } from '#lib/persist-gate.js';
	import { dataColour } from '#lib/plot.js';
	import { renderTex } from '#lib/tex.js';
	import { DEFAULT_SETTINGS, unavailable, type Comparison } from '#lib/model-comparison/compare.js';
	import {
		cutoffs,
		generate,
		generateProblems,
		parseData,
		scalesOf,
		trueMean,
		type Dataset,
		type GenerateSpec
	} from '#lib/model-comparison/data.js';
	import { startFits, type FitHandle } from '#lib/model-comparison/fit-host.js';
	import { MODEL_IDS, MODELS, type ModelId, type Noise } from '#lib/model-comparison/models.js';
	import {
		DEFAULT_MODELS,
		DEFAULT_PARAMS,
		DEFAULT_SPEC,
		PRESETS,
		type Preset
	} from '#lib/model-comparison/presets.js';
	import {
		decodeShareParams,
		encodeShareParams,
		hasShareParams,
		SHARE_CHARS,
		STATE_KEY,
		STORAGE_PREFIX,
		type ShareState,
		type Source
	} from '#lib/model-comparison/state.js';
	import {
		Alert,
		Answer,
		Field,
		Fold,
		Legend,
		NumberInput,
		PageHeader,
		Panel,
		References,
		RunControls,
		SegmentedControl,
		Select,
		ScrollEdges,
		ShareActions
	} from '#lib/ui/index.js';
	import Tex from '#lib/ui/Tex.svelte';
	import FitChart from './lib/FitChart.svelte';
	import { fixed, num, prob, times } from './lib/format';
	import { HELP } from './lib/help';
	import { REFERENCES } from './lib/references';
	import SweepChart from './lib/SweepChart.svelte';

	const DEFAULTS: ShareState = {
		source: 'generate',
		spec: DEFAULT_SPEC,
		pasted: '',
		models: DEFAULT_MODELS,
		noise: 'gaussian',
		priorScale: DEFAULT_SETTINGS.priorScale,
		draws: DEFAULT_SETTINGS.draws,
		seed: DEFAULT_SETTINGS.seed,
		extrapolate: 0.3,
		cut: null
	};

	// ---- Inputs ----
	let source = $state<Source>(DEFAULTS.source);
	let spec = $state<GenerateSpec>(structuredClone(DEFAULT_SPEC));
	let pasted = $state('');
	let xCol = $state(0);
	let yCol = $state(1);
	let models = $state<ModelId[]>([...DEFAULT_MODELS]);
	let noise = $state<Noise>(DEFAULTS.noise);
	let priorScale = $state(DEFAULTS.priorScale);
	let draws = $state(DEFAULTS.draws);
	let seed = $state(DEFAULTS.seed);
	let extrapolate = $state(DEFAULTS.extrapolate);
	/** Points fitted in the view, or null for all. */
	let cut = $state<number | null>(null);
	let advancedOpen = $state(false);

	const SOURCE_OPTIONS: { value: Source; label: string }[] = [
		{ value: 'generate', label: 'Generated from a model' },
		{ value: 'census', label: PRESETS.census.name },
		{ value: 'yeast', label: PRESETS.yeast.name },
		{ value: 'paste', label: 'My data' }
	];
	const MODEL_OPTIONS = MODEL_IDS.map((id) => ({ value: id, label: MODELS[id].name }));
	const NOISE_OPTIONS: { value: Noise; label: string }[] = [
		{ value: 'gaussian', label: 'Gaussian' },
		{ value: 'multiplicative', label: 'Multiplicative' }
	];
	const TEX = Object.fromEntries(MODEL_IDS.map((id) => [id, renderTex(MODELS[id].tex)])) as Record<
		ModelId,
		string
	>;
	const PLACEHOLDER = 'x,y\n0,1.2\n1,2.3';
	const colourOf = (id: ModelId) => dataColour(MODEL_IDS.indexOf(id));

	const example = $derived<Preset | null>(
		source === 'census' || source === 'yeast' ? PRESETS[source] : null
	);
	const parsed = $derived(source === 'paste' ? parseData(pasted, xCol, yCol) : null);
	const specProblems = $derived(source === 'generate' ? generateProblems(spec) : []);
	const data = $derived.by((): Dataset | null => {
		if (example) return example.data;
		if (source === 'generate') return specProblems.length ? null : generate(spec);
		return parsed?.data ?? null;
	});
	const blocked = $derived(
		new Map(MODEL_IDS.map((id) => [id, data ? unavailable(id, data) : null] as const))
	);
	const chosen = $derived(models.filter((id) => !blocked.get(id)));
	const settingProblems = $derived.by(() => {
		const out: string[] = [];
		if (!(priorScale >= 0.1 && priorScale <= 10)) out.push('Use a prior width from 0.1 to 10.');
		if (!(Number.isInteger(draws) && draws >= 500 && draws <= 10000))
			out.push('Use 500 to 10,000 draws.');
		if (!Number.isInteger(seed)) out.push('Use a whole number seed.');
		return out;
	});
	const problems = $derived([
		...specProblems,
		...(parsed?.problems ?? []),
		...(chosen.length === 0 ? ['Pick at least one model.'] : []),
		...(data && noise === 'multiplicative' && data.y.some((v) => !(v > 0))
			? ['Multiplicative noise needs every y above 0.']
			: []),
		...settingProblems
	]);
	$effect(() => {
		if (settingProblems.length) advancedOpen = true;
	});

	function pickSource(s: Source) {
		source = s;
		if (s === 'census' || s === 'yeast') {
			models = [...PRESETS[s].models];
			noise = PRESETS[s].noise;
		}
	}
	function pickTrueModel(id: ModelId) {
		spec.model = id;
		spec.params = [...DEFAULT_PARAMS[id]];
		if (id === 'power' && spec.xMin <= 0) spec.xMin = 1;
	}
	function toggleModel(id: ModelId, on: boolean) {
		models = MODEL_IDS.filter((m) => (m === id ? on : models.includes(m)));
	}
	async function readFile(e: Event & { currentTarget: HTMLInputElement }) {
		const file = e.currentTarget.files?.[0];
		if (file) pasted = await file.text();
	}

	// ---- Run ----
	interface Run {
		data: Dataset;
		counts: number[];
		models: ModelId[];
		generated: GenerateSpec | null;
		xLabel: string;
		yLabel: string;
		source: Source;
		key: string;
	}
	let run = $state.raw<Run | null>(null);
	let results = $state.raw<Record<number, Comparison>>({});
	let running = $state(false);
	let fitError = $state('');
	let handle: FitHandle | null = null;
	const inputKey = $derived(
		JSON.stringify({
			source,
			spec: source === 'generate' ? spec : null,
			pasted: source === 'paste' ? [pasted, xCol, yCol] : null,
			chosen,
			noise,
			priorScale,
			draws,
			seed
		})
	);
	const stale = $derived(run !== null && run.key !== inputKey);

	async function fit() {
		if (!data || problems.length) return;
		handle?.stop();
		const d = data;
		const counts = cutoffs(d.x.length);
		const order = [d.x.length, ...counts.filter((m) => m !== d.x.length).reverse()];
		run = {
			data: d,
			counts,
			models: [...chosen],
			generated: source === 'generate' ? $state.snapshot(spec) : null,
			xLabel: example?.xLabel ?? (parsed?.columns[xCol] || 'x'),
			yLabel: example?.yLabel ?? (parsed?.columns[yCol] || 'y'),
			source,
			key: inputKey
		};
		if (cut !== null && !counts.includes(cut)) cut = null;
		results = {};
		fitError = '';
		running = true;
		const h = startFits(
			d,
			scalesOf(d),
			{ models: [...chosen], noise, priorScale, draws, seed },
			order,
			(m, r) => (results = { ...results, [m]: r })
		);
		handle = h;
		try {
			await h.done;
		} catch (e) {
			if (e instanceof Error && e.message !== 'stopped') fitError = e.message;
		} finally {
			if (handle === h) {
				running = false;
				handle = null;
			}
		}
	}

	// ---- View ----
	const shownM = $derived(run ? (cut ?? run.data.x.length) : 0);
	const view = $derived(run ? (results[shownM] ?? null) : null);
	// Model probability leads only when the true model is among those compared; otherwise, as with
	// real data, none of them is exactly true and leave-one-out prediction leads.
	const mode = $derived<'evidence' | 'loo'>(
		run?.generated && run.models.includes(run.generated.model) ? 'evidence' : 'loo'
	);
	const cutIndex = $derived(run ? Math.max(0, run.counts.indexOf(shownM)) : 0);
	const done = $derived(run ? run.counts.filter((m) => results[m]).length : 0);
	const nameOf = (id: ModelId) => MODELS[id].name;
	const cutMax = $derived(run ? run.counts.length - 1 : 0);
	const cutText = $derived(
		run
			? `first ${shownM} of ${run.data.x.length} points, up to x = ${num(run.data.x[shownM - 1])}${results[shownM] ? '' : ' (computing)'}`
			: ''
	);
	function setCut(index: number) {
		if (!run) return;
		const m = run.counts[index];
		cut = m === run.data.x.length ? null : m;
	}

	const xEnd = $derived.by(() => {
		if (!run) return 0;
		const x = run.data.x;
		return x[x.length - 1] + extrapolate * (x[x.length - 1] - x[0]);
	});
	const curves = $derived(
		view
			? view.fits.map((f) => ({
					key: f.id,
					name: nameOf(f.id),
					colour: colourOf(f.id),
					lo: f.band.lo90,
					mid: f.band.mid,
					hi: f.band.hi90
				}))
			: []
	);
	const truth = $derived.by(() => {
		if (!run?.generated || !view) return null;
		const g = run.generated;
		const x = Array.from(view.grid).filter((v) => v <= xEnd);
		return { x, y: x.map((v) => trueMean(g, v)) };
	});
	const legend = $derived([
		...curves.map((c) => ({ key: c.key, label: c.name, colour: c.colour })),
		...(truth
			? [{ key: 'truth', label: 'True curve', colour: 'var(--text-muted)', dashed: true }]
			: [])
	]);

	/** Fits ordered by the headline metric, best first. */
	const ranked = $derived.by(() => {
		if (!view) return [];
		const idx = view.fits.map((_, i) => i);
		return mode === 'evidence'
			? idx.sort((a, b) => view.probs[b] - view.probs[a])
			: idx.sort((a, b) => view.deltaElpd[b] - view.deltaElpd[a]);
	});

	const answer = $derived.by(() => {
		if (!view || ranked.length === 0) return null;
		const [a, b] = ranked;
		const A = nameOf(view.fits[a].id);
		if (b === undefined) return { headline: `${A} fitted`, text: 'Pick another model to compare.' };
		const B = nameOf(view.fits[b].id);
		if (mode === 'evidence') {
			const pa = view.probs[a];
			const ratio = Math.exp(view.fits[a].logZ - view.fits[b].logZ);
			return pa >= 0.9
				? {
						headline: `${A} is the most probable model`,
						text: `It has probability ${prob(pa)}, ${times(ratio)} that of ${B}, with equal odds before the data.`
					}
				: {
						headline: `No clear winner: ${A} leads`,
						text: `${A} has probability ${prob(pa)} and ${B} ${prob(view.probs[b])}. More data may separate them.`
					};
		}
		const d = -view.deltaElpd[b];
		const se = view.seDelta[b];
		return d > 2 * se && d > 2
			? {
					headline: `${A} predicts best`,
					text: `It beats ${B} by ${fixed(d)} ± ${fixed(se)} in expected log predictive density; stacking gives it weight ${prob(view.stacking[a])}.`
				}
			: {
					headline: `${A} and ${B} predict about as well`,
					text: `${A} leads by ${fixed(d)} ± ${fixed(se)} in expected log predictive density, within twice its standard error.`
				};
	});

	const flipText = $derived.by(() => {
		if (!view?.flips) return '';
		const w = nameOf(view.fits[view.winner].id);
		const parts: string[] = [];
		if (view.winnerHalf !== view.winner)
			parts.push(`${nameOf(view.fits[view.winnerHalf].id)} with priors half as wide`);
		if (view.winnerDouble !== view.winner)
			parts.push(`${nameOf(view.fits[view.winnerDouble].id)} with priors twice as wide`);
		return `The most probable model depends on the priors: ${w} at this width, but ${parts.join(' and ')}.`;
	});

	const paramRows = $derived(
		view
			? view.fits.flatMap((f) =>
					f.params.map((p) => ({ key: `${f.id}-${p.symbol}`, model: nameOf(f.id), ...p }))
				)
			: []
	);

	const sweep = $derived.by(() => {
		if (!run) return null;
		const r = run;
		const xs = r.counts.map((m) => r.data.x[m - 1]);
		const lines = r.models.map((id) => ({
			key: id,
			name: nameOf(id),
			colour: colourOf(id),
			values: r.counts.map((m) => {
				const c = results[m];
				const i = c ? c.fits.findIndex((f) => f.id === id) : -1;
				if (!c || i < 0) return NaN;
				return mode === 'evidence' ? c.probs[i] : c.stacking[i];
			})
		}));
		const g = r.generated;
		const marker = g && (g.model === 'logistic' || g.model === 'gompertz') ? g.params[2] : null;
		return { xs, lines, marker };
	});

	// ---- Share and persistence ----
	const storage = browserStorage();
	const persist = createPersistGate(storage);
	let shareUrl = $state('');
	let routerReady = false;
	let hydrated = $state(false);
	const shareState = $derived<ShareState>({
		source,
		spec: $state.snapshot(spec) as GenerateSpec,
		pasted,
		models: [...models],
		noise,
		priorScale,
		draws,
		seed,
		extrapolate,
		cut
	});
	const DEFAULT_PARAMS_STRING = encodeShareParams(DEFAULTS).toString();
	let touched = false;
	$effect(() => {
		const params = encodeShareParams(shareState).toString();
		if (!persist.isOpen) return;
		const url = untrack(() => new URL(page.url.href));
		url.search = params;
		shareUrl = url.toString();
		if (params !== DEFAULT_PARAMS_STRING) touched = true;
		if (!touched) return;
		// Pasted data too long for the link stays on this device.
		persist.write(STATE_KEY, params);
		if (shareState.source === 'paste' && shareState.pasted.length > SHARE_CHARS)
			persist.write(`${STORAGE_PREFIX}pasted`, shareState.pasted);
		if (routerReady) goto(url, { shallow: true, replace: true });
	});

	function apply(s: ShareState) {
		source = s.source;
		spec = s.spec;
		pasted = s.pasted;
		models = s.models;
		noise = s.noise;
		priorScale = s.priorScale;
		draws = s.draws;
		seed = s.seed;
		extrapolate = s.extrapolate;
		cut = s.cut;
	}

	function clearAll() {
		if (storage) clearSaved(storage, STORAGE_PREFIX);
		window.location.replace(page.url.pathname);
	}

	onMount(() => {
		const params = new URLSearchParams(page.url.search);
		const saved = storage?.getItem(STATE_KEY);
		if (hasShareParams(params)) apply(decodeShareParams(params, DEFAULTS));
		else if (saved) {
			const s = decodeShareParams(new URLSearchParams(saved), DEFAULTS);
			if (s.source === 'paste' && !s.pasted)
				s.pasted = storage?.getItem(`${STORAGE_PREFIX}pasted`) ?? '';
			apply(s);
		}
		persist.open();
		hydrated = true;
		void fit();
		const t = setTimeout(() => (routerReady = true));
		return () => clearTimeout(t);
	});
	onDestroy(() => handle?.stop());

	const advancedSummary = $derived(
		`prior width ×${priorScale}, ${draws.toLocaleString('en')} draws, seed ${seed}`
	);
	const paramSymbols = $derived(MODELS[spec.model].params);
</script>

{#snippet how()}
	<details class="how" id="how" data-testid="how">
		<summary>How it works</summary>
		<p>
			Each model is a curve plus noise around it, with weakly informative priors on the data's own
			scale. The fit finds the most probable parameters, approximates the posterior by a Gaussian
			there (Laplace), then importance-samples it from a t distribution. When the weights' Pareto k̂
			is above 0.7, an adaptive Metropolis sampler runs instead and bridge sampling gives the
			evidence.
		</p>
		<p>
			The evidence of each model gives its probability, if one of the models made the data; it
			depends on the priors, so the page refits with priors half and twice as wide and says when the
			winner changes. Leave-one-out cross-validation (PSIS-LOO) asks instead which model predicts a
			new point best, and stacking weights mix them. AICc and BIC are quick approximations from the
			best fit; R² ignores both noise and complexity.
		</p>
		<p>
			The sweep refits everything to the first points only. Details in the
			<a href="https://github.com/migueltorrescosta/tools/blob/main/docs/model-comparison.md"
				>docs</a
			>.
		</p>
	</details>
	<References references={REFERENCES} />
{/snippet}

<div class="container mc" data-hydrated={hydrated || undefined}>
	<PageHeader path="/model-comparison">
		{#snippet actions()}<ShareActions
				url={shareUrl}
				onClear={clearAll}
				description="the data, models and settings"
			/>{/snippet}
	</PageHeader>

	<RunControls
		title="Data and models"
		onrun={fit}
		{running}
		onstop={() => handle?.stop()}
		disabled={problems.length > 0}
		summary={advancedSummary}
		bind:advancedOpen
	>
		{#snippet preset()}
			<div class="inputs">
				<Select
					label="Data"
					options={SOURCE_OPTIONS}
					value={source}
					onchange={(e) => pickSource(e.currentTarget.value as Source)}
					data-testid="source"
				/>
				{#if example}
					<p class="hint source-note">
						{example.data.x.length} points. Source:
						<a href={example.source.href} target="_blank" rel="noreferrer">{example.source.text}</a>
					</p>
				{:else if source === 'generate'}
					<div class="row">
						<Select
							label="True model"
							options={MODEL_OPTIONS}
							value={spec.model}
							onchange={(e) => pickTrueModel(e.currentTarget.value as ModelId)}
							data-testid="true-model"
						/>
						{#each paramSymbols as p, j (spec.model + p.symbol)}
							<NumberInput
								label={p.symbol}
								name="{p.symbol} of the true model"
								value={spec.params[j]}
								onchange={(v) => (spec.params[j] = v)}
							/>
						{/each}
					</div>
					<div class="row">
						<NumberInput label="Points" value={spec.n} onchange={(v) => (spec.n = v)} />
						<NumberInput label="x from" value={spec.xMin} onchange={(v) => (spec.xMin = v)} />
						<NumberInput label="x to" value={spec.xMax} onchange={(v) => (spec.xMax = v)} />
						<Select label="Noise added" options={NOISE_OPTIONS} bind:value={spec.noise} />
						<NumberInput
							label="Noise level"
							value={spec.sigma}
							onchange={(v) => (spec.sigma = v)}
						/>
						<NumberInput label="Data seed" value={spec.seed} onchange={(v) => (spec.seed = v)} />
					</div>
					<p class="hint">
						The formula's x₀ is “x from”. Noise level is σ of y, or of ln y when multiplicative.
					</p>
				{:else}
					<Field
						label="x and y, one row each"
						hint="Comma, semicolon or tab separated; a header row is optional."
					>
						{#snippet children(props)}
							<textarea
								class="control paste"
								rows="5"
								bind:value={pasted}
								spellcheck="false"
								placeholder={PLACEHOLDER}
								data-testid="paste"
								{...props}
							></textarea>
						{/snippet}
					</Field>
					<div class="row">
						<Field label="Or upload a CSV file">
							{#snippet children(props)}
								<input
									type="file"
									accept=".csv,.tsv,.txt,text/csv"
									onchange={readFile}
									{...props}
								/>
							{/snippet}
						</Field>
						{#if (parsed?.columns.length ?? 0) > 2}
							<Select
								label="x column"
								options={parsed!.columns.map((c, i) => ({ value: String(i), label: c }))}
								value={String(xCol)}
								onchange={(e) => (xCol = Number(e.currentTarget.value))}
							/>
							<Select
								label="y column"
								options={parsed!.columns.map((c, i) => ({ value: String(i), label: c }))}
								value={String(yCol)}
								onchange={(e) => (yCol = Number(e.currentTarget.value))}
							/>
						{/if}
					</div>
					{#if parsed?.data}
						<p class="hint" data-testid="parsed">
							{parsed.data.x.length} points{parsed.skipped
								? `; ${parsed.skipped} rows without two numbers skipped`
								: ''}.
						</p>
					{/if}
				{/if}

				<fieldset class="models">
					<legend>Models to compare</legend>
					<div class="model-list">
						{#each MODEL_IDS as id (id)}
							{@const reason = blocked.get(id)}
							<label class="model" class:off={reason}>
								<input
									type="checkbox"
									checked={models.includes(id)}
									disabled={!!reason}
									onchange={(e) => toggleModel(id, e.currentTarget.checked)}
									data-testid="model-{id}"
								/>
								<span class="swatch" style:background={colourOf(id)} aria-hidden="true"></span>
								<span class="model-name">{MODELS[id].name}</span>
								<span class="formula"><Tex html={TEX[id]} /></span>
								{#if reason}<span class="hint">({reason})</span>{/if}
							</label>
						{/each}
					</div>
				</fieldset>
				<SegmentedControl
					legend="Noise"
					options={NOISE_OPTIONS}
					bind:value={noise}
					info={HELP.noise}
				/>
			</div>
		{/snippet}
		{#snippet fields()}
			<NumberInput
				label="Prior width ×"
				value={priorScale}
				onchange={(v) => (priorScale = v)}
				info={HELP.priorScale}
			/>
			<NumberInput label="Draws per model" value={draws} onchange={(v) => (draws = v)} />
			<NumberInput label="Seed" value={seed} onchange={(v) => (seed = v)} />
		{/snippet}
		<div class="status" role="status" data-testid="status">
			{#if running && run}Fitted {done} of {run.counts.length} cut-offs…{/if}
			{#if stale}<span class="stale">Out of date, run again.</span>{/if}
		</div>
		{#each problems as p, i (i)}<Alert tone="warning" live={false}>{p}</Alert>{/each}
		{#if fitError}<Alert tone="danger">{fitError}</Alert>{/if}
	</RunControls>

	{#if run}
		<Panel title="Fit">
			<div class="stack">
				{#if answer && view}
					<Answer headline={answer.headline} data-testid="answer">{answer.text}</Answer>
				{:else}
					<p class="hint" data-testid="fitting">Fitting {run.models.length} models…</p>
				{/if}
				{#if view}
					<FitChart
						x={run.data.x}
						y={run.data.y}
						used={view.m}
						grid={view.grid}
						{curves}
						{xEnd}
						{truth}
						xTitle={run.xLabel}
						yTitle={run.yLabel}
					/>
					<Legend items={legend} label="Models" />
					<p class="hint">
						Lines are posterior medians, shaded bands 90% credible intervals of the curve. Hollow
						points and the grey area are not fitted.
					</p>
				{/if}
				<div class="sliders">
					<Field label="Extend past the data">
						{#snippet children(props)}
							<span class="slider">
								<input
									type="range"
									min="0"
									max="1"
									step="0.05"
									bind:value={extrapolate}
									data-testid="extrapolate"
									{...props}
								/>
								<output>{Math.round(extrapolate * 100)}% of the x range</output>
							</span>
						{/snippet}
					</Field>
					<Field label="Data fitted">
						{#snippet children(props)}
							<span class="slider">
								<input
									type="range"
									min="0"
									max={cutMax}
									step="1"
									value={cutIndex}
									oninput={(e) => setCut(Number(e.currentTarget.value))}
									aria-valuetext="first {shownM} points"
									data-testid="cut"
									{...props}
								/>
								<output data-testid="cut-value">{cutText}</output>
							</span>
						{/snippet}
					</Field>
				</div>
			</div>
		</Panel>

		{#if view}
			<Panel title="Compare" info={HELP.metrics}>
				<div class="stack">
					<ScrollEdges tabindex={0} role="region" aria-label="Metrics, scrollable">
						<table data-testid="metrics">
							<caption class="sr-only">Metrics for each model, best first</caption>
							<thead>
								<tr>
									<th scope="col">Model</th>
									<th scope="col" class="right" class:head={mode === 'evidence'}>P(model | data)</th
									>
									<th scope="col" class="right" class:head={mode === 'loo'}>ΔELPD-LOO ± SE</th>
									<th scope="col" class="right" class:head={mode === 'loo'}>Stacking weight</th>
									<th scope="col" class="right">ΔAICc (approx.)</th>
									<th scope="col" class="right">ΔBIC (approx.)</th>
									<th scope="col" class="right">R² (context)</th>
								</tr>
							</thead>
							<tbody>
								{#each ranked as i (view.fits[i].id)}
									{@const f = view.fits[i]}
									{@const minAicc = Math.min(...view.fits.map((g) => g.aicc))}
									{@const minBic = Math.min(...view.fits.map((g) => g.bic))}
									<tr>
										<th scope="row"
											><span class="swatch" style:background={colourOf(f.id)} aria-hidden="true"
											></span>{nameOf(f.id)}</th
										>
										<td class="right" class:head={mode === 'evidence'}>{prob(view.probs[i])}</td>
										<td class="right" class:head={mode === 'loo'}
											>{view.deltaElpd[i] === 0
												? '0'
												: `${fixed(view.deltaElpd[i])} ± ${fixed(view.seDelta[i])}`}</td
										>
										<td class="right" class:head={mode === 'loo'}>{prob(view.stacking[i])}</td>
										<td class="right">{fixed(f.aicc - minAicc)}</td>
										<td class="right">{fixed(f.bic - minBic)}</td>
										<td class="right">{fixed(f.r2, 3)}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</ScrollEdges>
					<p class="hint">
						{mode === 'evidence'
							? 'Generated data: one of the models made it, so model probability leads.'
							: run?.generated
								? 'Generated data, but its true model is not compared: none of these is exactly true, so leave-one-out prediction leads.'
								: 'Real data: none of the models is exactly true, so leave-one-out prediction leads.'}
						Δ columns are differences to the best model; lower is better for AICc and BIC.
					</p>
					{#if flipText}<div data-testid="flip"><Alert tone="warning">{flipText}</Alert></div>{/if}
					<Fold label="Checks" summary="how each evidence was computed">
						<ScrollEdges tabindex={0} role="region" aria-label="Checks, scrollable">
							<table data-testid="checks">
								<caption class="sr-only">How each model's evidence was computed</caption>
								<thead>
									<tr>
										<th scope="col">Model</th>
										<th scope="col">Method</th>
										<th scope="col" class="right">Importance k̂</th>
										<th scope="col" class="right">R̂</th>
										<th scope="col" class="right">ESS</th>
										<th scope="col" class="right">ln Z (Laplace)</th>
										<th scope="col" class="right">ln Z</th>
										<th scope="col" class="right">ln Z, priors ½× and 2×</th>
										<th scope="col" class="right">LOO points with k̂ &gt; 0.7</th>
									</tr>
								</thead>
								<tbody>
									{#each view.fits as f (f.id)}
										<tr>
											<th scope="row">{nameOf(f.id)}</th>
											<td>{f.method === 'is' ? 'Importance sampling' : 'Metropolis + bridge'}</td>
											<td class="right">{fixed(f.khat, 2)}</td>
											<td class="right">{fixed(f.rhat, 3)}</td>
											<td class="right">{Number.isFinite(f.ess) ? Math.round(f.ess) : '–'}</td>
											<td class="right">{fixed(f.logZLaplace, 2)}</td>
											<td class="right">{fixed(f.logZ, 2)}</td>
											<td class="right">{fixed(f.logZHalf, 1)}, {fixed(f.logZDouble, 1)}</td>
											<td class="right">{f.looBad}</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</ScrollEdges>
					</Fold>
				</div>
			</Panel>

			<Panel title="Parameters" info={HELP.params}>
				<ScrollEdges tabindex={0} role="region" aria-label="Parameters, scrollable">
					<table data-testid="params">
						<caption class="sr-only">Posterior median and 90% interval of each parameter</caption>
						<thead>
							<tr>
								<th scope="col">Model</th>
								<th scope="col">Parameter</th>
								<th scope="col" class="right">Median</th>
								<th scope="col" class="right">90% interval</th>
								<th scope="col">Note</th>
							</tr>
						</thead>
						<tbody>
							{#each paramRows as r (r.key)}
								<tr>
									<td>{r.model}</td>
									<td>{r.symbol}</td>
									<td class="right">{num(r.median)}</td>
									<td class="right">{num(r.lower)} to {num(r.upper)}</td>
									<td
										>{#if r.weak}<span class="weak">Not pinned down</span>{/if}</td
									>
								</tr>
							{/each}
						</tbody>
					</table>
				</ScrollEdges>
			</Panel>
		{/if}

		<Panel title="When can you tell them apart?" info={HELP.sweep}>
			<div class="stack">
				{#if sweep}
					<SweepChart
						xs={sweep.xs}
						lines={sweep.lines}
						current={run.data.x[shownM - 1]}
						marker={sweep.marker}
						xTitle="Cut-off ({run.xLabel})"
						yTitle={mode === 'evidence' ? 'P(model | data)' : 'Stacking weight'}
					/>
					<p class="hint">
						The solid vertical line is the cut-off shown above; move it with “Data fitted”.
					</p>
				{/if}
				{@render how()}
			</div>
		</Panel>
	{:else}
		<Panel>{@render how()}</Panel>
	{/if}
</div>

<style>
	.mc {
		display: grid;
		gap: var(--sp-4);
	}
	.inputs,
	.stack {
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
		min-width: 0;
	}
	.row {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
		gap: var(--sp-2) var(--sp-3);
		align-items: end;
	}
	.hint {
		margin: 0;
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
	.paste {
		width: 100%;
		box-sizing: border-box;
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		min-height: 6rem;
	}
	.models {
		border: 0;
		margin: 0;
		padding: 0;
		min-width: 0;
	}
	.models legend {
		font-size: var(--text-sm);
		font-weight: 500;
		margin-bottom: var(--sp-1);
	}
	.model-list {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 22rem), 1fr));
		gap: var(--sp-1) var(--sp-3);
	}
	.model {
		display: grid;
		grid-template-columns: auto auto 6.5rem minmax(0, 1fr);
		align-items: center;
		column-gap: var(--sp-2);
		min-height: var(--control-h);
		font-size: var(--text-sm);
	}
	.model.off {
		color: var(--text-muted);
	}
	.model .hint {
		grid-column: 3 / -1;
	}
	.formula {
		font-size: var(--text-xs);
		overflow-x: auto;
	}
	.swatch {
		display: inline-block;
		width: 12px;
		height: 12px;
		border-radius: 2px;
		margin-right: var(--sp-1);
		vertical-align: middle;
		flex: none;
	}
	.status {
		font-size: var(--text-sm);
		color: var(--text-muted);
		min-height: 1.25rem;
	}
	.stale {
		color: var(--warning-text);
	}
	.sliders {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
		gap: var(--sp-3);
	}
	.slider {
		display: flex;
		flex-direction: column;
		gap: var(--sp-1);
		font-size: var(--text-sm);
	}
	.slider input {
		width: 100%;
	}
	table {
		border-collapse: collapse;
		width: 100%;
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: var(--sp-1) var(--sp-2);
		border-bottom: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	thead th {
		font-weight: 600;
		color: var(--text-muted);
	}
	tbody th {
		font-weight: 500;
	}
	.right {
		text-align: right;
	}
	.head {
		font-weight: 700;
		color: var(--text);
		background: var(--accent-bg);
	}
	.weak {
		color: var(--warning-text);
	}
	.source-note a {
		overflow-wrap: anywhere;
	}
</style>
