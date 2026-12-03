<script lang="ts">
	// Head to head as a scorecard: one row per option, best record first, with
	// a chip for each rival it beats (✓), ties (=) or loses to (✗) and the
	// share of voters on its side. Options that beat each other in a circle
	// are named under the list. After Equal Vote's Ranked Robin results.
	import type { Matrix } from '#lib/rank-vote/charts.js';
	import { Info } from '#lib/ui/index.js';
	import { HELP } from './help.js';

	let { matrix, names }: { matrix: Matrix; names: string[] } = $props();

	const EPS = 1e-9;
	type Chip = { rival: number; share: number; kind: 'win' | 'tie' | 'loss' };
	let rows = $derived(
		matrix.order.map((i) => {
			const chips: Chip[] = matrix.order
				.filter((j) => j !== i && matrix.share[i][j] !== null)
				.map((j) => {
					const share = matrix.share[i][j]!;
					const kind = Math.abs(share - 0.5) < EPS ? 'tie' : share > 0.5 ? 'win' : 'loss';
					return { rival: j, share, kind };
				});
			const order = { win: 0, tie: 1, loss: 2 };
			chips.sort((a, b) => order[a.kind] - order[b.kind] || b.share - a.share);
			const count = (k: Chip['kind']) => chips.filter((c) => c.kind === k).length;
			return { index: i, chips, wins: count('win'), ties: count('tie'), losses: count('loss') };
		})
	);
	/** The option that beats every other, if any. */
	let champion = $derived(
		rows.find((r) => r.wins === names.length - 1 && names.length > 1)?.index ?? null
	);
	/** Groups of options that beat each other in a circle (strongly connected, two or more). */
	let circles = $derived.by(() => {
		const n = names.length;
		const reach = Array.from({ length: n }, (_, i) =>
			Array.from({ length: n }, (_, j) => i === j || (matrix.share[i][j] ?? 0) > 0.5 + EPS)
		);
		for (let k = 0; k < n; k++)
			for (let i = 0; i < n; i++)
				for (let j = 0; j < n; j++) if (reach[i][k] && reach[k][j]) reach[i][j] = true;
		const seen = new Set<number>();
		const out: number[][] = [];
		for (const i of matrix.order) {
			if (seen.has(i)) continue;
			const group = matrix.order.filter((j) => reach[i][j] && reach[j][i]);
			for (const j of group) seen.add(j);
			if (group.length > 1) out.push(group);
		}
		return out;
	});
	const pct = (s: number) => `${Math.round(s * 100)}%`;
	const list = (idx: number[]) =>
		idx.length < 2
			? idx.map((i) => names[i]).join('')
			: `${idx
					.slice(0, -1)
					.map((i) => names[i])
					.join(', ')} and ${names[idx[idx.length - 1]]}`;
	/** Deeper blue for wider wins: 50% pale, 100% full. */
	const fill = (c: Chip) =>
		c.kind === 'win'
			? `color-mix(in oklab, var(--data-1) ${Math.round(12 + 36 * (c.share - 0.5) * 2)}%, var(--surface))`
			: c.kind === 'tie'
				? 'var(--surface-2)'
				: 'transparent';
</script>

<figure class="rv-scorecard">
	<figcaption>Head to head <Info topic={HELP.headToHead} /></figcaption>
	<ol aria-label="Head to head">
		{#each rows as row (row.index)}
			<li>
				<div class="head">
					<strong>{names[row.index]}</strong>
					<span class="record"
						>{row.wins} won · {#if row.ties}{row.ties} tied ·
						{/if}{row.losses} lost</span
					>
					{#if row.index === champion}<span class="badge">Beats every other option</span>{/if}
				</div>
				<ul class="chips" aria-label="{names[row.index]} against each rival">
					{#each row.chips as c (c.rival)}
						<li class="chip {c.kind}" style:background={fill(c)}>
							<span aria-hidden="true">{c.kind === 'win' ? '✓' : c.kind === 'tie' ? '=' : '✗'}</span
							>
							<span class="sr-only"
								>{c.kind === 'win' ? 'beats' : c.kind === 'tie' ? 'ties' : 'loses to'}</span
							>
							{names[c.rival]}
							<span class="share">{pct(c.share)}</span>
						</li>
					{/each}
				</ul>
			</li>
		{/each}
	</ol>
	{#each circles as group (group.join())}
		<p class="note">
			No one among {list(group)} beats all the others: they beat each other in a circle.
		</p>
	{/each}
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
	ol,
	.chips {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	ol {
		display: grid;
		gap: var(--sp-2);
	}
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--sp-2);
		font-size: var(--text-sm);
	}
	.record {
		color: var(--text-muted);
		font-size: var(--text-xs);
		font-variant-numeric: tabular-nums;
	}
	.badge {
		font-size: var(--text-xs);
		color: var(--text);
		border: 1px solid var(--data-1);
		border-radius: 999px;
		padding: 0 var(--sp-2);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-1);
		margin-top: var(--sp-1);
	}
	.chip {
		display: inline-flex;
		align-items: baseline;
		gap: 0.3em;
		font-size: var(--text-xs);
		padding: 1px var(--sp-2);
		border-radius: 999px;
		border: 1px solid transparent;
		color: var(--text);
	}
	.chip.loss {
		border-color: color-mix(in oklab, var(--data-4) 70%, var(--surface));
	}
	.chip.tie {
		border-color: var(--border);
	}
	.share {
		color: var(--text-muted);
		font-variant-numeric: tabular-nums;
	}
	.note {
		margin: 0;
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
</style>
