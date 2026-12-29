<!--
	A picked kind of place: its name and longest walk on a button that opens the slider. The slider
	is a native popover, in the top layer over the glass boxes, placed as Info places its text.
-->
<script lang="ts">
	import { Button, Field } from '#lib/ui/index.js';
	import { MAX_WALK } from '#lib/near-everything/distance.js';
	import { formatWalk, MIN_WALK, WALK_STEP } from '#lib/near-everything/view.js';
	import { HELP } from './help.js';

	let {
		name,
		found,
		within = $bindable(),
		onremove
	}: {
		name: string;
		/** Places in or near the area; undefined until they are loaded. */
		found?: number;
		within: number;
		onremove: () => void;
	} = $props();

	const uid = $props.id();
	let open = $state(false);
	let button = $state<HTMLButtonElement>();
	let pop = $state<HTMLElement>();

	const EDGE = 8;
	const WIDTH = 288;

	function close(refocus: boolean) {
		open = false;
		if (refocus) button?.focus();
	}
	function place() {
		if (!pop || !button) return;
		const anchor = button.getBoundingClientRect();
		const room = document.documentElement.clientWidth;
		const width = Math.min(WIDTH, room - 2 * EDGE);
		pop.style.width = `${width}px`;
		pop.style.left = `${Math.max(EDGE, Math.min(anchor.left, room - width - EDGE))}px`;
		pop.style.top = `${anchor.bottom + 4}px`;
	}

	$effect(() => {
		const node = pop;
		if (!open || !node) return;
		node.showPopover();
		place();
		node.querySelector('input')?.focus({ preventScroll: true });
		const away = (e: PointerEvent) => {
			const target = e.target as Element;
			// The ⓘ inside opens a popover of its own.
			if (!node.contains(target) && !button?.contains(target)) close(false);
		};
		window.addEventListener('pointerdown', away, true);
		window.addEventListener('scroll', place, true);
		window.addEventListener('resize', place);
		return () => {
			window.removeEventListener('pointerdown', away, true);
			window.removeEventListener('scroll', place, true);
			window.removeEventListener('resize', place);
		};
	});

	function onkeydown(e: KeyboardEvent) {
		if (e.key !== 'Escape') return;
		e.preventDefault();
		close(true);
	}
	function onfocusout(e: FocusEvent) {
		const next = e.relatedTarget as Node | null;
		if (next && !pop?.contains(next) && !button?.contains(next)) close(false);
	}
</script>

<button
	type="button"
	class="chip"
	aria-haspopup="dialog"
	aria-expanded={open}
	bind:this={button}
	onclick={() => (open ? close(false) : (open = true))}
>
	<span class="name">{name}</span>
	<span class="walk">{formatWalk(within)}</span>
</button>
{#if open}
	<div
		class="pop"
		popover="manual"
		role="dialog"
		tabindex="-1"
		aria-labelledby="{uid}-name"
		bind:this={pop}
		{onkeydown}
		{onfocusout}
	>
		<p class="title">
			<strong id="{uid}-name">{name}</strong>
			{#if found !== undefined}<span class="found" data-testid="found"
					>{found
						? `${found.toLocaleString('en-GB')} found`
						: 'none found in or near this area'}</span
				>{/if}
		</p>
		<Field label="Longest walk: {formatWalk(within)}" info={HELP.walk}>
			{#snippet children(props)}
				<input
					type="range"
					min={MIN_WALK}
					max={MAX_WALK}
					step={WALK_STEP}
					bind:value={within}
					aria-valuetext={formatWalk(within)}
					{...props}
				/>
			{/snippet}
		</Field>
		<Button size="sm" onclick={onremove}>Remove {name}</Button>
	</div>
{/if}

<style>
	.chip {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		width: 100%;
		min-height: var(--control-h);
		padding: 0 10px;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius);
		background: var(--surface);
		cursor: pointer;
	}
	.chip:hover {
		background: var(--surface-2);
	}
	.chip[aria-expanded='true'] {
		border-color: var(--accent);
		background: var(--accent-bg);
	}
	.name {
		overflow: hidden;
		font-weight: 600;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.walk {
		flex: none;
		color: var(--text-muted);
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	.pop {
		position: fixed;
		inset: auto;
		box-sizing: border-box;
		margin: 0;
		padding: var(--sp-3);
		border: 1px solid var(--border-strong);
		border-radius: var(--radius);
		background: var(--surface);
		box-shadow: 0 10px 30px var(--box-shadow-colour);
		color: var(--text);
		font-size: var(--text-md);
	}
	.pop:popover-open {
		display: grid;
		gap: var(--sp-2);
		justify-items: start;
	}
	.pop > :global(.ui-field) {
		width: 100%;
	}
	.title {
		margin: 0;
		overflow-wrap: anywhere;
	}
	.found {
		margin-left: var(--sp-1);
		color: var(--text-muted);
		font-size: var(--text-sm);
	}
	input {
		width: 100%;
		height: 24px;
		margin: 0;
		accent-color: var(--accent);
	}
	@media (pointer: coarse) {
		input {
			height: 44px;
		}
	}
</style>
