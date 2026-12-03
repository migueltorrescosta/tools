<script lang="ts">
	// Every pair: each cell is the share of voters preferring the row's option
	// to the column's. Blue cells are wins, vermillion losses, plain ones even.
	import type { Matrix } from '#lib/rank-vote/charts.js';

	let { matrix, choices }: { matrix: Matrix; choices: string[] } = $props();

	const colour = (s: number | null) => {
		if (s === null) return 'transparent';
		const d = Math.abs(s - 0.5) * 2;
		if (d < 0.02) return 'var(--surface-2)';
		const hue = s > 0.5 ? 'var(--data-1)' : 'var(--data-4)';
		return `color-mix(in oklab, ${hue} ${Math.round(15 + 45 * d)}%, var(--surface))`;
	};
	const pct = (s: number | null) => (s === null ? '' : `${Math.round(s * 100)}%`);
</script>

<figure class="rv-matrix">
	<figcaption>Every pair: share preferring the row to the column</figcaption>
	<div class="scroll">
		<table aria-label="Every pair">
			<thead>
				<tr>
					<td></td>
					{#each matrix.order as j, k (j)}
						<th scope="col" aria-label={choices[j]}>{k + 1}</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each matrix.order as i, k (i)}
					<tr>
						<th scope="row">{k + 1}. {choices[i]}</th>
						{#each matrix.order as j (j)}
							{@const s = matrix.share[i][j]}
							<td
								style:background={colour(s)}
								aria-label={s === null
									? undefined
									: `${choices[i]} over ${choices[j]}: ${pct(s)}, ${matrix.votes[i][j]} voters`}
								>{pct(s)}</td
							>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</figure>

<style>
	figure {
		margin: 0;
		display: grid;
		gap: var(--sp-1);
		min-width: 0;
	}
	figcaption {
		font-size: var(--text-sm);
		font-weight: 600;
	}
	.scroll {
		overflow-x: auto;
	}
	table {
		border-collapse: separate;
		border-spacing: 2px;
		font-size: var(--text-xs);
		font-variant-numeric: tabular-nums;
	}
	th {
		font-weight: 500;
		color: var(--text-muted);
	}
	th[scope='row'] {
		text-align: left;
		padding-right: var(--sp-1);
		color: var(--text);
		max-width: 10rem;
		overflow-wrap: anywhere;
	}
	td {
		text-align: center;
		min-width: 2.6rem;
		padding: var(--sp-1) 0;
		border-radius: 4px;
		color: var(--text);
	}
</style>
