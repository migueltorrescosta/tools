<!-- A tournament's outcome: the leader, the leaderboard and who survives how long. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { botName } from '#lib/liars-game/bots.js';
	import { summarise, type Entry, type TournamentResult } from '#lib/liars-game/tournament.js';
	import { dataColour } from '#lib/plot.js';
	import { Answer, DataTable, Info, Panel, type Column } from '#lib/ui/index.js';
	import { HELP } from './help';
	import LineChart from './LineChart.svelte';
	import { percent } from './format';

	let {
		result,
		entries,
		tail
	}: { result: TournamentResult; entries: readonly Entry[]; tail?: Snippet } = $props();

	interface Row extends Record<string, unknown> {
		k: number;
		rank: number;
		name: string;
		copies: number;
		win: string;
		position: string;
		winRate: number;
	}

	const names = $derived.by(() => {
		const base = entries.map((e) => botName(e.spec));
		// Two entries with the same name get a number each
		return base.map((n, k) =>
			base.filter((m) => m === n).length > 1
				? `${n} (${base.slice(0, k + 1).filter((m) => m === n).length})`
				: n
		);
	});
	const summaries = $derived(result.tallies.map((t) => summarise(t, result.players)));
	const rows = $derived(
		summaries
			.map((s, k) => ({
				k,
				name: names[k],
				copies: entries[k].copies,
				winRate: s.winRate,
				meanPosition: s.meanPosition,
				win: `${percent(s.winRate)} ± ${percent(s.winSe)}`,
				position: `${s.meanPosition.toFixed(3)} ± ${s.positionSe.toFixed(3)}`
			}))
			.sort((a, b) => b.winRate - a.winRate || b.meanPosition - a.meanPosition)
			.map((r, i) => ({ ...r, rank: i + 1 }) as Row)
	);
	const columns: Column<Row>[] = [
		{ key: 'rank', label: '#', align: 'right' },
		{ key: 'name', label: 'Bot' },
		{ key: 'copies', label: 'Copies', align: 'right' },
		{ key: 'win', label: 'Win rate', align: 'right' },
		{ key: 'position', label: 'Mean position', align: 'right' }
	];
	const best = $derived(rows[0]);
	const series = $derived(
		summaries.map((s, k) => ({
			key: k,
			label: names[k],
			colour: dataColour(k),
			values: s.survival,
			dashed: k >= 12
		}))
	);
</script>

<Panel title="Results">
	<div class="results" data-testid="results">
		<Answer headline="{best.name} wins most: {percent(best.winRate)} of games per copy">
			Over {result.games.toLocaleString('en')} games of {result.players} players. A copy of a bot that
			is no better than the rest would win {percent(1 / result.players)}.
		</Answer>
		<div class="head">
			<h3>Leaderboard</h3>
			<Info topic={HELP.ranking} />
		</div>
		<div data-testid="leaderboard">
			<DataTable
				caption="Leaderboard, by win rate"
				hideCaption
				{columns}
				{rows}
				rowKey={(r) => r.k}
			/>
		</div>
		<h3>Survival</h3>
		<LineChart
			{series}
			rounds={result.players - 1}
			yMax={1}
			xTitle="Rounds played"
			yTitle="Share still in"
			label="Share of each bot's copies still in after each round. The last point is the win rate."
			legend="Bots"
			format={(v) => percent(v, 0)}
		/>
		{@render tail?.()}
	</div>
</Panel>

<style>
	.results {
		display: grid;
		gap: var(--sp-3);
		min-width: 0;
	}
	.head {
		display: flex;
		align-items: center;
		gap: var(--sp-1);
	}
	h3 {
		margin: 0;
		font-size: var(--text-md);
		font-weight: 600;
	}
</style>
