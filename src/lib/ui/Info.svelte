<!--
	An ⓘ beside the thing it explains: a press opens its short help (an `InfoTopic`) in a
	popover under the icon; a second press, a press anywhere else, the focus leaving it, or
	Escape closes it, Escape returning the focus to the icon. Ported from collective's
	HelpButton: a toggletip, not a hover tooltip, so it works the same by touch, mouse and
	keyboard, and its text can hold a link. A native manual popover, so it sits in the top
	layer over the glass boxes; placed from the icon's box and kept on screen.
-->
<script lang="ts">
	import type { InfoTopic } from './info.js';

	let {
		topic,
		label = `About ${topic.title}`
	}: {
		topic: InfoTopic;
		/** The button's name for screen readers; defaults to "About <title>". */
		label?: string;
	} = $props();

	const uid = $props.id();
	let open = $state(false);
	let button = $state<HTMLButtonElement | null>(null);
	let pop = $state<HTMLElement | null>(null);

	/** The gap kept between the popover and the window's edges, in px. */
	const EDGE = 8;
	/** The popover's widest, in px: 18rem. */
	const MAX_WIDTH = 288;

	function close(refocus: boolean): void {
		open = false;
		if (refocus) button?.focus();
	}

	/** Under the icon, starting at its left edge, never past the window; above it when there is no room below. */
	function place(): void {
		if (!pop || !button) return;
		const anchor = button.getBoundingClientRect();
		const viewport = document.documentElement.clientWidth || window.innerWidth;
		const width = Math.min(MAX_WIDTH, viewport - 2 * EDGE);
		pop.style.width = `${width}px`;
		const left = Math.min(Math.max(anchor.left, EDGE), viewport - width - EDGE);
		const height = pop.offsetHeight;
		const below = anchor.bottom + 4;
		const floor = window.innerHeight - EDGE;
		const above = anchor.top - 4 - height;
		const top =
			below + height <= floor ? below : above >= EDGE ? above : Math.max(EDGE, floor - height);
		pop.style.left = `${left}px`;
		pop.style.top = `${top}px`;
	}

	$effect(() => {
		const node = pop;
		if (!open || !node) return;
		if (typeof node.showPopover === 'function') node.showPopover();
		place();
		node.focus({ preventScroll: true });
		const onPointerDown = (event: PointerEvent): void => {
			const target = event.target as Node | null;
			if (target && (node.contains(target) || button?.contains(target))) return;
			close(false);
		};
		window.addEventListener('pointerdown', onPointerDown, true);
		window.addEventListener('scroll', place, true);
		window.addEventListener('resize', place);
		return () => {
			window.removeEventListener('pointerdown', onPointerDown, true);
			window.removeEventListener('scroll', place, true);
			window.removeEventListener('resize', place);
		};
	});

	function onkeydown(event: KeyboardEvent): void {
		if (event.key !== 'Escape') return;
		event.preventDefault();
		event.stopPropagation();
		close(true);
	}

	// Tab past the popover's end closes it, as a press elsewhere does.
	function onfocusout(event: FocusEvent): void {
		const next = event.relatedTarget as Node | null;
		if (!next || pop?.contains(next) || button?.contains(next)) return;
		close(false);
	}

	/** A same-page link (#how) opens the fold it names and scrolls to it. */
	function follow(event: MouseEvent, href: string): void {
		close(false);
		if (!href.startsWith('#')) return;
		const target = document.getElementById(href.slice(1));
		if (!target) return;
		event.preventDefault();
		if (target instanceof HTMLDetailsElement) target.open = true;
		target.scrollIntoView({ block: 'start' });
		target.querySelector('summary')?.focus({ preventScroll: true });
	}
</script>

<button
	type="button"
	class="ui-info"
	aria-label={label}
	aria-haspopup="dialog"
	aria-expanded={open}
	aria-controls={open ? `${uid}-info` : undefined}
	bind:this={button}
	onclick={() => (open ? close(false) : (open = true))}
>
	<svg viewBox="0 0 24 24" aria-hidden="true"
		><circle cx="12" cy="12" r="9" /><path d="M12 11v5" /><path d="M12 7.5v.01" /></svg
	>
</button>
{#if open}
	<!-- A non-modal dialog right after its icon, so Tab goes from the icon into it. -->
	<div
		class="ui-info-pop"
		id="{uid}-info"
		popover="manual"
		role="dialog"
		aria-labelledby="{uid}-title"
		tabindex="-1"
		bind:this={pop}
		{onkeydown}
		{onfocusout}
	>
		<p class="ui-info-title" id="{uid}-title">{topic.title}</p>
		{#each topic.text as line (line)}<p>{line}</p>{/each}
		{#if topic.points}
			<ul>
				{#each topic.points as point (point)}<li>{point}</li>{/each}
			</ul>
		{/if}
		{#if topic.more}
			<a
				class="ui-info-more"
				href={topic.more.href}
				target={topic.more.href.startsWith('#') ? undefined : '_blank'}
				rel={topic.more.href.startsWith('#') ? undefined : 'noreferrer'}
				onclick={(e) => topic.more && follow(e, topic.more.href)}>{topic.more.label}</a
			>
		{/if}
	</div>
{/if}

<style>
	/* A borderless ⓘ, muted until hovered or open; its box is a full control on touch. */
	.ui-info {
		display: inline-grid;
		place-items: center;
		flex: none;
		width: 24px;
		height: 24px;
		margin: -4px 0;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: none;
		color: var(--text-muted);
		cursor: pointer;
		vertical-align: middle;
	}
	.ui-info:hover,
	.ui-info[aria-expanded='true'] {
		color: var(--accent);
	}
	@media (pointer: coarse) {
		.ui-info {
			width: var(--control-h);
			height: var(--control-h);
			margin: calc((24px - var(--control-h)) / 2);
		}
	}
	svg {
		width: 16px;
		height: 16px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}

	/* Fixed to the window and placed by the script; the browser's popover centring is
	   undone. It inherits from the icon's parent through the top layer, so it sets its
	   own text styles. */
	.ui-info-pop {
		position: fixed;
		inset: auto;
		z-index: 60;
		box-sizing: border-box;
		max-height: 70vh;
		overflow-y: auto;
		margin: 0;
		padding: var(--sp-3);
		background: var(--surface);
		border: 1px solid var(--border-strong);
		border-radius: var(--radius);
		box-shadow: 0 10px 30px var(--box-shadow-colour);
		color: var(--text-muted);
		font-size: var(--text-sm);
		font-weight: 400;
		line-height: var(--leading);
		text-align: left;
		white-space: normal;
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}
	.ui-info-pop p,
	.ui-info-pop ul {
		margin: 0;
	}
	.ui-info-pop ul {
		padding-left: var(--sp-3);
	}
	.ui-info-title {
		color: var(--text);
		font-weight: 600;
	}
	.ui-info-more {
		color: var(--accent);
	}
</style>
