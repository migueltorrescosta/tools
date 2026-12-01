<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import {
		Alert,
		Button,
		Field,
		Fold,
		Maximizable,
		PageHeader,
		Panel,
		References,
		SegmentedControl,
		Select,
		ShareActions
	} from '#lib/ui/index.js';
	import { formatPwv, type Atmosphere } from '#lib/atlast-sensitivity/atmosphere.js';
	import { INSTRUMENTS, coverage, fits, instrument } from '#lib/atlast-sensitivity/instruments.js';
	import { loadAtmosphere } from '#lib/atlast-sensitivity/load.js';
	import atmosphereUrl from '#lib/data/atlast-atmosphere.bin?url';
	import type { PlotData, PlotRequest, PlotResponse } from '#lib/atlast-sensitivity/plots.js';
	import {
		DEFAULT_TELESCOPE,
		evaluate,
		integrationTime,
		kelvinPerJy,
		sensitivityJy,
		type Setup
	} from '#lib/atlast-sensitivity/sensitivity.js';
	import {
		BANDWIDTH_UNITS,
		DEFAULT_STATE,
		FLUX_UNITS,
		TELESCOPE_FIELDS,
		TIME_UNITS,
		WINDOWS,
		bandwidthHz,
		decodeState,
		encodeState,
		fluxJy,
		formatDuration,
		formatHz,
		formatJy,
		formatKelvin,
		seconds,
		type PageState
	} from '#lib/atlast-sensitivity/state.js';
	import NoiseBudget from './lib/NoiseBudget.svelte';
	import SweepPlot from './lib/SweepPlot.svelte';
	import TimeCurve from './lib/TimeCurve.svelte';
	import WeatherContours from './lib/WeatherContours.svelte';
	import { REFERENCES } from './lib/references.js';

	let s = $state<PageState>(structuredClone(DEFAULT_STATE));
	let atm = $state.raw<Atmosphere | null>(null);
	let loadError = $state('');

	// --- Inputs ---
	const bwHz = $derived(bandwidthHz(s.bandwidth, s.bandwidthUnit, s.fGHz));
	const fError = $derived(
		s.fGHz >= 30 && s.fGHz <= 950 ? '' : 'Pick a frequency from 30 to 950 GHz.'
	);
	const bwError = $derived.by(() => {
		if (!(s.bandwidth > 0)) return 'Enter a bandwidth above 0.';
		if (fError) return '';
		const half = bwHz / 2e9;
		if (s.fGHz - half < 30 || s.fGHz + half > 950)
			return `The band runs from ${(s.fGHz - half).toFixed(1)} to ${(s.fGHz + half).toFixed(1)} GHz; keep it within 30 to 950 GHz.`;
		return '';
	});
	const targetError = $derived(s.target > 0 ? '' : 'Enter a sensitivity above 0.');
	const timeError = $derived(seconds(s.time, s.timeUnit) >= 1 ? '' : 'Enter at least 1 second.');
	/** Instruments whose coverage and bandwidth take the whole band. */
	const applicable = $derived(INSTRUMENTS.filter((i) => fits(i, s.fGHz, bwHz)));
	const chosen = $derived(instrument(s.instrument));
	/** Why the chosen instrument can't take the band, if it can't; the pick stays. */
	const instError = $derived.by(() => {
		if (fError || bwError || fits(chosen, s.fGHz, bwHz)) return '';
		const [lo, hi] = chosen.bandwidth;
		if (!(bwHz >= lo && bwHz <= hi))
			return `${chosen.name} takes bandwidths from ${formatHz(lo)} to ${formatHz(hi)}.`;
		const ranges = coverage(chosen)
			.map(([a, b]) => `${a}–${b}`)
			.join(', ');
		return `${chosen.name} covers ${ranges} GHz; the whole band must fit in one of them.`;
	});
	const valid = $derived(
		!fError && !bwError && !instError && (s.mode === 'time' ? !targetError : !timeError)
	);
	/** The instruments to offer: those that take the band, and the current pick even if it doesn't. */
	const offered = $derived(
		INSTRUMENTS.filter((i) => i.id === s.instrument || applicable.includes(i))
	);

	const setup = $derived<Setup>({
		fGHz: s.fGHz,
		bandwidth: bwHz,
		nPol: s.nPol,
		percentile: s.percentile,
		elevation: s.elevation,
		instrument: s.instrument,
		telescope: s.telescope
	});

	// --- Result ---
	const result = $derived(atm && valid ? evaluate(atm, setup) : null);
	const R = $derived(s.telescope.dishRadius);
	const tSec = $derived(seconds(s.time, s.timeUnit));
	/** Kelvin when the sensitivity is read in kelvin (the target's unit, or the result toggle). */
	const inKelvin = $derived(s.mode === 'time' ? s.targetUnit.endsWith('K') : s.resultIn === 'K');
	const perJy = (fGHz: number) => (inKelvin ? kelvinPerJy(fGHz, R) : 1);
	const targetJyAt = (fGHz: number) => fluxJy(s.target, s.targetUnit, fGHz, R);

	/** The plotted quantity at `fGHz` from an effective SEFD: seconds, or Jy/K at 1σ. */
	const toValue = (sefd: number, fGHz: number): number =>
		s.mode === 'time'
			? integrationTime(sefd, setup, targetJyAt(fGHz))
			: sensitivityJy(sefd, setup, tSec) * perJy(fGHz);
	const formatSigma = (v: number) => (inKelvin ? formatKelvin(v) : formatJy(v));
	const formatValue = (v: number) => (s.mode === 'time' ? formatDuration(v) : formatSigma(v));
	const answer = $derived(result ? toValue(result.sefd, s.fGHz) : NaN);
	/** The on-source time the time-and-sensitivity plot marks. */
	const markTime = $derived(s.mode === 'time' ? answer : tSec);
	const sigmaAt = (t: number) =>
		result ? sensitivityJy(result.sefd, setup, t) * perJy(s.fGHz) : NaN;

	// --- Plots, computed in a worker ---
	let worker = $state.raw<Worker>();
	let plots = $state.raw<PlotData | null>(null);
	let plotsFor = $state('');
	let requested = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	const setupKey = $derived(JSON.stringify(setup));
	$effect(() => {
		const key = setupKey;
		if (!worker || !valid) return;
		clearTimeout(timer);
		timer = setTimeout(() => {
			const msg: PlotRequest = { id: ++requested, setup: JSON.parse(key), atmosphereUrl };
			worker?.postMessage(msg);
		}, 120);
	});
	function onWorker(e: MessageEvent<PlotResponse>) {
		if (e.data.id !== requested) return;
		if ('error' in e.data) loadError = e.data.error;
		else {
			plots = e.data.data;
			plotsFor = setupKey;
		}
	}
	const stale = $derived(plotsFor !== setupKey);
	const gridValues = $derived(
		plots?.grid.length ? Array.from(plots.grid, (sefd) => toValue(sefd, s.fGHz)) : []
	);

	// --- Share link, kept in the address bar ---
	let hydrated = $state(false);
	let routerReady = false;
	let shareUrl = $state('');
	$effect(() => {
		const query = encodeState(s).toString();
		if (!hydrated) return;
		const url = new URL(window.location.href);
		url.search = query;
		shareUrl = url.toString();
		if (routerReady && url.href !== window.location.href) replaceState(url, {});
	});

	onMount(() => {
		s = decodeState(new URLSearchParams(window.location.search));
		hydrated = true;
		worker = new Worker(new URL('../../lib/atlast-sensitivity/plots.worker.ts', import.meta.url), {
			type: 'module'
		});
		worker.onmessage = onWorker;
		loadAtmosphere(atmosphereUrl).then(
			(a) => (atm = a),
			(err) => (loadError = String(err))
		);
		// A macrotask runs after SvelteKit starts the router.
		const t = setTimeout(() => (routerReady = true));
		return () => clearTimeout(t);
	});
	onDestroy(() => {
		clearTimeout(timer);
		worker?.terminate();
	});

	function reset() {
		s = structuredClone(DEFAULT_STATE);
	}
	function useWindow(w: (typeof WINDOWS)[number]) {
		s.fGHz = w.fGHz;
		s.bandwidth = w.bandwidthGHz;
		s.bandwidthUnit = 'GHz';
	}
	const telescopeChanged = $derived(
		TELESCOPE_FIELDS.some(({ key }) => s.telescope[key] !== DEFAULT_TELESCOPE[key])
	);
	const pct = (x: number) => `${x >= 0.995 ? Math.round(x * 100) : (x * 100).toPrecision(2)}%`;
	const fmtK = (k: number) => (k >= 100 ? `${Math.round(k)} K` : `${k.toPrecision(2)} K`);
	const fmtSefd = (jy: number) =>
		jy >= 1000 ? `${(jy / 1000).toPrecision(3)} kJy` : `${jy.toPrecision(3)} Jy`;
</script>

<div class="container atlast" data-ready={(hydrated && !!atm) || undefined}>
	<PageHeader path="/atlast-sensitivity">
		{#snippet actions()}<ShareActions
				url={shareUrl}
				onClear={reset}
				description="this setup"
			/>{/snippet}
	</PageHeader>

	<p class="intro">
		How long AtLAST, a planned 50 m submillimetre telescope in Chile, must look at a source to reach
		a noise level, or how faint a source it can see in a given time.
	</p>

	{#if loadError}
		<Alert tone="danger">The atmosphere model didn't load. Reload the page to try again.</Alert>
	{/if}

	<div class="layout">
		<Panel title="Setup">
			<div class="form">
				<Field label="Frequency" error={fError || undefined}>
					{#snippet children(props)}
						<div class="with-unit">
							<input
								class="control"
								type="number"
								min="30"
								max="950"
								step="any"
								bind:value={s.fGHz}
								data-testid="frequency"
								{...props}
							/>
							<span class="unit">GHz</span>
						</div>
					{/snippet}
				</Field>
				<div class="windows">
					<span class="small-label" id="windows-label">Atmospheric windows, widest useful band</span
					>
					<div class="chips" role="group" aria-labelledby="windows-label">
						{#each WINDOWS as w (w.fGHz)}
							<Button
								size="sm"
								pressed={s.fGHz === w.fGHz &&
									s.bandwidthUnit === 'GHz' &&
									s.bandwidth === w.bandwidthGHz}
								onclick={() => useWindow(w)}
								aria-label="{w.fGHz} GHz with {w.bandwidthGHz} GHz of bandwidth">{w.fGHz}</Button
							>
						{/each}
					</div>
				</div>

				<Field
					label="Bandwidth"
					hint="The continuum band, or one spectral channel."
					error={bwError || undefined}
				>
					{#snippet children(props)}
						<div class="with-unit">
							<input
								class="control"
								type="number"
								min="0"
								step="any"
								bind:value={s.bandwidth}
								data-testid="bandwidth"
								{...props}
							/>
							<select
								class="control unit-select"
								bind:value={s.bandwidthUnit}
								aria-label="Bandwidth unit"
							>
								{#each BANDWIDTH_UNITS as u (u)}<option value={u}>{u}</option>{/each}
							</select>
						</div>
					{/snippet}
				</Field>
				{#if s.bandwidthUnit === 'km/s' && !bwError && !fError}
					<p class="small-label">That is {formatHz(bwHz)} at {s.fGHz} GHz.</p>
				{/if}

				<SegmentedControl
					legend="Polarisations"
					options={[
						{ value: '1', label: 'One' },
						{ value: '2', label: 'Both' }
					]}
					bind:value={() => String(s.nPol) as '1' | '2', (v) => (s.nPol = v === '1' ? 1 : 2)}
				/>

				<Field
					label="Weather"
					hint="5% is weather as dry as the driest 5% of the year; 95% is very wet."
				>
					{#snippet children(props)}
						<div class="slider">
							<input
								type="range"
								min="5"
								max="95"
								step="1"
								bind:value={s.percentile}
								data-testid="weather"
								{...props}
							/>
							<output>{s.percentile}% · {formatPwv(s.percentile)} water</output>
						</div>
					{/snippet}
				</Field>

				<Field label="Elevation" hint="How high the source is above the horizon.">
					{#snippet children(props)}
						<div class="slider">
							<input
								type="range"
								min="25"
								max="85"
								step="1"
								bind:value={s.elevation}
								data-testid="elevation"
								{...props}
							/>
							<output>{s.elevation}°</output>
						</div>
					{/snippet}
				</Field>

				<Select
					label="Instrument"
					hint="{applicable.length === 1
						? 'Only the generic receiver takes this band.'
						: `${applicable.length} instruments take this band.`} {chosen.about}"
					options={offered.map((i) => ({ value: i.id, label: i.name }))}
					bind:value={s.instrument}
					data-testid="instrument"
				/>
				{#if instError}
					<Alert tone="warning">{instError}</Alert>
				{/if}

				<Fold
					label="Telescope"
					summary="{s.telescope.dishRadius * 2} m dish{telescopeChanged ? ', changed' : ''}"
					boxed
				>
					<div class="telescope">
						{#each TELESCOPE_FIELDS as f (f.key)}
							{@const v = s.telescope[f.key]}
							<Field
								label={f.label}
								error={v >= f.min && v <= f.max ? undefined : `From ${f.min} to ${f.max}.`}
							>
								{#snippet children(props)}
									<div class="with-unit">
										<input
											class="control"
											type="number"
											min={f.min}
											max={f.max}
											step={f.step}
											bind:value={s.telescope[f.key]}
											{...props}
										/>
										{#if f.unit}<span class="unit">{f.unit}</span>{/if}
									</div>
								{/snippet}
							</Field>
						{/each}
						<Button
							variant="link"
							size="sm"
							disabled={!telescopeChanged}
							onclick={() => (s.telescope = { ...DEFAULT_TELESCOPE })}
							>Back to AtLAST's values</Button
						>
					</div>
				</Fold>
			</div>
		</Panel>

		<Panel title="Result">
			<div class="result">
				<SegmentedControl
					legend="Work out"
					options={[
						{ value: 'time', label: 'Time needed' },
						{ value: 'sensitivity', label: 'Sensitivity reached' }
					]}
					bind:value={s.mode}
				/>

				<div class="sentence" data-testid="sentence">
					{#if s.mode === 'time'}
						<span>To reach a noise of</span>
						<span class="inline-input">
							<input
								class="control"
								type="number"
								min="0"
								step="any"
								bind:value={s.target}
								aria-label="Target sensitivity"
								aria-invalid={targetError ? 'true' : undefined}
								data-testid="target"
							/>
							<select
								class="control unit-select"
								bind:value={s.targetUnit}
								aria-label="Target unit"
							>
								{#each FLUX_UNITS as u (u)}<option value={u}>{u}</option>{/each}
							</select>
						</span>
						<span>you need</span>
					{:else}
						<span>After</span>
						<span class="inline-input">
							<input
								class="control"
								type="number"
								min="1"
								step="any"
								bind:value={s.time}
								aria-label="On-source time"
								aria-invalid={timeError ? 'true' : undefined}
								data-testid="time"
							/>
							<select class="control unit-select" bind:value={s.timeUnit} aria-label="Time unit">
								{#each TIME_UNITS as u (u)}<option value={u}>{u}</option>{/each}
							</select>
						</span>
						<span>on the source, the noise is</span>
					{/if}
				</div>

				<p class="answer" data-testid="answer" aria-live="polite">
					{#if !valid}
						<span class="muted">{fError || bwError || instError || targetError || timeError}</span>
					{:else if !result}
						<span class="muted">Loading the atmosphere…</span>
					{:else if !Number.isFinite(answer)}
						<span class="muted">The sky is opaque here: no time is enough.</span>
					{:else}
						<strong>{formatValue(answer)}</strong>
						<span class="muted">{s.mode === 'time' ? 'on the source' : 'at 1σ'}</span>
					{/if}
				</p>
				{#if s.mode === 'sensitivity'}
					<SegmentedControl
						legend="Show the noise in"
						options={[
							{ value: 'Jy', label: 'Flux density (Jy)' },
							{ value: 'K', label: 'Brightness (K)' }
						]}
						bind:value={s.resultIn}
					/>
				{/if}

				{#if result}
					<dl class="facts" data-testid="facts">
						<div>
							<dt>Sky lets through</dt>
							<dd>{pct(result.transmittance)}</dd>
						</div>
						<div>
							<dt>System temperature</dt>
							<dd>{Number.isFinite(result.tSys) ? fmtK(result.tSys) : '∞'}</dd>
						</div>
						{#if result.tRx !== undefined}
							<div>
								<dt>Receiver temperature</dt>
								<dd>{fmtK(result.tRx)}</dd>
							</div>
						{/if}
						<div>
							<dt>Dish efficiency</dt>
							<dd>{pct(result.etaA)}</dd>
						</div>
						<div>
							<dt>Noise per second (SEFD)</dt>
							<dd>{Number.isFinite(result.sefd) ? fmtSefd(result.sefd) : '∞'}</dd>
						</div>
					</dl>
					<h3>Where the noise comes from</h3>
					<NoiseBudget budget={result.budget} />
				{/if}
			</div>
		</Panel>
		<div class="plots">
			{#snippet sweepPlot(maximized: boolean)}
				<SweepPlot
					data={plots}
					{atm}
					{setup}
					{toValue}
					kind={s.mode === 'time' ? 'time' : 'flux'}
					{formatValue}
					current={answer}
					onpick={(f) => (s.fGHz = f)}
					tall={maximized}
				/>
			{/snippet}
			<Maximizable title="Across frequencies" plot={sweepPlot} disabled={!valid}>
				{#snippet frame(button)}
					<Panel title="Across frequencies">
						{#snippet actions()}{#if stale && valid}<span class="updating">Updating…</span
								>{/if}{@render button()}{/snippet}
						<div class="plot" aria-busy={stale && valid}>
							{#if valid}
								{@render sweepPlot(false)}
								<p class="small-label">
									{s.mode === 'time' ? 'Time needed' : 'Noise reached'} with the band centred on each
									frequency. Dips in what the sky lets through are water and oxygen lines. Click the plot,
									or focus it and use the arrow keys, to move the frequency.
								</p>
							{:else}
								<p class="muted">Fix the setup to see the plot.</p>
							{/if}
						</div>
					</Panel>
				{/snippet}
			</Maximizable>

			<Panel title="Weather and elevation">
				{#snippet actions()}{#if stale && valid}<span class="updating">Updating…</span
						>{/if}{/snippet}
				<div class="plot" aria-busy={stale && valid}>
					{#if gridValues.length}
						<WeatherContours
							values={gridValues}
							percentile={s.percentile}
							elevation={s.elevation}
							{formatValue}
							kind={s.mode === 'time' ? 'time' : 'flux'}
						/>
					{:else}
						<p class="muted">{valid ? 'Working it out…' : 'Fix the setup to see the plot.'}</p>
					{/if}
				</div>
			</Panel>
			<Panel title="Time and noise">
				{#if result && Number.isFinite(markTime)}
					<TimeCurve {sigmaAt} tSec={markTime} {formatSigma} formatTime={formatDuration} />
				{:else}
					<p class="muted">
						{valid ? 'No time is enough here.' : 'Fix the setup to see the plot.'}
					</p>
				{/if}
			</Panel>
		</div>
	</div>

	<Panel title="About">
		<div class="about">
			<p>
				An unofficial port of the <a href="https://senscalc.atlast.uio.no/"
					>AtLAST Sensitivity Calculator</a
				>
				by the UK Astronomy Technology Centre (<a
					href="https://github.com/ukatc/AtLAST_sensitivity_calculator">source</a
				>, MIT licence;
				<a href="https://atlast-sensitivity-calculator.readthedocs.io/">documentation</a>). It runs
				in your browser with the same atmosphere model and instruments.
			</p>
			<p>Where it differs from the original:</p>
			<ul>
				<li>
					It always adds up the noise across the whole band; the original website uses the centre
					frequency only (its Python package can do either).
				</li>
				<li>Each part of the band uses its own dish efficiency, not the centre's.</li>
				<li>Parts of the band the sky blocks completely add nothing, instead of an error.</li>
				<li>An instrument must take the whole band, not just its centre.</li>
				<li>
					You can change the telescope's size, surface and efficiencies; the original fixes them.
				</li>
			</ul>
			<References references={REFERENCES} />
			<p class="small-label">
				AtLAST has received funding from the European Union's Horizon Europe research and innovation
				programme under grant agreements 951815 (AtLAST) and 101188037 (AtLAST2).
			</p>
		</div>
	</Panel>
</div>

<style>
	.intro {
		margin: 0 0 var(--sp-3);
		color: var(--text-muted);
		max-width: 60rem;
	}
	/* Setup, Result and Plots need the room: this page ignores the shared content cap. */
	.atlast {
		max-width: none;
	}
	/* Phones: one column. Tablets: Setup and Result side by side, plots below. Wide: three columns. */
	.layout {
		display: grid;
		gap: var(--sp-3);
		margin-bottom: var(--sp-3);
		align-items: start;
	}
	.plots {
		display: grid;
		gap: var(--sp-3);
		min-width: 0;
	}
	@media (min-width: 900px) {
		.layout {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
		.plots {
			grid-column: 1 / -1;
		}
	}
	@media (min-width: 1280px) {
		.layout {
			grid-template-columns: minmax(18rem, 22rem) minmax(19rem, 25rem) minmax(0, 1fr);
		}
		.plots {
			grid-column: auto;
		}
	}
	.form,
	.result,
	.about {
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
		min-width: 0;
	}
	.with-unit {
		display: flex;
		gap: var(--sp-2);
		align-items: center;
	}
	.with-unit input {
		flex: 1;
		min-width: 0;
	}
	.unit {
		color: var(--text-muted);
		font-size: var(--text-sm);
		min-width: 2rem;
	}
	.unit-select {
		width: auto;
		flex: none;
	}
	.windows {
		display: flex;
		flex-direction: column;
		gap: var(--sp-1);
		margin-top: calc(-1 * var(--sp-2));
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-1);
	}
	.small-label {
		margin: 0;
		font-size: var(--text-sm);
		color: var(--text-muted);
	}
	.slider {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
	}
	.slider input {
		flex: 1;
		min-width: 0;
	}
	.slider output {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		min-width: 9.5rem;
	}
	.telescope {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
		gap: var(--sp-3);
		align-items: end;
	}
	.sentence {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--sp-2);
		font-size: var(--text-lg);
	}
	.inline-input {
		display: inline-flex;
		gap: var(--sp-1);
	}
	.inline-input input {
		width: 7rem;
	}
	.answer {
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--sp-2);
		min-height: 2.5rem;
	}
	.answer strong {
		font-size: var(--text-xl);
		font-weight: 650;
	}
	.muted {
		color: var(--text-muted);
	}
	.facts {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
		gap: var(--sp-2) var(--sp-3);
		margin: 0;
	}
	.facts div {
		display: flex;
		flex-direction: column;
	}
	.facts dt {
		font-size: var(--text-sm);
		color: var(--text-muted);
	}
	.facts dd {
		margin: 0;
		font-family: var(--font-mono);
	}
	h3 {
		margin: 0;
		font-size: var(--text-md);
		font-weight: 600;
	}
	.plot {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
		min-width: 0;
	}
	/* Plots still show the last result while the worker recomputes: say so without dimming them. */
	.updating {
		align-self: center;
		font-size: var(--text-sm);
		color: var(--text-muted);
	}
	.about p,
	.about ul {
		margin: 0;
	}
</style>
