<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { seededMeans } from '#lib/bandit/instance.js';
	import { DEFAULT_SETTINGS, POLICIES, type Settings } from '#lib/bandit/policies.js';
	import { Race, type RaceSummary } from '#lib/bandit/simulate.js';
	import {
		DEFAULT_STATE,
		LIMITS,
		STATE_KEY,
		STORAGE_PREFIX,
		decodeShareParams,
		encodeShareParams,
		gameProblems,
		hasShareParams,
		parseMeans,
		raceProblems,
		type BanditState
	} from '#lib/bandit/state.js';
	import { browserStorage, clearSaved, createPersistGate } from '#lib/persist-gate.js';
	import {
		Alert,
		Field,
		Fold,
		NumberInput,
		PageHeader,
		References,
		RunControls,
		ShareActions,
		Stepper
	} from '#lib/ui/index.js';
	import Game from './lib/Game.svelte';
	import Posterior from './lib/Posterior.svelte';
	import RaceResults from './lib/RaceResults.svelte';
	import { REFERENCES } from './lib/references';

	let st = $state<BanditState>({ ...DEFAULT_STATE });
	let meansText = $state('');
	// Capped so a huge arm count (a typo, a crafted link) shows its warning instead of freezing the page
	const means = $derived(st.means ?? seededMeans(st.seed, Math.min(st.arms, LIMITS.arms[1])));
	const settings = $derived<Settings>({
		alpha: st.alpha,
		beta: st.beta,
		epsilon: st.epsilon,
		ucbC: st.ucbC
	});
	const gameErrors = $derived(gameProblems(st));
	const raceErrors = $derived(raceProblems(st));

	function setMeans(text: string) {
		meansText = text;
		st.means = parseMeans(text);
	}

	// ---- Game ----
	interface GameInput {
		seed: number;
		means: number[];
		budget: number;
	}
	/** The last valid game: a half-typed setting keeps the game on screen, and a new one restarts it. */
	let game = $state.raw<GameInput>({
		seed: DEFAULT_STATE.seed,
		means: seededMeans(DEFAULT_STATE.seed, DEFAULT_STATE.arms),
		budget: DEFAULT_STATE.budget
	});
	let moves = $state<number[]>([]);
	$effect(() => {
		if (gameErrors.length) return;
		const next = { seed: st.seed, means: [...means], budget: st.budget };
		untrack(() => {
			if (JSON.stringify(next) === JSON.stringify(game)) return;
			game = next;
			moves = [];
		});
	});
	let gameOpen = $state(false);
	$effect(() => {
		if (gameErrors.length) untrack(() => (gameOpen = true));
	});

	function newGame() {
		st.seed = Math.floor(Math.random() * 1_000_000);
		st.means = null;
		meansText = '';
	}

	// ---- Race ----
	let race: Race | null = null;
	/** Runs done and in all, for the progress bar (the race itself isn't reactive). */
	let progress = $state({ done: 0, runs: 0 });
	let canContinue = $state(false);
	let summary = $state.raw<RaceSummary | null>(null);
	let ran = $state.raw<{ key: string; means: number[]; horizon: number } | null>(null);
	let running = $state(false);
	let frame = 0;
	let raceOpen = $state(false);
	$effect(() => {
		if (raceErrors.length) untrack(() => (raceOpen = true));
	});
	const raceKey = $derived(JSON.stringify([means, st.horizon, st.runs, settings, st.seed]));
	const stale = $derived(ran !== null && ran.key !== raceKey);
	/** The posterior panel's inputs, kept from the last valid settings. */
	let watched = $state.raw({
		seed: DEFAULT_STATE.seed,
		means: seededMeans(DEFAULT_STATE.seed, DEFAULT_STATE.arms),
		horizon: DEFAULT_STATE.horizon,
		settings: { ...DEFAULT_SETTINGS }
	});
	$effect(() => {
		if (raceErrors.length) return;
		const next = { seed: st.seed, means: [...means], horizon: st.horizon, settings };
		untrack(() => {
			if (JSON.stringify(next) !== JSON.stringify(watched)) watched = next;
		});
	});

	function runRace() {
		cancelAnimationFrame(frame);
		race = new Race({
			seed: st.seed,
			means: [...means],
			horizon: st.horizon,
			runs: st.runs,
			settings: { ...settings },
			policies: POLICIES
		});
		ran = { key: raceKey, means: [...means], horizon: st.horizon };
		running = true;
		tick();
	}
	function tick() {
		if (!race) return;
		const start = performance.now();
		while (!race.finished && performance.now() - start < 14) race.next();
		summary = race.summary();
		progress = { done: race.done, runs: race.config.runs };
		canContinue = !race.finished;
		if (race.finished) running = false;
		else frame = requestAnimationFrame(tick);
	}
	function stopRace() {
		cancelAnimationFrame(frame);
		running = false;
	}
	function continueRace() {
		if (!race || race.finished) return;
		running = true;
		tick();
	}
	// An effect's cleanup runs only in the browser; onDestroy also runs while prerendering.
	$effect(() => () => cancelAnimationFrame(frame));

	// ---- Share and persistence ----
	const storage = browserStorage();
	const persist = createPersistGate(storage);
	const DEFAULT_PARAMS = encodeShareParams(DEFAULT_STATE).toString();
	let shareUrl = $state('');
	let touched = false;
	let routerReady = false;
	let hydrated = $state(false);

	$effect(() => {
		const params = encodeShareParams($state.snapshot(st) as BanditState).toString();
		if (!persist.isOpen) return;
		const url = untrack(() => new URL(page.url.href));
		url.search = params;
		shareUrl = url.toString();
		// A fresh or cleared page writes nothing until it leaves its defaults
		if (params !== DEFAULT_PARAMS) touched = true;
		if (!touched) return;
		persist.write(STATE_KEY, params);
		if (routerReady) goto(url, { shallow: true, replace: true });
	});

	function apply(s: Partial<BanditState>) {
		st = { ...st, ...s };
		meansText = st.means ? st.means.join(', ') : '';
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

	const STEPS = [{ label: 'Play' }, { label: 'Race' }];
	const gameSummary = $derived(
		`${st.arms} arms, ${st.budget} pulls, seed ${st.seed}${st.means ? ', chances set' : ''}`
	);
	const raceSummary = $derived(
		`${st.runs} runs of ${st.horizon.toLocaleString('en')} pulls, prior ${st.alpha}/${st.beta}, ε ${st.epsilon}, UCB c ${st.ucbC}`
	);
</script>

{#snippet method()}
	<details class="how" id="how" data-testid="how">
		<summary>How it works</summary>
		<p>
			Each arm pays 1 with a fixed hidden chance μ, else 0. The seed draws the chances (0.10 to
			0.90) and a table of every pull's reward, so the k-th pull of an arm pays the same for you and
			for every algorithm. Regret here is pseudo-regret: each pull adds the best chance μ* minus the
			pulled arm's μ, so it measures choices, not luck.
		</p>
		<p>
			Thompson sampling draws a chance for each arm from its Beta posterior and pulls the highest
			draw. UCB1 pulls the highest mean plus √(c ln t / n), a bonus that shrinks as an arm is
			pulled. ε-greedy pulls the best mean so far, except a random arm with chance ε. Uniform picks
			at random, like a plain A/B test.
		</p>
		<p>
			Lai and Robbins showed that any algorithm that does well on every instance has regret at least
			ln t · Σ Δᵢ / kl(μᵢ, μ*) in the long run, with Δᵢ = μ* − μᵢ and kl the Bernoulli divergence.
			Thompson sampling reaches this rate; UCB1 grows like ln t with a larger constant; ε-greedy and
			Uniform grow linearly. Details in the
			<a href="https://github.com/migueltorrescosta/tools/blob/main/docs/bandit.md">docs</a>.
		</p>
	</details>
	<References references={REFERENCES} />
{/snippet}

{#snippet gameSettings()}
	<Fold label="Game settings" summary={gameSummary} bind:open={gameOpen}>
		<div class="fields">
			<NumberInput label="Arms" value={st.arms} onchange={(v) => (st.arms = v)} />
			<NumberInput label="Pulls" value={st.budget} onchange={(v) => (st.budget = v)} />
			<NumberInput label="Seed" value={st.seed} onchange={(v) => (st.seed = v)} />
			<div class="wide">
				<Field label="Chances by hand" hint="Optional, one per arm, like 0.3, 0.5">
					{#snippet children(props)}
						<input
							class="control"
							type="text"
							autocomplete="off"
							spellcheck="false"
							value={meansText}
							oninput={(e) => setMeans(e.currentTarget.value)}
							data-testid="means"
							{...props}
						/>
					{/snippet}
				</Field>
			</div>
		</div>
		{#each gameErrors as p, i (i)}<Alert tone="warning" live={false}>{p}</Alert>{/each}
	</Fold>
{/snippet}

<div class="container bandit" data-hydrated={hydrated || undefined}>
	<PageHeader path="/bandit">
		{#snippet actions()}<ShareActions
				url={shareUrl}
				onClear={clearAll}
				description="the seed and every setting"
			/>{/snippet}
	</PageHeader>

	<Stepper
		label="Modes"
		steps={STEPS}
		current={st.view === 'race' ? 1 : 0}
		onselect={(i) => (st.view = i === 1 ? 'race' : 'play')}
	/>

	{#if st.view === 'play'}
		<Game
			seed={game.seed}
			means={game.means}
			budget={game.budget}
			{settings}
			bind:moves
			onnewgame={newGame}
			settingsFold={gameSettings}
			tail={method}
		/>
	{:else}
		<RunControls
			title="Race"
			onrun={runRace}
			{running}
			onstop={stopRace}
			oncontinue={continueRace}
			canContinue={canContinue && !stale}
			disabled={raceErrors.length > 0}
			summary={raceSummary}
			bind:advancedOpen={raceOpen}
		>
			{#snippet preset()}
				<p class="hint">
					Thompson sampling, UCB1, ε-greedy and Uniform play the arms of your game, {st.runs} times each,
					on the same rewards. This shows the arms’ chances.
				</p>
			{/snippet}
			{#snippet fields()}
				<NumberInput label="Horizon" value={st.horizon} onchange={(v) => (st.horizon = v)} />
				<NumberInput label="Runs" value={st.runs} onchange={(v) => (st.runs = v)} />
				<NumberInput label="Prior α₀" value={st.alpha} onchange={(v) => (st.alpha = v)} />
				<NumberInput label="Prior β₀" value={st.beta} onchange={(v) => (st.beta = v)} />
				<NumberInput label="ε" value={st.epsilon} onchange={(v) => (st.epsilon = v)} />
				<NumberInput label="UCB scale c" value={st.ucbC} onchange={(v) => (st.ucbC = v)} />
			{/snippet}
			<div class="status" role="status" data-testid="race-status">
				{#if running}
					<label for="race-progress">Run {progress.done} of {progress.runs}</label>
					<progress id="race-progress" max={progress.runs} value={progress.done}></progress>
				{:else if summary}
					{summary.runs.toLocaleString('en')} runs done.
				{/if}
				{#if stale}<span class="stale">Out of date, run again.</span>{/if}
			</div>
			{#each raceErrors as p, i (i)}<Alert tone="warning" live={false}>{p}</Alert>{/each}
		</RunControls>

		{#if summary && ran}
			<RaceResults
				{summary}
				means={ran.means}
				horizon={ran.horizon}
				{running}
				bind:axis={st.axis}
			/>
		{/if}

		<Posterior
			seed={watched.seed}
			means={watched.means}
			horizon={watched.horizon}
			settings={watched.settings}
			bind:watch={st.watch}
			tail={method}
		/>
	{/if}
</div>

<style>
	.bandit {
		display: grid;
		gap: var(--sp-4);
	}
	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
		gap: var(--sp-2) var(--sp-3);
		max-width: 40rem;
		padding-top: var(--sp-2);
	}
	.wide {
		grid-column: 1 / -1;
	}
	.wide :global(input) {
		width: 100%;
		box-sizing: border-box;
	}
	.hint {
		margin: 0;
		color: var(--text-muted);
		font-size: var(--text-sm);
	}
	.status {
		font-size: var(--text-sm);
		color: var(--text-muted);
		display: flex;
		gap: var(--sp-2);
		flex-wrap: wrap;
		align-items: center;
	}
	.stale {
		color: var(--warning);
	}
</style>
