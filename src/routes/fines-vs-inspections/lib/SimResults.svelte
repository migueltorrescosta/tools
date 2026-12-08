<!-- What a simulated run shows: lying per set, learning, reactions to fines, scores and people. -->
<script lang="ts">
	import { afterOutcome, games, learningCurves, tally } from '#lib/fines-vs-inspections/data.js';
	import { expectedScore, optimalPlay } from '#lib/fines-vs-inspections/model.js';
	import {
		BASELINE,
		type ParamSet,
		type Population,
		type SimulationResult
	} from '#lib/fines-vs-inspections/types.js';
	import { dataColour, linePath } from '#lib/plot.js';
	import { Answer, DataTable, Legend, Panel, type Column } from '#lib/ui/index.js';
	import Chart from './Chart.svelte';
	import EqFold from './EqFold.svelte';
	import { num, pct } from './format';

	let {
		result,
		sets,
		population
	}: { result: SimulationResult; sets: readonly ParamSet[]; population: Population } = $props();

	const BLOCK = 20;
	const cells = $derived(tally(result.trials));
	const info = $derived(games(cells));
	const after = $derived(afterOutcome(result.trials));
	const curves = $derived(learningCurves(result.trials, BLOCK));
	const rate = (k: number, n: number) => (n ? k / n : NaN);

	interface Row {
		[key: string]: unknown;
		label: string;
		q: number;
		F: number;
		people: number;
		kappa: number;
		observed: number;
		fined: string;
		cleared: string;
		trusted: string;
		points: number;
		optimal: number;
		regret: number;
	}

	const rows = $derived.by((): Row[] => {
		const order = [{ label: BASELINE, q: 0, F: 0 }, ...sets];
		return order.flatMap((s) => {
			const g = info.find((x) => x.game === s.label);
			if (!g) return [];
			const own =
				s.label === BASELINE ? result.people : result.people.filter((p) => p.set === s.label);
			const mine = cells.filter((c) => c.game === s.label);
			const tempting = mine.reduce((a, c) => a + c.tempting, 0);
			const beneficial = mine.reduce((a, c) => a + c.beneficial, 0);
			const total = mine.reduce((a, c) => a + c.plain + c.tempting, 0);
			const kappa = (p: (typeof own)[number]) =>
				s.label === BASELINE ? p.kappaBaseline : p.kappaSet;
			const o = (eps: number) => ({ q: g.q, F: g.F, R: g.R, eps, temptingShare: g.temptingShare });
			const optimal = own.reduce((a, p) => a + optimalPlay(o(p.eps)).score, 0) / own.length;
			const actual = own.reduce((a, p) => a + expectedScore(1, kappa(p), o(p.eps)), 0) / own.length;
			const a = after.get(s.label);
			const show = (r?: { k: number; n: number }) =>
				r && r.n ? `${pct(r.k / r.n)} of ${r.n}` : '–';
			return [
				{
					label: s.label,
					q: g.q,
					F: g.F,
					people: own.length,
					kappa: own.reduce((x, p) => x + kappa(p), 0) / own.length,
					observed: rate(beneficial, tempting),
					fined: show(a?.fined),
					cleared: show(a?.cleared),
					trusted: show(a?.trusted),
					points: mine.reduce((x, c) => x + c.points, 0) / total,
					optimal,
					regret: optimal - actual
				}
			];
		});
	});

	const enforcement = $derived(rows.filter((r) => r.label !== BASELINE));
	const best = $derived(
		enforcement.reduce<Row | null>((b, r) => (!b || r.observed < b.observed ? r : b), null)
	);
	const worst = $derived(
		enforcement.reduce<Row | null>((b, r) => (!b || r.observed > b.observed ? r : b), null)
	);
	const base = $derived(rows.find((r) => r.label === BASELINE));
	const colour = (label: string) =>
		label === BASELINE ? 'var(--text-muted)' : dataColour(sets.findIndex((s) => s.label === label));
	const yMax = $derived(
		Math.min(1, Math.max(0.2, ...rows.map((r) => Math.max(r.kappa, r.observed))) * 1.1)
	);

	const columns: Column<Row>[] = [
		{ key: 'label', label: 'Set' },
		{ key: 'q', label: 'q', align: 'right', format: (v) => num(v as number, 2) },
		{ key: 'F', label: 'F', align: 'right', format: (v) => num(v as number, 1) },
		{ key: 'kappa', label: 'True κ', align: 'right', format: (v) => pct(v as number) },
		{
			key: 'observed',
			label: 'Profit side when tempting',
			align: 'right',
			format: (v) => pct(v as number)
		},
		{ key: 'fined', label: 'After a fine', align: 'right' },
		{ key: 'cleared', label: 'After a clean inspection', align: 'right' },
		{ key: 'trusted', label: 'After no inspection', align: 'right' },
		{ key: 'points', label: 'Points per trial', align: 'right', format: (v) => num(v as number) },
		{ key: 'optimal', label: 'Optimal', align: 'right', format: (v) => num(v as number) },
		{ key: 'regret', label: 'Regret', align: 'right', format: (v) => num(v as number) }
	];
</script>

<Panel title="Results">
	<div class="results" data-testid="sim-results">
		{#if best && worst && base}
			<Answer
				headline="Lying is lowest at {best.label}: {pct(best.observed)} of tempting trials"
				data-testid="sim-answer"
			>
				Without inspection it was {pct(base.observed)}; the highest under enforcement was {pct(
					worst.observed
				)}
				at {worst.label}. These are profit-side answers on tempting trials, so they include honest
				errors.
			</Answer>
		{/if}

		<figure>
			<figcaption>Lying by inspection probability</figcaption>
			<Chart
				label="True lie probability and observed profit-side answers on tempting trials, by inspection probability"
				x={{ domain: [0, 1], title: 'inspection probability q', format: (v) => pct(v) }}
				y={{ domain: [0, yMax], title: 'share of tempting trials', format: (v) => pct(v) }}
			>
				{#snippet children({ sx, sy })}
					{#each rows as r (r.label)}
						<circle cx={sx(r.q)} cy={sy(r.kappa)} r="5" fill={colour(r.label)} />
						<circle
							cx={sx(r.q)}
							cy={sy(r.observed)}
							r="5"
							fill="none"
							stroke={colour(r.label)}
							stroke-width="2"
						/>
					{/each}
				{/snippet}
			</Chart>
			<Legend
				label="Marks"
				items={[
					{ key: 'k', label: 'filled: true κ (mean)', colour: 'var(--text)' },
					{ key: 'o', label: 'ring: observed profit-side rate', colour: 'var(--text-muted)' }
				]}
			/>
			<EqFold keys={['weighted', 'answers', 'observedRate']} summary="κ and what you observe" />
		</figure>

		<figure>
			<figcaption>Learning across the game, blocks of {BLOCK} trials</figcaption>
			<Chart
				label="Profit-side answers on tempting trials across the game, per set"
				x={{ domain: [0, population.trials], title: 'trial' }}
				y={{ domain: [0, 1], title: 'profit side when tempting', format: (v) => pct(v) }}
			>
				{#snippet children({ sx, sy })}
					{#each [...curves] as [label, blocks] (label)}
						<path
							d={linePath(
								blocks.map((_, b) => sx(b * BLOCK + BLOCK / 2)),
								blocks.map((x) => sy(rate(x.k, x.n)))
							)}
							fill="none"
							stroke={colour(label)}
							stroke-width="2"
							stroke-dasharray={label === BASELINE ? '5 4' : undefined}
						/>
					{/each}
				{/snippet}
			</Chart>
			<Legend
				label="Sets"
				items={rows.map((r) => ({
					key: r.label,
					label: r.label,
					colour: colour(r.label),
					dashed: r.label === BASELINE
				}))}
			/>
		</figure>

		<figure>
			<figcaption>Each person: baseline against their set (true κ)</figcaption>
			<Chart
				label="Each person's true lie probability in the baseline game against their set"
				x={{ domain: [0, 1], title: 'κ in the baseline game', format: (v) => pct(v) }}
				y={{ domain: [0, 1], title: 'κ in their set', format: (v) => pct(v) }}
			>
				{#snippet children({ sx, sy })}
					<line x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(1)} class="diag" />
					{#each result.people as p (p.participant)}
						<circle
							cx={sx(p.kappaBaseline)}
							cy={sy(p.kappaSet)}
							r="3.5"
							fill={colour(p.set)}
							fill-opacity="0.8"
						/>
					{/each}
				{/snippet}
			</Chart>
			<Legend
				label="Sets"
				items={sets.map((s, i) => ({ key: s.label, label: s.label, colour: dataColour(i) }))}
			/>
		</figure>

		<DataTable caption="Per set" {columns} {rows} rowKey={(r) => r.label} />
		<EqFold
			keys={['afterOutcome', 'payoff', 'score', 'regret']}
			summary="reactions, points and regret"
		/>
	</div>
</Panel>

<style>
	.results {
		display: grid;
		gap: var(--sp-4);
	}
	figure {
		margin: 0;
		display: grid;
		gap: var(--sp-1);
		min-width: 0;
	}
	figcaption {
		font-weight: 600;
		font-size: var(--text-sm);
	}
	.diag {
		stroke: var(--border-strong);
		stroke-dasharray: 4 4;
	}
</style>
