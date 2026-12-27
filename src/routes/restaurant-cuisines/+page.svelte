<script lang="ts">
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import {
		Alert,
		Answer,
		Button,
		Info,
		PageHeader,
		Panel,
		SegmentedControl,
		Select,
		ShareActions
	} from '#lib/ui/index.js';
	import outlines from '#lib/restaurant-cuisines/outlines.json';
	import { QleverError, queryQlever, type QleverFailure } from '#lib/qlever.js';
	import { FOOD_QUERY } from '#lib/restaurant-cuisines/query.js';
	import {
		clearSaved,
		isFresh,
		readSaved,
		save,
		type Saved
	} from '#lib/restaurant-cuisines/store.js';
	import {
		averageShares,
		cuisineOptions,
		foldRows,
		formatShare,
		MIN_TAGGED,
		profileOf,
		sharesByCountry,
		shownCountries,
		type Scope
	} from '#lib/restaurant-cuisines/data.js';
	import { countryName, cuisineLabel, inSentence } from '#lib/restaurant-cuisines/vocabulary.js';
	import { HELP } from './lib/help.js';
	import ShareBars from './lib/ShareBars.svelte';
	import WorldMap from './lib/WorldMap.svelte';

	// Set once the page is interactive; e2e tests wait for it before clicking.
	let hydrated = $state(false);

	// ---- The answer ----------------------------------------------------------------------------

	let saved = $state.raw<Saved | null>(null);
	type Status =
		| { kind: 'idle' }
		| { kind: 'asking'; seconds: number }
		/** The server named a delay: the page asks again when it is over. */
		| { kind: 'waiting'; seconds: number }
		| { kind: 'failed'; why: QleverFailure };
	let status = $state<Status>({ kind: 'idle' });
	/** Times the page asks again by itself after a 429, before it leaves that to the reader. */
	const MAX_WAITS = 2;

	let stop: AbortController | undefined;
	let clock: ReturnType<typeof setInterval> | undefined;

	async function ask(waits = 0) {
		stop?.abort();
		clearInterval(clock);
		const mine = (stop = new AbortController());
		const started = Date.now();
		status = { kind: 'asking', seconds: 0 };
		clock = setInterval(
			() => (status = { kind: 'asking', seconds: Math.round((Date.now() - started) / 1000) }),
			1000
		);
		try {
			const data = foldRows(await queryQlever(FOOD_QUERY, { signal: mine.signal }));
			if (mine.signal.aborted) return;
			if (!shownCountries(data, 'all').length) throw new Error('Hardly any places');
			saved = { at: Date.now(), data };
			save(saved);
			clearInterval(clock);
			status = { kind: 'idle' };
		} catch (e) {
			if (mine.signal.aborted) return;
			clearInterval(clock);
			const failure = e instanceof QleverError ? e : new QleverError('bad-answer', String(e));
			if (failure.kind === 'busy' && waits < MAX_WAITS) wait(failure.retryAfter ?? 60, waits + 1);
			else status = { kind: 'failed', why: failure.kind };
		}
	}

	function wait(seconds: number, waits: number) {
		const until = Date.now() + seconds * 1000;
		status = { kind: 'waiting', seconds };
		clock = setInterval(() => {
			const left = Math.ceil((until - Date.now()) / 1000);
			if (left > 0) status = { kind: 'waiting', seconds: left };
			else void ask(waits);
		}, 1000);
	}

	/** Asking, or about to: the refresh button stays focusable and does nothing. */
	const busy = $derived(status.kind === 'asking' || status.kind === 'waiting');
	const FAILED: Record<QleverFailure, string> = {
		outage: 'The data server does not answer. It may be down, or you may be offline.',
		busy: 'The data server limits how much one visitor may ask. Wait a minute, then try again.',
		timeout: 'The data server took too long to answer.',
		'bad-answer': 'The data server sent an answer this page can’t use.'
	};
	const day = (ms: number) =>
		new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

	// ---- The view ------------------------------------------------------------------------------

	interface View {
		country: string;
		cuisine: string;
		scope: Scope;
	}
	let start: View = { country: 'DE', cuisine: 'pizza', scope: 'all' };
	let v = $state<View>({ ...start });

	const data = $derived(saved?.data);
	const shown = $derived(data ? shownCountries(data, v.scope) : []);
	const averages = $derived(data ? averageShares(data, v.scope) : new Map<string, number>());
	const profile = $derived(data ? profileOf(data, averages, v.country, v.scope) : null);
	const ranked = $derived(data ? sharesByCountry(data, v.cuisine, v.scope) : []);
	const shareBy = $derived(new Map(ranked.map((r) => [r.cc, r.share])));

	const countryOptions = $derived.by(() => {
		const enough = new Set(shown);
		return Object.keys(outlines.shapes)
			.map((cc) => ({ cc, name: countryName(cc), enough: enough.has(cc) }))
			.sort((a, b) => Number(b.enough) - Number(a.enough) || a.name.localeCompare(b.name, 'en'))
			.map((c) => ({ value: c.cc, label: c.enough ? c.name : `${c.name} (not enough data)` }));
	});
	const cuisines = $derived.by(() => {
		const options = data ? cuisineOptions(data) : [];
		// A cuisine too rare for the list can still be picked from a country's own.
		return options.some((o) => o.value === v.cuisine)
			? options
			: [{ value: v.cuisine, label: cuisineLabel(v.cuisine) }, ...options];
	});
	const SCOPES: { value: Scope; label: string }[] = [
		{ value: 'all', label: 'All' },
		{ value: 'independent', label: 'Independent only' }
	];

	const n = (x: number) => x.toLocaleString('en-GB');
	const name = $derived(inSentence(v.country));
	const kind = $derived(v.scope === 'all' ? 'places' : 'independent places');

	const headline = $derived.by(() => {
		if (!profile) return `Not enough data for ${name}`;
		const [a, b] = profile.distinctive.map((r) => r.label);
		if (!a) return `Nothing stands out in ${name}`;
		return `${b ? `${a} and ${b} stand` : `${a} stands`} out in ${name}`;
	});
	/** Tagged places of a country with too few of them; null when the answer has no such country. */
	const taggedHere = $derived.by(() => {
		const c = data?.[v.country];
		return c ? c.tagged[0] - (v.scope === 'all' ? 0 : c.tagged[1]) : null;
	});
	const barMax = $derived(
		Math.max(
			0.01,
			...[...(profile?.common ?? []), ...(profile?.distinctive ?? [])].map((r) => r.share)
		)
	);

	const cuisine = $derived(cuisineLabel(v.cuisine));
	const topCountries = $derived(
		ranked
			.filter((r) => r.places > 0)
			.slice(0, 10)
			.map((r) => ({ id: r.cc, label: countryName(r.cc), share: r.share }))
	);
	let pointed = $state<string | null>(null);
	const readout = $derived.by(() => {
		const cc = pointed ?? v.country;
		const share = shareBy.get(cc);
		return `${countryName(cc)}: ${share === undefined ? 'not enough data' : formatShare(share)}`;
	});

	// ---- The URL -------------------------------------------------------------------------------

	let shareUrl = $state('');
	// State, so the URL also gets the opening view once the router can take it.
	let routerReady = $state(false);
	$effect(() => {
		const url = new URL(window.location.href);
		url.search = new URLSearchParams({
			c: v.country,
			cuisine: v.cuisine,
			...(v.scope === 'independent' ? { places: v.scope } : {})
		}).toString();
		shareUrl = url.toString();
		if (routerReady && url.href !== window.location.href) replaceState(url, {});
	});

	/** The reader's likely country among the drawn ones, from the browser's first language. */
	function guessCountry(): string {
		try {
			const cc = new Intl.Locale(navigator.language).maximize().region;
			return cc && cc in outlines.shapes ? cc : start.country;
		} catch {
			return start.country;
		}
	}

	onMount(() => {
		start = { ...start, country: guessCountry() };
		const q = new URLSearchParams(window.location.search);
		const cc = q.get('c')?.toUpperCase();
		v = {
			country: cc && cc in outlines.shapes ? cc : start.country,
			cuisine: q.get('cuisine') || start.cuisine,
			scope: q.get('places') === 'independent' ? 'independent' : 'all'
		};
		saved = readSaved();
		if (!saved || !isFresh(saved)) void ask();
		hydrated = true;
		setTimeout(() => (routerReady = true));
		return () => {
			stop?.abort();
			clearInterval(clock);
		};
	});
</script>

{#snippet sources()}
	<p class="rc-source" data-testid="source">
		{#if saved}Data from {day(saved.at)}.{/if}
		<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
	</p>
{/snippet}

<div class="container" data-hydrated={hydrated || undefined}>
	<PageHeader path="/restaurant-cuisines">
		{#snippet actions()}<ShareActions
				url={shareUrl}
				onClear={() => {
					clearSaved();
					v = { ...start };
				}}
				description="this country and cuisine"
			/>{/snippet}
	</PageHeader>

	<div class="stack">
		<Panel title="What restaurants serve in each country" info={HELP.shares}>
			{#if status.kind !== 'idle' || !data}
				<div class="rc-status" data-testid="status">
					{#if status.kind === 'waiting'}
						<Alert tone="warning"
							>The data server limits how much one visitor may ask. The page asks again when the
							wait is over.</Alert
						>
						<p class="hint">Asking again in {status.seconds} s</p>
					{:else if status.kind === 'failed'}
						<Alert tone="danger">{FAILED[status.why]}</Alert>
						<Button onclick={() => ask()}>Try again</Button>
					{:else}
						<p role="status">
							{data ? 'Refreshing the data.' : 'Counting restaurants in OpenStreetMap.'} This can take
							half a minute.
						</p>
						<progress aria-label="Waiting for the data server"></progress>
						{#if status.kind === 'asking'}<p class="hint">{status.seconds} s so far</p>{/if}
					{/if}
					{#if saved}<p class="hint">Showing the data saved on {day(saved.at)}.</p>{/if}
				</div>
			{/if}

			{#if data}
				<div class="rc-controls">
					<Select label="Country" options={countryOptions} bind:value={v.country} />
					<SegmentedControl legend="Places" options={SCOPES} bind:value={v.scope} />
				</div>

				<Answer {headline} data-testid="answer">
					{#if profile}
						{n(profile.tagged)} of {n(profile.places)}
						{kind} ({formatShare(profile.tagged / profile.places)}) say what they serve. Shares are
						of those.
					{:else if taggedHere === null}
						The data server has no figures for it.
					{:else}
						{n(taggedHere)}
						{kind} there say what they serve. The page needs {MIN_TAGGED}.
					{/if}
				</Answer>

				{#if profile}
					{#if profile.home}
						<p class="rc-home" data-testid="home">
							<span>Home cuisine: {profile.home.label}</span>
							<strong>{formatShare(profile.home.share)}</strong>
						</p>
					{/if}
					<div class="split-view">
						<div data-testid="common">
							<h3>Most common{profile.home ? ', besides home cuisine' : ''}</h3>
							<ShareBars
								rows={profile.common.map(({ id, label, share }) => ({ id, label, share }))}
								chosen={v.cuisine}
								onpick={(id) => (v.cuisine = id)}
								max={barMax}
								label="Most common cuisines"
							/>
						</div>
						<div data-testid="distinctive">
							<div class="titled">
								<h3>Stands out against other countries</h3>
								<Info topic={HELP.distinctive} />
							</div>
							<ShareBars
								rows={profile.distinctive}
								chosen={v.cuisine}
								onpick={(id) => (v.cuisine = id)}
								max={barMax}
								label="Cuisines that stand out"
							/>
						</div>
					</div>
					<p class="hint">Pick a cuisine to see it on the map below.</p>
				{/if}
				{@render sources()}
			{/if}
		</Panel>

		{#if data}
			<Panel title="Where a cuisine is served">
				<div class="rc-pick">
					<Select label="Cuisine" options={cuisines} bind:value={v.cuisine} />
				</div>
				<Answer
					headline={topCountries.length
						? `${cuisine}: most common in ${inSentence(topCountries[0].id)}`
						: `${cuisine}: not found`}
					data-testid="map-answer"
				>
					{#if topCountries.length}
						{formatShare(topCountries[0].share)} of tagged {kind} there serve it. The average over {shown.length}
						countries is {formatShare(averages.get(v.cuisine) ?? 0)}.
					{:else}
						No country with enough data has it.
					{/if}
				</Answer>
				<WorldMap
					shares={shareBy}
					chosen={v.country}
					label="World map of the share of tagged {kind} serving {cuisine}. The list below gives the highest shares."
					onpick={(cc) => (v.country = cc)}
					onpoint={(cc) => (pointed = cc)}
				/>
				<p class="rc-readout" data-testid="readout">{readout}</p>
				{#if topCountries.length}
					<h3>Highest shares</h3>
					<div class="rc-top" data-testid="top-countries">
						<ShareBars
							rows={topCountries}
							chosen={v.country}
							onpick={(cc) => (v.country = cc)}
							max={topCountries[0].share}
							label="Countries with the highest shares"
						/>
					</div>
					<p class="hint">Pick a country, here or on the map, to see what it serves.</p>
				{/if}
				{@render sources()}
			</Panel>
		{/if}

		<Panel title="Data and method">
			<p>
				Your browser asks <a href="https://qlever.dev">QLever</a>, a server of the University of
				Freiburg, to count the restaurants and fast-food places in
				<a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>. It keeps the answer for
				a week.
			</p>
			{#if saved}
				<Button aria-disabled={busy} onclick={() => busy || ask()}>Refresh now</Button>
			{/if}
			<details class="how" id="how" data-testid="how">
				<summary>How it works</summary>
				<p>
					Volunteers map the places and tag what they serve. Many places have no such tag, and in
					some countries most have none, so the shares show what is mapped, not what people eat. A
					country appears once {MIN_TAGGED} places are tagged. “Regional” and “local” often mean home
					cooking, but do not say so, and count on their own.
				</p>
				<p>
					What stands out compares a cuisine’s share with its average over the countries shown, each
					country counting once. Small numbers are pulled towards the average, so a few rare places
					do not win. Home cuisine, regional and local are left out of it. A place counts as a chain
					when its brand has a Wikidata entry; small chains can be missing.
				</p>
				<p>
					Overseas territories count with their country. The server lacks the outlines of Tibet,
					Gujarat and Arunachal Pradesh, so China and India leave them out. Places in Crimea count
					for both Russia and Ukraine, and those in Western Sahara for Morocco too. The map is made
					with
					<a href="https://www.naturalearthdata.com">Natural Earth</a>. The full method is in the
					<a href="https://github.com/migueltorrescosta/tools/blob/main/docs/restaurant-cuisines.md"
						>docs</a
					>.
				</p>
			</details>
		</Panel>
	</div>
</div>

<style>
	h3 {
		margin: 0 0 var(--sp-2);
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.titled {
		align-items: flex-start;
	}
	.rc-controls {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-3);
		align-items: end;
		margin-bottom: var(--sp-4);
	}
	.rc-controls > :global(:first-child),
	.rc-pick {
		flex: 0 1 18rem;
		max-width: 18rem;
	}
	.rc-pick {
		margin-bottom: var(--sp-4);
	}
	.rc-status {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--sp-2);
		margin-bottom: var(--sp-4);
	}
	.rc-status p {
		margin: 0;
	}
	progress {
		width: min(100%, 20rem);
		accent-color: var(--accent);
	}
	.rc-home {
		display: flex;
		justify-content: space-between;
		gap: var(--sp-2);
		margin: var(--sp-3) 0;
		padding: var(--sp-2);
		border-block: 1px solid var(--border);
	}
	.split-view {
		margin: var(--sp-3) 0 var(--sp-2);
	}
	.rc-readout {
		margin: var(--sp-2) 0 var(--sp-3);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.rc-top {
		max-width: 36rem;
	}
	.rc-source {
		margin: var(--sp-3) 0 0;
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
</style>
