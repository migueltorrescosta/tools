<script lang="ts">
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import summaryJson from './data/summary.json';
	import sourcesJson from './data/sources/sources.json';
	import {
		Answer,
		Button,
		Fold,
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
		SUB_FUNCTIONS,
		type Detail,
		type SourceInfo,
		type Summary
	} from '#lib/government-finances/schema.js';
	import {
		UNITS,
		at,
		decodeState,
		defaultYear,
		encodeState,
		euAverage,
		flagWords,
		flows as flowsOf,
		formatMillions,
		formatTick,
		formatValue,
		guessCountry,
		inUnit,
		moneySeries,
		overTime,
		per100,
		ranking,
		toCsv,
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
	const withData = summary.countries.filter((c) => yearsWithData(summary, c).length > 0);
	const noData = summary.countries.filter((c) => yearsWithData(summary, c).length === 0);
	const byId = new Map(summary.countries.map((c) => [c.id, c]));
	const START: ViewState = {
		country: FALLBACK_COUNTRY,
		year: defaultYear(summary, byId.get(FALLBACK_COUNTRY)!)!,
		unit: 'household',
		revenue: 'total',
		spending: 'total'
	};

	let v = $state<ViewState>({ ...START });

	const country = $derived(byId.get(v.country)!);
	const i = $derived(v.year - summary.firstYear);
	const years = $derived(yearsWithData(summary, country));

	const countryOptions = [...withData]
		.sort((a, b) => a.name.localeCompare(b.name))
		.map((c) => ({ value: c.id, label: c.name }));
	const yearOptions = $derived(
		[...years].reverse().map((y) => ({ value: String(y), label: String(y) }))
	);

	function setCountry(id: string) {
		const c = byId.get(id)!;
		const ys = yearsWithData(summary, c);
		v.country = id;
		if (!ys.includes(v.year)) v.year = defaultYear(summary, c) ?? v.year;
	}

	// The unit can't apply in a year without its denominator (households, mostly): amounts then
	// show as "of every €100" and the answer offers per person.
	const unitWorks = $derived(inUnit(country, 1, v.unit, i) !== null);
	const unitLong = $derived(UNITS.find((u) => u.value === v.unit)!.long);
	const fmt = (x: number) => formatValue(x, v.unit);
	const tick = (x: number) => formatTick(x, v.unit);

	const flows = $derived(flowsOf(summary, country, i));
	const sankeyFormat = $derived((m: number) =>
		unitWorks
			? fmt(inUnit(country, m, v.unit, i)!)
			: `€${Math.round(per100(m, flows?.total ?? 1))} of €100`
	);

	const revenue = $derived(at(country.money.revenue, i));
	const spending = $derived(at(country.money.spending, i));
	const balance = $derived(
		at(country.money.balance, i) ??
			(revenue !== null && spending !== null ? revenue - spending : null)
	);
	const biggestUse = $derived(flows?.uses.find((n) => !n.balance && !n.rest));
	const biggestSource = $derived(flows?.sources.find((n) => !n.balance && !n.rest));

	const headline = $derived(
		unitWorks && spending !== null
			? `${fmt(inUnit(country, spending, v.unit, i)!)} spent ${v.unit === 'gdp' ? 'as a share of GDP' : unitLong}`
			: `No ${v.unit === 'household' ? 'household count' : 'data for this unit'} for ${country.name} in ${v.year}`
	);

	const sentence = $derived.by(() => {
		if (revenue === null || spending === null || balance === null) return '';
		const u = (m: number) => fmt(inUnit(country, m, v.unit, i)!);
		const per = v.unit === 'gdp' ? '' : ` ${unitLong}`;
		const bal =
			balance < 0
				? `, so it borrowed ${u(-balance)}`
				: balance > 0
					? `, a surplus of ${u(balance)}`
					: '';
		const most =
			biggestUse && biggestSource && flows
				? ` ${biggestUse.label} took €${Math.round(per100(biggestUse.value, flows.total))} of every €100; ${biggestSource.label.toLowerCase()} brought in the most.`
				: '';
		return `In ${v.year}, ${country.name}’s government collected ${u(revenue)}${per}${bal}.${most}`;
	});

	function pick(side: Side, id: string) {
		v[side] = (v[side] === id ? 'total' : id) as Category;
	}

	const categoryOptions = (side: Side) => [
		{ value: 'total', label: side === 'revenue' ? 'Total revenue' : 'Total spending' },
		...(side === 'revenue' ? summary.revenueGroups : summary.functions).map((x) => ({
			value: x.id as string,
			label: x.label
		}))
	];
	const label = (side: Side, cat: Category) =>
		categoryOptions(side).find((o) => o.value === cat)!.label;

	const blocksFor = (side: Side, cat: Category) =>
		cat === 'total' ? [side] : [side === 'revenue' ? 'revenueGroups' : 'functions'];
	const unitBlocks = $derived(
		v.unit === 'household'
			? ['households']
			: v.unit === 'gdp'
				? ['gdp']
				: v.unit === 'pps'
					? ['population', 'priceLevel']
					: ['population']
	);

	function compare(side: Side, cat: Category) {
		const r = ranking(summary, side, cat, v.unit, i);
		const t = overTime(summary, country, side, cat, v.unit);
		return { ...r, eu: euAverage(summary, side, cat, v.unit, i), trend: t };
	}
	const rev = $derived(compare('revenue', v.revenue));
	const spe = $derived(compare('spending', v.spending));
	const realNote = $derived(
		v.unit === 'household' || v.unit === 'person'
			? `, in ${country.denominators.pricesBase ?? summary.lastYear} euros`
			: ''
	);

	// Sub-functions load with the country's detail file when a spending function is picked.
	const detailFiles = import.meta.glob<Detail>('./data/detail/*.json', { import: 'default' });
	let detail = $state<Detail | null>(null);
	$effect(() => {
		const id = v.country;
		if (v.spending === 'total') return;
		const load = detailFiles[`./data/detail/${id}.json`];
		if (!load) return;
		load().then((d) => {
			if (v.country === id) detail = d;
		});
	});
	const subRows = $derived.by(() => {
		if (v.spending === 'total' || !detail || detail.id !== v.country) return [];
		return SUB_FUNCTIONS.filter((f) => f.id.startsWith(v.spending))
			.map((f) => ({ ...f, money: at(detail!.functions[f.id], i) }))
			.filter((f): f is typeof f & { money: number } => f.money !== null && f.money > 0)
			.sort((a, b) => b.money - a.money);
	});
	const subMax = $derived(Math.max(1, ...subRows.map((r) => r.money)));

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
		const q = new URLSearchParams(window.location.search);
		const guessed = guessCountry(
			navigator.languages ?? [navigator.language],
			withData.map((c) => c.id),
			FALLBACK_COUNTRY
		);
		const start = {
			...START,
			country: guessed,
			year: defaultYear(summary, byId.get(guessed)!) ?? START.year
		};
		v = decodeState(summary, q, start);
		hydrated = true;
		const t = setTimeout(() => (routerReady = true));
		return () => clearTimeout(t);
	});

	function reset() {
		v = { ...START };
	}

	function downloadCsv() {
		const blob = new Blob([toCsv(summary, country, i, v.unit)], { type: 'text/csv' });
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = `government-finances-${country.id}-${v.year}.csv`;
		a.click();
		URL.revokeObjectURL(a.href);
	}

	const tableRows = $derived([
		{ side: 'Revenue', label: 'Total revenue', m: revenue, total: true },
		...summary.revenueGroups.map((g) => ({
			side: 'Revenue',
			label: g.label,
			m: at(country.money.revenueGroups[g.id], i),
			total: false
		})),
		{ side: 'Spending', label: 'Total spending', m: spending, total: true },
		...summary.functions.map((f) => ({
			side: 'Spending',
			label: f.label,
			m: at(moneySeries(country, 'spending', f.id), i),
			total: false
		})),
		{
			side: 'Balance',
			label: balance !== null && balance < 0 ? 'Deficit' : 'Surplus',
			m: balance,
			total: true
		}
	]);
</script>

<div class="container" data-hydrated={hydrated || undefined}>
	<PageHeader path="/government-finances">
		{#snippet actions()}<ShareActions
				url={shareUrl}
				onClear={reset}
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
					options={UNITS}
					bind:value={v.unit as Unit}
					info={HELP.unit}
				/>
			</div>

			<Answer {headline} data-testid="answer">
				{#if !unitWorks}
					Amounts below show how each €100 is raised and spent.
					<Button variant="link" onclick={() => (v.unit = 'person')}>Show per person</Button>
				{:else}
					{sentence}
				{/if}
			</Answer>

			{#if flows}
				<Sankey
					{flows}
					format={sankeyFormat}
					selected={{ revenue: v.revenue, spending: v.spending }}
					onselect={pick}
				/>
			{/if}
			<SourceLine
				{country}
				blocks={[
					'revenue',
					'revenueGroups',
					'spending',
					'functions',
					...(unitWorks ? unitBlocks : [])
				]}
				{sources}
				{retrieved}
				flags={flagWords(country, v.year, [
					'revenue',
					'revenueGroups',
					'spending',
					'functions',
					'balance'
				])}
			/>
		</Panel>

		{#each [['revenue', rev], ['spending', spe]] as const as [side, c] (side)}
			{@const cat = v[side]}
			<Panel title={side === 'revenue' ? 'Revenue' : 'Spending'} info={HELP.compare}>
				<div class="gf-pickrow">
					<Select
						label={side === 'revenue' ? 'Revenue category' : 'Spending category'}
						options={categoryOptions(side)}
						value={cat as string}
						onchange={(e) => (v[side] = e.currentTarget.value as Category)}
					/>
				</div>

				<h3 class="gf-sub">
					{label(side, cat)}
					{unitLong}: {country.name} against other countries, {v.year}
				</h3>
				{#if c.rows.length}
					<RankChart
						rows={c.rows}
						chosen={country.id}
						eu={c.eu}
						format={fmt}
						{tick}
						label="{label(side, cat)} {unitLong} in {v.year}, every country ranked"
					/>
				{/if}
				{#if c.missing.length}
					<p class="gf-note">No data for {v.year}: {c.missing.join(', ')}.</p>
				{/if}

				<h3 class="gf-sub">{label(side, cat)} {unitLong} over the years{realNote}</h3>
				{#if c.trend.country.some((x) => x !== null)}
					<TrendChart
						firstYear={summary.firstYear}
						country={c.trend.country}
						eu={c.trend.eu}
						year={v.year}
						format={tick}
						label="{label(side, cat)} {unitLong} for {country.name} by year, with the EU average"
					/>
					<ul class="gf-keys" aria-label="Lines">
						<li>
							<svg width="18" height="10" aria-hidden="true"
								><line x1="1" x2="17" y1="5" y2="5" class="k-me" /></svg
							>{country.name}
						</li>
						<li>
							<svg width="18" height="10" aria-hidden="true"
								><line x1="1" x2="17" y1="5" y2="5" class="k-eu" /></svg
							>EU average
						</li>
					</ul>
				{:else}
					<p class="gf-note">
						No {label(side, cat).toLowerCase()}
						{unitLong} for {country.name} in any year.
					</p>
				{/if}

				{#if side === 'spending' && cat !== 'total'}
					<h3 class="gf-sub">Inside {label(side, cat).toLowerCase()}, {v.year}</h3>
					{#if subRows.length}
						<ul class="gf-subs" data-testid="sub-functions">
							{#each subRows as r (r.id)}
								<li>
									<span class="gf-row-text"
										><span>{r.label}</span><span class="gf-num"
											>{unitWorks
												? fmt(inUnit(country, r.money, v.unit, i)!)
												: formatMillions(r.money)}</span
										></span
									>
									<span class="gf-bar" style="width: {(r.money / subMax) * 100}%"></span>
								</li>
							{/each}
						</ul>
					{:else}
						<p class="gf-note">
							{country.name} publishes no breakdown of {label(side, cat).toLowerCase()} for {v.year}.
						</p>
					{/if}
				{/if}

				<SourceLine
					{country}
					blocks={[
						...blocksFor(side, cat),
						...unitBlocks,
						...(v.unit === 'household' || v.unit === 'person' ? ['prices'] : [])
					]}
					{sources}
					{retrieved}
					flags={flagWords(country, v.year, blocksFor(side, cat))}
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
								<th scope="col" class="gf-num">{UNITS.find((u) => u.value === v.unit)!.label}</th>
							</tr>
						</thead>
						<tbody>
							{#each tableRows as r (r.side + r.label)}
								<tr class:gf-total={r.total}>
									<th scope="row">{r.label}</th>
									<td class="gf-num">{formatMillions(r.m)}</td>
									<td class="gf-num"
										>{r.m === null
											? 'no data'
											: formatValue(inUnit(country, r.m, v.unit, i), v.unit)}</td
									>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<Button size="sm" onclick={downloadCsv}>Download CSV</Button>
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

	.gf-keys {
		display: flex;
		gap: var(--sp-4);
		margin: var(--sp-1) 0 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
	.gf-keys li {
		display: inline-flex;
		align-items: center;
		gap: var(--sp-1);
	}
	.k-me {
		stroke: var(--accent);
		stroke-width: 3;
	}
	.k-eu {
		stroke: var(--text);
		stroke-width: 1.5;
		stroke-dasharray: 4 3;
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
