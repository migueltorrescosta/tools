<!--
	One run, a pull at a time: each arm's Beta posterior, its true chance, and the value the chosen
	algorithm ranks it by.
-->
<script lang="ts">
	import { onDestroy, type Snippet } from 'svelte';
	import { betaPdf, rewardTable } from '#lib/bandit/instance.js';
	import {
		POLICIES,
		POLICY_NAMES,
		Player,
		type Decision,
		type PolicyId,
		type Settings
	} from '#lib/bandit/policies.js';
	import { policyPrng } from '#lib/bandit/simulate.js';
	import { dataColour, linePath } from '#lib/plot.js';
	import { Button, Panel, SegmentedControl } from '#lib/ui/index.js';
	import { armName } from './arms';
	import Frame from './Frame.svelte';
	import { HELP } from './help';

	let {
		seed,
		means,
		horizon,
		settings,
		watch = $bindable(),
		tail
	}: {
		seed: number;
		means: readonly number[];
		horizon: number;
		settings: Settings;
		watch: PolicyId;
		tail: Snippet;
	} = $props();

	interface Snapshot {
		pulls: number[];
		wins: number[];
		t: number;
		regret: number;
		decision: Decision | null;
		reward: number | null;
	}
	let player: Player | null = null;
	let view = $state.raw<Snapshot | null>(null);
	let playing = $state(false);
	let timer: ReturnType<typeof setInterval> | undefined;

	function snap(decision: Decision | null, reward: number | null) {
		if (!player) return;
		view = {
			pulls: [...player.counts.pulls],
			wins: [...player.counts.wins],
			t: player.t,
			regret: player.regret,
			decision,
			reward
		};
	}

	function reset() {
		stop();
		const s = { ...settings };
		player = new Player(
			watch,
			[...means],
			rewardTable(seed, 0, means, horizon),
			s,
			policyPrng(seed, watch, 0)
		);
		snap(null, null);
	}
	$effect(reset);

	function step(n = 1) {
		if (!player) return;
		let last: { decision: Decision; reward: number } | null = null;
		for (let i = 0; i < n && player.t < horizon; i++) last = player.step();
		if (last) snap(last.decision, last.reward);
		if (player.t >= horizon) stop();
	}
	function stop() {
		playing = false;
		clearInterval(timer);
	}
	function toggle() {
		if (playing) return stop();
		playing = true;
		timer = setInterval(() => step(), 250);
	}
	onDestroy(stop);

	const done = $derived(view !== null && view.t >= horizon);
	const XS = Array.from({ length: 121 }, (_, i) => (i + 0.5) / 121);
	const curves = $derived(
		view
			? means.map((_, i) => {
					const a = settings.alpha + view!.wins[i];
					const b = settings.beta + view!.pulls[i] - view!.wins[i];
					const ys = XS.map((x) => betaPdf(x, a, b));
					const peak = Math.max(...ys) || 1;
					return { ys: ys.map((y) => y / peak), a, b, peak };
				})
			: []
	);
	/** Where a decision value sits: on the arm's curve, clamped to [0, 1]. */
	function marker(i: number, v: number) {
		const x = Math.min(1, Math.max(0, v));
		const c = curves[i];
		const y = x > 0 && x < 1 ? betaPdf(x, c.a, c.b) / c.peak : 0;
		return { x, y };
	}
	const valueText = (v: number) => (v === Infinity ? 'untried' : v.toFixed(3));
	const what: Record<PolicyId, string> = {
		thompson: 'sampled chance',
		ucb: 'upper bound',
		greedy: 'mean so far',
		uniform: ''
	};
	const story = $derived.by(() => {
		if (!view?.decision) return 'No pulls yet. Step or play to watch it choose.';
		const d = view.decision;
		const arm = armName(d.arm);
		const why =
			watch === 'uniform'
				? 'at random'
				: watch === 'greedy' && d.explored
					? 'at random (exploring)'
					: `for its highest ${what[watch]}`;
		return `Pull ${view.t}: picked arm ${arm} ${why}, which paid ${view.reward}. Regret so far ${view.regret.toFixed(1)}.`;
	});
	const chartLabel = $derived(
		`Posterior of each arm after ${view?.t ?? 0} pulls of ${POLICY_NAMES[watch]}. ` +
			means
				.map(
					(m, i) =>
						`Arm ${armName(i)}: ${view?.wins[i] ?? 0} wins in ${view?.pulls[i] ?? 0} pulls, true chance ${m.toFixed(2)}`
				)
				.join('; ')
	);
</script>

<Panel title="Inside one run" info={HELP.posterior}>
	<div class="post" data-testid="posterior">
		<SegmentedControl
			legend="Algorithm"
			options={POLICIES.map((id) => ({ value: id, label: POLICY_NAMES[id] }))}
			bind:value={watch}
		/>
		<div class="buttons">
			<Button onclick={toggle} disabled={done} data-testid="play"
				>{playing ? 'Pause' : 'Play'}</Button
			>
			<Button onclick={() => step()} disabled={done || playing} data-testid="step">Step</Button>
			<Button onclick={() => step(100)} disabled={done || playing} data-testid="step-100"
				>+100 pulls</Button
			>
			<Button variant="link" tone="muted" onclick={reset} data-testid="reset">Start over</Button>
		</div>
		<p class="story" aria-live={playing ? "off" : "polite"} data-testid="story">{story}</p>
		<Frame
			x={{ domain: [0, 1], title: 'Chance of paying' }}
			y={{ domain: [0, 1.05], title: 'Belief', format: () => '' }}
			label={chartLabel}
			height={220}
		>
			{#snippet children({ sx, sy, box })}
				{#each curves as c, i (i)}
					<path
						class="curve"
						class:picked={view?.decision?.arm === i}
						d={linePath(
							XS.map(sx),
							c.ys.map((y) => sy(y))
						)}
						stroke={dataColour(i)}
					/>
					<line
						class="truth"
						x1={sx(means[i])}
						x2={sx(means[i])}
						y1={box.bottom}
						y2={box.bottom - 10}
						stroke={dataColour(i)}
					/>
				{/each}
				{#if view?.decision?.values}
					{#each view.decision.values as v, i (i)}
						{@const m = marker(i, v)}
						<circle
							class="dot"
							cx={sx(m.x)}
							cy={sy(m.y)}
							r={view.decision.arm === i ? 6 : 4}
							fill={dataColour(i)}
						/>
					{/each}
				{/if}
			{/snippet}
		</Frame>
		<table class="arms-table" data-testid="posterior-table">
			<caption class="sr-only">Each arm in this run</caption>
			<thead>
				<tr>
					<th scope="col">Arm</th>
					<th scope="col">Pulls</th>
					<th scope="col">Wins</th>
					<th scope="col">True</th>
					{#if watch !== 'uniform'}<th scope="col">{what[watch]}</th>{/if}
				</tr>
			</thead>
			<tbody>
				{#each means as m, i (i)}
					<tr class:picked={view?.decision?.arm === i}>
						<th scope="row"
							><span class="swatch" style:background={dataColour(i)}></span>{armName(i)}</th
						>
						<td>{view?.pulls[i] ?? 0}</td>
						<td>{view?.wins[i] ?? 0}</td>
						<td>{m.toFixed(2)}</td>
						{#if watch !== 'uniform'}<td
								>{view?.decision?.values ? valueText(view.decision.values[i]) : '–'}</td
							>{/if}
					</tr>
				{/each}
			</tbody>
		</table>
		{@render tail()}
	</div>
</Panel>

<style>
	.post {
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-1);
		align-items: center;
	}
	.story {
		margin: 0;
		min-height: 3em;
		font-variant-numeric: tabular-nums;
	}
	.curve {
		fill: none;
		stroke-width: 1.5;
	}
	.curve.picked {
		stroke-width: 3;
	}
	.truth {
		stroke-width: 3;
	}
	.dot {
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.arms-table {
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
		width: max-content;
		max-width: 100%;
		font-size: var(--text-sm);
	}
	.arms-table th,
	.arms-table td {
		padding: 3px 12px 3px 0;
		text-align: right;
		border-bottom: 1px solid var(--border);
	}
	.arms-table th:first-child {
		text-align: left;
	}
	tr.picked {
		font-weight: 700;
	}
	.swatch {
		display: inline-block;
		width: 10px;
		height: 10px;
		margin-right: 6px;
	}
</style>
