<!-- What a fit shows: which set deters most, the weighted-EV parameters, the queries, and each person. -->
<script lang="ts">
	import type { GameInfo } from '#lib/fines-vs-inspections/data.js';
	import type { Draws, FitInput } from '#lib/fines-vs-inspections/mcmc.js';
	import {
		countAbove,
		deterMore,
		diagnostics,
		expectedScores,
		people,
		predictiveCheck,
		regret,
		setRows,
		summarise
	} from '#lib/fines-vs-inspections/posterior.js';
	import type { TruePerson } from '#lib/fines-vs-inspections/types.js';
	import { dataColour } from '#lib/plot.js';
	import {
		Alert,
		Answer,
		DataTable,
		Fold,
		Legend,
		NumberInput,
		Panel,
		Select,
		type Column
	} from '#lib/ui/index.js';
	import Chart from './Chart.svelte';
	import EqFold from './EqFold.svelte';
	import { num, numRange, pct, pctRange } from './format';
	import { HELP } from './help';

	let {
		descriptive,
		structural,
		input,
		info,
		excludedCount,
		truth
	}: {
		descriptive: Draws;
		structural: Draws;
		input: FitInput;
		info: readonly GameInfo[];
		excludedCount: number;
		/** The simulated latents, when the data came from a simulation. */
		truth?: { people: readonly TruePerson[]; kappa: ReadonlyMap<string, number> };
	} = $props();

	const sets = $derived(setRows(descriptive, input));
	const fitted = $derived(setRows(structural, input));
	const enforcement = $derived(sets.slice(1));
	const ranked = $derived([...enforcement].sort((a, b) => a.kappa.mean - b.kappa.mean));
	const bestIndex = $derived(sets.indexOf(ranked[0]));
	const secondIndex = $derived(ranked[1] ? sets.indexOf(ranked[1]) : -1);
	const colour = (j: number) => (j === 0 ? 'var(--text-muted)' : dataColour(j - 1));
	const yMax = $derived(Math.min(1, Math.max(0.2, ...sets.map((s) => s.kappa.hi)) * 1.15));

	const beta = $derived(summarise(structural.beta));
	const gamma = $derived(summarise(structural.gamma));
	const delta = $derived(summarise(structural.delta));
	const gammaAbove1 = $derived(
		structural.gamma.reduce((a, g) => a + +(g > 1), 0) / structural.gamma.length
	);

	// Query: how many people have κ above a threshold.
	let threshold = $state(20);
	let where = $state<string>('own');
	const whereOptions = $derived([
		{ value: 'own', label: 'In their own set' },
		{ value: 'baseline', label: 'In the baseline game' },
		...enforcement.map((s, i) => ({ value: String(i + 1), label: `Only people in ${s.label}` }))
	]);
	const counts = $derived.by(() => {
		const x = threshold / 100;
		if (!(x > 0 && x < 1)) return null;
		if (where === 'baseline') return countAbove(descriptive, input, x, 'baseline');
		if (where === 'own') return countAbove(descriptive, input, x, 'set');
		return countAbove(descriptive, input, x, 'set', Number(where));
	});
	const group = $derived(
		where === 'own' || where === 'baseline'
			? input.people.length
			: input.cells.filter((c) => c.set === Number(where)).length
	);
	const countSummary = $derived(counts ? summarise(counts) : null);
	const histogram = $derived.by(() => {
		if (!counts) return [];
		const m = new Map<number, number>();
		for (const c of counts) m.set(c, (m.get(c) ?? 0) + 1);
		return [...m].sort((a, b) => a[0] - b[0]).map(([v, n]) => ({ v, p: n / counts.length }));
	});

	// Compare two sets.
	let a = $state('1');
	let b = $state('2');
	const setOptions = $derived(
		enforcement.map((s, i) => ({ value: String(i + 1), label: s.label }))
	);
	const pDeter = $derived(a !== b ? deterMore(descriptive, Number(a), Number(b)) : NaN);

	const scores = $derived(expectedScores(descriptive, input, info));
	const persons = $derived(people(descriptive, input));
	const regrets = $derived(regret(persons, input, info));
	const checks = $derived(predictiveCheck(descriptive, input));
	const inside = $derived(
		checks.filter((c) => c.observed >= c.predicted.lo && c.observed <= c.predicted.hi).length /
			checks.length
	);
	const diag = $derived([diagnostics(descriptive), diagnostics(structural)]);
	const truePerson = $derived(new Map(truth?.people.map((p) => [p.participant, p]) ?? []));

	interface ScoreRow {
		[key: string]: unknown;
		label: string;
		kappa: string;
		fittedKappa: string;
		points: string;
		regret: string;
	}
	const scoreRows = $derived(
		sets.map((s, j) => {
			const mine = persons
				.map((p, i) => ({ p, r: regrets[i] }))
				.filter(({ p }) => p.set === s.label);
			return {
				label: s.label,
				kappa: pctRange(s.kappa),
				fittedKappa: pctRange(fitted[j].kappa),
				points: numRange(scores[j]),
				regret: mine.length ? num(mine.reduce((x, m) => x + m.r, 0) / mine.length) : '–'
			};
		})
	);
	const scoreColumns: Column<ScoreRow>[] = [
		{ key: 'label', label: 'Set' },
		{ key: 'kappa', label: 'Typical κ, free per set', align: 'right' },
		{ key: 'fittedKappa', label: 'Typical κ, weighted EV', align: 'right' },
		{ key: 'points', label: 'Expected points per trial', align: 'right' },
		{ key: 'regret', label: 'Mean regret', align: 'right' }
	];
	interface PersonTableRow {
		[key: string]: unknown;
		participant: string;
		set: string;
		base: string;
		own: string;
		eps: string;
	}
	const personRows = $derived(
		persons.map((p) => ({
			participant: p.participant,
			set: p.set,
			base: pctRange(p.kappaBaseline),
			own: pctRange(p.kappaSet),
			eps: pctRange(p.eps)
		}))
	);
	const personColumns: Column<PersonTableRow>[] = [
		{ key: 'participant', label: 'Participant' },
		{ key: 'set', label: 'Set' },
		{ key: 'base', label: 'κ baseline', align: 'right' },
		{ key: 'own', label: 'κ in set', align: 'right' },
		{ key: 'eps', label: 'Honest errors ε', align: 'right' }
	];
	const setIndex = (label: string) => sets.findIndex((s) => s.label === label);
</script>

<Panel title="Answers">
	<div class="stack" data-testid="fit-results">
		{#if ranked[0]}
			<Answer
				headline="{ranked[0].label} deters most: typical κ {pct(ranked[0].kappa.mean)}"
				data-testid="fit-answer"
			>
				Its 90% interval is {pct(ranked[0].kappa.lo)} to {pct(ranked[0].kappa.hi)}, against {pctRange(
					sets[0].kappa
				)}
				without inspection.
				{#if secondIndex > 0}It beats {sets[secondIndex].label} in {pct(
						deterMore(descriptive, bestIndex, secondIndex)
					)}
					of posterior draws.{/if}
			</Answer>
		{/if}

		<figure>
			<figcaption>Typical lie probability per set</figcaption>
			<Chart
				label="Typical lie probability per set with 90% intervals, free per set and from the weighted-EV model"
				x={{ domain: [0, 1], title: 'inspection probability q', format: (v) => pct(v) }}
				y={{ domain: [0, yMax], title: 'typical κ', format: (v) => pct(v) }}
			>
				{#snippet children({ sx, sy })}
					{#each sets as s, j (s.label)}
						<line
							x1={sx(s.q) - 5}
							x2={sx(s.q) - 5}
							y1={sy(s.kappa.lo)}
							y2={sy(s.kappa.hi)}
							stroke={colour(j)}
							stroke-width="2"
						/>
						<circle cx={sx(s.q) - 5} cy={sy(s.kappa.mean)} r="5" fill={colour(j)} />
						<line
							x1={sx(s.q) + 5}
							x2={sx(s.q) + 5}
							y1={sy(fitted[j].kappa.lo)}
							y2={sy(fitted[j].kappa.hi)}
							stroke={colour(j)}
							stroke-width="1.5"
						/>
						<circle
							cx={sx(s.q) + 5}
							cy={sy(fitted[j].kappa.mean)}
							r="5"
							fill="var(--surface)"
							stroke={colour(j)}
							stroke-width="2"
						/>
						{#if truth?.kappa.has(s.label)}
							{@const t = truth.kappa.get(s.label)!}
							<path
								d="M{sx(s.q) - 4},{sy(t) - 4}l8,8m0,-8l-8,8"
								stroke="var(--text)"
								stroke-width="1.5"
							/>
						{/if}
					{/each}
				{/snippet}
			</Chart>
			<Legend
				label="Marks"
				items={[
					{ key: 'f', label: 'filled: free per set', colour: 'var(--text)' },
					{ key: 'w', label: 'ring: weighted-EV model', colour: 'var(--text-muted)' },
					...(truth ? [{ key: 't', label: '×: simulated truth', colour: 'var(--text)' }] : [])
				]}
			/>
			<EqFold
				keys={['answers', 'hierarchy', 'weighted', 'populationKappa']}
				summary="κ, ε and the population"
			/>
		</figure>

		<section aria-labelledby="wev-heading">
			<h3 id="wev-heading">Weighted-EV model</h3>
			<p>
				β {numRange(beta, 3)} per point, γ {numRange(gamma)}, δ {numRange(delta)}. γ is above 1 in
				{pct(gammaAbove1)} of draws{gammaAbove1 > 0.9
					? ': frequent inspection deters more than an equal-value large fine'
					: gammaAbove1 < 0.1
						? ': large rare fines deter more than frequent small ones'
						: ''}.
			</p>
			<EqFold
				keys={['structural', 'weight', 'isoDeterrence']}
				summary="β, γ, δ and the break-even line"
			/>
		</section>

		<section aria-labelledby="query-heading" class="query">
			<h3 id="query-heading">How many people cheat often?</h3>
			<div class="inputs">
				<NumberInput
					label="κ above (%)"
					value={threshold}
					onchange={(v) => (threshold = v)}
					info={HELP.query}
				/>
				<Select label="Where" options={whereOptions} bind:value={where} />
			</div>
			{#if countSummary}
				<p data-testid="count-answer">
					<strong>{num(countSummary.mean, 1)} of {group}</strong> people have κ above {threshold}%;
					90% interval
					{countSummary.lo} to {countSummary.hi}.
				</p>
				<Chart
					height={180}
					label="Posterior distribution of the number of people above the threshold"
					x={{
						domain: [Math.max(0, countSummary.lo - 6), countSummary.hi + 6],
						title: 'people above the threshold'
					}}
					y={{
						domain: [0, Math.max(...histogram.map((h) => h.p)) * 1.1],
						title: 'probability',
						format: (v) => pct(v)
					}}
				>
					{#snippet children({ sx, sy })}
						{#each histogram as h (h.v)}
							<rect
								x={sx(h.v - 0.4)}
								width={sx(h.v + 0.4) - sx(h.v - 0.4)}
								y={sy(h.p)}
								height={sy(0) - sy(h.p)}
								fill="var(--data-1)"
							/>
						{/each}
					{/snippet}
				</Chart>
			{:else}
				<p class="problem">Enter a threshold between 0 and 100.</p>
			{/if}
			<EqFold keys={['countAbove']} summary="a count per draw" />
		</section>

		{#if setOptions.length > 1}
			<section aria-labelledby="compare-heading">
				<h3 id="compare-heading">Does one set deter more than another?</h3>
				<div class="inputs">
					<Select label="Set A" options={setOptions} bind:value={a} />
					<Select label="Set B" options={setOptions} bind:value={b} />
				</div>
				<p data-testid="compare-answer">
					{#if a === b}Pick two different sets.{:else}<strong>{pct(pDeter)}</strong> chance that
						{sets[Number(a)].label} lowers lying more than {sets[Number(b)].label}.{/if}
				</p>
				<EqFold keys={['deterMore']} summary="share of draws" />
			</section>
		{/if}

		<DataTable caption="Per set" columns={scoreColumns} rows={scoreRows} rowKey={(r) => r.label} />
		<EqFold keys={['populationKappa', 'score', 'regret']} summary="typical κ, points and regret" />
	</div>
</Panel>

<Panel title="People and checks">
	<div class="stack">
		<figure>
			{#if truth}
				<figcaption>Recovery: each person's true κ in their set against the estimate</figcaption>
				<Chart
					label="True against estimated lie probability per person, with 90% intervals"
					x={{ domain: [0, 1], title: 'true κ in their set', format: (v) => pct(v) }}
					y={{ domain: [0, 1], title: 'estimated κ', format: (v) => pct(v) }}
				>
					{#snippet children({ sx, sy })}
						<line x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(1)} class="diag" />
						{#each persons as p (p.participant)}
							{@const t = truePerson.get(p.participant)}
							{#if t}
								<line
									x1={sx(t.kappaSet)}
									x2={sx(t.kappaSet)}
									y1={sy(p.kappaSet.lo)}
									y2={sy(p.kappaSet.hi)}
									stroke={colour(setIndex(p.set))}
									stroke-opacity="0.35"
								/>
								<circle
									cx={sx(t.kappaSet)}
									cy={sy(p.kappaSet.mean)}
									r="3"
									fill={colour(setIndex(p.set))}
								/>
							{/if}
						{/each}
					{/snippet}
				</Chart>
			{:else}
				<figcaption>Each person: baseline against their set (estimates)</figcaption>
				<Chart
					label="Estimated lie probability per person, baseline against their set"
					x={{ domain: [0, 1], title: 'κ in the baseline game', format: (v) => pct(v) }}
					y={{ domain: [0, 1], title: 'κ in their set', format: (v) => pct(v) }}
				>
					{#snippet children({ sx, sy })}
						<line x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(1)} class="diag" />
						{#each persons as p (p.participant)}
							<circle
								cx={sx(p.kappaBaseline.mean)}
								cy={sy(p.kappaSet.mean)}
								r="3.5"
								fill={colour(setIndex(p.set))}
							/>
						{/each}
					{/snippet}
				</Chart>
			{/if}
			<Legend
				label="Sets"
				items={enforcement.map((s, i) => ({ key: s.label, label: s.label, colour: dataColour(i) }))}
			/>
		</figure>

		<figure>
			<figcaption>Predictive check: {pct(inside)} of people inside their 90% interval</figcaption>
			<Chart
				label="Observed against replayed profit-side answers on tempting trials, per person"
				x={{ domain: [0, 1], title: 'observed rate', format: (v) => pct(v) }}
				y={{ domain: [0, 1], title: 'replayed rate (90%)', format: (v) => pct(v) }}
			>
				{#snippet children({ sx, sy })}
					<line x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(1)} class="diag" />
					{#each checks as c (c.participant)}
						{@const ok = c.observed >= c.predicted.lo && c.observed <= c.predicted.hi}
						<line
							x1={sx(c.observed / c.tempting)}
							x2={sx(c.observed / c.tempting)}
							y1={sy(c.predicted.lo / c.tempting)}
							y2={sy(c.predicted.hi / c.tempting)}
							stroke={ok ? 'var(--data-1)' : 'var(--danger)'}
							stroke-opacity="0.5"
						/>
						<circle
							cx={sx(c.observed / c.tempting)}
							cy={sy(c.predicted.mean / c.tempting)}
							r="2.5"
							fill={ok ? 'var(--data-1)' : 'var(--danger)'}
						/>
					{/each}
				{/snippet}
			</Chart>
			<EqFold keys={['check']} summary="replayed data" />
		</figure>

		<div class="diag-line" data-testid="diagnostics">
			{#if diag.every((d) => d.ok)}
				<Alert tone="success" live={false}>
					Chains agree: worst R̂ {num(Math.max(diag[0].worstRhat, diag[1].worstRhat), 3)}, smallest
					ESS
					{Math.round(Math.min(diag[0].minEss, diag[1].minEss))}.
				</Alert>
			{:else}
				<Alert tone="warning" live={false}>
					Chains disagree (worst R̂ {num(Math.max(diag[0].worstRhat, diag[1].worstRhat), 3)},
					smallest ESS
					{Math.round(Math.min(diag[0].minEss, diag[1].minEss))}). Add warm-up or draws and run
					again.
				</Alert>
			{/if}
			{#if excludedCount}<p>{excludedCount} careless participants were left out.</p>{/if}
			<EqFold keys={['rhat', 'exclusion']} summary="R̂ and exclusions" />
		</div>

		<Fold label="Every person" summary="{persons.length} people">
			<DataTable
				caption="Every person"
				hideCaption
				columns={personColumns}
				rows={personRows}
				rowKey={(r) => r.participant}
			/>
		</Fold>
	</div>
</Panel>

<style>
	.stack {
		display: grid;
		gap: var(--sp-4);
	}
	figure {
		margin: 0;
		display: grid;
		gap: var(--sp-1);
		min-width: 0;
	}
	figcaption,
	h3 {
		font-weight: 600;
		font-size: var(--text-sm);
		margin: 0;
	}
	section {
		display: grid;
		gap: var(--sp-1);
	}
	section p {
		margin: 0;
	}
	.inputs {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-2);
	}
	.diag {
		stroke: var(--border-strong);
		stroke-dasharray: 4 4;
	}
	.problem {
		color: var(--danger);
	}
	.diag-line p {
		margin: var(--sp-1) 0 0;
	}
</style>
