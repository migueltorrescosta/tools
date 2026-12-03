<script lang="ts">
	// Several seats, laid out like one winner: who fills the seats under most
	// STV rules, the rules grouped by who they elect, and one rule's full count.
	import { tick } from 'svelte';
	import { Answer, Button, Field, Info, Panel, SegmentedControl, Select } from '#lib/ui/index.js';
	import type { Profile } from '#lib/rank-vote/ballots.js';
	import { fmt } from '#lib/rank-vote/methods.js';
	import { STV_RULES, stv, type StvQuota } from '#lib/rank-vote/stv.js';
	import Rounds from './Rounds.svelte';
	import { HELP } from './help.js';

	let { profile }: { profile: Profile } = $props();

	const n = $derived(profile.choices.length);
	const names = (idx: number[]) => {
		const list = idx.map((i) => profile.choices[i]);
		return list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;
	};

	let seatsInput = $state<number | null>(null);
	let seats = $derived(Math.max(1, Math.min(n - 1, Math.round(seatsInput ?? profile.seats ?? 2))));
	let counts = $derived(
		STV_RULES.map((rule) => ({ rule, result: stv(profile, { seats, ...rule }) }))
	);

	// Elected sets, each with the rules that elect it, most rules first
	let groups = $derived.by(() => {
		const bySet = new Map<string, { elected: number[]; rules: typeof counts }>();
		for (const c of counts) {
			const elected = [...c.result.elected].sort((a, b) => a - b);
			const key = elected.join(',');
			const g = bySet.get(key) ?? { elected, rules: [] };
			g.rules.push(c);
			bySet.set(key, g);
		}
		return [...bySet.values()].sort((a, b) => b.rules.length - a.rules.length);
	});
	let answer = $derived.by(() => {
		const [top, next] = groups;
		if (!top) return null;
		if (next && next.rules.length === top.rules.length)
			return {
				headline: 'The rules disagree',
				detail: `No set of ${seats} is elected by more STV rules than any other.`
			};
		const agree = top.rules.length === STV_RULES.length;
		return {
			headline: `${names(top.elected)} ${seats === 1 ? 'wins' : 'win'}`,
			detail: agree
				? `Every STV rule fills the ${seats === 1 ? 'seat' : `${seats} seats`} this way.`
				: `${top.rules.length} of ${STV_RULES.length} STV rules fill the ${seats === 1 ? 'seat' : `${seats} seats`} this way.`
		};
	});

	let shown = $state(STV_RULES[0].id);
	let quota = $state<StvQuota>('droop');
	const QUOTAS = [
		{ value: 'droop', label: 'Droop' },
		{ value: 'hare', label: 'Hare' }
	] as const;
	let count = $derived.by(() => {
		const c = counts.find((x) => x.rule.id === shown) ?? counts[0];
		return quota === 'droop'
			? c
			: { rule: c.rule, result: stv(profile, { seats, transfer: c.rule.transfer, quota }) };
	});
	let countBox = $state<HTMLElement>();
	async function show(id: string) {
		shown = id;
		await tick();
		countBox?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}
</script>

<Panel>
	<div class="stack">
		<Field label="Seats" info={HELP.stv}>
			{#snippet children(props)}
				<input
					class="control rv-seats"
					type="number"
					min="1"
					max={n - 1}
					{...props}
					value={seats}
					oninput={(e) => (seatsInput = e.currentTarget.valueAsNumber || null)}
				/>
			{/snippet}
		</Field>
		{#if answer}
			<Answer headline={answer.headline} level={3}>
				<span role="status" data-testid="seats-answer">{answer.detail}</span>
			</Answer>
		{/if}
		<section class="stack" aria-labelledby="rv-rules-title">
			<h4 id="rv-rules-title">Who each STV rule elects</h4>
			<ul class="rv-winners" aria-label="Elected by rule">
				{#each groups as g (g.rules[0].rule.id)}
					<li>
						<strong>{names(g.elected)}</strong>
						<span class="rv-count">· {g.rules.length} of {STV_RULES.length} rules</span>
						<span class="rv-method-links">
							{#each g.rules as c, k (c.rule.id)}<Button
									variant="link"
									tooltip="Show the full count"
									onclick={() => show(c.rule.id)}>{c.rule.name}</Button
								>{k < g.rules.length - 1 ? ', ' : ''}{/each}
						</span>
					</li>
				{/each}
			</ul>
		</section>
	</div>
</Panel>

<div bind:this={countBox} class="rv-anchor">
	<Panel title="Count by rule" level={3}>
		<div class="stack">
			<div class="rv-rule-controls">
				<Select
					label="Show the count for"
					options={STV_RULES.map((r) => ({ value: r.id, label: r.name }))}
					bind:value={shown}
				/>
				<SegmentedControl legend="Quota" options={QUOTAS} bind:value={quota} />
			</div>
			<p class="rv-note">
				{quota === 'droop' ? 'Droop' : 'Hare'} quota {fmt(count.result.quota)}.
				<a href={count.rule.ref} target="_blank" rel="noopener">How {count.rule.name} works</a>
			</p>
			<p data-testid="stv-elected">Elected: {names(count.result.elected)}</p>
			{#if count.result.orderTieBreak}
				<p class="rv-note">
					A tie for last place was broken by the order the choices are listed in.
				</p>
			{/if}
			<Rounds
				choices={profile.choices}
				rounds={count.result.rounds}
				line={() => ({ value: count.result.quota, label: 'Quota' })}
				caption="{count.rule.name} per round"
			/>
		</div>
	</Panel>
</div>

<style>
	h4 {
		margin: 0;
		font-size: var(--text-base);
	}

	.rv-rule-controls {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-2);
		align-items: end;
	}

	.rv-rule-controls > :global(:first-child) {
		flex: 1 1 14rem;
	}

	.rv-seats {
		max-width: 6rem;
	}

	.rv-winners {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--sp-2);
	}

	.rv-count {
		color: var(--text-muted);
		font-size: var(--text-sm);
	}

	.rv-method-links {
		display: block;
		font-size: var(--text-sm);
	}

	.rv-anchor {
		scroll-margin-top: var(--sp-5);
	}

	.rv-note {
		margin: 0;
		font-size: var(--text-xs);
		color: var(--text-muted);
	}

	p {
		margin: 0;
	}
</style>
