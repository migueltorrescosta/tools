<script lang="ts">
	import type { Snippet } from 'svelte';

	/** A hover tooltip at (x, y) inside a positioned box `width` wide; it flips left near the edge. */
	let { x, y, width, children }: { x: number; y: number; width: number; children: Snippet } =
		$props();
</script>

<!-- Pointer-only: the same numbers are in the page's inputs and results. -->
<div
	class="tip"
	class:flip={x > width - 210}
	style:left="{x}px"
	style:top="{y}px"
	aria-hidden="true"
>
	{@render children()}
</div>

<style>
	.tip {
		position: absolute;
		z-index: 2;
		transform: translate(12px, 12px);
		min-width: 9rem;
		max-width: 16rem;
		padding: var(--sp-2) var(--sp-3);
		background: var(--surface);
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-sm);
		box-shadow: 0 6px 24px color-mix(in srgb, var(--text) 20%, transparent);
		font-size: var(--text-sm);
		line-height: 1.4;
		color: var(--text);
		pointer-events: none;
		white-space: nowrap;
	}
	.flip {
		transform: translate(calc(-100% - 12px), 12px);
	}
</style>
