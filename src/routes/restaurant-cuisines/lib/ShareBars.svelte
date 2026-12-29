<!--
	One line per row: name, bar and share. Each row is a button that picks it; on a phone the name
	sits above its bar. A short window shows the first rows only.
-->
<script lang="ts">
	import { formatShare } from '#lib/restaurant-cuisines/data.js';

	let {
		rows,
		chosen,
		onpick,
		label
	}: {
		/** Largest first; the first fills its bar. `note` follows the name, muted. */
		rows: readonly { id: string; label: string; note?: string; share: number }[];
		chosen: string;
		onpick: (id: string) => void;
		/** Names the list for screen readers. */
		label: string;
	} = $props();

	const max = $derived(rows[0]?.share || 1);
</script>

<ol aria-label={label}>
	{#each rows as r (r.id)}
		<li>
			<button type="button" aria-pressed={r.id === chosen} onclick={() => onpick(r.id)}>
				<span class="name"
					>{r.label}{#if r.note}<span class="note">{r.note}</span>{/if}</span
				>
				<span class="track"><span class="bar" style="width: {(r.share / max) * 100}%"></span></span>
				<span class="num">{formatShare(r.share)}</span>
			</button>
		</li>
	{/each}
</ol>

<style>
	ol {
		display: grid;
		grid-template-columns: fit-content(56%) minmax(40px, 1fr) auto;
		align-content: start;
		column-gap: var(--sp-2);
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
	}
	li,
	button {
		display: grid;
		grid-column: 1 / -1;
		grid-template-columns: subgrid;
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
	.note {
		margin-left: 0.5em;
		font-weight: 400;
		color: var(--text-muted);
	}
	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.track {
		height: 10px;
	}
	.bar {
		display: block;
		height: 100%;
		min-width: 2px;
		border-radius: 0 3px 3px 0;
		background: var(--data-1);
	}

	@media (min-width: 64rem) and (max-height: 62rem) {
		li:nth-child(n + 9) {
			display: none;
		}
	}
	@media (min-width: 64rem) and (max-height: 52rem) {
		li:nth-child(n + 8) {
			display: none;
		}
	}
	@media (pointer: coarse) {
		button {
			min-height: max(var(--row, 40px), 40px);
		}
	}
	@media (max-width: 40rem) {
		button {
			grid-template-columns: minmax(0, 1fr) auto;
			align-content: center;
			row-gap: 3px;
			min-height: 40px;
		}
		.track {
			grid-row: 2;
			grid-column: 1 / -1;
			height: 6px;
		}
	}
</style>
