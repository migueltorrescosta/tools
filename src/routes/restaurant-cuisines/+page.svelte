<script lang="ts">
	import { onMount, tick } from 'svelte';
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
			const reading = statusBox?.contains(document.activeElement);
			saved = { at: Date.now(), data };
			save(saved);
			clearInterval(clock);
			status = { kind: 'idle' };
			// The box the reader was in is gone: go on to what it was waiting for.
			if (reading) {
				await tick();
				answerBox?.focus();
			}
		} catch (e) {
			if (mine.signal.aborted) return;
			clearInterval(clock);
			const failure = e instanceof QleverError ? e : new QleverError('bad-answer', String(e));
			if (failure.kind === 'busy' && waits < MAX_WAITS) wait(failure.retryAfter ?? 60, waits + 1);
			else status = { kind: 'failed', why: failure.kind };
		}
	}

	let statusBox = $state<HTMLElement>();
	let answerBox = $state<HTMLElement>();
	/** "Try again" goes away once pressed, so the focus moves to the message that replaces it. */
	async function retry() {
		void ask();
		await tick();
		statusBox?.focus();
	}

	/** The message can be a phone's page away from the button: bring it into view. */
	async function refresh() {
		if (busy) return;
		void ask();
		await tick();
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		statusBox?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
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
		// The gloss in brackets stays in the list below.
		const [a, b] = profile.distinctive.map((r) => r.label.replace(/ \(.*\)$/, ''));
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
	const readout = (cc: string): [string, string] => {
		const share = shareBy.get(cc);
		return [countryName(cc), share === undefined ? 'not enough data' : formatShare(share)];
	};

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

{#snippet progress()}
	<div class="status" tabindex="-1" bind:this={statusBox} data-testid="status">
		{#if status.kind === 'waiting'}
			<Alert tone="warning"
				>The data server limits how much one visitor may ask. The page asks again when the wait is
				over.</Alert
			>
			<p class="hint">Asking again in {status.seconds} s</p>
		{:else if status.kind === 'failed'}
			<Alert tone="danger">{FAILED[status.why]}</Alert>
			<Button size="sm" onclick={retry}>Try again</Button>
		{:else}
			<p role="status">
				{data ? 'Refreshing the data.' : 'Counting restaurants in OpenStreetMap.'} This can take half
				a minute.
			</p>
			<progress aria-label="Waiting for the data server"></progress>
			{#if status.kind === 'asking'}<p class="hint">{status.seconds} s so far</p>{/if}
		{/if}
		{#if saved}<p class="hint">Showing the data saved on {day(saved.at)}.</p>{/if}
	</div>
{/snippet}

{#snippet foot()}
	<div class="foot">
		{#if saved}
			<p data-testid="source">
				Data: QLever, University of Freiburg, {day(saved.at)}.
				<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
			</p>
			<Button variant="link" aria-disabled={busy} onclick={refresh}>Refresh</Button>
		{/if}
		<details class="how" id="how" data-testid="how">
			<summary>How it works</summary>
			<p>
				Your browser asks <a href="https://qlever.dev">QLever</a>, a server of the University of
				Freiburg, to count the restaurants and fast-food places in
				<a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, and keeps the answer
				for a week. Volunteers map the places and tag what they serve. Many places have no such tag,
				and in some countries most have none, so the shares show what is mapped, not what people
				eat. A country appears once {MIN_TAGGED} places are tagged. “Regional” and “local” often mean
				home cooking, but do not say so, and have their own line.
			</p>
			<p>
				What stands out compares a cuisine’s share with its average over the countries shown, each
				country counting once. Small numbers are pulled towards the average, so a few rare places do
				not win. Home cuisine, regional and local are left out of it. A place counts as a chain when
				its brand has a Wikidata entry; small chains can be missing.
			</p>
			<p>
				Overseas territories count with their country. The server lacks the outlines of Tibet,
				Gujarat and Arunachal Pradesh, so China and India leave them out. Places in Crimea count for
				both Russia and Ukraine, and those in Western Sahara for Morocco too. The map is made with
				<a href="https://www.naturalearthdata.com">Natural Earth</a>. The full method is in the
				<a href="https://github.com/migueltorrescosta/tools/blob/main/docs/restaurant-cuisines.md"
					>docs</a
				>.
			</p>
		</details>
	</div>
{/snippet}

<div class="container page" data-hydrated={hydrated || undefined}>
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

	{#if !data}
		<Panel title="What restaurants serve in each country">
			{@render progress()}
			<p class="hint">
				The question goes to QLever, a server of the University of Freiburg. Your browser keeps the
				answer for a week.
			</p>
			{@render foot()}
		</Panel>
	{:else}
		<div class="boxes" class:busy={status.kind !== 'idle'}>
			{#if status.kind !== 'idle'}
				<Panel>{@render progress()}</Panel>
			{/if}

			<Panel>
				<div class="controls">
					<Select label="Country" options={countryOptions} bind:value={v.country} />
					<SegmentedControl legend="Places" options={SCOPES} bind:value={v.scope} />
				</div>
				<div tabindex="-1" bind:this={answerBox}>
					<Answer {headline} level={2} data-testid="answer">
						{#if profile}
							{formatShare(profile.tagged / profile.places)} of
							{v.scope === 'all' ? 'places' : 'independents'} say what they serve; shares are of those
							{n(profile.tagged)}.
						{:else if taggedHere === null}
							The data server has no figures for it.
						{:else}
							{n(taggedHere)}
							{kind} there say what they serve. The page needs {MIN_TAGGED}.
						{/if}
					</Answer>
				</div>

				{#if profile}
					{#if profile.home || profile.unnamed.places}
						<div class="facts">
							{#if profile.home}
								<p data-testid="home">
									Home cuisine: {profile.home.label}
									<strong>{formatShare(profile.home.share)}</strong>
								</p>
							{/if}
							{#if profile.unnamed.places}
								<p data-testid="unnamed">
									Tagged regional or local:
									<strong>{formatShare(profile.unnamed.share)}</strong>
								</p>
							{/if}
						</div>
					{/if}
					<div class="lists">
						<div class="list" data-testid="common">
							<div class="head">
								<h3>Most common{profile.home ? ', besides home cuisine' : ''}</h3>
								<Info topic={HELP.shares} />
							</div>
							<ShareBars
								rows={profile.common.map(({ id, label, share }) => ({ id, label, share }))}
								chosen={v.cuisine}
								onpick={(id) => (v.cuisine = id)}
								max={barMax}
								label="Most common cuisines"
							/>
						</div>
						<div class="list" data-testid="distinctive">
							<div class="head">
								<h3>Stands out against other countries</h3>
								<Info topic={HELP.distinctive} />
								<span class="key" aria-hidden="true"><span class="tick"></span>average</span>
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
				{/if}
			</Panel>

			<Panel>
				<div class="cuisine">
					<Select label="Cuisine on the map" options={cuisines} bind:value={v.cuisine} />
					<Answer
						headline={topCountries.length
							? `${cuisine}: most common in ${inSentence(topCountries[0].id)}`
							: `${cuisine}: not found`}
						level={2}
						data-testid="map-answer"
					>
						{#if topCountries.length}
							{formatShare(topCountries[0].share)} of tagged {kind} there serve it, {formatShare(
								averages.get(v.cuisine) ?? 0
							)} in the average country.
						{:else}
							No country with enough data has it.
						{/if}
					</Answer>
				</div>
				<WorldMap
					shares={shareBy}
					chosen={v.country}
					label="World map of the share of tagged {kind} serving {cuisine}. The list below gives the highest shares."
					onpick={(cc) => (v.country = cc)}
					{readout}
				/>
				{#if topCountries.length}
					<div data-testid="top-countries">
						<h3>Highest shares of {cuisine}</h3>
						<ShareBars
							rows={topCountries}
							chosen={v.country}
							onpick={(cc) => (v.country = cc)}
							max={topCountries[0].share}
							label="Countries with the highest shares"
							columns={2}
						/>
					</div>
				{/if}
				{@render foot()}
			</Panel>
		</div>
	{/if}
</div>

<style>
	h3 {
		margin: 0;
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.page :global(.ui-panel-body) {
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
	}
	/* A long word, "(Buschenschank)", at large text sizes. */
	.page :global(.ui-answer-headline) {
		overflow-wrap: anywhere;
	}
	.boxes {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--sp-3);
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: var(--sp-2) var(--sp-3);
	}
	.controls > :global(:first-child) {
		flex: 1 1 10rem;
		max-width: 18rem;
	}
	.cuisine {
		display: grid;
		gap: var(--sp-3);
	}
	.cuisine > :global(:first-child) {
		max-width: 18rem;
	}

	.facts {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0 var(--sp-3);
		padding-block: var(--sp-1);
		border-block: 1px solid var(--border);
		font-size: var(--text-sm);
	}
	.facts p {
		margin: 0;
	}

	/* Both lists share these columns, so their bars start on one line and keep one scale. */
	.lists {
		display: grid;
		grid-template-columns: fit-content(48%) minmax(40px, 1fr) auto auto;
		gap: var(--sp-3) var(--sp-2);
	}
	.list {
		display: grid;
		grid-column: 1 / -1;
		grid-template-columns: subgrid;
	}
	.head {
		grid-column: 1 / -1;
		display: flex;
		align-items: center;
		gap: var(--sp-1);
		/* The ⓘ's 24px target must not reach into the first row. */
		min-height: 24px;
	}
	.key {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		margin-left: auto;
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
	.tick {
		width: 2px;
		height: 12px;
		background: var(--text);
	}

	.status {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--sp-1) var(--sp-3);
	}
	.status p {
		margin: 0;
	}
	progress {
		width: min(100%, 12rem);
		accent-color: var(--accent);
	}

	.foot {
		--target: 24px;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 var(--sp-3);
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
	.foot > p {
		margin: 0;
	}
	.foot > :global(.ui-btn) {
		min-height: var(--target);
		font-size: var(--text-xs);
	}
	.foot details {
		margin: 0;
	}
	.foot summary {
		min-height: var(--target);
	}
	.foot details[open] {
		flex-basis: 100%;
	}
	@media (max-width: 40rem), (pointer: coarse) {
		.foot {
			--target: 40px;
		}
	}

	/* One screen: beside each other from a small laptop up, the boxes fill the window under the top
	   bar and the map takes the height the rest leaves. A shorter window scrolls. */
	@media (min-width: 64rem) {
		.page {
			--row: 24px;
			--pad: 8px 16px 6px;
			--gap-in: 8px;
			flex: none;
			display: flex;
			flex-direction: column;
			max-width: 120rem;
			min-height: min(calc(100dvh - var(--topbar-h)), 66rem);
			padding-bottom: var(--sp-2);
		}
		.page :global(.ui-panel) {
			display: flex;
			flex-direction: column;
		}
		.page :global(.ui-panel-body) {
			flex: 1;
			gap: var(--gap-in);
			padding: var(--pad);
		}
		.page > :global(.ui-panel) {
			flex: none;
		}
		.page :global(.ui-panel-head) {
			padding: 12px 16px 0;
		}
		.page :global(.ui-answer-headline) {
			font-size: 1.125rem;
		}
		.page :global(.ui-answer-text) {
			font-size: var(--text-sm);
			line-height: 1.4;
		}
		.boxes {
			flex: 1;
			grid-template-columns: minmax(500px, 27fr) minmax(0, 60fr);
			gap: 12px;
		}
		/* The message sits over the map, which can spare the height. */
		.boxes.busy {
			grid-template-rows: auto 1fr;
		}
		.boxes.busy > :global(:nth-child(2)) {
			grid-column: 1;
			grid-row: 1 / 3;
		}
		.controls {
			flex-wrap: nowrap;
		}
		.lists {
			row-gap: var(--gap-in);
		}
		.cuisine {
			grid-template-columns: 15rem minmax(0, 1fr);
			align-items: end;
		}
	}
	@media (min-width: 64rem) and (min-height: 56rem) {
		.page {
			--row: 30px;
			--pad: 20px 24px 12px;
			--gap-in: 16px;
		}
		.page :global(.ui-answer-headline) {
			font-size: var(--text-xl);
		}
	}
</style>
