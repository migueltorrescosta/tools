<!--
	A picked kind of place: its name and longest walk on a button that opens the slider. The slider
	is a native popover, in the top layer over the glass boxes, placed as Info places its text.
-->
<script lang="ts">
	import { Field } from '#lib/ui/index.js';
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

<div class="chip" class:open>
	<button
		type="button"
		class="set"
		aria-haspopup="dialog"
		aria-expanded={open}
		aria-label="{name}, {formatWalk(within)}"
		bind:this={button}
		onclick={() => (open ? close(false) : (open = true))}
	>
		<span class="name">{name}</span>
		<span class="walk">{formatWalk(within)}<span aria-hidden="true">▾</span></span>
	</button>
	<button type="button" class="remove" aria-label="Remove {name}" onclick={onremove}>
		<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" /></svg>
	</button>
</div>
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
	</div>
{/if}

<style>
	/* Two lines in the height of a control, so that a name has the width to itself. */
	.chip {
		display: flex;
		align-items: stretch;
		height: var(--control-h);
		border: 1px solid var(--border-strong);
		border-radius: var(--radius);
		background: var(--surface);
	}
	.chip.open {
		border-color: var(--accent);
		background: var(--accent-bg);
	}
	button {
		padding: 0;
		border: 0;
		border-radius: calc(var(--radius) - 1px);
		background: none;
		cursor: pointer;
	}
	button:hover {
		background: var(--surface-2);
	}
	.set {
		display: grid;
		align-content: center;
		justify-items: start;
		flex: 1;
		min-width: 0;
		padding-left: var(--sp-2);
		text-align: left;
	}
	.name {
		overflow: hidden;
		max-width: 100%;
		font-size: var(--text-sm);
		font-weight: 600;
		line-height: 1.25;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.walk {
		display: inline-flex;
		gap: 4px;
		color: var(--text-muted);
		font-size: var(--text-xs);
		font-variant-numeric: tabular-nums;
		line-height: 1.2;
	}
	.remove {
		flex: none;
		display: grid;
		place-items: center;
		width: 24px;
		color: var(--text-muted);
	}
	.remove:hover {
		color: var(--danger-text);
	}
	svg {
		width: 12px;
		height: 12px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linecap: round;
	}
	@media (pointer: coarse) {
		.remove {
			width: 40px;
		}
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
