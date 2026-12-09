<!-- One round revealed: everyone's gift, smallest first, who went out and how the pot split. -->
<script lang="ts">
	import type { RoundRecord } from '#lib/liars-game/engine.js';
	import { percent, yen } from './format';

	let {
		record,
		round,
		names,
		colours
	}: { record: RoundRecord; round: number; names: readonly string[]; colours: readonly string[] } =
		$props();

	const rows = $derived(
		record.gifts
			.map((g, seat) => ({ seat, gift: g, wealth: record.wealthBefore[seat] }))
			.filter((r): r is { seat: number; gift: number; wealth: number } => r.gift !== null)
			.sort((a, b) => a.gift - b.gift || a.seat - b.seat)
	);
	const top = $derived(Math.max(1, ...rows.map((r) => r.wealth)));
	const survivors = $derived(rows.length - 1);
	const leftover = $derived(record.pot - record.share * survivors);
	const outName = $derived(names[record.eliminated]);
	const isYou = $derived(outName === 'You');
</script>

<section class="reveal" aria-labelledby="reveal-{round}" data-testid="reveal">
	<h3 id="reveal-{round}">Round {round} revealed</h3>
	<ol class="bars">
		{#each rows as r (r.seat)}
			<li class:out={r.seat === record.eliminated}>
				<span class="name">{names[r.seat]}</span>
				<span class="track" aria-hidden="true">
					<span class="bar" style:width="{(r.gift / top) * 100}%" style:background={colours[r.seat]}
					></span>
				</span>
				<span class="value"
					>{yen(r.gift)}
					<span class="share"
						>({r.wealth > 0 ? percent(r.gift / r.wealth, 0) : '0%'} of {yen(r.wealth)})</span
					>{#if r.seat === record.eliminated}<strong class="tag">out</strong>{/if}</span
				>
			</li>
		{/each}
	</ol>
	<p class="pot" data-testid="pot">
		{outName} gave least{record.tied.length > 1
			? ` (tied with ${record.tied.length - 1} other${record.tied.length > 2 ? 's' : ''}, drawn at random)`
			: ''} and {isYou ? 'are' : 'is'} out. {isYou ? 'Your' : 'Their'} whole {yen(
			record.wealthBefore[record.eliminated]
		)} joins the pot: {yen(record.pot)}, or {yen(record.share)} to each of {survivors}{leftover
			? `, plus 1¢ to ${leftover} of them drawn at random`
			: ''}.
	</p>
</section>

<style>
	.reveal {
		display: grid;
		gap: var(--sp-2);
	}
	h3 {
		margin: 0;
		font-size: var(--text-md);
		font-weight: 600;
	}
	.bars {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--sp-1);
	}
	li {
		display: grid;
		grid-template-columns: minmax(6rem, 10rem) minmax(3rem, 1fr);
		grid-template-areas: 'name track' 'value value';
		gap: 2px var(--sp-2);
		align-items: center;
		font-size: var(--text-sm);
	}
	@media (min-width: 40rem) {
		li {
			grid-template-columns: 10rem minmax(4rem, 1fr) 14rem;
			grid-template-areas: 'name track value';
		}
	}
	.name {
		grid-area: name;
		overflow-wrap: anywhere;
	}
	.track {
		grid-area: track;
		height: 12px;
		background: var(--sunken);
		border-radius: var(--radius-sm);
		overflow: hidden;
	}
	.bar {
		display: block;
		height: 100%;
	}
	.value {
		grid-area: value;
		font-variant-numeric: tabular-nums;
	}
	.share {
		color: var(--text-muted);
	}
	.tag {
		margin-left: 0.4em;
	}
	.out .name,
	.tag {
		color: var(--danger-text);
		font-weight: 600;
	}
	.pot {
		margin: 0;
	}
</style>
