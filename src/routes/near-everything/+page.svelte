<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import {
		Alert,
		Answer,
		Button,
		Info,
		PageHeader,
		Panel,
		References,
		ShareActions,
		Waiting
	} from '#lib/ui/index.js';
	import { QleverError, queryQlever, type QleverFailure } from '#lib/qlever.js';
	import {
		citiesQuery,
		coordinates,
		readCities,
		readRegions,
		regionsQuery,
		writeRegion,
		type City,
		type Region
	} from '#lib/near-everything/cities.js';
	import { countryAt, type Outlines } from '#lib/near-everything/countries.js';
	import { cellAt, FAR, MAX_WALK, SPOT_REACH } from '#lib/near-everything/distance.js';
	import { areaKm2, contains, overlaps, widen, type Box } from '#lib/near-everything/geometry.js';
	import { kindOf, searchKinds, type Kind } from '#lib/near-everything/kinds.js';
	import { readTag, writeTag } from '#lib/near-everything/query.js';
	import { AreaSearch } from '#lib/near-everything/search.svelte.js';
	import { shade } from '#lib/near-everything/shade.js';
	import {
		boxAround,
		DEFAULT_WALK,
		firstArea,
		fits,
		formatArea,
		formatMeasured,
		formatWalk,
		LIMIT,
		MAX_KINDS,
		MAX_SIDE,
		readLink,
		sideOf,
		within,
		writeLink,
		type Pick
	} from '#lib/near-everything/view.js';
	import { HELP } from './lib/help.js';
	import AreaMap, { type Spot } from './lib/AreaMap.svelte';
	import Combobox from './lib/Combobox.svelte';
	import KindChip from './lib/KindChip.svelte';
	import { REFERENCES } from './lib/references.js';

	// Set once the page is interactive; e2e tests wait for it before clicking.
	let hydrated = $state(false);
	let limit = $state<number>(LIMIT.desktop);
	/** Below the width of one screen, where a hint would cover too much of the map. */
	let phone = $state(false);

	const FAILED: Record<QleverFailure, string> = {
		outage: 'The data server does not answer. It may be down, or you may be offline.',
		busy: 'The data server limits how much one visitor may ask. Wait a minute, then try again.',
		timeout: 'The data server took too long to answer.',
		'bad-answer': 'The data server sent an answer this page can’t use.'
	};

	// ---- The kinds -----------------------------------------------------------------------------

	const START: Pick[] = ['supermarket', 'pharmacy', 'park'].map((id) => ({
		...kindOf(id)!,
		within: DEFAULT_WALK
	}));
	let picks = $state<Pick[]>(START.map((p) => ({ ...p })));

	let kindText = $state('');
	const typedTag = $derived(readTag(kindText));
	const kindMatches = $derived.by((): Kind[] => {
		const tag = typedTag && 'tag' in typedTag ? kindOf(writeTag(typedTag.tag)) : undefined;
		return [...(tag ? [tag] : []), ...searchKinds(kindText)];
	});
	const kindOptions = $derived(
		kindMatches.map((k) => ({
			key: k.id,
			label: k.name,
			// Greyed rather than left out, or "chemist" would seem unknown.
			...(picks.some((p) => p.id === k.id)
				? { detail: 'already added', off: true }
				: { detail: k.id.includes('=') ? 'this exact tag' : undefined })
		}))
	);
	const full = $derived(picks.length >= MAX_KINDS);

	function add(id: string) {
		const kind = kindOf(id);
		if (!kind || full || picks.some((p) => p.id === id)) return;
		picks.push({ ...kind, within: DEFAULT_WALK });
		kindText = '';
	}

	let kindBox = $state<ReturnType<typeof Combobox>>();
	let kindList = $state<HTMLElement>();
	/** The focus goes to the × that takes the place, or the last one: no list or keyboard opens. */
	async function remove(id: string) {
		const at = picks.findIndex((p) => p.id === id);
		picks = picks.filter((p) => p.id !== id);
		await tick();
		const left = kindList?.querySelectorAll<HTMLElement>('.remove');
		if (left?.length) left[Math.min(at, left.length - 1)].focus();
		else kindBox?.focusClosed();
	}

	// ---- The city ------------------------------------------------------------------------------

	let cityText = $state('');
	/** What the area is called, for the answer and the link. */
	let place = $state('');
	let cities = $state.raw<City[] | null>(null);
	/** From the server, a second question after the list. */
	let regions = $state.raw<ReadonlyMap<string, Region>>(new Map());
	/** The country shapes that name a country until then, or when that question fails. */
	let outlines = $state.raw<Outlines>();
	let placing = $state(false);
	const regionOf = (c: City): string => {
		const known = regions.get(c.id);
		return writeRegion({
			...known,
			country: known?.country ?? (outlines && countryAt(outlines, c))
		});
	};
	let cityFailure = $state<QleverFailure | null>(null);
	let looking = $state(false);
	const known = new Map<string, City[]>();
	const TYPING_PAUSE = 350;
	let lookup: AbortController | undefined;
	let pause: ReturnType<typeof setTimeout> | undefined;

	/** Two letters, or one sign of a script whose names can be that short. */
	const enough = (text: string) => [...text].length >= 2 || /[^\p{Script=Latin}\s]/u.test(text);

	function typeCity() {
		clearTimeout(pause);
		lookup?.abort();
		cityFailure = null;
		looking = false;
		cities = null;
		placing = false;
		if (!enough(cityText.trim())) return;
		looking = true;
		pause = setTimeout(() => void findCities(), TYPING_PAUSE);
		void import('#lib/restaurant-cuisines/outlines.json').then(
			({ default: { scale, north, shapes } }) =>
				(outlines ??= { scale: Number(scale), north: Number(north), shapes }),
			() => {} // The server's answer names the country, or the coordinates stand in.
		);
	}

	async function findCities() {
		const text = cityText.trim();
		const key = text.toLowerCase();
		const mine = (lookup = new AbortController());
		looking = true;
		cityFailure = null;
		try {
			const found =
				known.get(key) ??
				readCities(
					await queryQlever(citiesQuery(text), { signal: mine.signal, timeoutMs: 20_000 })
				);
			if (mine.signal.aborted) return;
			known.set(key, found);
			cities = found;
			looking = false;
			const unplaced = found.filter((c) => !regions.has(c.id));
			if (!unplaced.length) return;
			placing = true;
			try {
				const more = readRegions(
					await queryQlever(regionsQuery(unplaced), { signal: mine.signal })
				);
				regions = new Map([...regions, ...more]);
			} catch {
				// The list stands, with the countries the outlines name.
			}
			if (!mine.signal.aborted) placing = false;
		} catch (e) {
			if (mine.signal.aborted) return;
			looking = false;
			cityFailure = e instanceof QleverError ? e.kind : 'bad-answer';
		}
	}

	/** Back to the city box, whose list the answer opens in. */
	function lookAgain() {
		void findCities();
		cityBox?.querySelector('input')?.focus();
	}
	let cityBox = $state<HTMLElement>();

	const cityOptions = $derived(
		(cities ?? []).map((c) => ({
			key: c.id,
			label: c.local ? `${c.name} · ${c.local}` : c.name,
			detail: [
				// Coordinates tell nobody Portugal from Brazil: only when all else has failed.
				regionOf(c) || (placing ? '…' : coordinates(c)),
				c.population ? `${c.population.toLocaleString('en-GB')} people` : ''
			]
				.filter(Boolean)
				.join(' · ')
		}))
	);
	const cityNote = $derived(
		looking
			? 'Looking for cities…'
			: cities && !cities.length
				? 'No city or town starts with that. Try its local or English name.'
				: undefined
	);

	function goTo(id: string) {
		const city = cities?.find((c) => c.id === id);
		if (!city || !map) return;
		const region = regionOf(city);
		place = city.name;
		cityText = region ? `${city.name}, ${region}` : city.name;
		clearTimeout(pause);
		// The regions, when they are still on their way, are no longer needed.
		lookup?.abort();
		startSearch(boxAround(city, firstArea(city.population, limit), map.size()), true);
	}

	// ---- The search ----------------------------------------------------------------------------

	let map = $state<ReturnType<typeof AreaMap>>();
	let search = $state.raw<AreaSearch>();
	const status = $derived(search?.status ?? { kind: 'idle' as const });
	const area = $derived(search?.area ?? null);
	/** What the map shows now. */
	let view = $state.raw<Box | null>(null);
	let spot = $state.raw<Spot | null>(null);
	let pointed = $state.raw<Spot | null>(null);

	/** Whether the visitor moved the map since the last search: then a new one is offered. */
	let moved = $state(false);

	function startSearch(box: Box, move: boolean) {
		spot = pointed = null;
		moved = false;
		if (move) map?.show(box);
		search?.search(box, $state.snapshot(picks));
	}

	function searchHere() {
		if (!view) return;
		// Somewhere else altogether: the city's name no longer fits.
		if (area && !overlaps(area, view)) place = cityText = '';
		startSearch(view, false);
		void toAnswer();
	}

	$effect(() => {
		const wanted = picks.map((p) => p.id);
		untrack(() => search?.want(wanted.map((id) => kindOf(id)!)));
	});

	const viewKm2 = $derived(view ? areaKm2(view) : 0);
	const tooLarge = $derived(!!view && !fits(view, limit));
	/** A little slack: the map rounds its corners. */
	const outside = $derived(
		!!view &&
			moved &&
			// The whole world is on the map at first: nothing to say about that.
			(!tooLarge || !!area) &&
			(!area || !contains(widen(area, 0.02 * Math.sqrt(areaKm2(area) * 1e6)), view))
	);

	const offers = $derived(outside && (status.kind === 'idle' || status.kind === 'failed'));

	const loaded = $derived(picks.filter((p) => search?.places[p.id]));
	const shading = $derived(
		search?.judged && loaded.length
			? shade(
					search.judged,
					loaded.map((p) => ({ distances: search!.places[p.id].distances, within: p.within }))
				)
			: null
	);
	const noStreets = $derived(!!search?.judged && !search.judged.includes(1));

	/** Under this share the areas are easily missed, so the page says what stands in their way. */
	const LITTLE = 0.05;

	const answer = $derived.by((): { headline: string; text: string } => {
		const where = place || 'the area shown';
		if (!area)
			return {
				headline: 'Find where everything is in reach',
				text: 'Pick a city. Change the kinds if you like.'
			};
		if (!picks.length)
			return { headline: `What do you want near you in ${where}?`, text: 'Add a kind of place.' };
		if (noStreets)
			return {
				headline: 'No streets here',
				text: 'OpenStreetMap has no street to walk in the searched area.'
			};
		if (!shading)
			return status.kind === 'failed'
				? { headline: `Could not look around ${where}`, text: 'Nothing is worked out yet.' }
				: { headline: `Looking around ${where}`, text: 'The shading comes when the data is in.' };
		const waiting = picks.filter((p) => !loaded.includes(p)).map((p) => p.name);
		const none = loaded.filter((p) => !search!.places[p.id].found).map((p) => p.name);
		// Every size is land near a street: the rest of the searched area is not judged.
		const near = (shading.judged / shading.cells.length) * areaKm2(area);
		const size = (share: number) => formatArea(share * near);
		// Name first: "a optician" and "a ice cream" would be wrong.
		const what = waiting.length
			? `near ${loaded.map((p) => p.name).join(', ')}`
			: loaded.length > 1
				? 'near everything'
				: `near ${loaded[0].name}`;
		const most = shading.missing.indexOf(Math.max(...shading.missing));
		const without = shading.all + shading.missing[most];
		const text = [
			shading.all < LITTLE && loaded.length > 1
				? shading.missing[most]
					? `Without ${loaded[most].name}: ${size(without)}.`
					: 'Leaving out one kind would not help.'
				: '',
			`Out of ${formatArea(near)} near a street in the searched area.`,
			shading.oneMissing && shading.all >= LITTLE
				? `${size(shading.oneMissing)} lacks one thing, most often ${loaded[most].name}.`
				: '',
			none.length ? `None found: ${none.join(', ')}.` : '',
			waiting.length ? `Not counted yet: ${waiting.join(', ')}.` : ''
		];
		return {
			headline: shading.all ? `${size(shading.all)} ${what}` : `Nowhere here is ${what}`,
			text: text.filter(Boolean).join(' ')
		};
	});

	interface Reading {
		mark: '✓' | '✕' | '';
		title: string;
		detail: string;
	}
	function read(s: Spot): Reading | null {
		if (!area || !search?.judged || !loaded.length) return null;
		const cell = cellAt(area, s.lon, s.lat);
		if (cell < 0) return { mark: '', title: 'Outside the searched area', detail: '' };
		if (!search.judged[cell])
			return {
				mark: '',
				title: `Not judged: no street within ${SPOT_REACH} m that joins the others`,
				detail: ''
			};
		const at = loaded.map((p) => ({ ...p, metres: search!.places[p.id].distances[cell] }));
		const missing = at.filter((p) => p.metres > p.within);
		const waiting = picks.filter((p) => !loaded.includes(p)).map((p) => p.name);
		const names = missing.map((p) => p.name).join(', ');
		return {
			mark: missing.length ? '✕' : waiting.length ? '' : '✓',
			title: !missing.length
				? waiting.length
					? `In reach here: ${loaded.map((p) => p.name).join(', ')}`
					: 'Everything is in reach here'
				: missing.length === 1 && !waiting.length
					? `Only one thing is missing here: ${names}`
					: `Missing here: ${names}`,
			detail: [
				...at.map(
					(p) =>
						`${p.name} ${p.metres === FAR ? `over ${formatWalk(MAX_WALK)}` : formatMeasured(p.metres, p.within)}`
				),
				...(waiting.length ? [`Not counted: ${waiting.join(', ')}`] : [])
			].join(' · ')
		};
	}
	const picked = $derived(spot && read(spot));
	/** A picked spot keeps its answer until it is let go; else the one under the pointer. */
	const reading = $derived(picked || (pointed && read(pointed)));

	function letGo() {
		spot = null;
		map?.focus();
	}

	let readout = $state<HTMLElement>();
	async function pickSpot(s: Spot | null) {
		spot = s;
		await tick();
		if (s && readout) map?.clear(s, readout.getBoundingClientRect());
	}

	// ---- The link ------------------------------------------------------------------------------

	let shareUrl = $state('');
	let routerReady = $state(false);
	$effect(() => {
		const url = new URL(window.location.href);
		url.search = writeLink({ place, area, picks }).toString();
		shareUrl = url.toString();
		if (routerReady && url.href !== window.location.href)
			goto(url, { shallow: true, replace: true });
	});

	onMount(() => {
		phone = !matchMedia('(min-width: 64rem)').matches;
		if (matchMedia('(max-width: 40rem), (pointer: coarse)').matches) limit = LIMIT.phone;
		search = new AreaSearch(
			() =>
				new Worker(new URL('../../lib/near-everything/area.worker.ts', import.meta.url), {
					type: 'module'
				})
		);
		const link = readLink(new URLSearchParams(window.location.search));
		if (link.picks) picks = link.picks;
		if (link.area) {
			place = cityText = link.place;
			startSearch(within(link.area, limit), true);
		}
		hydrated = true;
		setTimeout(() => (routerReady = true));
		return () => {
			clearTimeout(pause);
			lookup?.abort();
			search?.destroy();
		};
	});

	/** The message goes away with its button, so the focus moves to the answer. */
	let answerBox = $state<HTMLElement>();
	async function retry() {
		search?.retry();
		await toAnswer();
	}
	async function toAnswer() {
		await tick();
		answerBox?.focus();
	}

	function clear() {
		clearTimeout(pause);
		lookup?.abort();
		picks = START.map((p) => ({ ...p }));
		place = cityText = '';
		cities = cityFailure = spot = pointed = null;
		looking = moved = false;
		search?.clear();
		map?.home();
	}
</script>

<div class="container page" data-hydrated={hydrated || undefined}>
	<PageHeader path="/near-everything">
		{#snippet actions()}<ShareActions
				url={shareUrl}
				onClear={clear}
				description="this area and these places"
				clears="city and kinds"
			/>{/snippet}
	</PageHeader>

	<div class="screen">
		<Panel>
			<div class="settings">
				<div bind:this={cityBox}>
					<Combobox
						label="City or town"
						placeholder="Type a city"
						options={cityOptions}
						note={cityNote}
						count={cityOptions.length === 1 ? '1 city' : `${cityOptions.length} cities`}
						bind:text={cityText}
						ontype={typeCity}
						onpick={goTo}
					/>
				</div>
				<div>
					<Combobox
						bind:this={kindBox}
						label="Add a kind of place"
						info={HELP.kinds}
						placeholder={full ? `${MAX_KINDS} is the most at once` : 'Library, chemist…'}
						options={full ? [] : kindOptions}
						note={full
							? `${MAX_KINDS} kinds is the most at once. Remove one first.`
							: typedTag
								? undefined
								: 'No kind matches. Any OpenStreetMap tag works too, such as shop=bakery.'}
						error={typedTag && 'problem' in typedTag ? typedTag.problem : undefined}
						count={kindOptions.length === 1
							? '1 kind of place'
							: `${kindOptions.length} kinds of place`}
						bind:text={kindText}
						onpick={add}
						onclose={() => (kindText = '')}
					/>
				</div>
				<ul bind:this={kindList} class="kinds" aria-label="Near these" data-testid="kinds">
					{#each picks as p (p.id)}
						<!-- In a full row the long names give way, so that a short one stays whole. -->
						<li style:flex-shrink={Math.max(0, p.name.length - 10)}>
							<KindChip
								name={p.name}
								found={search?.places[p.id]?.found}
								bind:within={p.within}
								onremove={() => void remove(p.id)}
							/>
						</li>
					{/each}
				</ul>
			</div>
			<div tabindex="-1" bind:this={answerBox}>
				<Answer headline={answer.headline} level={2} data-testid="answer">{answer.text}</Answer>
			</div>
			<div class="shown">
				<div class="stage">
					<AreaMap
						bind:this={map}
						label="Map of the areas near everything. Arrow keys move it, Enter describes the spot in the middle."
						{area}
						cells={shading?.cells ?? null}
						{spot}
						roads={() => search?.roads() ?? Promise.resolve([])}
						onview={(box, byVisitor) => {
							view = box;
							moved ||= byVisitor;
						}}
						onpoint={(s) => (pointed = s)}
						onpick={(s) => void pickSpot(s)}
					/>
					<div
						class="over"
						class:middle={!shading && !cityFailure && status.kind === 'asking'}
						data-testid="status"
						data-busy={status.kind === 'asking' || undefined}
					>
						{#if cityFailure}
							<div class="card">
								<Alert tone="danger">Could not look for cities. {FAILED[cityFailure]}</Alert>
								<Button size="sm" onclick={lookAgain}>Look again</Button>
							</div>
						{:else if status.kind === 'asking'}
							<div class="card wait">
								<Waiting
									label="Loading {status.what}{place ? ` · ${place}` : ''}"
									seconds={status.seconds}
								/>
							</div>
						{:else if status.kind === 'waiting'}
							<div class="card">
								<Alert tone="warning"
									>The data server limits how much one visitor may ask. The page goes on by itself.</Alert
								>
								<span class="hint">In {status.seconds} s</span>
							</div>
						{:else if status.kind === 'failed'}
							<div class="card">
								<Alert tone="danger">Could not load {status.what}. {FAILED[status.why]}</Alert>
								<Button size="sm" onclick={retry}>Try again</Button>
							</div>
						{/if}
						<!-- With an error too: elsewhere the search may well work. -->
						{#if offers && !tooLarge}
							<Button size="sm" onclick={searchHere}>Search this area</Button>
						{:else if offers}
							<div class="card">
								<p role="status">
									{#if viewKm2 > limit}
										Too large to search: {Math.round(viewKm2).toLocaleString('en-GB')} km². Zoom in to
										{limit} km² or less.
									{:else}
										Too long to search: {Math.round(view ? sideOf(view) : 0)} km. Zoom in to {MAX_SIDE}
										km or less.
									{/if}
								</p>
							</div>
						{/if}
					</div>
					<p class="credits" data-testid="credits">
						<a href="https://openfreemap.org">OpenFreeMap</a>
						<a href="https://openmaptiles.org/">© OpenMapTiles</a> Data from
						<a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>
					</p>
					<p class="sr-only" role="status">
						{#if picked}{picked.title}. {picked.detail}{/if}
					</p>
					{#if shading && (reading || !phone)}
						<div class="readout" data-testid="readout" bind:this={readout}>
							<div>
								{#if reading}
									<p>
										<strong
											>{#if reading.mark}<span aria-hidden="true">{reading.mark}</span>{/if}
											{reading.title}</strong
										>
									</p>
									{#if reading.detail}<p>{reading.detail}</p>{/if}
								{:else}
									<p>Point at a spot, or pick one, to see what is missing there.</p>
								{/if}
							</div>
							{#if picked}
								<button type="button" aria-label="Let go of this spot" onclick={letGo}>✕</button>
							{/if}
						</div>
					{/if}
				</div>
			</div>
			<div class="foot">
				<div class="key">
					<ul class="legend" aria-label="What the shading means" data-testid="legend">
						<li><span class="swatch all"></span>Everything in reach</li>
						<li><span class="swatch one"></span>One thing missing</li>
						<li><span class="swatch edge"></span>Searched area</li>
					</ul>
					<Info topic={HELP.shading} />
				</div>
				<p data-testid="limits">
					Hills and opening times are not considered. A place missing from OpenStreetMap can’t show.
				</p>
			</div>
		</Panel>
	</div>

	<Panel title="Data and method">
		<p class="asks" data-testid="asks">
			Your browser asks <a href="https://qlever.dev/osm-planet">QLever</a>, a server of the
			University of Freiburg, for cities, places and streets, and
			<a href="https://openfreemap.org">OpenFreeMap</a> for the background map.
		</p>
		<details class="how" id="how" data-testid="how">
			<summary>How it works</summary>
			<p>
				Volunteers mapped the streets and places in OpenStreetMap; your browser works out the walks
				itself. It looks at a spot every 25 m and follows the streets from the nearest one, up to 2
				km. The stretch to and from the street counts too. Spots more than {SPOT_REACH} m from any street
				are left out, and the sizes in the answer count only the rest.
			</p>
			<p>
				Streets closed to walkers are not used, nor are places closed to the public. A large place,
				such as a park, is reached wherever a street touches its edge, even where a fence stands in
				the way. Squares are crossed along their outline. The page looks 2 km past the dashed line,
				so a shop just outside it counts.
			</p>
			<p>
				Any OpenStreetMap tag works as a kind of place: the
				<a href="https://wiki.openstreetmap.org/wiki/Map_features">OpenStreetMap wiki</a> lists
				them. The full method is in the
				<a href="https://github.com/migueltorrescosta/tools/blob/main/docs/near-everything.md"
					>docs</a
				>.
			</p>
		</details>
		<References references={REFERENCES} />
	</Panel>
</div>

<style>
	.page,
	.screen {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.page > :global(.ui-panel) {
		flex: none;
	}
	.page :global(.ui-panel-body) {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}
	/* An open list hangs over the map. */
	.settings {
		position: relative;
		z-index: 3;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		align-items: end;
		gap: var(--sp-2);
	}
	/* The second box's list opens towards the middle. */
	.settings > div:nth-child(2) :global(.drop) {
		left: auto;
		right: 0;
	}
	.kinds {
		grid-column: 1 / -1;
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.kinds li {
		min-width: 0;
		max-width: min(100%, 14rem);
	}

	.page :global(.ui-answer) {
		flex-flow: row wrap;
		align-items: baseline;
		column-gap: var(--sp-3);
		row-gap: 0;
	}
	.page :global(.ui-answer-headline) {
		font-size: 1.125rem;
		overflow-wrap: anywhere;
	}
	.page :global(.ui-answer-text) {
		overflow-wrap: anywhere;
	}

	.stage {
		position: relative;
		height: min(30rem, 62dvh);
	}
	.over {
		position: absolute;
		z-index: 2;
		top: var(--sp-2);
		left: var(--sp-2);
		/* Clear of the zoom buttons. */
		right: calc(var(--control-h) + 20px);
		display: grid;
		justify-items: start;
		gap: var(--sp-1);
		pointer-events: none;
	}
	/* The first wait stands in the middle; once there is something to see, out of its way. */
	.over.middle {
		inset: 0;
		place-items: center;
		text-align: center;
	}
	.over.middle .card {
		justify-content: center;
		justify-items: center;
	}
	.card,
	.readout {
		width: fit-content;
		max-width: 100%;
		padding: var(--sp-1) var(--sp-2);
		border-radius: var(--radius);
		background: var(--surface);
		box-shadow: 0 0 0 1px var(--border-strong);
		font-size: var(--text-sm);
	}
	.card {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--sp-1) var(--sp-2);
	}
	/* One width, whatever is loading, so it does not twitch from kind to kind. */
	.wait {
		width: min(100%, 20rem);
		padding-block: var(--sp-2);
	}
	.card,
	.over > :global(.ui-btn) {
		pointer-events: auto;
	}
	.shown p {
		margin: 0;
	}
	/* The map services ask for their names on the map itself. */
	.shown .credits {
		position: absolute;
		z-index: 2;
		right: 0;
		bottom: 0;
		padding: 0 6px;
		border-radius: var(--radius) 0 var(--radius) 0;
		background: var(--surface);
		color: var(--text-muted);
		font-size: 0.6875rem;
		line-height: 24px;
		white-space: nowrap;
	}
	@media (max-width: 24.5rem) {
		.shown .credits {
			font-size: 0.625rem;
		}
	}
	.stage :global(.maplibregl-ctrl-bottom-right) {
		bottom: 24px;
	}
	/* On the map's lower edge, over the credits' line. */
	.readout {
		position: absolute;
		z-index: 2;
		left: var(--sp-2);
		right: var(--sp-2);
		bottom: 32px;
		width: auto;
		display: flex;
		align-items: start;
		gap: var(--sp-2);
		pointer-events: none;
	}
	.readout > div {
		flex: 1;
	}
	.readout button {
		flex: none;
		width: var(--control-h-sm);
		height: var(--control-h-sm);
		margin: -2px -6px -2px 0;
		padding: 0;
		border: 0;
		border-radius: var(--radius-sm);
		background: none;
		color: var(--text-muted);
		cursor: pointer;
		pointer-events: auto;
	}
	.readout button:hover {
		background: var(--surface-2);
	}

	.foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--sp-1) var(--sp-3);
		color: var(--text-muted);
		font-size: var(--text-xs);
	}
	.foot p {
		margin: 0;
	}
	.key {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
	}
	.asks,
	.how {
		margin: 0;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-1) var(--sp-3);
		margin: 0;
		padding: 0;
		color: var(--text);
		list-style: none;
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	/* As shade-layer.ts draws them. */
	.swatch {
		--shade: var(--data-3);
		width: 24px;
		height: 14px;
	}
	.all {
		border: 1.5px solid var(--shade);
		background: color-mix(in srgb, var(--shade) 55%, transparent);
	}
	.one {
		border: 1.5px solid color-mix(in srgb, var(--shade) 50%, transparent);
		background: repeating-linear-gradient(
			135deg,
			color-mix(in srgb, var(--shade) 60%, transparent) 0 2px,
			color-mix(in srgb, var(--shade) 10%, transparent) 2px 6px
		);
	}
	.edge {
		height: 0;
		border-top: 2px dashed var(--text);
	}

	@media (max-width: 40rem) {
		.page {
			padding-inline: var(--sp-2);
		}
		.screen :global(.ui-panel-body) {
			padding: 12px;
		}
		.stage :global(.maplibregl-ctrl-scale) {
			display: none;
		}
	}

	/* One screen: the settings in one row, then the map over the full width with the height that is
	   left. The method and the references follow below. A shorter window scrolls. */
	@media (min-width: 64rem) {
		.page {
			max-width: 120rem;
		}
		.screen {
			flex: none;
			min-height: calc(100dvh - var(--topbar-h) - 2 * var(--sp-2));
		}
		.screen > :global(.ui-panel) {
			flex: 1;
			display: flex;
			flex-direction: column;
		}
		.screen > :global(.ui-panel > .ui-panel-body) {
			flex: 1;
			gap: 6px;
			padding: 8px 16px 6px;
		}
		.settings {
			grid-template-columns: 10.5rem 10.5rem minmax(0, 1fr);
		}
		.settings > div:nth-child(2) :global(.drop) {
			left: 0;
			right: auto;
		}
		.kinds {
			grid-column: auto;
			flex-wrap: nowrap;
			gap: 6px;
		}
		.page :global(.ui-answer-text) {
			font-size: var(--text-sm);
		}
		.shown {
			flex: 1;
			display: flex;
			min-height: 18rem;
		}
		.stage {
			flex: 1;
			height: auto;
		}
		.readout {
			right: auto;
			bottom: var(--sp-2);
			max-width: min(44rem, calc(100% - 22rem));
		}
	}
	@media (min-width: 90rem) {
		.settings {
			grid-template-columns: 18rem 18rem minmax(0, 1fr);
			gap: 12px;
		}
	}
</style>
