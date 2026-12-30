<!--
	A text box with a list of matches under it (the ARIA combobox pattern). The focus stays in the
	box: the arrow keys move through the list, Enter picks, Escape closes it.
-->
<script lang="ts" module>
	export interface Option {
		key: string;
		label: string;
		/** Muted, after the label. */
		detail?: string;
		/** Shown greyed and not to be picked. */
		off?: boolean;
	}
</script>

<script lang="ts">
	import { Field, type InfoTopic } from '#lib/ui/index.js';

	let {
		label,
		info,
		options,
		text = $bindable(''),
		placeholder,
		error,
		note,
		count,
		onpick,
		ontype,
		onclose
	}: {
		label: string;
		/** An ⓘ after the label. */
		info?: InfoTopic;
		options: readonly Option[];
		text?: string;
		placeholder?: string;
		/** What is wrong with the text, shown over the list. */
		error?: string;
		/** Shown in place of the list when there is nothing to pick: "No city found". */
		note?: string;
		/** What the list holds, for screen readers: "3 cities". */
		count: string;
		onpick: (key: string) => void;
		ontype?: () => void;
		/** The list closed without a pick. */
		onclose?: () => void;
	} = $props();

	const uid = $props.id();
	let open = $state(false);
	let active = $state<number | null>(null);
	let input = $state<HTMLInputElement>();
	let list = $state<HTMLElement>();

	const shown = $derived(open && options.length > 0);
	/** The first that can be picked, until the keys or the pointer choose. */
	const at = $derived(
		active === null
			? Math.max(
					0,
					options.findIndex((o) => !o.off)
				)
			: Math.min(active, options.length - 1)
	);

	/** Takes the focus with the list closed: typing, a press or an arrow key opens it. */
	export function focusClosed() {
		quiet = true;
		input?.focus({ preventScroll: true });
		quiet = false;
	}
	let quiet = false;

	function move(to: number) {
		open = true;
		active = (to + options.length) % options.length;
		requestAnimationFrame(() =>
			list?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
		);
	}
	function close() {
		if (!open) return;
		open = false;
		onclose?.();
	}
	function pick(i: number) {
		const option = options[i];
		if (!option || option.off) return;
		open = false;
		active = null;
		onpick(option.key);
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.isComposing) return;
		if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && options.length) {
			e.preventDefault();
			const step = e.key === 'ArrowDown' ? 1 : -1;
			move(shown ? at + step : step > 0 ? 0 : options.length - 1);
		} else if (e.key === 'Enter' && shown) {
			e.preventDefault();
			pick(at);
		} else if (e.key === 'Escape' && open) {
			e.preventDefault();
			close();
		}
	}
</script>

<div class="combobox" onfocusout={close}>
	<Field {label} {info}>
		{#snippet children(props)}
			<input
				class="control"
				type="text"
				role="combobox"
				autocomplete="off"
				autocapitalize="none"
				spellcheck="false"
				aria-autocomplete="list"
				aria-expanded={shown}
				aria-controls="{uid}-list"
				aria-activedescendant={shown ? `${uid}-${at}` : undefined}
				bind:this={input}
				bind:value={text}
				{placeholder}
				{...props}
				aria-invalid={error ? 'true' : undefined}
				aria-describedby={error ? `${uid}-error` : undefined}
				onfocus={() => {
					input?.select();
					open = !quiet;
					active = null;
				}}
				onclick={() => (open = true)}
				oninput={() => {
					open = true;
					active = null;
					ontype?.();
				}}
				{onkeydown}
			/>
		{/snippet}
	</Field>
	<!-- Keeps the focus in the box while an option is pressed. -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="drop"
		hidden={!open || !(options.length || note || error)}
		onmousedown={(e) => e.preventDefault()}
	>
		<!-- Here rather than under the box, where it would push the page down. -->
		{#if error}<p id="{uid}-error" class="error">{error}</p>{/if}
		<ul id="{uid}-list" role="listbox" aria-label={label} hidden={!options.length} bind:this={list}>
			{#each options as option, i (option.key)}
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<li
					id="{uid}-{i}"
					role="option"
					aria-selected={i === at}
					aria-disabled={option.off || undefined}
					onclick={() => pick(i)}
					onpointermove={() => (active = i)}
				>
					<span>{option.label}</span>
					{#if option.detail}<span class="detail">{option.detail}</span>{/if}
				</li>
			{/each}
		</ul>
		{#if !options.length && note && !error}<p>{note}</p>{/if}
	</div>
	<p class="sr-only" role="status">
		{#if open}{error ?? (options.length ? count : (note ?? ''))}{/if}
	</p>
</div>

<style>
	.combobox {
		position: relative;
		min-width: 0;
	}
	/* Wider than its box where a line needs it. */
	.drop {
		position: absolute;
		z-index: 60;
		top: calc(100% + 4px);
		left: 0;
		width: max-content;
		min-width: 100%;
		max-width: min(32rem, calc(100vw - 2rem));
		border: 1px solid var(--border-strong);
		border-radius: var(--radius);
		background: var(--surface);
		box-shadow: var(--box-shadow);
	}
	.drop[hidden],
	ul[hidden] {
		display: none;
	}
	ul {
		max-height: min(19rem, 45dvh);
		overflow-y: auto;
		margin: 0;
		padding: 4px;
		list-style: none;
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		column-gap: var(--sp-2);
		min-height: 32px;
		padding: 2px var(--sp-2);
		border-radius: var(--radius-sm);
		cursor: pointer;
	}
	li[aria-selected='true'] {
		background: var(--accent-bg);
		box-shadow: inset 3px 0 0 var(--accent);
	}
	li[aria-disabled] {
		color: var(--text-muted);
		cursor: default;
	}
	.detail {
		color: var(--text-muted);
		font-size: var(--text-sm);
	}
	.drop p {
		margin: 0;
		padding: var(--sp-2);
		color: var(--text-muted);
		font-size: var(--text-sm);
	}
	.drop .error {
		color: var(--danger-text);
	}
	@media (min-width: 64rem) {
		li {
			flex-wrap: nowrap;
			white-space: nowrap;
		}
	}
	@media (pointer: coarse) {
		li {
			min-height: 44px;
		}
	}
</style>
