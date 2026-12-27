<!--
	Rows of name, share and bar, each a button that picks it. With `average`, a mark on the bar
	shows the average country's share.
-->
<script lang="ts">
	import { formatShare } from '#lib/restaurant-cuisines/data.js';

	let {
		rows,
		chosen,
		onpick,
		max,
		label
	}: {
		rows: readonly { id: string; label: string; share: number; average?: number }[];
		chosen: string;
		onpick: (id: string) => void;
		/** The share that fills the width, so lists side by side share a scale. */
		max: number;
		/** Names the list for screen readers. */
		label: string;
	} = $props();
</script>

<ol aria-label={label}>
	{#each rows as r (r.id)}
		<li>
			<button type="button" aria-pressed={r.id === chosen} onclick={() => onpick(r.id)}>
				<span class="text"
					><span class="name">{r.label}</span>
					<span class="num"
						>{formatShare(r.share)}{#if r.average !== undefined}<span class="avg"
								>, average {formatShare(r.average)}</span
							>{/if}</span
					></span
				>
				<span class="track">
					<span class="bar" style="width: {(r.share / max) * 100}%"></span>
					{#if r.average !== undefined}
						<span class="mark" style="left: {(r.average / max) * 100}%"></span>
					{/if}
				</span>
			</button>
		</li>
	{/each}
</ol>

<style>
	ol {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: var(--sp-1);
		font-size: var(--text-sm);
	}
	button {
		display: block;
		width: 100%;
		min-height: var(--control-h);
		padding: var(--sp-1) var(--sp-2);
		border: 1px solid transparent;
		border-radius: var(--radius-sm);
		background: none;
		color: var(--text);
		text-align: left;
		cursor: pointer;
	}
	button:hover {
		background: var(--surface-2);
	}
	button[aria-pressed='true'] {
		border-color: var(--accent);
	}
	button[aria-pressed='true'] .name {
		font-weight: 600;
	}
	.text {
		display: flex;
		justify-content: space-between;
		gap: var(--sp-2);
	}
	.num {
		flex: none;
		font-variant-numeric: tabular-nums;
	}
	.avg {
		color: var(--text-muted);
	}
	.track {
		position: relative;
		display: block;
		height: 6px;
		margin-top: 3px;
	}
	.bar {
		display: block;
		height: 100%;
		min-width: 2px;
		border-radius: 3px;
		background: var(--data-1);
	}
	.mark {
		position: absolute;
		top: -2px;
		width: 2px;
		height: 10px;
		background: var(--text);
	}
</style>
