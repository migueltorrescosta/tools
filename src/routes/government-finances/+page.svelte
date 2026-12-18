<script lang="ts">
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import summaryJson from './data/summary.json';
	import sourcesJson from './data/sources/sources.json';
	import {
		Answer,
		Button,
		Fold,
		Legend,
		PageHeader,
		Panel,
		SegmentedControl,
		Select,
		ShareActions
	} from '#lib/ui/index.js';
	import { HELP } from './lib/help.js';
	import Sankey from './lib/Sankey.svelte';
	import RankChart from './lib/RankChart.svelte';
	import TrendChart from './lib/TrendChart.svelte';
	import SourceLine from './lib/SourceLine.svelte';
	import {
		ECON_TYPES,
		type Cofog1,
		type Detail,
		type SourceInfo,
		type Summary
	} from '#lib/government-finances/schema.js';
	import { buildModel } from '#lib/government-finances/sankey.js';
	import {
		FLOW_BLOCKS,
		UNITS,
		UNIT_BLOCKS,
		at,
		decodeState,
		defaultYear,
		encodeState,
		euAverage,
		euOverTime,
		flagWords,
		formatMillions,
		formatTick,
		formatValue,
		guessCountry,
		hasUnit,
		inUnit,
		isMoney,
		lower,
		overTime,
		per100,
		ranking,
		rowsOf,
		unitFor,
		yearsWithData,
		type Category,
		type Side,
		type Unit,
		type ViewState
	} from '#lib/government-finances/view.js';

	const summary = summaryJson as unknown as Summary;
	const sources = sourcesJson as Record<string, SourceInfo>;
	const retrieved = summary.generated;

	// Set once the page is interactive; e2e tests wait for it before clicking.
	let hydrated = $state(false);

	const FALLBACK_COUNTRY = 'DE';
	const yearsOf = new Map(summary.countries.map((c) => [c.id, yearsWithData(summary, c)]));
	const withData = summary.countries.filter((c) => yearsOf.get(c.id)!.length > 0);
	const noData = summary.countries.filter((c) => yearsOf.get(c.id)!.length === 0);
	const byId = new Map(summary.countries.map((c) => [c.id, c]));
	const startFor = (id: string): ViewState => ({
		country: id,
		year: defaultYear(summary, byId.get(id)!)!,
		unit: 'household',
		revenue: 'total',
		spending: 'total'
	});
	// The view a reset returns to: the reader's guessed country once the page has mounted.
	let start = startFor(FALLBACK_COUNTRY);

	let v = $state<ViewState>(startFor(FALLBACK_COUNTRY));

	const country = $derived(byId.get(v.country)!);
	const i = $derived(v.year - summary.firstYear);

	const countryOptions = withData
		.sort((a, b) => a.name.localeCompare(b.name))
		.map((c) => ({ value: c.id, label: c.name }));
	const yearOptions = $derived(
		[...yearsOf.get(v.country)!].reverse().map((y) => ({ value: String(y), label: String(y) }))
	);

	function setCountry(id: string) {
		v.country = id;
		if (!yearsOf.get(id)!.includes(v.year)) v.year = defaultYear(summary, byId.get(id)!) ?? v.year;
	}

	// The unit shown: the chosen one where the country-year has its denominator (households are
	// missing for some countries and years), else per person, else % of GDP. Units the
	// country-year lacks can't be picked.
	const shown = $derived(unitFor(country, v.unit, i));
	const unit = $derived(shown ?? v.unit);
	const unitInfo = $derived(UNITS.find((u) => u.value === unit)!);
	const unitOptions = $derived(
		UNITS.map((u) => {
			const off = !hasUnit(country, u.value, i);
			return {
				...u,
				disabled: off,
				title: off ? `No data ${u.long} for ${country.name} in ${v.year}` : undefined
			};
		})
	);
	const fmt = (x: number) => formatValue(x, unit);
	const tick = (x: number) => formatTick(x, unit);
	/** Million EUR in the shown unit; plain euros when no unit applies. */
	const money = (m: number) => (shown ? fmt(inUnit(country, m, shown, i)!) : formatMillions(m));

	const revenue = $derived(at(country.money.revenue, i));
	const spending = $derived(at(country.money.spending, i));

	const headline = $derived(
		spending === null
			? `No data for ${country.name} in ${v.year}`
			: `${money(spending)} spent${shown ? ` ${unitInfo.long}` : ''}`
	);
	const sentence = $derived.by(() => {
		if (revenue === null || !model) return '';
		const b = model.balance;
		const per = shown === 'gdp' ? ' of GDP' : shown ? ` ${unitInfo.long}` : '';
		const bal = b < 0 ? `, so it borrowed ${money(-b)}` : b > 0 ? `, a surplus of ${money(b)}` : '';
		// The largest function, and the largest of the summary's revenue groups that year.
		const use = model.nodes
			.filter((n) => n.col === 5 && !n.rest && n.kind !== 'gap')
			.sort((a, b) => b.value - a.value)[0];
		const source = summary.revenueGroups
			.map((g) => ({ label: g.label, value: at(country.money.revenueGroups[g.id], i) ?? 0 }))
			.filter((g) => g.value > 0)
			.sort((a, b) => b.value - a.value)[0];
		const most =
			use && source
				? ` ${use.label} took €${Math.round(per100(use.value, model.spending))} of every €100 spent; ${lower(source.label)} brought in the most.`
				: '';
		const chosen = UNITS.find((u) => u.value === v.unit)!.long;
		const instead =
			shown !== v.unit
				? ` There is no figure ${chosen} for ${country.name} in ${v.year}, so amounts are ${shown ? unitInfo.long : 'totals'}.`
				: '';
		return `In ${v.year}, ${country.name}’s government collected ${money(revenue)}${per}${bal}.${most}${instead}`;
	});

	function pick(side: Side, id: string) {
		v[side] = (v[side] === id ? 'total' : id) as Category;
	}

	const CATEGORIES: Record<Side, { value: string; label: string }[]> = {
		revenue: [
			{ value: 'total', label: 'Total revenue' },
			...summary.revenueGroups.map((g) => ({ value: g.id as string, label: g.label }))
		],
		spending: [
			{ value: 'total', label: 'Total spending' },
			...summary.functions.map((f) => ({ value: f.id as string, label: f.label }))
		]
	};
	const label = (side: Side, cat: Category) => CATEGORIES[side].find((o) => o.value === cat)!.label;
	const blocksFor = (side: Side, cat: Category) =>
		cat === 'total' ? [side] : [side === 'revenue' ? 'revenueGroups' : 'functions'];

	// The ranking depends on the year; the lines over the years don't.
	const rankOf = (side: Side) => ({
		...ranking(summary, side, v[side], unit, i),
		eu: euAverage(summary, side, v[side], unit, i)
	});
	const rank = $derived({ revenue: rankOf('revenue'), spending: rankOf('spending') });
	// Both lines in euros of the country's latest year with consumer prices.
	const baseYear = $derived(country.denominators.pricesBase ?? summary.lastYear);
	const base = $derived(baseYear - summary.firstYear);
	const trend = $derived({
		revenue: overTime(summary, country, 'revenue', v.revenue, unit, base),
		spending: overTime(summary, country, 'spending', v.spending, unit, base)
	});
	const euTrend = $derived({
		revenue: euOverTime(summary, 'revenue', v.revenue, unit, base),
		spending: euOverTime(summary, 'spending', v.spending, unit, base)
	});
	const realNote = $derived(isMoney(unit) ? `, in ${baseYear} euros` : '');
	// Flags on the denominator too: an estimated or broken household count changes every figure.
	const unitFlags = $derived(
		shown
			? [
					...flagWords(country, v.year, UNIT_BLOCKS[shown]),
					...(shown === 'household' && country.denominators.householdsEstimated.includes(v.year)
						? ['estimated']
						: [])
				]
			: []
	);
	const uniq = (xs: string[]) => [...new Set(xs)];

	// The country's detail file (the Sankey's outer layers and sub-functions) loads with it; until
	// then the Sankey draws the summary's layers.
	const detailFiles = import.meta.glob<Detail>('./data/detail/*.json', { import: 'default' });
	let detail = $state<Detail | null>(null);
	// Set when the detail file fails to load (offline, or a redeploy replaced it).
	let detailLost = $state(false);
	const loaded = $derived(detail && detail.id === v.country ? detail : null);
	const model = $derived(buildModel(summary, country, i, loaded, v.spending));
	$effect(() => {
		const id = v.country;
		detailLost = false;
		detailFiles[`./data/detail/${id}.json`]?.().then(
			(d) => {
				if (v.country === id) detail = d;
			},
			() => (detailLost = true)
		);
	});
	const subRows = $derived.by(() => {
		const d = loaded;
		if (v.spending === 'total' || !d) return [];
		return summary.subFunctions
			.filter((f) => f.id.startsWith(v.spending))
			.map((f) => ({ ...f, money: at(d.functions[f.id], i) }))
			.filter((f): f is typeof f & { money: number } => f.money !== null && f.money > 0)
			.sort((a, b) => b.money - a.money);
	});
	const subMax = $derived(Math.max(1, ...subRows.map((r) => r.money)));
	// What the spending (or the picked function) pays for: staff, purchases, benefits, interest…
	// Listed rather than drawn: every function shares these, so in the Sankey they would cross.
	const typeRows = $derived.by(() => {
		const byType = loaded?.types?.[v.spending === 'total' ? 'total' : (v.spending as Cofog1)];
		if (!byType) return [];
		return ECON_TYPES.map((t) => ({ ...t, money: at(byType[t.id], i) }))
			.filter((t): t is typeof t & { money: number } => t.money !== null && t.money > 0)
			.sort((a, b) => b.money - a.money);
	});
	const typeMax = $derived(Math.max(1, ...typeRows.map((r) => r.money)));
	// The sub-functions' own flags (provisional, breaks) for the year.
	const subFlags = $derived(
		loaded
			? flagWords(
					{ flags: loaded.flags },
					v.year,
					subRows.map((r) => `functions.${r.id}`)
				)
			: []
	);

	// Shareable URL, kept in sync without filling the back history.
	let shareUrl = $state('');
	// State, so the URL also gets the opening view once the router can take it.
	let routerReady = $state(false);
	$effect(() => {
		const url = new URL(window.location.href);
		url.search = encodeState(v);
		shareUrl = url.toString();
		if (routerReady && url.href !== window.location.href) replaceState(url, {});
	});

	onMount(() => {
		const guessed = guessCountry(
			navigator.languages ?? [navigator.language],
			withData.map((c) => c.id),
			FALLBACK_COUNTRY
		);
		start = startFor(guessed);
		v = decodeState(summary, new URLSearchParams(window.location.search), start);
		hydrated = true;
		setTimeout(() => (routerReady = true));
	});

	const tableRows = $derived(rowsOf(summary, country, i));
</script>

<div class="container" data-hydrated={hydrated || undefined}>
	<PageHeader path="/government-finances">
		{#snippet actions()}<ShareActions
				url={shareUrl}
				onClear={() => (v = { ...start })}
				description="this country and year"
			/>{/snippet}
	</PageHeader>

	<div class="stack">
		<Panel title="Where the money comes from and goes" info={HELP.flows}>
			<div class="gf-controls">
				<Select
					label="Country"
					options={countryOptions}
					value={v.country}
					onchange={(e) => setCountry(e.currentTarget.value)}
				/>
				<Select
					label="Year"
					options={yearOptions}
					value={String(v.year)}
					onchange={(e) => (v.year = Number(e.currentTarget.value))}
				/>
				<SegmentedControl
					legend="Unit"
					options={unitOptions}
					bind:value={() => unit, (u: Unit) => (v.unit = u)}
					info={HELP.unit}
				/>
			</div>

			<Answer {headline} data-testid="answer">{sentence}</Answer>

			{#if model}
				<Sankey
					{model}
					format={money}
					selected={{ revenue: v.revenue, spending: v.spending }}
					onselect={pick}
				/>
			{/if}
			<SourceLine
				{country}
				blocks={[...FLOW_BLOCKS, ...(shown ? UNIT_BLOCKS[shown] : [])]}
				extra={loaded?.sources ?? []}
				{sources}
				{retrieved}
				flags={uniq([...flagWords(country, v.year, FLOW_BLOCKS), ...unitFlags])}
			/>
		</Panel>

		{#each ['revenue', 'spending'] as const as side (side)}
			{@const cat = v[side]}
			{@const c = rank[side]}
			<Panel title={side === 'revenue' ? 'Revenue' : 'Spending'} info={HELP.compare}>
				<div class="gf-pickrow">
					<Select
						label={side === 'revenue' ? 'Revenue category' : 'Spending category'}
						options={CATEGORIES[side]}
						value={cat as string}
						onchange={(e) => (v[side] = e.currentTarget.value as Category)}
					/>
				</div>

				<h3 class="gf-sub">
					{label(side, cat)}
					{unitInfo.long}: {country.name} against other countries, {v.year}
				</h3>
				{#if c.rows.length}
					<RankChart
						rows={c.rows}
						chosen={country.id}
						eu={c.eu}
						format={fmt}
						{tick}
						label="{label(side, cat)} {unitInfo.long} in {v.year}, every country ranked"
					/>
				{/if}
				{#if c.missing.length}
					<p class="gf-note">No figure for {v.year}: {c.missing.join(', ')}.</p>
				{/if}
				{#if c.noUnit.length}
					<p class="gf-note">No data {unitInfo.long} for {v.year}: {c.noUnit.join(', ')}.</p>
				{/if}

				<h3 class="gf-sub">{label(side, cat)} {unitInfo.long} over the years{realNote}</h3>
				{#if trend[side].some((x) => x !== null)}
					<TrendChart
						firstYear={summary.firstYear}
						country={trend[side]}
						eu={euTrend[side]}
						year={v.year}
						{tick}
						label="{label(
							side,
							cat
						)} {unitInfo.long} for {country.name} by year, with the EU average"
					/>
					<Legend
						label="Lines"
						items={[
							{ key: 'me', label: country.name, colour: 'var(--accent)' },
							{ key: 'eu', label: 'EU average', colour: 'var(--text)', dashed: true }
						]}
					/>
				{:else}
					<p class="gf-note">
						No {lower(label(side, cat))}
						{unitInfo.long} for {country.name} in any year.
					</p>
				{/if}

				{#if side === 'spending' && cat !== 'total'}
					<h3 class="gf-sub">Inside {lower(label(side, cat))}, {v.year}</h3>
					{#if subRows.length}
						<ul class="gf-subs" data-testid="sub-functions">
							{#each subRows as r (r.id)}
								<li>
									<span class="gf-row-text"
										><span>{r.label}</span><span class="gf-num">{money(r.money)}</span></span
									>
									<span class="gf-bar" style="width: {(r.money / subMax) * 100}%"></span>
								</li>
							{/each}
						</ul>
					{:else if detailLost}
						<p class="gf-note">The breakdown could not load. Reload the page to try again.</p>
					{:else}
						<p class="gf-note">
							{country.name} publishes no breakdown of {lower(label(side, cat))} for {v.year}.
						</p>
					{/if}
				{/if}
				{#if side === 'spending' && typeRows.length}
					<h3 class="gf-sub">
						What {cat === 'total' ? 'spending' : lower(label(side, cat))} pays for, {v.year}
					</h3>
					<ul class="gf-subs" data-testid="economic-types">
						{#each typeRows as r (r.id)}
							<li>
								<span class="gf-row-text"
									><span>{r.label}</span><span class="gf-num">{money(r.money)}</span></span
								>
								<span class="gf-bar" style="width: {(r.money / typeMax) * 100}%"></span>
							</li>
						{/each}
					</ul>
				{/if}

				<SourceLine
					{country}
					blocks={[
						...blocksFor(side, cat),
						...UNIT_BLOCKS[unit],
						...(isMoney(unit) ? ['prices'] : [])
					]}
					{sources}
					{retrieved}
					flags={uniq([
						...flagWords(country, v.year, blocksFor(side, cat)),
						...unitFlags,
						...(side === 'spending' && cat !== 'total' ? subFlags : [])
					])}
				/>
			</Panel>
		{/each}

		<Panel title="Data and method">
			<Fold label="Data table" summary="{country.name} · {v.year}" data-testid="table-view">
				<div class="gf-table-wrap">
					<table>
						<thead>
							<tr>
								<th scope="col">Category</th>
								<th scope="col" class="gf-num">Amount</th>
								<th scope="col" class="gf-num">{unitInfo.label}</th>
							</tr>
						</thead>
						<tbody>
							{#each tableRows as r (r.side + r.label)}
								<tr class:gf-total={r.total}>
									<th scope="row">{r.label}</th>
									<td class="gf-num"
										>{formatMillions(
											r.side === 'balance' && r.m !== null ? Math.abs(r.m) : r.m
										)}</td
									>
									<td class="gf-num"
										>{r.m === null
											? 'no data'
											: formatValue(
													inUnit(country, r.side === 'balance' ? Math.abs(r.m) : r.m, unit, i),
													unit
												)}</td
									>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</Fold>

			{#if country.notes.length}
				<Fold
					label="Notes on {country.name}"
					summary="{country.notes.length} note{country.notes.length > 1 ? 's' : ''}"
				>
					<ul class="gf-notes">
						{#each country.notes as n (n)}<li>{n}</li>{/each}
					</ul>
				</Fold>
			{/if}

			<details class="how" id="how" data-testid="how">
				<summary>How it works</summary>
				<p>
					Figures are general government: central, state and local government and social security,
					consolidated. Revenue and spending come from Eurostat for the EU, Norway, Iceland and
					Switzerland, the OECD for the UK, and the IMF elsewhere, mapped onto seven revenue groups
					and the ten UN spending functions (COFOG).
					{noData.map((c) => c.name).join(' and ')} publish no comparable figures.
				</p>
				<p>
					Amounts are euros at each year’s exchange rate, divided by households, people or GDP. PPS
					divides by the price level, so a PPS buys the same in every country. Over the years, euros
					are in today’s prices using each country’s consumer prices. The EU average weighs each
					member by its households, people or GDP.
				</p>
				<p>
					{summary.methodNotes[0]} Each country’s figures were checked against its national statistics.
					The full method is in the
					<a href="https://github.com/migueltorrescosta/tools/blob/main/docs/government-finances.md"
						>docs</a
					>.
				</p>
			</details>
		</Panel>
	</div>
</div>

<style>
	.gf-controls {
		display: grid;
		grid-template-columns: minmax(10rem, 14rem) minmax(6rem, 8rem) 1fr;
		gap: var(--sp-3);
		align-items: end;
		margin-bottom: var(--sp-4);
	}

	@media (max-width: 720px) {
		.gf-controls {
			grid-template-columns: 1fr 7rem;
		}
		.gf-controls > :global(:last-child) {
			grid-column: 1 / -1;
		}
	}

	.gf-pickrow {
		max-width: 20rem;
		margin-bottom: var(--sp-3);
	}

	.gf-sub {
		margin: var(--sp-4) 0 var(--sp-2);
		font-size: var(--text-sm);
		font-weight: 600;
	}

	.gf-note {
		margin: var(--sp-1) 0 0;
		font-size: var(--text-xs);
		color: var(--text-muted);
	}

	.gf-subs {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: var(--sp-2);
		font-size: var(--text-sm);
	}
	.gf-row-text {
		display: flex;
		justify-content: space-between;
		gap: var(--sp-2);
	}
	.gf-bar {
		display: block;
		height: 6px;
		min-width: 2px;
		margin-top: 2px;
		border-radius: 3px;
		background: var(--data-3);
	}

	.gf-num {
		text-align: right;
		font-variant-numeric: tabular-nums;
		color: var(--text-muted);
	}

	.gf-table-wrap {
		overflow-x: auto;
		margin-bottom: var(--sp-3);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--text-sm);
	}
	th,
	td {
		text-align: left;
		padding: var(--sp-1) var(--sp-2);
		border-bottom: 1px solid var(--border);
	}
	thead th {
		color: var(--text-muted);
		font-weight: 600;
	}
	tbody th {
		font-weight: 400;
	}
	.gf-total th,
	.gf-total td {
		font-weight: 600;
		color: var(--text);
	}

	.gf-notes {
		margin: 0;
		padding-left: var(--sp-4);
		font-size: var(--text-sm);
		color: var(--text-muted);
	}
</style>
