<script lang="ts">
	import { onMount } from 'svelte';
	import { browserStorage, clearSaved, readJson } from '#lib/persist-gate.js';
	import {
		Alert,
		Button,
		DataTable,
		Fold,
		PageHeader,
		Panel,
		References,
		Select,
		ShareActions,
		type Column
	} from '#lib/ui/index.js';
	import { associations, scoreAll } from '#lib/implicit-association/history.js';
	import { PRESETS, title } from '#lib/implicit-association/presets.js';
	import { band, score } from '#lib/implicit-association/score.js';
	import {
		CUSTOM_KEY,
		decodeShare,
		encodeShare,
		isWordOnly,
		merge,
		parseBackup,
		RUNS_KEY,
		type Backup
	} from '#lib/implicit-association/storage.js';
	import { idbDelete, idbGet, idbSet } from '#lib/implicit-association/idb.js';
	import type { Comparison, Run } from '#lib/implicit-association/types.js';
	import Builder from './lib/Builder.svelte';
	import Dumbbell from './lib/Dumbbell.svelte';
	import { HELP } from './lib/help.js';
	import Runner from './lib/Runner.svelte';
	import { REFERENCES } from './lib/references.js';

	const PREFIX = 'implicit-association:';
	let hydrated = $state(false);
	let runs: Run[] = $state([]);
	let custom: Comparison[] = $state([]);
	let selectedId = $state(PRESETS[0].id);
	let mode: 'pick' | 'build' | 'run' = $state('pick');
	let last: Run | undefined = $state();
	let storageError = $state('');
	let importMessage = $state('');
	let importInput: HTMLInputElement | undefined = $state();
	/** Bumped for every new run, so the runner remounts with a fresh plan. */
	let runKey = $state(0);

	const comparisons = $derived([...PRESETS, ...custom]);
	const selected = $derived(comparisons.find((c) => c.id === selectedId) ?? PRESETS[0]);
	const options = $derived(
		comparisons.map((c) => ({ value: c.id, label: (c.custom ? 'Yours: ' : '') + title(c) }))
	);
	const scored = $derived(scoreAll(runs));
	const assoc = $derived(associations(scored));
	const lastScore = $derived(last && score(last.responses, last.firstFocal));

	const shareHash = $derived(
		!selected.custom ? `p=${selected.id}` : isWordOnly(selected) ? `c=${encodeShare(selected)}` : ''
	);
	let origin = $state('');
	const shareUrl = $derived(`${origin}/implicit-association${shareHash ? `#${shareHash}` : ''}`);

	function saveRuns() {
		const storage = browserStorage();
		if (!storage) return;
		try {
			storage.setItem(RUNS_KEY, JSON.stringify(runs));
		} catch {
			storageError = 'Your browser storage is full. Export your history to keep it.';
		}
	}

	function saveCustom() {
		idbSet(CUSTOM_KEY, $state.snapshot(custom)).catch(() => {
			storageError = 'Your browser storage is full. Export your history, then remove some images.';
		});
	}

	function addCustom(c: Comparison) {
		if (!custom.some((x) => x.id === c.id)) custom = [...custom, c];
		selectedId = c.id;
	}

	function readHash() {
		const params = new URLSearchParams(location.hash.slice(1));
		const preset = params.get('p');
		const code = params.get('c');
		if (preset && PRESETS.some((p) => p.id === preset)) selectedId = preset;
		else if (code) {
			const shared = decodeShare(code);
			if (shared) {
				addCustom(shared);
				saveCustom();
			}
		}
	}

	onMount(async () => {
		origin = location.origin;
		runs = readJson<Run[]>(browserStorage(), RUNS_KEY) ?? [];
		custom = (await idbGet<Comparison[]>(CUSTOM_KEY)) ?? [];
		readHash();
		hydrated = true;
	});

	function start() {
		last = undefined;
		runKey += 1;
		mode = 'run';
	}

	function finish(run: Run) {
		runs = [...runs, run];
		last = run;
		mode = 'pick';
		saveRuns();
	}

	function created(c: Comparison) {
		addCustom(c);
		mode = 'pick';
		saveCustom();
	}

	function clearAll() {
		const storage = browserStorage();
		if (storage) clearSaved(storage, PREFIX);
		idbDelete(CUSTOM_KEY).catch(() => undefined);
		runs = [];
		custom = [];
		last = undefined;
		selectedId = PRESETS[0].id;
	}

	function exportJson() {
		const backup: Backup = { version: 1, runs, custom };
		const url = URL.createObjectURL(
			new Blob([JSON.stringify(backup)], { type: 'application/json' })
		);
		const a = document.createElement('a');
		a.href = url;
		a.download = `implicit-association-${new Date().toISOString().slice(0, 10)}.json`;
		a.click();
		URL.revokeObjectURL(url);
	}

	async function importJson(files: FileList | null) {
		const file = files?.[0];
		if (!file) return;
		const backup = parseBackup(await file.text());
		if (!backup) {
			importMessage = 'That file is not an export from this tool.';
			return;
		}
		const before = runs.length;
		const merged = merge({ version: 1, runs, custom }, backup);
		runs = merged.runs;
		custom = merged.custom;
		saveRuns();
		saveCustom();
		importMessage = `Added ${runs.length - before} run${runs.length - before === 1 ? '' : 's'}.`;
	}

	const fmt = (d: number) => (d > 0 ? `+${d.toFixed(2)}` : d.toFixed(2));
	const BAND_WORD = { none: '', slight: 'Slight', moderate: 'Moderate', strong: 'Strong' } as const;

	type TableRow = {
		id: string;
		date: string;
		comparison: string;
		input: string;
		d: string;
		counted: string;
	};
	const tableRows = $derived(
		[...scored].reverse().map((s): TableRow => ({
			id: s.run.id,
			date: new Date(s.run.date).toLocaleString(undefined, {
				dateStyle: 'medium',
				timeStyle: 'short'
			}),
			comparison: `${s.run.labels.targets.join(' / ')} × ${s.run.labels.attributes.join(' / ')}`,
			input: s.run.input === 'touch' ? 'Touch' : 'Keyboard',
			d: fmt(s.score.d),
			counted: s.score.flagged ? 'No: too fast' : 'Yes'
		}))
	);
	const columns: Column<TableRow>[] = [
		{ key: 'date', label: 'Date' },
		{ key: 'comparison', label: 'Comparison' },
		{ key: 'input', label: 'Input' },
		{ key: 'd', label: 'D', align: 'right' },
		{ key: 'counted', label: 'Counted' }
	];
</script>

<PageHeader path="/implicit-association">
	{#snippet actions()}
		<ShareActions url={shareUrl} onClear={clearAll} description="this comparison" />
	{/snippet}
</PageHeader>

<div class="container" data-hydrated={hydrated || undefined}>
	{#if mode === 'run'}
		<Panel title={title(selected)}>
			{#key runKey}
				<Runner comparison={selected} onfinish={finish} oncancel={() => (mode = 'pick')} />
			{/key}
		</Panel>
	{:else if mode === 'build'}
		<Panel title="New comparison" info={HELP.builder}>
			<Builder oncreate={created} oncancel={() => (mode = 'pick')} />
		</Panel>
	{:else}
		<Panel title="Take a test" info={HELP.test}>
			<div class="pick">
				<Select label="Comparison" {options} bind:value={selectedId} />
				<div class="actions">
					<Button variant="primary" onclick={start}>Start</Button>
					<Button variant="link" onclick={() => (mode = 'build')}>New comparison</Button>
				</div>
				<p class="muted">Sort with the E and I keys, or tap on a phone: about 2 minutes</p>
			</div>
		</Panel>

		{#if last && lastScore}
			<Panel title="Your result" info={HELP.result}>
				<div class="result" data-testid="result">
					{#if lastScore.flagged}
						<Alert tone="warning">
							More than 1 in 10 answers came in under 0.3 seconds, so this run doesn't count in your
							averages. Slow down a little.
						</Alert>
					{/if}
					{#if band(lastScore.d) === 'none'}
						<p class="headline">
							No clear association <span class="d">D = {fmt(lastScore.d)}</span>
						</p>
					{:else}
						{@const first = lastScore.d > 0 ? 0 : 1}
						<p class="headline">
							{BAND_WORD[band(lastScore.d)]} association of {last.labels.targets[first]} with {last
								.labels.attributes[0]}, compared with {last.labels.targets[1 - first]}
							<span class="d">D = {fmt(lastScore.d)}</span>
						</p>
					{/if}
					<p class="muted">One run is noisy. Your average over several runs is a better read.</p>
				</div>
			</Panel>
		{/if}
	{/if}

	{#if storageError}<Alert tone="danger">{storageError}</Alert>{/if}

	<Panel title="Your results" info={scored.length ? HELP.chart : undefined}>
		{#if scored.length === 0}
			<p class="muted">
				Your results appear here after your first test. They stay in this browser.
			</p>
		{:else}
			<div class="charts">
				{#if assoc.length}
					<Dumbbell items={assoc} />
				{:else}
					<p class="muted">None of your runs count yet: they came in too fast.</p>
				{/if}
				<Fold label="All runs" summary={String(scored.length)}>
					<DataTable
						caption="All runs"
						hideCaption
						{columns}
						rows={tableRows}
						rowKey={(r) => r.id}
					/>
				</Fold>
			</div>
		{/if}
		<div class="backup">
			{#if scored.length}<Button size="sm" onclick={exportJson}>Export</Button>{/if}
			<Button size="sm" onclick={() => importInput?.click()}>Import</Button>
			<input
				bind:this={importInput}
				hidden
				type="file"
				accept="application/json,.json"
				aria-label="Import file"
				onchange={(e) => importJson(e.currentTarget.files)}
			/>
			{#if importMessage}<span class="muted" role="status">{importMessage}</span>{/if}
		</div>

		<details class="how" id="how">
			<summary>How it works</summary>
			<p>
				This is a Brief Implicit Association Test (Sriram &amp; Greenwald, 2009). After a practice
				round, four rounds of 20 put each group in turn on the I key with the first attribute.
			</p>
			<p>
				D is how much slower you sort with the second group there than with the first, in standard
				deviations, scored as in Nosek et al. (2014). Bands: 0.15 slight, 0.35 moderate, 0.65
				strong. Runs with over 1 in 10 answers under 0.3 seconds are listed but not counted.
			</p>
			<p>
				Faces: Face Research Lab London Set by Lisa DeBruine and Benedict Jones, <a
					href="https://doi.org/10.6084/m9.figshare.5047666.v5"
					target="_blank"
					rel="noreferrer">CC BY 4.0</a
				>, cropped.
			</p>
		</details>
		<References references={REFERENCES} />
	</Panel>
</div>

<style>
	.container {
		display: grid;
		gap: var(--sp-4);
	}
	.pick {
		display: grid;
		gap: var(--sp-3);
		max-width: 36rem;
	}
	.actions,
	.backup {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--sp-3);
	}
	.backup {
		margin-top: var(--sp-3);
	}
	.muted {
		color: var(--text-muted);
	}
	.result {
		display: grid;
		gap: var(--sp-3);
	}
	.headline {
		font-size: var(--text-xl);
		font-weight: 600;
	}
	.d {
		display: block;
		font-size: var(--text-md);
		font-weight: 400;
		color: var(--text-muted);
		font-variant-numeric: tabular-nums;
	}
	/* minmax(0, 1fr): the chart sizes to the panel, never the panel to the chart. */
	.charts {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--sp-4);
	}
</style>
