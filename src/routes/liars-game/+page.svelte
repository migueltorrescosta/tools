<script lang="ts">
	import { onDestroy, onMount, tick, untrack } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { browserStorage, clearSaved, createPersistGate } from '#lib/persist-gate.js';
	import { Prng } from '#lib/prng.js';
	import { dataColour } from '#lib/plot.js';
	import { botName, makeBot } from '#lib/liars-game/bots.js';
	import {
		START,
		botGifts,
		isOver,
		newGame,
		playRound,
		winner,
		type GameState,
		type Strategy
	} from '#lib/liars-game/engine.js';
	import {
		CONFORMISTS,
		DEFAULT_STATE,
		LIMITS,
		MIXED_FIELD,
		NOTEBOOK_FIELD,
		STATE_KEY,
		STORAGE_PREFIX,
		decodeShareParams,
		encodeRoster,
		encodeShareParams,
		hasShareParams,
		rosterProblems,
		type Mode,
		type ShareState
	} from '#lib/liars-game/state.js';
	import { specProblems } from '#lib/liars-game/bots.js';
	import { startTournament, type TournamentHandle } from '#lib/liars-game/tournament-host.js';
	import type { Entry, TournamentResult } from '#lib/liars-game/tournament.js';
	import {
		Alert,
		Answer,
		Button,
		Field,
		Fold,
		Info,
		NumberInput,
		PageHeader,
		Panel,
		References,
		RunControls,
		SegmentedControl,
		ShareActions
	} from '#lib/ui/index.js';
	import Analysis, { type Demo } from './lib/Analysis.svelte';
	import { ordinal, yen } from './lib/format';
	import { HELP } from './lib/help';
	import HowItWorks from './lib/HowItWorks.svelte';
	import LineChart from './lib/LineChart.svelte';
	import { REFERENCES } from './lib/references';
	import Results from './lib/Results.svelte';
	import Reveal from './lib/Reveal.svelte';
	import RosterEditor from './lib/RosterEditor.svelte';

	// ---- Settings (shared by link) ----
	let mode = $state<Mode>(DEFAULT_STATE.mode);
	let seed = $state(DEFAULT_STATE.seed);
	let games = $state(DEFAULT_STATE.games);
	let roster = $state<Entry[]>(structuredClone(DEFAULT_STATE.roster));

	const FIELDS = [
		{ value: 'mixed', label: 'Five different bots', roster: MIXED_FIELD },
		{ value: 'notebook', label: "The notebook's eleven", roster: NOTEBOOK_FIELD },
		{ value: 'conformists', label: 'Five that give half', roster: CONFORMISTS }
	] as const;
	const rosterKey = $derived(encodeRoster(roster));
	const field = $derived(
		FIELDS.find((f) => encodeRoster(f.roster) === rosterKey)?.value ?? 'custom'
	);
	function useField(value: string) {
		const f = FIELDS.find((x) => x.value === value);
		if (f) roster = structuredClone(f.roster) as Entry[];
	}

	const problems = $derived([
		...rosterProblems(roster, mode),
		...(roster.some((e) => specProblems(e.spec).length)
			? ['Fix the bot settings marked below.']
			: [])
	]);
	const seedProblem = $derived(
		Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32 ? '' : 'Use a whole number from 0.'
	);
	const gamesProblem = $derived(
		Number.isInteger(games) && games >= LIMITS.minGames && games <= LIMITS.maxGames
			? ''
			: `Use ${LIMITS.minGames.toLocaleString('en')} to ${LIMITS.maxGames.toLocaleString('en')} games.`
	);
	let rosterOpen = $state(false);
	let advancedOpen = $state(false);
	$effect(() => {
		if (roster.some((e) => specProblems(e.spec).length)) untrack(() => (rosterOpen = true));
	});
	$effect(() => {
		if (gamesProblem || seedProblem) untrack(() => (advancedOpen = true));
	});

	/** Seat names: You, then each bot, numbered when a name repeats. */
	function seatNames(entries: readonly Entry[], withYou: boolean): string[] {
		const out = withYou ? ['You'] : [];
		const seen = new Map<string, number>();
		const total = new Map<string, number>();
		for (const e of entries) {
			const n = botName(e.spec);
			total.set(n, (total.get(n) ?? 0) + e.copies);
		}
		for (const e of entries)
			for (let c = 0; c < e.copies; c++) {
				const n = botName(e.spec);
				const k = (seen.get(n) ?? 0) + 1;
				seen.set(n, k);
				out.push((total.get(n) ?? 0) > 1 ? `${n} ${k}` : n);
			}
		return out;
	}

	// ---- Play ----
	let game = $state.raw<GameState | null>(null);
	let names = $state.raw<string[]>([]);
	let bots: (Strategy | null)[] = [];
	let rng = new Prng(1);
	let giftYen = $state(50);

	function startGame() {
		const entries = $state.snapshot(roster) as Entry[];
		bots = [
			null,
			...entries.flatMap((e) => Array.from({ length: e.copies }, () => makeBot(e.spec)))
		];
		names = seatNames(entries, true);
		rng = new Prng(seed);
		game = newGame(bots.length);
		giftYen = START / 200;
	}

	const playable = $derived(mode === 'play' && !problems.length && !seedProblem);
	$effect(() => {
		void [rosterKey, seed, playable];
		untrack(() => {
			if (playable) startGame();
			else game = null;
		});
	});

	const colours = $derived(names.map((_, i) => dataColour(i)));
	const you = 0;
	const youIn = $derived(game?.alive[you] ?? false);
	const myWealth = $derived(game?.wealth[you] ?? 0);
	const over = $derived(game ? isOver(game) : false);
	const safe = $derived.by(() => {
		if (!game) return Infinity;
		let m = Infinity;
		game.wealth.forEach((w, i) => {
			if (i !== you && game!.alive[i]) m = Math.min(m, w);
		});
		return m + 1;
	});
	const giftCents = $derived(Math.round(giftYen * 100));
	const giftError = $derived(
		!Number.isFinite(giftYen)
			? 'Enter an amount in yen.'
			: giftCents < 0 || giftCents > myWealth
				? `Give from ¥0 to ${yen(myWealth)}.`
				: ''
	);

	function give() {
		if (!game || giftError || !youIn || over) return;
		const gifts = botGifts(game, bots, rng);
		gifts[you] = giftCents;
		game = playRound(game, gifts, rng);
		if (game.alive[you]) giftYen = Math.min(giftYen, game.wealth[you] / 100);
	}

	function playOut() {
		let g = game;
		while (g && !isOver(g)) g = playRound(g, botGifts(g, bots, rng), rng);
		game = g;
	}

	function newSeed() {
		seed = (seed + 1) % 2 ** 32;
	}

	const lastRound = $derived(game?.rounds.at(-1) ?? null);
	const place = (seat: number) => {
		if (!game) return 0;
		const j = game.out.indexOf(seat);
		return j < 0 ? 1 : game.n0 - j;
	};
	const wealthSeries = $derived.by(() => {
		if (!game) return [];
		const g = game;
		return names.map((label, i) => {
			const j = g.out.indexOf(i);
			const upto = j < 0 ? g.rounds.length : j + 1;
			return {
				key: i,
				label,
				colour: colours[i],
				strong: i === you,
				dashed: i >= 12,
				values: [START, ...g.rounds.slice(0, upto).map((r) => r.wealthAfter[i])].map((c) => c / 100)
			};
		});
	});
	const wealthMax = $derived(
		Math.max(START, ...(game?.rounds.flatMap((r) => r.wealthAfter) ?? [START]))
	);

	// ---- Tournament ----
	let running = $state(false);
	let done = $state(0);
	let runError = $state('');
	let handle: TournamentHandle | null = null;
	interface Run {
		result: TournamentResult;
		entries: Entry[];
		key: string;
	}
	let run = $state.raw<Run | null>(null);
	const runKey = $derived(`${rosterKey}|${games}|${seed}`);
	const stale = $derived(run !== null && run.key !== runKey);

	async function runTournament() {
		if (running || problems.length || gamesProblem || seedProblem) return;
		const entries = $state.snapshot(roster) as Entry[];
		const key = runKey;
		running = true;
		done = 0;
		runError = '';
		handle = startTournament({ entries, games, seed }, (d) => (done = d));
		try {
			run = { result: await handle.result, entries, key };
		} catch (e) {
			if (e instanceof Error && e.message !== 'stopped') runError = e.message;
		} finally {
			running = false;
			handle = null;
		}
	}

	async function tryDemo(demo: Demo) {
		handle?.stop();
		if (demo === 'conformists') {
			mode = 'play';
			roster = structuredClone(CONFORMISTS) as Entry[];
		} else {
			mode = 'tournament';
			roster = structuredClone(NOTEBOOK_FIELD) as Entry[];
		}
		await tick();
		document.getElementById('setup')?.scrollIntoView({ block: 'start' });
		if (mode === 'tournament') void runTournament();
	}

	// ---- Share and persistence ----
	const storage = browserStorage();
	const persist = createPersistGate(storage);
	let shareUrl = $state('');
	let routerReady = false;
	let touched = false;
	const DEFAULT_PARAMS = encodeShareParams(DEFAULT_STATE).toString();
	const shareState = $derived<ShareState>({
		mode,
		seed,
		games,
		roster: $state.snapshot(roster) as Entry[]
	});

	$effect(() => {
		const params = encodeShareParams(shareState).toString();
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

	function apply(s: Partial<ShareState>) {
		if (s.mode) mode = s.mode;
		if (s.seed !== undefined) seed = s.seed;
		if (s.games !== undefined) games = s.games;
		if (s.roster) roster = s.roster;
	}

	function clearAll() {
		if (storage) clearSaved(storage, STORAGE_PREFIX);
		window.location.replace(page.url.pathname);
	}

	let hydrated = $state(false);
	onMount(() => {
		const params = new URLSearchParams(page.url.search);
		const saved = storage?.getItem(STATE_KEY);
		if (hasShareParams(params)) apply(decodeShareParams(params));
		else if (saved) apply(decodeShareParams(new URLSearchParams(saved)));
		persist.open();
		hydrated = true;
		const t = setTimeout(() => (routerReady = true));
		return () => clearTimeout(t);
	});
	onDestroy(() => handle?.stop());

	const rosterSummary = $derived(
		`${roster.reduce((n, e) => n + (Number.isInteger(e.copies) ? e.copies : 0), 0)} bots`
	);
	const MODES = [
		{ value: 'play', label: 'Play' },
		{ value: 'tournament', label: 'Tournament' }
	] as const;
</script>

{#snippet method()}
	<HowItWorks />
	<References references={REFERENCES} />
{/snippet}

{#snippet setup()}
	<div class="setup">
		<SegmentedControl legend="Mode" options={MODES} bind:value={mode} info={HELP.rules} />
		<Field label="Opponents">
			{#snippet children(props)}
				<select
					class="control"
					value={field}
					onchange={(e) => useField(e.currentTarget.value)}
					data-testid="field"
					{...props}
				>
					{#each FIELDS as f (f.value)}<option value={f.value}>{f.label}</option>{/each}
					<option value="custom" disabled>Custom</option>
				</select>
			{/snippet}
		</Field>
		{#if mode === 'play'}
			<div class="seed">
				<NumberInput label="Seed" value={seed} onchange={(v) => (seed = v)} error={seedProblem} />
			</div>
		{/if}
	</div>
	<Fold label="Bots" summary={rosterSummary} bind:open={rosterOpen} data-testid="bots-fold">
		<div class="bots-head">
			<span class="hint">Pick a bot, its settings and how many copies play.</span><Info
				topic={HELP.bots}
			/>
		</div>
		<RosterEditor bind:roster />
	</Fold>
	{#each problems as p, i (i)}<Alert tone="warning" live={false}>{p}</Alert>{/each}
{/snippet}

<div class="container liars" data-hydrated={hydrated || undefined}>
	<PageHeader path="/liars-game">
		{#snippet actions()}<ShareActions
				url={shareUrl}
				onClear={clearAll}
				description="the mode, seed and bots"
			/>{/snippet}
	</PageHeader>

	<div id="setup" class="anchor">
		{#if mode === 'play'}
			<Panel title="Setup">
				<div class="stack">{@render setup()}</div>
			</Panel>
		{:else}
			<RunControls
				title="Setup"
				onrun={runTournament}
				{running}
				onstop={() => handle?.stop()}
				disabled={problems.length > 0 || !!gamesProblem || !!seedProblem}
				summary="{games.toLocaleString('en')} games, seed {seed}"
				bind:advancedOpen
			>
				{#snippet preset()}<div class="stack">{@render setup()}</div>{/snippet}
				{#snippet fields()}
					<NumberInput
						label="Games"
						value={games}
						onchange={(v) => (games = v)}
						error={gamesProblem}
					/>
					<NumberInput label="Seed" value={seed} onchange={(v) => (seed = v)} error={seedProblem} />
				{/snippet}
				<div class="status" role="status" data-testid="status">
					{#if running}
						<label for="t-progress"
							>{done.toLocaleString('en')} of {games.toLocaleString('en')} games</label
						>
						<progress id="t-progress" max={games} value={done}></progress>
					{:else if stale}<span class="stale">Settings changed: run again to update.</span>{/if}
				</div>
				{#if runError}<Alert tone="danger">{runError}</Alert>{/if}
			</RunControls>
		{/if}
	</div>

	{#if mode === 'play' && game}
		{@const round = game.rounds.length + 1}
		<Panel title={over ? 'Game over' : youIn ? `Round ${round}` : 'You are out'} info={HELP.rules}>
			<div class="stack" data-testid="play">
				{#if over}
					{@const w = winner(game)!}
					<Answer
						headline={w === you ? 'You won' : `You came ${ordinal(place(you))} of ${game.n0}`}
						data-testid="outcome"
					>
						{w === you ? 'You outlasted every bot' : `${names[w]} won`} and holds all {yen(
							game.n0 * START
						)}.
					</Answer>
					<div>
						<Button variant="primary" onclick={newSeed} data-testid="new-game">New game</Button>
					</div>
				{:else if youIn}
					<p class="you">
						You have <strong data-testid="my-wealth">{yen(myWealth)}</strong>. {game.alive.filter(
							Boolean
						).length} players are in.
					</p>
					<div class="gift">
						<NumberInput
							label="Your gift (¥)"
							value={giftYen}
							onchange={(v) => (giftYen = v)}
							error={giftError}
						/>
						<input
							type="range"
							class="slider"
							min="0"
							max={myWealth / 100}
							step="0.01"
							aria-label="Your gift, slider"
							value={giftYen}
							oninput={(e) => (giftYen = Number(e.currentTarget.value))}
						/>
						<Button variant="primary" onclick={give} disabled={!!giftError} data-testid="give"
							>Give {Number.isFinite(giftYen) && !giftError ? yen(giftCents) : ''}</Button
						>
					</div>
					<p class="hint hints">
						{#if safe <= myWealth}
							Safe gift, 1¢ more than the poorest other player has: <Button
								variant="link"
								onclick={() => (giftYen = safe / 100)}
								data-testid="use-safe">{yen(safe)}</Button
							>
						{:else}
							Nobody has less than you, so no gift is safe this round.
						{/if}
						<Info topic={HELP.safe} />
						{#if !giftError}You'd keep {yen(myWealth - giftCents)}.{/if}
					</p>
				{:else}
					<Answer headline="You came {ordinal(place(you))} of {game.n0}" data-testid="outcome">
						You gave least in round {game.out.indexOf(you) + 1}.
					</Answer>
					<div class="row">
						<Button variant="primary" onclick={playOut} data-testid="play-out"
							>Play out the rest</Button
						>
						<Button variant="link" tone="muted" onclick={newSeed}>New game</Button>
					</div>
				{/if}
				{#if lastRound}
					{#key game.rounds.length}
						<Reveal record={lastRound} round={game.rounds.length} {names} {colours} />
					{/key}
				{/if}
			</div>
		</Panel>

		<Panel title="Wealth">
			<div class="stack">
				<LineChart
					series={wealthSeries}
					rounds={game.n0 - 1}
					yMax={wealthMax / 100}
					xTitle="Round"
					yTitle="Wealth (¥)"
					label="Each player's wealth after each round. A line ends at 0 when that player is out."
					legend="Players"
					format={(v) => String(v)}
				/>
				{#if game.out.length}
					<h3 class="sub">Order out</h3>
					<ol class="order" data-testid="order">
						{#each game.out as seat, j (seat)}
							<li class:me={seat === you}>Round {j + 1}: {names[seat]}</li>
						{/each}
						{#if over}<li class="won" class:me={winner(game) === you}>
								Winner: {names[winner(game)!]}
							</li>{/if}
					</ol>
				{/if}
			</div>
		</Panel>
	{/if}

	{#if mode === 'tournament' && run}
		<Results result={run.result} entries={run.entries} />
	{/if}

	<Analysis ontry={tryDemo} tail={method} />
</div>

<style>
	.liars {
		display: grid;
		gap: var(--sp-4);
	}
	.anchor {
		scroll-margin-top: calc(var(--topbar-h) + var(--sp-2));
	}
	.stack {
		display: grid;
		gap: var(--sp-3);
		min-width: 0;
	}
	.setup {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--sp-2) var(--sp-4);
	}
	.seed {
		width: 8rem;
	}
	.bots-head {
		display: flex;
		align-items: center;
		gap: var(--sp-1);
		margin-bottom: var(--sp-2);
	}
	.you {
		margin: 0;
	}
	.gift {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--sp-2) var(--sp-3);
	}
	.gift :global(.ui-field) {
		width: 9rem;
	}
	.slider {
		flex: 1 1 10rem;
		min-width: 0;
		max-width: 24rem;
		min-height: var(--control-h);
		accent-color: var(--accent);
	}
	.hints {
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 var(--sp-1);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--sp-2);
	}
	.status {
		font-size: var(--text-sm);
		color: var(--text-muted);
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		flex-wrap: wrap;
	}
	.stale {
		color: var(--warning-text);
	}
	.sub {
		margin: 0;
		font-size: var(--text-md);
		font-weight: 600;
	}
	.order {
		margin: 0;
		padding-left: 1.4em;
		columns: 14rem;
		font-size: var(--text-sm);
	}
	.me {
		font-weight: 700;
	}
	.won {
		color: var(--success-text);
	}
</style>
