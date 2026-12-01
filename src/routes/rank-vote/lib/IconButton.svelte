<!--
	An icon-only button named by the `tooltip` action, drawn like the shared Button
	(secondary or ghost). The shared Button is a component, so it can't take an action.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { tooltip } from '#lib/ui/index.js';

	let {
		label,
		variant = 'secondary',
		size = 'md',
		disabled = false,
		onclick,
		children
	}: {
		/** Accessible name and tooltip, starting with a verb: "Copy vote link". */
		label: string;
		variant?: 'secondary' | 'ghost';
		size?: 'md' | 'sm';
		disabled?: boolean;
		onclick: () => void;
		children: Snippet;
	} = $props();
</script>

<button
	type="button"
	class="rv-icon {variant} {size}"
	aria-label={label}
	{disabled}
	{onclick}
	use:tooltip={label}>{@render children()}</button
>

<style>
	.rv-icon {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex: none;
		min-width: var(--control-h);
		min-height: var(--control-h);
		padding: 0;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--text);
		font-weight: 500;
		cursor: pointer;
	}

	.rv-icon.sm {
		min-width: var(--control-h-sm);
		min-height: var(--control-h-sm);
		font-size: var(--text-lg);
	}

	.rv-icon.ghost {
		background: transparent;
		border-color: transparent;
	}

	.rv-icon:hover:not(:disabled) {
		background: var(--surface-2);
	}

	.rv-icon:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
</style>
