<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { toCsv, parseCsv } from '#lib/fines-vs-inspections/csv.js';
	import { excluded, games, tally } from '#lib/fines-vs-inspections/data.js';
	import { startFit, type FitHandle } from '#lib/fines-vs-inspections/fit-host.js';
	import { DEFAULT_FIT, type Draws, type FitInput } from '#lib/fines-vs-inspections/mcmc.js';
	import { fitInput, typicalKappa } from '#lib/fines-vs-inspections/posterior.js';
	import { setEffect, weight } from '#lib/fines-vs-inspections/model.js';
	import { DEFAULT_POPULATION, ladder } from '#lib/fines-vs-inspections/presets.js';
	import { simulate } from '#lib/fines-vs-inspections/simulate.js';
	import {
		BASELINE,
		type Behaviour,
		type ParamSet,
		type Population,
		type SimulationResult,
		type TruePerson
	} from '#lib/fines-vs-inspections/types.js';
	import {
		Alert,
		Button,
		Field,
		NumberInput,
		PageHeader,
		References,
		RunControls,
		SegmentedControl,
		Stepper
	} from '#lib/ui/index.js';
	import FitResults from './lib/FitResults.svelte';
	import { HELP } from './lib/help';
	import HowItWorks from './lib/HowItWorks.svelte';
	import OptimalPlay from './lib/OptimalPlay.svelte';
	import { REFERENCES } from './lib/references';
	import SetsEditor from './lib/SetsEditor.svelte';
	import SimResults from './lib/SimResults.svelte';

	const STEPS = ['Simulate', 'Estimate', 'Optimal play'] as const;
	let step = $state(0);

	// ---- Simulate ----
	let population = $state<Population>({ ...DEFAULT_POPULATION });
	let sets = $state<ParamSet[]>(ladder(DEFAULT_POPULATION.R));
	/** The last run, with the sets and population it ran with (edits after it don't change it). */
	interface SimRun {
		result: SimulationResult;
		sets: ParamSet[];
		population: Population;
	}
	let sim = $state.raw<SimRun | null>(null);
	let simKey = $state('');
	const key = $derived(JSON.stringify({ population, sets }));
	const simStale = $derived(sim !== null && key !== simKey);
	const isLadder = $derived(JSON.stringify(sets) === JSON.stringify(ladder(population.R)));
	const behaviours: { value: Behaviour; label: string }[] = [
		{ value: 'weighted', label: 'Weighted EV' },
		{ value: 'learner', label: 'Learner' }
	];

	const setProblems = $derived.by(() => {
		const out: string[] = [];
		const labels = sets.map((s) => s.label.trim());
		if (labels.some((l) => !l || l.includes(',')))
			out.push('Give every set a label without commas.');
		if (new Set(labels).size !== labels.length) out.push('Give every set its own label.');
		if (labels.includes(BASELINE))
			out.push(`"${BASELINE}" is taken by the game without inspection.`);
		if (sets.some((s) => !(s.q > 0 && s.q <= 1))) out.push('Use q above 0 and at most 1.');
		if (sets.some((s) => !(s.F >= 0))) out.push('Use fines of 0 or more.');
		if (sets.some((s) => !(s.gamma > 0 && s.delta > 0))) out.push('Use γ and δ above 0.');
		if (sets.some((s) => !Number.isFinite(s.moralShift)))
			out.push('Use a number for every moral shift.');
		return out;
	});
	const populationProblems = $derived.by(() => {
		const p = population;
		const out: string[] = [];
		if (!(
			Number.isInteger(p.participants) &&
			p.participants >= sets.length &&
			p.participants <= 2000
		))
			out.push(`Use ${sets.length} to 2,000 participants.`);
		if (!(Number.isInteger(p.trials) && p.trials >= 10 && p.trials <= 1000))
			out.push('Use 10 to 1,000 trials per game.');
		if (!(p.temptingShare > 0 && p.temptingShare < 1))
			out.push('Use a tempting share between 0 and 1.');
		if (!(p.R > 0)) out.push('Use a reward above 0.');
		if (
			![p.muAlpha, p.muEps, p.beta].every(Number.isFinite) ||
			!(p.sigmaAlpha >= 0 && p.sigmaEps >= 0)
		)
			out.push('Use numbers for the population, with spreads of 0 or more.');
		if (!(p.eta > 0 && p.eta <= 1)) out.push('Use a learning rate above 0 and at most 1.');
		if (!Number.isInteger(p.seed)) out.push('Use a whole number seed.');
		return out;
	});
	let simAdvanced = $state(false);
	$effect(() => {
		if (populationProblems.length) simAdvanced = true;
	});

	function runSimulation() {
		const run = { sets: $state.snapshot(sets), population: $state.snapshot(population) };
		sim = { ...run, result: simulate(run.population, run.sets) };
		simKey = key;
	}

	function usePreset(id: string) {
		if (id === 'ladder') sets = ladder(population.R);
	}

	let downloadUrl = $state('');
	$effect(() => {
		if (!sim) return;
		const url = URL.createObjectURL(new Blob([toCsv(sim.result.trials)], { type: 'text/csv' }));
		downloadUrl = url;
		return () => URL.revokeObjectURL(url);
	});

	// ---- Estimate ----
	type Source = 'simulation' | 'csv';
	let source = $state<Source>('simulation');
	let csvText = $state('');
	let exclusion = $state(35);
	let fitOptions = $state({ ...DEFAULT_FIT });
	let fitAdvanced = $state(false);
	let running = $state(false);
	let progress = $state<{ step: string; fraction: number } | null>(null);
	let fitError = $state('');
	let handle: FitHandle | null = null;
	interface FitView {
		descriptive: Draws;
		structural: Draws;
		input: FitInput;
		info: ReturnType<typeof games>;
		excludedCount: number;
		truth?: { people: readonly TruePerson[]; kappa: ReadonlyMap<string, number> };
	}
	let fitted = $state.raw<FitView | null>(null);

	const parsed = $derived(source === 'csv' ? parseCsv(csvText) : null);
	/** Problems with the Advanced settings, which open that line. */
	const settingProblems = $derived.by(() => {
		const out: string[] = [];
		if (!(exclusion > 0 && exclusion <= 100))
			out.push('Use an exclusion threshold above 0% and at most 100%.');
		const o = fitOptions;
		if (
			![o.chains, o.warmup, o.draws, o.thin, o.seed].every(Number.isInteger) ||
			o.chains < 2 ||
			o.chains > 8
		)
			out.push('Use 2 to 8 chains and whole numbers for the sampler.');
		if (!(o.warmup >= 100 && o.draws >= 50 && o.thin >= 1))
			out.push('Use at least 100 warm-up steps and 50 draws.');
		return out;
	});
	const fitProblems = $derived([
		...(source === 'simulation' && !sim ? ['Run a simulation first, or paste a CSV.'] : []),
		...(parsed?.problems ?? []),
		...settingProblems
	]);
	$effect(() => {
		if (settingProblems.length) fitAdvanced = true;
	});

	async function runFit() {
		if (running) return;
		const trials = source === 'simulation' ? sim?.result.trials : parsed?.trials;
		if (!trials) return;
		const cells = tally(trials);
		const info = games(cells);
		fitError = '';
		if (info.filter((g) => g.q === 0).length !== 1)
			return void (fitError =
				'The data needs exactly one game without inspection (q = 0), the baseline.');
		if (info.filter((g) => g.q > 0).length === 0)
			return void (fitError = 'The data needs at least one game with inspection.');
		const enforcement = new Map<string, number>();
		for (const c of cells)
			if (c.q > 0) enforcement.set(c.participant, (enforcement.get(c.participant) ?? 0) + 1);
		if ([...enforcement.values()].some((k) => k > 1))
			return void (fitError = 'Each participant can play only one game with inspection.');
		const drop = excluded(cells, exclusion / 100);
		const input = fitInput(cells, info, drop);
		if (input.people.length < 2)
			return void (fitError = 'Fewer than 2 participants are left after exclusion.');
		const truth =
			source === 'simulation' && sim
				? {
						people: sim.result.people,
						kappa: new Map([
							[BASELINE, truthKappa(BASELINE, sim, drop)],
							...sim.sets.map((s) => [s.label, truthKappa(s.label, sim!, drop)] as const)
						])
					}
				: undefined;
		running = true;
		progress = { step: 'Starting', fraction: 0 };
		handle = startFit(
			{ input, options: $state.snapshot(fitOptions) },
			(s, f) => (progress = { step: s, fraction: f })
		);
		try {
			const r = await handle.result;
			fitted = { ...r, input, info, excludedCount: drop.size, truth };
		} catch (e) {
			if (e instanceof Error && e.message !== 'stopped') fitError = e.message;
		} finally {
			running = false;
			progress = null;
			handle = null;
		}
	}
	const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

	/**
	 * The simulated typical κ of a set: exact for weighted EV (the population average the fit
	 * estimates); the learner has no closed form, so the mean over that set's people the fit kept.
	 */
	function truthKappa(label: string, run: SimRun, drop: ReadonlySet<string>): number {
		const p = run.population;
		const set = run.sets.find((s) => s.label === label);
		if (p.behaviour === 'weighted') {
			const d = set
				? setEffect(weight(set.q, set.gamma, set.delta), p.R, set.F, p.beta, set.moralShift)
				: 0;
			return typicalKappa(p.muAlpha, p.sigmaAlpha, d);
		}
		const people = run.result.people.filter((x) => !drop.has(x.participant));
		const own = set ? people.filter((x) => x.set === label) : people;
		return mean(own.map((x) => (set ? x.kappaSet : x.kappaBaseline)));
	}

	function fitThisRun() {
		source = 'simulation';
		step = 1;
		void runFit();
	}

	async function readFile(e: Event & { currentTarget: HTMLInputElement }) {
		const file = e.currentTarget.files?.[0];
		if (file) csvText = await file.text();
	}

	onDestroy(() => handle?.stop());
	let hydrated = $state(false);
	onMount(() => (hydrated = true));

	const simSummary = $derived(
		`${population.participants} people, ${population.trials} trials per game, seed ${population.seed}`
	);
	const fitSummary = $derived(
		`${fitOptions.chains} chains, ${fitOptions.draws} draws each, exclude above ${exclusion}%`
	);
</script>

{#snippet method()}
	<HowItWorks />
	<References references={REFERENCES} />
{/snippet}

<div class="container fvi" data-hydrated={hydrated || undefined}>
	<PageHeader path="/fines-vs-inspections" />

	<Stepper
		label="Steps"
		current={step}
		steps={STEPS.map((label) => ({ label }))}
		onselect={(i) => (step = i)}
	/>

	{#if step === 0}
		<RunControls
			title="Simulate"
			onrun={runSimulation}
			disabled={setProblems.length + populationProblems.length > 0}
			summary={simSummary}
			bind:advancedOpen={simAdvanced}
		>
			{#snippet preset()}
				<div class="preset">
					<Field label="Parameter sets">
						{#snippet children(props)}
							<select
								class="control"
								value={isLadder ? 'ladder' : 'custom'}
								onchange={(e) => usePreset(e.currentTarget.value)}
								data-testid="preset"
								{...props}
							>
								<option value="ladder">Equal-value ladder</option>
								<option value="custom" disabled>Custom</option>
							</select>
						{/snippet}
					</Field>
					<SegmentedControl
						legend="Behaviour"
						options={behaviours}
						bind:value={population.behaviour}
						info={HELP.behaviour}
					/>
				</div>
			{/snippet}
			{#snippet fields()}
				<NumberInput
					label="Participants"
					value={population.participants}
					onchange={(v) => (population.participants = v)}
				/>
				<NumberInput
					label="Trials per game"
					value={population.trials}
					onchange={(v) => (population.trials = v)}
				/>
				<NumberInput
					label="Tempting share"
					value={population.temptingShare}
					onchange={(v) => (population.temptingShare = v)}
				/>
				<NumberInput label="Reward R" value={population.R} onchange={(v) => (population.R = v)} />
				<NumberInput
					label="Mean baseline α"
					value={population.muAlpha}
					onchange={(v) => (population.muAlpha = v)}
				/>
				<NumberInput
					label="Spread of α"
					value={population.sigmaAlpha}
					onchange={(v) => (population.sigmaAlpha = v)}
				/>
				<NumberInput
					label="Mean error log-odds"
					value={population.muEps}
					onchange={(v) => (population.muEps = v)}
				/>
				<NumberInput
					label="Spread of errors"
					value={population.sigmaEps}
					onchange={(v) => (population.sigmaEps = v)}
				/>
				<NumberInput
					label="Sensitivity β"
					value={population.beta}
					onchange={(v) => (population.beta = v)}
				/>
				{#if population.behaviour === 'learner'}
					<NumberInput
						label="Learning rate η"
						value={population.eta}
						onchange={(v) => (population.eta = v)}
					/>
				{/if}
				<NumberInput label="Seed" value={population.seed} onchange={(v) => (population.seed = v)} />
			{/snippet}
			{#snippet actions()}
				{#if sim}
					<Button
						variant="ghost"
						href={downloadUrl}
						download="fines-vs-inspections.csv"
						data-testid="download-csv"><span aria-hidden="true">↓</span> Trials (CSV)</Button
					>
					<Button onclick={fitThisRun} disabled={running} data-testid="fit-this-run"
						>Fit this run</Button
					>
				{/if}
			{/snippet}
			<div class="status" role="status" data-testid="sim-status">
				{#if sim}{sim.result.trials.length.toLocaleString('en')} trials simulated.{/if}
				{#if simStale}<span class="stale">Out of date, run again.</span>{/if}
			</div>
			{#each populationProblems as p, i (i)}<Alert tone="warning" live={false}>{p}</Alert>{/each}
		</RunControls>

		<SetsEditor bind:sets {population} problems={setProblems} tail={sim ? undefined : method} />

		{#if sim}<SimResults
				result={sim.result}
				sets={sim.sets}
				population={sim.population}
				tail={method}
			/>{/if}
	{:else if step === 1}
		<RunControls
			title="Estimate"
			onrun={runFit}
			{running}
			onstop={() => handle?.stop()}
			disabled={fitProblems.length > 0}
			summary={fitSummary}
			bind:advancedOpen={fitAdvanced}
		>
			{#snippet preset()}
				<div class="preset">
					<SegmentedControl
						legend="Data"
						options={[
							{ value: 'simulation', label: 'Simulated run' },
							{ value: 'csv', label: 'My CSV' }
						]}
						bind:value={source}
					/>
					{#if source === 'csv'}
						<div class="wide">
							<Field label="Trials, one row each">
								{#snippet children(props)}
									<textarea
										class="control csv"
										rows="5"
										value={csvText}
										onchange={(e) => (csvText = e.currentTarget.value)}
										spellcheck="false"
										placeholder="participant,game,q,F,R,trial,profit_side,correct_side,guess,inspected"
										data-testid="csv"
										{...props}
									></textarea>
								{/snippet}
							</Field>
						</div>
						<Field label="Or upload a file">
							{#snippet children(props)}
								<input type="file" accept=".csv,text/csv" onchange={readFile} {...props} />
							{/snippet}
						</Field>
					{/if}
				</div>
			{/snippet}
			{#snippet fields()}
				<NumberInput
					label="Exclude above (%)"
					value={exclusion}
					onchange={(v) => (exclusion = v)}
				/>
				<NumberInput
					label="Chains"
					value={fitOptions.chains}
					onchange={(v) => (fitOptions.chains = v)}
				/>
				<NumberInput
					label="Warm-up"
					value={fitOptions.warmup}
					onchange={(v) => (fitOptions.warmup = v)}
				/>
				<NumberInput
					label="Draws per chain"
					value={fitOptions.draws}
					onchange={(v) => (fitOptions.draws = v)}
				/>
				<NumberInput
					label="Thinning"
					value={fitOptions.thin}
					onchange={(v) => (fitOptions.thin = v)}
				/>
				<NumberInput label="Seed" value={fitOptions.seed} onchange={(v) => (fitOptions.seed = v)} />
			{/snippet}
			<div class="status">
				{#if running && progress}
					<span class="progress" data-testid="progress">
						<label for="fit-progress">{progress.step}</label>
						<progress id="fit-progress" max="1" value={progress.fraction}></progress>
					</span>
				{/if}
			</div>
			{#each fitProblems as p, i (i)}<Alert tone="warning" live={false}>{p}</Alert>{/each}
			{#if fitError}<Alert tone="danger">{fitError}</Alert>{/if}
			{#if !fitted}{@render method()}{/if}
		</RunControls>

		{#if fitted}
			{#key fitted}<FitResults {...fitted} tail={method} />{/key}
		{/if}
	{:else}
		<OptimalPlay {sets} R={population.R} temptingShare={population.temptingShare} tail={method} />
	{/if}
</div>

<style>
	.fvi {
		display: grid;
		gap: var(--sp-4);
	}
	.preset {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-2) var(--sp-4);
		align-items: flex-end;
	}
	.wide {
		flex: 1 1 100%;
	}
	.csv {
		width: 100%;
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		min-height: 6rem;
		box-sizing: border-box;
	}
	.status {
		font-size: var(--text-sm);
		color: var(--text-muted);
		display: flex;
		gap: var(--sp-2);
		flex-wrap: wrap;
	}
	.stale {
		color: var(--warning);
	}
	.progress {
		display: inline-flex;
		align-items: center;
		gap: var(--sp-1);
	}
</style>
