<details class="how" id="how" data-testid="how">
	<summary>How it works</summary>
	<p>
		Money is kept in whole cents. Each round every player still in gives an amount from 0 to all
		they have, in secret. The smallest gift is out; an exact tie is drawn at random from the seed.
		The eliminated player's whole wealth replaces their gift in the pot, and the pot is split
		equally among the rest. Cents that don't divide go one each to survivors drawn at random.
	</p>
	<p>
		Bots answer with a share of their own wealth, rounded to the cent. A tournament plays the same
		roster many times in a background thread. Win rate is the share of games a copy wins; mean
		position scales the round a copy went out to run from 0 (first out) to 1 (the winner). The ± is
		one standard error.
	</p>
	<p>
		Ported from a 2025 notebook, with two bots fixed: "Slightly less" and "Hrna ox" returned amounts
		in yen where a share was expected, so they always gave everything. Details in the
		<a href="https://github.com/migueltorrescosta/tools/blob/main/docs/liars-game.md">docs</a>.
	</p>
</details>
