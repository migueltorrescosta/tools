<script lang="ts">
	import { resolve } from '$app/paths';
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { tick } from 'svelte';
	import { routeByPath, routes, type ToolRoute } from '#lib/routes.js';
	import { pushRecent, readRecent } from '#lib/recent.js';
	import { toolAt } from '#lib/current-tool.js';
	import { indexTools, searchTools, type PageText, type SearchHit } from '#lib/search.js';
	import { tooltip } from './tooltip.js';

	// The top bar's search: every tool's name, description, keywords and page text. The page
	// text (/search-index.json, built with the site) loads the first time the field gets focus.
	let query = $state('');
	let open = $state(false);
	/** Phones: the field hides behind a button and covers the bar while open. */
	let expanded = $state(false);
	let pages: PageText | undefined = $state();
	let recent: ToolRoute[] = $state([]);
	let loading: Promise<void> | undefined;

	let root: HTMLElement | undefined = $state();
	let input: HTMLInputElement | undefined = $state();

	const q = $derived(query.trim());
	const index = $derived(indexTools(routes, pages));
	const hits: SearchHit[] = $derived(
		q ? searchTools(q, index) : recent.map((route) => ({ route }))
	);
	const showRecent = $derived(!q && recent.length > 0);
	const panelOpen = $derived(open && (q !== '' || showRecent));

	function loadPages() {
		loading ??= fetch(resolve('/search-index.json'))
			.then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
			.then((data: PageText) => {
				pages = data;
			})
			.catch(() => {
				// Offline or blocked: names, descriptions and keywords still match.
				loading = undefined;
			});
	}

	function onFocus() {
		// The page you are on isn't a place to go.
		recent = readRecent()
			.filter((path) => path !== toolAt(page.url.pathname)?.path)
			.map((path) => routeByPath.get(path))
			.filter((r): r is ToolRoute => !!r);
		open = true;
		loadPages();
	}

	function close() {
		open = false;
		expanded = false;
	}

	function dismiss() {
		close();
		input?.blur();
	}

	function links(): HTMLAnchorElement[] {
		return [...(root?.querySelectorAll<HTMLAnchorElement>('.hit') ?? [])];
	}

	function onInputKey(e: KeyboardEvent) {
		if (e.isComposing) return;
		if (e.key === 'Enter' && hits[0]) {
			e.preventDefault();
			goto(resolve(hits[0].route.path as '/'));
		} else if (e.key === 'ArrowDown' && panelOpen) {
			e.preventDefault();
			links()[0]?.focus();
		} else if (e.key === 'Escape') {
			if (query) query = '';
			else dismiss();
		}
	}

	function onListKey(e: KeyboardEvent) {
		const all = links();
		const at = all.indexOf(document.activeElement as HTMLAnchorElement);
		if (at < 0) return;
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			const next = at + (e.key === 'ArrowDown' ? 1 : -1);
			if (next < 0) input?.focus();
			else all[Math.min(next, all.length - 1)].focus();
		} else if (e.key === 'Escape') {
			e.preventDefault();
			input?.focus();
		}
	}

	function onFocusOut(e: FocusEvent) {
		if (!root?.contains(e.relatedTarget as Node | null)) close();
	}

	async function expand() {
		expanded = true;
		await tick();
		input?.focus();
	}

	function onWindowKey(e: KeyboardEvent) {
		const t = e.target as HTMLElement;
		if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
		if (t.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'))
			return;
		e.preventDefault();
		if (input && input.offsetParent === null) void expand();
		else input?.focus();
	}

	// Each page a tool opens joins the recents the empty field lists.
	afterNavigate((nav) => {
		// Tools sync their state to the URL with shallow gotos: those aren't a new page.
		if (nav.type !== 'enter' && nav.from?.url.pathname === nav.to?.url.pathname) return;
		query = '';
		dismiss();
		const route = toolAt(page.url.pathname);
		if (route) pushRecent(route.path);
	});
</script>

<svelte:window onkeydown={onWindowKey} />

<search class="tool-search" class:expanded bind:this={root} onfocusout={onFocusOut}>
	<button
		type="button"
		class="open-search"
		aria-label="Search tools"
		aria-expanded={expanded}
		use:tooltip={'Search tools'}
		onclick={expand}
		><svg
			viewBox="0 0 24 24"
			width="20"
			height="20"
			aria-hidden="true"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg
		></button
	>
	<div class="field">
		<input
			bind:this={input}
			bind:value={query}
			type="search"
			aria-label="Search tools"
			aria-controls="tool-search-results"
			aria-describedby="tool-search-status"
			placeholder="Search tools  ( / )"
			autocomplete="off"
			spellcheck="false"
			onfocus={onFocus}
			onkeydown={onInputKey}
		/>
		{#if expanded}
			<button type="button" class="close-search" onclick={close}>Close</button>
		{/if}
	</div>
	<p id="tool-search-status" class="sr-only" aria-live="polite">
		{#if q}{hits.length === 1 ? '1 tool' : `${hits.length} tools`}{:else if panelOpen}Recent: {recent
				.map((r) => r.name)
				.join(', ')}{/if}
	</p>
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		id="tool-search-results"
		class="results"
		hidden={!panelOpen}
		onkeydown={onListKey}
		onmousedown={(e) => e.preventDefault()}
	>
		{#if showRecent}<p class="results-label">Recent</p>{/if}
		{#if hits.length}
			<ul>
				{#each hits as { route, snippet }, i (route.path)}
					<li>
						<a class="hit" class:first={i === 0} href={resolve(route.path as '/')}>
							<span class="hit-name"
								><span class="emoji" aria-hidden="true">{route.emoji}</span>{route.name}</span
							>
							{#if i === 0}<span class="enter" aria-hidden="true">Enter ↵</span>{/if}
							<span class="hit-desc">{route.description}</span>
							{#if snippet}
								<span class="hit-snippet"
									>In the page: {snippet.before}<mark>{snippet.match}</mark>{snippet.after}</span
								>
							{/if}
						</a>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="results-empty">No tool matches “{q}”. Try a shorter word.</p>
		{/if}
	</div>
</search>

<style>
	.tool-search {
		position: relative;
		flex: 0 1 20rem;
		min-width: 0;
	}
	.field {
		display: flex;
		gap: var(--sp-2);
	}
	input {
		width: 100%;
		min-width: 0;
		height: var(--control-h);
		padding: 0 var(--sp-3);
		border: 1px solid var(--border-strong);
		border-radius: var(--radius);
		background: var(--sunken);
		color: var(--text);
		font-size: 1rem;
	}
	.open-search {
		display: none;
		place-items: center;
		min-width: 44px;
		min-height: 44px;
		border: 0;
		background: none;
		color: var(--text);
		cursor: pointer;
	}
	.close-search {
		flex: none;
		border: 0;
		background: none;
		color: var(--accent);
		font-size: 1rem;
		cursor: pointer;
	}

	.results {
		position: absolute;
		top: calc(100% + var(--sp-2));
		right: 0;
		width: min(28rem, calc(100vw - 2 * var(--sp-3)));
		max-height: min(70vh, 32rem);
		overflow-y: auto;
		padding: var(--sp-2);
		border: 1px solid var(--border-strong);
		border-radius: var(--radius);
		background: var(--surface);
		box-shadow: var(--box-shadow);
		z-index: 60;
	}
	.results[hidden] {
		display: none;
	}
	.results ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.results-label,
	.results-empty {
		margin: var(--sp-1) var(--sp-2);
		color: var(--text-muted);
		font-size: var(--text-sm);
	}
	.hit {
		display: block;
		position: relative;
		padding: var(--sp-2);
		border-radius: var(--radius);
		color: var(--text);
		text-decoration: none;
	}
	.hit.first {
		background: var(--accent-bg);
	}
	.hit:hover,
	.hit:focus-visible {
		background: var(--surface-2);
	}
	.hit:hover .hit-name {
		color: var(--accent);
	}
	.hit-name {
		display: block;
		padding-right: 4rem;
		font-weight: 600;
	}
	.emoji {
		display: inline-block;
		width: 1.6em;
	}
	.hit-desc,
	.hit-snippet {
		display: block;
		padding-left: 1.6em;
		color: var(--text-muted);
		font-size: var(--text-sm);
	}
	.hit-snippet {
		margin-top: 2px;
		font-size: var(--text-xs);
	}
	.hit-snippet mark {
		background: var(--accent-bg);
		color: var(--text);
		font-weight: 600;
	}
	.enter {
		position: absolute;
		top: var(--sp-2);
		right: var(--sp-2);
		color: var(--text-muted);
		font-family: var(--font-mono);
		font-size: var(--text-xs);
	}

	/* Phones: a search button; the field covers the whole bar while open. */
	@media (max-width: 40rem) {
		.tool-search {
			position: static;
			flex: none;
		}
		.open-search {
			display: grid;
		}
		.field {
			display: none;
		}
		.expanded .field {
			display: flex;
			position: absolute;
			inset: 0;
			z-index: 55;
			align-items: center;
			padding: 0 var(--sp-3);
			background: var(--surface);
		}
		.results {
			top: var(--topbar-h);
			left: var(--sp-3);
			right: var(--sp-3);
			width: auto;
		}
	}
</style>
