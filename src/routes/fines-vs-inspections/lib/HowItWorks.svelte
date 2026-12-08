<details class="how" id="how" data-testid="how">
	<summary>How it works</summary>
	<p>
		Each participant knows which side pays. They say which side has more dots, and the profit side
		pays unless an inspection finds the answer wrong, which costs the fine. They play a game without
		inspection, then one parameter set. Weighted EV lies at a rate set by the value of a lie, with
		inspections weighted by γ and δ. Learner updates its value of lying after each lie. Because it
		only learns from lies it tells, one large fine can stop it lying for good: the hot stove effect.
	</p>
	<p>
		Estimate separates honest errors from lies. Wrong answers on trials where the truth pays can
		only be errors; extra profit-side answers where it doesn't are lies. A hierarchical model gives
		each person a baseline lying rate and each set a shift, sampled by MCMC in your browser. A
		second fit ties the shifts to β, γ and δ.
	</p>
	<p>
		The equations sit under each result, and the details in the
		<a href="https://github.com/migueltorrescosta/tools/blob/main/docs/fines-vs-inspections.md"
			>docs</a
		>.
	</p>
</details>
