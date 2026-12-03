<script lang="ts">
	// The votes themselves, before any counting method: who voters put first
	// (or approved, or scored), and how each pair of choices fares head to head.
	import type { Profile } from '#lib/rank-vote/ballots.js';
	import { headToHead, meritProfile, voteBars } from '#lib/rank-vote/charts.js';
	import Bars from './Bars.svelte';
	import Scorecard from './Scorecard.svelte';
	import Merit from './Merit.svelte';

	/** Most options the head-to-head scorecard shows: past this its rows grow too long. */
	const SCORECARD_MAX = 12;

	let { profile }: { profile: Profile } = $props();
	let bars = $derived(voteBars(profile));
	let pairs = $derived(
		profile.kind !== 'approval' &&
			profile.kind !== 'choice' &&
			profile.choices.length <= SCORECARD_MAX
			? headToHead(profile)
			: null
	);
	let merit = $derived(
		profile.kind === 'score'
			? meritProfile(
					profile,
					bars.bars.map((b) => b.index)
				)
			: null
	);
</script>

<div class="rv-charts">
	<Bars chart={bars} />
	{#if merit}<Merit profile={merit} />{/if}
	{#if pairs}<Scorecard matrix={pairs} names={profile.choices} />{/if}
</div>

<style>
	.rv-charts {
		display: grid;
		gap: var(--sp-4);
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
		align-items: start;
	}
</style>
