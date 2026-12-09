<!-- What the algebra says about the game, each claim with a one-click demonstration. -->
<script lang="ts" module>
	export type Demo = 'conformists' | 'notebook';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Button, Panel } from '#lib/ui/index.js';

	let { ontry, tail }: { ontry: (demo: Demo) => void; tail?: Snippet } = $props();
</script>

<Panel title="Why it plays this way">
	<div class="analysis" data-testid="analysis">
		<ol class="claims">
			<li>
				<strong>Money is conserved, and gaps are what you kept.</strong> The pot goes back to the survivors,
				so the total stays ¥100 per player. Every survivor gets the same share, so after a round the gap
				between two survivors equals the gap between what they kept, give or take a leftover cent. Give
				everything and you become the poorest survivor.
			</li>
			<li>
				<strong>With two left, go all in.</strong> The bigger gift wins, and nobody can give more than
				they have, so the richer player wins.
			</li>
			<li>
				<strong>Three equal players: the middle giver wins.</strong> The smallest giver is out, and of
				the two left, the one who gave less kept more and wins the final, unless a leftover cent evens
				them. If all three give the same, nobody gains by moving.
			</li>
			<li>
				<strong>1¢ more than the poorest is the safe gift.</strong> Nobody can give more than they
				have, so giving 1¢ more than the poorest other player's wealth means you survive the round,
				at the least cost. When everyone does this, the poorest goes out each round and the richest
				after round 1 wins. So round 1 is a race to be second smallest, and when everyone gives the
				same, giving more or less than the rest loses.
				<Button variant="link" onclick={() => ontry('conformists')} data-testid="try-conformists"
					>Play five bots that give half, then 1¢ above the poorest</Button
				>
			</li>
			<li>
				<strong>Lasting long is not winning.</strong> In the notebook's tournament, the bot that
				always gives everything outlasts most others but never wins: once anyone keeps more than
				nothing, it ends each round as the poorest survivor. That's why the leaderboard ranks by win
				rate.
				<Button variant="link" onclick={() => ontry('notebook')} data-testid="try-notebook"
					>Run the notebook's tournament</Button
				>
			</li>
		</ol>
		{@render tail?.()}
	</div>
</Panel>

<style>
	.claims {
		margin: 0;
		padding-left: 1.4em;
		display: grid;
		gap: var(--sp-2);
		max-width: 48rem;
	}
	.claims :global(.ui-btn) {
		margin-right: var(--sp-2);
	}
</style>
