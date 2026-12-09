<!--
	Play it yourself: pull hidden Bernoulli arms, then see the arms and your regret against the
	algorithms on the same reward table.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { betaPdf, rewardTable } from '#lib/bandit/instance.js';
	import { POLICY_NAMES, type Settings } from '#lib/bandit/policies.js';
	import { gameScores, replayArms } from '#lib/bandit/simulate.js';
	import { dataColour } from '#lib/plot.js';
	import { Answer, Button, Panel } from '#lib/ui/index.js';
	import { HELP } from './help';
	import { armName } from './arms';

	let {
		seed,
		means,
		budget,
		settings,
		moves = $bindable(),
		onnewgame,
		settingsFold,
		tail
	}: {
		seed: number;
		means: readonly number[];
		budget: number;
		settings: Settings;
		/** The arms pulled so far, in order. */
		moves: number[];
		onnewgame: () => void;
		/** The game's settings line. */
		settingsFold: Snippet;
		/** How it works and References, the last lines of the box. */
		tail: Snippet;
	} = $props();

	const table = $derived(rewardTable(seed, 0, means, budget));
	const best = $derived(Math.max(...means));
	const tally = $derived.by(() => {
		const pulls = means.map(() => 0);
		const wins = means.map(() => 0);
		const rewards: number[] = [];
		for (const arm of moves) {
			const r = table[arm][pulls[arm]] ?? 0;
			pulls[arm]++;
			wins[arm] += r;
			rewards.push(r);
		}
		const regret = moves.reduce((s, arm) => s + best - means[arm], 0);
		return { pulls, wins, rewards, regret, total: wins.reduce((a, b) => a + b, 0) };
	});
	const over = $derived(moves.length >= budget);
	const last = $derived(moves.length ? moves[moves.length - 1] : null);

	function pull(arm: number) {
		if (!over) moves = [...moves, arm];
	}

	// The algorithms on the same table, averaged over replays of their own coin flips
	const scores = $derived(over ? gameScores(seed, means, budget, settings) : []);
	const ts = $derived(over ? replayArms('thompson', seed, means, budget, settings) : []);
	const beaten = $derived(scores.filter((s) => tally.regret < s.regret - 1e-9));
	const headline = $derived.by(() => {
		const r = tally.regret.toFixed(1);
		if (beaten.length === scores.length) return `Regret ${r}: you beat every algorithm`;
		if (beaten.length === 0) return `Regret ${r}: every algorithm did better`;
		return `Regret ${r}: you beat ${beaten.map((s) => POLICY_NAMES[s.id]).join(' and ')}`;
	});
	const bestArms = $derived(means.flatMap((m, i) => (m === best ? [armName(i)] : [])));

	/** A small posterior curve per arm, Beta(1 + wins, 1 + losses), scaled to its peak. */
	function curve(arm: number): string {
		const a = 1 + tally.wins[arm];
		const b = 1 + tally.pulls[arm] - tally.wins[arm];
		const xs = Array.from({ length: 61 }, (_, i) => (i + 0.5) / 61);
		const ys = xs.map((x) => betaPdf(x, a, b));
		const peak = Math.max(...ys);
		return xs
			.map(
				(x, i) => `${i ? 'L' : 'M'}${(x * 100).toFixed(1)},${(28 - (ys[i] / peak) * 26).toFixed(1)}`
			)
			.join('');
	}

	const STRIP = 6;
	const stripLabel = (who: string, arms: readonly number[]) =>
		`${who}: ` +
		means.map((_, i) => `arm ${armName(i)} ${arms.filter((a) => a === i).length} times`).join(', ');
</script>

<Panel title="Play" info={HELP.play}>
	<div class="game">
		<p class="hint">
			Pick an arm to pull it. You have {budget} pulls: win as many as you can.
		</p>
		<div class="arms" data-testid="arms">
			{#each means as mu, i (i)}
				<button
					class="arm"
					class:last={last === i}
					class:best={over && mu === best}
					style:--arm={dataColour(i)}
					onclick={() => pull(i)}
					disabled={over}
					data-testid="arm-{i}"
				>
					<span class="name"><span class="sr-only">Pull </span>Arm {armName(i)}</span>
					<svg viewBox="0 0 100 30" aria-hidden="true" class="mini">
						<path d={curve(i)} />
						{#if over}<line class="truth" x1={mu * 100} x2={mu * 100} y1="0" y2="30" />{/if}
					</svg>
					<span class="tally"
						>{tally.wins[i]}<span aria-hidden="true"> / </span><span class="sr-only">
							wins in
						</span>{tally.pulls[i]}<span class="sr-only"> pulls</span></span
					>
					{#if over}<span class="truth-text"
							><span class="sr-only">true </span>chance {mu.toFixed(2)}</span
						>{/if}
				</button>
			{/each}
		</div>
		<p class="status" role="status" data-testid="status">
			{#if moves.length === 0}
				No pulls yet.
			{:else}
				Pull {moves.length} of {budget}: arm {armName(last ?? 0)} paid {tally.rewards.at(-1)}. {tally.total}
				wins so far.
			{/if}
		</p>
		<div class="links">
			<Button variant="link" onclick={onnewgame} data-testid="new-game">New game</Button>
			{#if moves.length}
				<Button variant="link" tone="muted" onclick={() => (moves = [])} data-testid="restart"
					>Start over</Button
				>
			{/if}
		</div>

		{#if over}
			<div class="result" data-testid="result">
				<Answer {headline} level={3} data-testid="game-answer">
					Arm {bestArms.join(' and ')} was best at {best.toFixed(2)}. Each pull adds the best chance
					minus your arm’s, so regret counts choices, not luck.
				</Answer>
				<table class="scores" data-testid="scores">
					<caption class="sr-only">Your score and the algorithms’ on the same pulls</caption>
					<thead>
						<tr><th scope="col">Player</th><th scope="col">Wins</th><th scope="col">Regret</th></tr>
					</thead>
					<tbody>
						<tr class="you">
							<th scope="row">You</th><td>{tally.total}</td><td>{tally.regret.toFixed(1)}</td>
						</tr>
						{#each scores as s (s.id)}
							<tr>
								<th scope="row">{POLICY_NAMES[s.id]}</th><td>{s.wins.toFixed(1)}</td><td
									>{s.regret.toFixed(1)}</td
								>
							</tr>
						{/each}
					</tbody>
				</table>
				<p class="hint">
					The algorithms play your exact reward table: the k-th pull of an arm pays the same for
					everyone. Their scores average 200 replays of their own coin flips.
				</p>
				<div class="strips">
					{#each [{ who: 'You', arms: moves }, { who: POLICY_NAMES.thompson, arms: ts }] as row (row.who)}
						<span class="strip-label">{row.who}</span>
						<svg
							class="strip"
							viewBox="0 0 {budget * STRIP} 14"
							preserveAspectRatio="none"
							role="img"
							aria-label={stripLabel(row.who, row.arms)}
						>
							{#each row.arms as arm, t (t)}
								<rect x={t * STRIP} y="0" width={STRIP - 1} height="14" fill={dataColour(arm)} />
							{/each}
						</svg>
					{/each}
				</div>
				<ul class="key" aria-hidden="true">
					{#each means as _, i (i)}<li style:--arm={dataColour(i)}>Arm {armName(i)}</li>{/each}
				</ul>
			</div>
		{/if}
		{@render settingsFold()}
		{@render tail()}
	</div>
</Panel>

<style>
	.game {
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
	}
	.hint {
		margin: 0;
		color: var(--text-muted);
		font-size: var(--text-sm);
	}
	.arms {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(7.5rem, 1fr));
		gap: var(--sp-2);
	}
	.arm {
		display: grid;
		gap: 2px;
		justify-items: start;
		padding: var(--sp-2);
		min-height: var(--control-h);
		border: 1px solid var(--border-strong);
		border-left: 4px solid var(--arm);
		border-radius: var(--radius-sm, 6px);
		background: var(--surface);
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.arm:hover:not(:disabled) {
		background: var(--surface-2);
	}
	.arm:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.arm:disabled {
		cursor: default;
	}
	.arm.last {
		box-shadow: inset 0 0 0 1px var(--arm);
	}
	.arm.best {
		border-color: var(--success);
		border-left-color: var(--arm);
	}
	.name {
		font-weight: 600;
	}
	.mini {
		width: 100%;
		height: 30px;
	}
	.mini path {
		fill: none;
		stroke: var(--arm);
		stroke-width: 2;
		vector-effect: non-scaling-stroke;
	}
	.mini .truth {
		stroke: var(--text);
		stroke-width: 2;
		vector-effect: non-scaling-stroke;
	}
	.tally,
	.truth-text {
		font-variant-numeric: tabular-nums;
		font-size: var(--text-sm);
	}
	.truth-text {
		color: var(--text-muted);
	}
	.status {
		margin: 0;
		font-variant-numeric: tabular-nums;
	}
	.links {
		display: flex;
		gap: var(--sp-3);
		flex-wrap: wrap;
	}
	.result {
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
	}
	.scores {
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
		width: max-content;
		max-width: 100%;
	}
	.scores th,
	.scores td {
		padding: 4px 12px 4px 0;
		text-align: left;
		border-bottom: 1px solid var(--border);
	}
	.scores td {
		text-align: right;
	}
	.scores thead th:not(:first-child) {
		text-align: right;
	}
	.you {
		font-weight: 700;
	}
	.strips {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: var(--sp-1) var(--sp-2);
		align-items: center;
		font-size: var(--text-sm);
	}
	.strip {
		width: 100%;
		height: 14px;
	}
	.key {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-1) var(--sp-3);
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
	.key li::before {
		content: '';
		display: inline-block;
		width: 10px;
		height: 10px;
		margin-right: 4px;
		background: var(--arm);
		vertical-align: -1px;
	}
</style>
