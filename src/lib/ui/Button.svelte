<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';
	import { tooltip as tip } from './tooltip.js';

	type Common = {
		/**
		 * primary: the one main action; secondary: everything else; ghost: low emphasis;
		 * danger: destructive; link: an action that reads as underlined text.
		 */
		variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'link';
		/** With variant="link": muted, for quiet actions beside a main one (Undo, Start over). */
		tone?: 'muted';
		size?: 'md' | 'sm';
		/** Set for toggle buttons; renders aria-pressed. */
		pressed?: boolean;
		/** For an icon-only button: its name, shown on hover or keyboard focus; keep aria-label the same. */
		tooltip?: string;
		children: Snippet;
	};
	type Props = Common &
		((HTMLButtonAttributes & { href?: undefined }) | (HTMLAnchorAttributes & { href: string }));

	let {
		variant = 'secondary',
		size = 'md',
		tone,
		pressed,
		tooltip,
		children,
		class: className = '',
		...rest
	}: Props = $props();
</script>

{#if rest.href !== undefined}
	<a class="ui-btn {variant} {size} {tone} {className}" {...rest as HTMLAnchorAttributes}
		>{@render children()}</a
	>
{:else}
	<button
		type="button"
		class="ui-btn {variant} {size} {tone} {className}"
		aria-pressed={pressed}
		use:tip={tooltip ?? ''}
		{...rest as HTMLButtonAttributes}>{@render children()}</button
	>
{/if}

<style>
	.ui-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--sp-1);
		min-height: var(--control-h);
		padding: 0 var(--sp-3);
		border: 1px solid var(--border-strong);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--text);
		font-weight: 500;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
	}

	.ui-btn.sm {
		min-height: var(--control-h-sm);
		padding: 0 var(--sp-2);
		font-size: var(--text-sm);
	}

	.ui-btn:hover:not(:disabled) {
		background: var(--surface-2);
		color: var(--text);
	}

	/* Underlined accent text with no box; it keeps the small control height for touch. */
	.ui-btn.link {
		min-height: var(--control-h-sm);
		padding: 0;
		border-color: transparent;
		background: none;
		color: var(--accent);
		font-weight: inherit;
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.ui-btn.link:hover:not(:disabled) {
		background: none;
		color: var(--accent-hover);
	}

	.ui-btn.link.muted {
		color: var(--text-muted);
	}

	.ui-btn.link.muted:hover:not(:disabled) {
		color: var(--text);
	}

	.primary {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--on-accent);
	}

	.primary:hover:not(:disabled) {
		background: var(--accent-hover);
		border-color: var(--accent-hover);
		color: var(--on-accent);
	}

	.ghost {
		background: transparent;
		border-color: transparent;
	}

	.danger {
		color: var(--danger-text);
		border-color: var(--danger);
	}

	.danger:hover:not(:disabled) {
		background: var(--danger-bg);
		color: var(--danger-text);
	}

	.ui-btn[aria-pressed='true'] {
		background: var(--accent-bg);
		border-color: var(--accent);
		color: var(--accent);
		box-shadow: inset 0 -2px 0 var(--accent);
	}

	.ui-btn.link[aria-pressed='true'] {
		background: none;
		border-color: transparent;
		color: var(--accent);
		box-shadow: none;
		font-weight: 600;
	}

	.ui-btn:disabled,
	/* Stays focusable, for a button that is only off while its own work runs. */
	.ui-btn[aria-disabled='true'] {
		opacity: 0.5;
		cursor: not-allowed;
	}
</style>
