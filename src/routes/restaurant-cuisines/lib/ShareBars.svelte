<!--
	One line per row: name, bar, share and, with `average`, the average as a mark on the bar and
	a number. Each row is a button that picks it. Lists inside a parent grid with the same four
	columns line up with each other (`subgrid`); on a phone the name sits above its bar.
-->
<script lang="ts">
	import { formatShare } from '#lib/restaurant-cuisines/data.js';

	let {
		rows,
		chosen,
		onpick,
		max,
		label,
		columns = 1
	}: {
		rows: readonly { id: string; label: string; share: number; average?: number }[];
		chosen: string;
		onpick: (id: string) => void;
		/** The share that fills the bar, so two lists can keep one scale. */
		max: number;
		/** Names the list for screen readers. */
		label: string;
		/** Spread the rows over this many columns, read one column after the other. */
		columns?: 1 | 2;
	} = $props();

	const perColumn = $derived(Math.ceil(rows.length / columns));
	const parts = $derived(
		Array.from({ length: columns }, (_, i) =>
			rows.slice(i * perColumn, (i + 1) * perColumn)
		).filter((part) => part.length)
	);
</script>

<div class="lists" class:own={columns > 1}>
	{#each parts as part, i (i)}
		<ol start={i * perColumn + 1} aria-label={i ? `${label}, continued` : label}>
			{#each part as r (r.id)}
				<li>
					<button type="button" aria-pressed={r.id === chosen} onclick={() => onpick(r.id)}>
						<span class="name">{r.label}</span>
						<span class="track">
							<span class="bar" style="width: {(r.share / max) * 100}%"></span>
							{#if r.average !== undefined}
								<span class="mark" style="left: {(r.average / max) * 100}%"></span>
							{/if}
						</span>
						<span class="num">{formatShare(r.share)}</span>
						{#if r.average !== undefined}
							<span class="num avg"
								><span class="sr-only">, average </span>{formatShare(r.average)}</span
							>
						{/if}
					</button>
				</li>
			{/each}
		</ol>
	{/each}
</div>

<style>
	.lists,
	ol,
	li,
	button {
		display: grid;
		grid-column: 1 / -1;
		grid-template-columns: subgrid;
	}
	/* Not in a parent grid: the lists sit beside each other, each with its own columns. */
	.lists.own {
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
		column-gap: var(--sp-5);
	}
	.own ol {
		grid-column: auto;
		grid-template-columns: minmax(auto, 9.5rem) minmax(40px, 1fr) minmax(2.6em, auto);
		column-gap: var(--sp-2);
	}
	ol {
		align-content: start;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
	}
	button {
		align-items: center;
		min-height: var(--row, 36px);
		margin: 0 -6px;
		padding: 0 5px;
		border: 1px solid transparent;
		border-radius: var(--radius-sm);
		background: none;
		color: var(--text);
		line-height: 1.2;
		text-align: left;
		cursor: pointer;
	}
	button:hover {
		background: var(--surface-2);
	}
	button[aria-pressed='true'] {
		border-color: var(--accent);
		background: var(--accent-bg);
	}
	button[aria-pressed='true'] .name {
		font-weight: 600;
	}
	.name {
		overflow-wrap: anywhere;
	}
	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.avg {
		min-width: 2.6em;
		color: var(--text-muted);
	}
	.track {
		position: relative;
		display: block;
		height: 10px;
	}
	.bar {
		display: block;
		height: 100%;
		min-width: 2px;
		border-radius: 0 3px 3px 0;
		background: var(--data-1);
	}
	.mark {
		position: absolute;
		top: -3px;
		width: 2px;
		height: 16px;
		background: var(--text);
		box-shadow: 0 0 0 1px var(--surface);
	}

	@media (pointer: coarse) {
		button {
			min-height: max(var(--row, 40px), 40px);
		}
	}
	@media (max-width: 40rem) {
		.lists:not(.own) button,
		.own ol {
			grid-template-columns: minmax(0, 1fr) auto auto;
			column-gap: var(--sp-2);
		}
		.own button {
			grid-template-columns: subgrid;
		}
		button {
			align-content: center;
			row-gap: 3px;
			min-height: 40px;
		}
		.track {
			grid-row: 2;
			grid-column: 1 / -1;
			height: 6px;
		}
		.mark {
			top: -2px;
			height: 10px;
		}
	}
</style>
