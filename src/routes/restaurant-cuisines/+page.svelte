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
		References,
		SegmentedControl,
		Select,
		ShareActions,
		Waiting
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
		headliners,
		openingCuisine,
		formatShare,
		MIN_TAGGED,
		profileOf,
		sharesByCountry,
		shownCountries,
		type Scope
	} from '#lib/restaurant-cuisines/data.js';
	import {
		countryName,
		cuisineLabel,
		inSentence,
		shortLabel
	} from '#lib/restaurant-cuisines/vocabulary.js';
	import { scatterRows } from '#lib/restaurant-cuisines/scatter.js';
	import { HELP } from './lib/help.js';
	import { REFERENCES } from './lib/references.js';
	import CuisineScatter from './lib/CuisineScatter.svelte';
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
		statusBox?.scrollIntoView({ block: 'nearest', behavior: scrolling() });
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
		/** Show the country's own cuisine in the bars and the plot. */
		home: boolean;
	}
	// No cuisine until the data arrives, unless the link names one: see `openingCuisine`.
	let start: View = { country: 'DE', cuisine: '', scope: 'all', home: true };
	let v = $state<View>({ ...start });

	const data = $derived(saved?.data);
	$effect(() => {
		if (data && !v.cuisine) v.cuisine = openingCuisine(data, v.country, v.scope);
	});
	const shown = $derived(data ? shownCountries(data, v.scope) : []);
	const averages = $derived(data ? averageShares(data, v.scope) : new Map<string, number>());
	const profile = $derived(data ? profileOf(data, averages, v.country, v.scope) : null);
	const ranked = $derived(data ? sharesByCountry(data, v.cuisine, v.scope) : []);
	const shareBy = $derived(new Map(ranked.map((r) => [r.cc, r.share])));

	const countryOptions = $derived.by(() => {
		const enough = new Set(shown);
		return Object.keys(outlines.shapes)
			.map((cc) => ({ cc, name: countryName(cc), enough: !data || enough.has(cc) }))
			.sort((a, b) => Number(b.enough) - Number(a.enough) || a.name.localeCompare(b.name, 'en'))
			.map((c) => ({ value: c.cc, label: c.enough ? c.name : `${c.name} (not enough data)` }));
	});
	const cuisines = $derived.by(() => {
		const options = data ? cuisineOptions(data) : [];
		// A cuisine too rare for the list can still be picked from a country's own.
		return options.some((o) => o.value === v.cuisine)
			? options
			: [
					{ value: v.cuisine, label: v.cuisine ? cuisineLabel(v.cuisine) : 'No data yet' },
					...options
				];
	});
	const SCOPES: { value: Scope; label: string }[] = [
		{ value: 'all', label: 'All' },
		{ value: 'independent', label: 'Independent only' }
	];

	const n = (x: number) => x.toLocaleString('en-GB');
	const name = $derived(inSentence(v.country));
	const kind = $derived(v.scope === 'all' ? 'places' : 'independent places');

	/** Home cuisine nearly always stands out most, so the headline says when it passes it over. */
	const headline = $derived.by(() => {
		const names = headliners(profile).map(shortLabel).join(', ');
		if (!profile) return `What stands out in ${name}`;
		if (!names) return `Nothing stands out in ${name}`;
		return v.home && profile.home
			? `Stands out besides home cuisine: ${names}`
			: `Stands out in ${name}: ${names}`;
	});
	/** Tagged places of a country with too few of them; null when the answer has no such country. */
	const taggedHere = $derived.by(() => {
		const c = data?.[v.country];
		return c ? c.tagged[0] - (v.scope === 'all' ? 0 : c.tagged[1]) : null;
	});
	const bars = $derived.by(() => {
		if (!profile) return [];
		const rows = profile.cuisines
			.filter((r) => v.home || !r.home)
			.map((r) => ({ ...r, note: r.home ? 'home' : undefined, plain: false }));
		const { share, places } = profile.unnamed;
		// Cooking without a name: its share matters beside the others, but there is nothing to pick.
		const unnamed = { id: 'unnamed', label: 'Regional or local', share, plain: true };
		return [...(places ? [unnamed] : []), ...rows].sort((a, b) => b.share - a.share).slice(0, 10);
	});
	/** The cuisines whose dots always have their label. */
	const named = $derived([
		...new Set(
			[v.cuisine, ...headliners(profile)].filter((id) => profile?.cuisines.some((r) => r.id === id))
		)
	]);
	const dots = $derived(profile ? scatterRows(profile, { home: v.home, named }) : []);

	const cuisine = $derived(cuisineLabel(v.cuisine));
	const topCountries = $derived(
		ranked
			.filter((r) => r.places > 0)
			.slice(0, 10)
			.map((r) => ({ id: r.cc, label: countryName(r.cc), share: r.share }))
	);
	/** Places in the first country that say what they serve. */
	const topTagged = $derived.by(() => {
		const c = topCountries.length ? data?.[topCountries[0].id] : undefined;
		return c ? c.tagged[0] - (v.scope === 'all' ? 0 : c.tagged[1]) : 0;
	});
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
			...(v.cuisine ? { cuisine: v.cuisine } : {}),
			...(v.scope === 'independent' ? { places: v.scope } : {}),
			...(v.home ? {} : { home: 'out' })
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

	/** On one column the charts about the country are far above the list of countries. */
	let countryCharts = $state<HTMLElement>();
	function pickFromList(cc: string) {
		v.country = cc;
		if (matchMedia('(min-width: 64rem)').matches) return;
		countryCharts?.scrollIntoView({ block: 'start', behavior: scrolling() });
	}
	const scrolling = () =>
		matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

	onMount(() => {
		start = { ...start, country: guessCountry() };
		const q = new URLSearchParams(window.location.search);
		const cc = q.get('c')?.toUpperCase();
		v = {
			country: cc && cc in outlines.shapes ? cc : start.country,
			cuisine: q.get('cuisine') || start.cuisine,
			scope: q.get('places') === 'independent' ? 'independent' : 'all',
			home: q.get('home') !== 'out'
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

{#snippet message()}
	<div class="status" class:first={!data} tabindex="-1" bind:this={statusBox} data-testid="status">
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
			<Waiting
				label="{data
					? 'Counting the restaurants again.'
					: 'Counting restaurants in OpenStreetMap.'} This can take half a minute."
				seconds={status.kind === 'asking' ? status.seconds : undefined}
			/>
		{/if}
		{#if saved}<p class="hint">Showing the data saved on {day(saved.at)}.</p>{/if}
	</div>
{/snippet}

<!-- The same page before the data arrives, with its places kept, so nothing jumps. -->
{#snippet empty(kind: 'rows' | 'axes')}
	<p class="sub">&nbsp;</p>
	<div class={kind} class:blank={status.kind === 'failed'} aria-hidden="true"></div>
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

	<div class="stack">
		<div class="screen">
			<Panel>
				<div class="settings">
					<Select label="Country" options={countryOptions} bind:value={v.country} />
					<Select label="Cuisine on the map" options={cuisines} bind:value={v.cuisine} />
					<SegmentedControl
						legend="Places"
						options={SCOPES}
						bind:value={v.scope}
						info={HELP.scope}
					/>
					<label class="switch">
						<input type="checkbox" role="switch" bind:checked={v.home} />Show home cuisine
					</label>
				</div>

				<WorldMap
					shares={shareBy}
					chosen={v.country}
					label="World map of the share of {kind} serving {cuisine}, among those that say what they serve. The list of the highest shares is below."
					onpick={(cc) => (v.country = cc)}
					{readout}
					over={data ? undefined : message}
				>
					{#snippet words()}
						{#if data && status.kind !== 'idle'}
							{@render message()}
						{:else if data}
							<Answer
								headline={topCountries.length
									? `${cuisine}: most common in ${inSentence(topCountries[0].id)}`
									: `${cuisine}: not found`}
								level={2}
								data-testid="map-answer"
							>
								{#if topCountries.length}
									{formatShare(topCountries[0].share)} of the {n(topTagged)}
									{kind} there that say what they serve; {formatShare(averages.get(v.cuisine) ?? 0)} in
									the average country.
								{:else}
									No country with enough data has it.
								{/if}
							</Answer>
						{/if}
					{/snippet}
				</WorldMap>

				<div class="charts" tabindex="-1" bind:this={answerBox}>
					{#if data && !profile}
						<div class="none">
							<Answer headline="Not enough data for {name}" level={2} data-testid="answer">
								{#if taggedHere === null}
									The data server has no figures for it.
								{:else}
									{n(taggedHere)}
									{kind} there say what they serve. The page needs {MIN_TAGGED}.
								{/if}
							</Answer>
						</div>
					{:else}
						<section data-testid="common" bind:this={countryCharts}>
							<div class="titled">
								<h2>Most common in {name}</h2>
								<Info topic={HELP.shares} />
							</div>
							{#if profile}
								<p class="sub">
									{#if profile.home}<span data-testid="home"
											>Home cuisine: {profile.home.label}
											{formatShare(profile.home.share)}</span
										>{/if}
									<span class="hint">Pick a cuisine to map it</span>
								</p>
								<ShareBars
									rows={bars}
									chosen={v.cuisine}
									onpick={(id) => (v.cuisine = id)}
									label="Most common cuisines in {name}"
								/>
							{:else}{@render empty('rows')}{/if}
						</section>
						<section class="standout" data-testid="scatter">
							<div class="titled">
								<h2 data-testid={profile ? 'answer' : undefined}>{headline}</h2>
								<Info topic={HELP.distinctive} />
							</div>
							{#if profile}
								<CuisineScatter
									rows={dots}
									named={named.length}
									chosen={v.cuisine}
									country={name}
									onpick={(id) => (v.cuisine = id)}
								/>
							{:else}{@render empty('axes')}{/if}
						</section>
					{/if}
					<section data-testid="top-countries">
						<h2>Highest shares{v.cuisine ? ` of ${shortLabel(v.cuisine)}` : ''}</h2>
						{#if data}
							<p class="sub">Average country: {formatShare(averages.get(v.cuisine) ?? 0)}</p>
							<ShareBars
								rows={topCountries}
								chosen={v.country}
								onpick={pickFromList}
								label="Countries with the highest shares"
							/>
						{:else}{@render empty('rows')}{/if}
					</section>
				</div>

				<div class="foot">
					<p data-testid="tagged">
						{#if profile}
							{formatShare(profile.tagged / profile.places)} of
							{v.scope === 'all' ? 'places' : 'independents'} in {name} say what they serve; shares are
							of those {n(profile.tagged)}.
						{/if}
					</p>
					<p data-testid="source">
						{#if saved}Data from {day(saved.at)}.{/if}
						<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
					</p>
					{#if saved}
						<Button variant="link" aria-disabled={busy} onclick={refresh}>Refresh</Button>
					{/if}
				</div>
			</Panel>
		</div>

		<Panel title="Data and method">
			<p class="asks">
				Your browser asks <a href="https://qlever.dev/osm-planet">QLever</a>, a server of the
				University of Freiburg, and keeps the answer for a week.
			</p>
			<details class="how" id="how" data-testid="how">
				<summary>How it works</summary>
				<p>
					Volunteers map restaurants and fast-food places in OpenStreetMap and tag what they serve.
					Many places have no such tag, and in some countries most have none, so the shares show
					what is mapped, not what people eat. A country appears once {MIN_TAGGED} places are tagged.
					“Regional” and “local” often mean home cooking, but do not say so, so they share a grey bar
					that cannot be picked.
				</p>
				<p>
					What stands out compares a cuisine’s share with its average over the countries shown, each
					country counting once. Small numbers are pulled towards the average, so a few rare places
					do not win, and home cuisine never does. The plot’s scales are logarithmic: the height
					above the dashed line is how many times the average a share is, and shares under 0.01% are
					drawn at 0.01%. The plot has the cuisines that stand out most, the eight commonest, home
					cuisine and the picked one, so not every bar has a dot. A place counts as a chain when its
					brand has a Wikidata entry; small chains can be missing.
				</p>
				<p>
					The map is stretched to fill the screen, so countries far from the equator look wide and
					large: compare colours, not sizes. Its edges leave out Samoa, Tonga, Niue and Tokelau.
					Overseas territories count with their country. The server lacks the outlines of Tibet,
					Gujarat and Arunachal Pradesh, so China and India leave them out. Places in Crimea count
					for both Russia and Ukraine, and those in Western Sahara for Morocco too. The full method
					is in the
					<a href="https://github.com/migueltorrescosta/tools/blob/main/docs/restaurant-cuisines.md"
						>docs</a
					>.
				</p>
			</details>
			<References references={REFERENCES} />
		</Panel>
	</div>
</div>

<style>
	h2 {
		margin: 0;
		font-size: var(--text-md);
		font-weight: 600;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	.page {
		--row: 36px;
		--rows: 10;
	}
	.screen :global(.ui-panel-body) {
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
	}
	/* A long word, "(Buschenschank)", at large text sizes. */
	.page :global(.ui-answer-headline) {
		overflow-wrap: anywhere;
	}

	/* Phones: a smaller headline under the map, so that its place can be kept while waiting. */
	@media (max-width: 40rem) {
		.screen :global(.ui-answer-headline) {
			font-size: var(--text-lg);
		}
		.screen :global(.ui-answer-text) {
			font-size: var(--text-sm);
		}
	}

	.settings :global(.ui-options) {
		display: flex;
		width: fit-content;
	}
	.settings {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: var(--sp-2) var(--sp-4);
	}
	.settings > :global(.ui-field) {
		flex: 1 1 11rem;
		max-width: 18rem;
	}
	.switch {
		display: inline-flex;
		align-items: center;
		gap: var(--sp-2);
		min-height: var(--control-h);
		font-size: var(--text-sm);
		font-weight: 500;
		cursor: pointer;
	}
	.switch input {
		appearance: none;
		position: relative;
		flex: none;
		width: 34px;
		height: 20px;
		margin: 0;
		border: 1px solid var(--border-strong);
		border-radius: 10px;
		background: var(--surface);
		cursor: pointer;
	}
	.switch input::before {
		content: '';
		position: absolute;
		inset: 3px auto auto 3px;
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: var(--border-strong);
		transition: transform 0.15s;
	}
	.switch input:checked {
		border-color: var(--accent);
		background: var(--accent);
	}
	.switch input:checked::before {
		background: var(--on-accent);
		transform: translateX(14px);
	}

	.charts {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--sp-4);
	}
	section {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.sub {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--sp-3);
		margin: 0;
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
	.sub .hint {
		font-size: inherit;
	}
	/* The plot to come. */
	.axes {
		flex: 1;
		min-height: 13rem;
		margin: 16px 4px 32px 36px;
		border: solid color-mix(in oklab, var(--text-muted) 25%, transparent);
		border-width: 0 0 1px 1px;
	}
	/* After a failure nothing is on its way: the place stays, the promise goes. */
	.blank {
		visibility: hidden;
	}
	/* The rows to come. */
	.rows {
		flex: 1;
		min-height: calc(var(--rows) * var(--row));
		background: repeating-linear-gradient(
			transparent 0 7px,
			color-mix(in oklab, var(--text-muted) 9%, transparent) 7px 17px,
			transparent 17px var(--row)
		);
	}

	/* First over the middle of the map; later in the place of the map's headline. */
	.status {
		display: grid;
		justify-items: start;
		gap: var(--sp-1);
		font-size: var(--text-sm);
	}
	.status.first {
		justify-items: center;
		gap: var(--sp-2);
		text-align: center;
	}
	.status p,
	.foot p,
	.asks {
		margin: 0;
	}
	.foot {
		--target: 24px;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 var(--sp-3);
		min-height: var(--target);
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
	.foot > :global(.ui-btn) {
		min-height: var(--target);
		font-size: var(--text-xs);
	}
	@media (max-width: 40rem), (pointer: coarse) {
		.foot {
			--target: 40px;
		}
	}

	/* One screen: from a small laptop up, the first box fills the window under the top bar. The map
	   takes the full width and the height the rest leaves. A shorter window scrolls. */
	@media (min-width: 64rem) {
		.page {
			--row: 24px;
			max-width: none;
		}
		.screen {
			display: flex;
			flex-direction: column;
			min-height: min(calc(100dvh - var(--topbar-h) - 2 * var(--sp-2)), 90rem);
		}
		.screen :global(.ui-panel) {
			flex: 1;
			display: flex;
			flex-direction: column;
		}
		.screen :global(.ui-panel-body) {
			flex: 1;
			gap: 6px;
			padding: 8px 16px 6px;
		}
		.screen :global(.ui-answer-headline) {
			font-size: var(--text-lg);
		}
		.screen :global(.ui-answer-text) {
			font-size: var(--text-xs);
			line-height: 1.4;
		}
		/* Labels beside their controls, for a single low row. */
		.settings {
			flex-wrap: nowrap;
			align-items: center;
		}
		.settings > :global(.ui-field) {
			flex-direction: row;
			align-items: center;
			gap: var(--sp-2);
			max-width: 22rem;
		}
		.settings :global(.ui-field label) {
			flex: none;
		}
		.settings :global(legend) {
			margin-bottom: 0;
			line-height: var(--control-h);
		}
		.settings :global(.ui-segmented) {
			display: flex;
			align-items: center;
		}
		.settings :global(.ui-options) {
			flex-wrap: nowrap;
			margin-left: var(--sp-2);
		}
		.axes {
			min-height: 0;
		}
		/* The lists set the height of the row; the plot takes it, whatever its headline needs. So the
		   map keeps its size from country to country. */
		.standout {
			height: 0;
			min-height: 100%;
		}
		.charts {
			grid-template-columns: minmax(0, 1.1fr) minmax(0, 1.3fr) minmax(0, 0.95fr);
			gap: 24px;
		}
		.none {
			grid-column: span 2;
		}
		.foot {
			justify-content: space-between;
		}
	}
	/* One line each: a hint without room goes, and the lists keep their place. */
	@media (min-width: 75rem) {
		.sub {
			height: 1.55em;
			overflow: hidden;
		}
	}
	/* As many rows as ShareBars shows. */
	@media (min-width: 64rem) and (max-height: 57.99rem) {
		.page {
			--rows: 8;
		}
	}
	@media (min-width: 64rem) and (max-height: 52rem) {
		.page {
			--rows: 7;
		}
	}
	@media (max-width: 40rem) {
		.page {
			--row: 40px;
		}
	}
</style>
