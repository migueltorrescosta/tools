<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { CONTEXTS, holds, partOf, relationId } from '#lib/institutions/index.js';
	import { FAMILY_STYLE, KIND_STYLE, shapePath } from '#lib/institutions/style.js';
	import { Info, PageHeader, Panel, Select } from '#lib/ui/index.js';
	import { HELP } from './lib/help.js';
	import InstitutionGraph, { type Selection } from './lib/InstitutionGraph.svelte';
	import DetailPanel from './lib/DetailPanel.svelte';

	let contextId = $state(CONTEXTS[0].id);
	/** The part on the map; '' draws the whole context. */
	let partId = $state(CONTEXTS[0].parts[0].id);
	let routeId = $state('');
	let selected = $state<Selection>(null);
	/** Institution kinds and relation families turned off in the key. */
	let hidden = $state(new Set<string>());
	let hydrated = $state(false);

	const context = $derived(CONTEXTS.find((c) => c.id === contextId) ?? CONTEXTS[0]);
	const part = $derived(context.parts.find((p) => p.id === partId));
	const route = $derived(context.routes.find((r) => r.id === routeId));

	const contextOptions = CONTEXTS.map((c) => ({ value: c.id, label: c.title }));
	const partOptions = $derived([
		...context.parts.map((p) => ({ value: p.id, label: p.title })),
		{ value: '', label: 'Whole map (slower to draw)' }
	]);
	const routeOptions = $derived([
		{ value: '', label: 'None' },
		...context.routes.map((r) => ({ value: r.id, label: r.title }))
	]);

	/** The kinds on the map, in legend order. */
	const kinds = $derived(
		Object.entries(KIND_STYLE).filter(([k]) =>
			context.institutions.some((i) => i.kind === k && (!part || part.ids.includes(i.id)))
		)
	);

	const steps = (r: { steps: { id: string }[] }) => r.steps.map((s) => s.id);

	function writeUrl() {
		const url = new URL(page.url.href);
		url.searchParams.set('context', context.id);
		url.searchParams.set('part', part?.id ?? 'all');
		if (route) url.searchParams.set('route', route.id);
		else url.searchParams.delete('route');
		goto(url, { shallow: true, replace: true, state: page.state });
	}

	function chooseContext() {
		partId = context.parts[0].id;
		routeId = '';
		selected = null;
		writeUrl();
	}

	function choosePart() {
		if (route && part && !holds(part, steps(route))) routeId = '';
		selected = null;
		writeUrl();
	}

	// A situation opens the part that holds it, unless the whole map is on.
	function chooseRoute() {
		if (route && part) partId = partOf(context, steps(route))!.id;
		selected = null;
		writeUrl();
	}

	// Selecting a body outside the part (from the details panel) moves to a part that holds it.
	$effect(() => {
		if (!part || !selected) return;
		const ends =
			selected.type === 'node'
				? [selected.id]
				: (() => {
						const r = context.relations.find((r) => relationId(r) === selected!.id);
						return r ? [r.from, r.to] : [];
					})();
		if (holds(part, ends)) return;
		const next = partOf(context, ends) ?? partOf(context, ends.slice(-1));
		if (!next) return;
		partId = next.id;
		if (route && !holds(next, steps(route))) routeId = '';
		writeUrl();
	});

	function toggle(key: string) {
		const next = new Set(hidden);
		if (!next.delete(key)) next.add(key);
		hidden = next;
	}

	function switchTo(id: string, node: string) {
		contextId = id;
		partId = partOf(context, [node])!.id;
		routeId = '';
		writeUrl();
		selected = { type: 'node', id: node };
	}

	// The details drawer takes focus when it opens and hands it back to its opener when it closes.
	let drawer = $state<HTMLElement>();
	$effect(() => {
		if (!drawer) return;
		const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		drawer.focus();
		return () => {
			if (opener?.isConnected) opener.focus();
		};
	});

	// ?context and ?route pick the map; unknown values fall back to the first context and no route.
	onMount(() => {
		const params = new URLSearchParams(page.url.search);
		const fromUrl = CONTEXTS.find((c) => c.id === params.get('context'));
		if (fromUrl) contextId = fromUrl.id;
		const p = params.get('part');
		partId = p === 'all' ? '' : (context.parts.find((x) => x.id === p) ?? context.parts[0]).id;
		const r = context.routes.find((r) => r.id === params.get('route'));
		routeId = r?.id ?? '';
		if (r && part && !holds(part, steps(r))) partId = partOf(context, steps(r))!.id;
		hydrated = true;
	});
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (selected = null)} />

<div class="container in-page" data-hydrated={hydrated || undefined}>
	<PageHeader path="/institutions" />

	<Panel>
		<div class="in-pickers">
			<Select
				label="Context"
				options={contextOptions}
				bind:value={contextId}
				onchange={chooseContext}
				data-testid="context"
			/>
			<Select
				label="Part"
				options={partOptions}
				bind:value={partId}
				onchange={choosePart}
				data-testid="part"
			/>
			<Select
				label="Situation"
				options={routeOptions}
				bind:value={routeId}
				onchange={chooseRoute}
				data-testid="route"
			/>
		</div>
		<section class="in-intro" aria-labelledby="in-title">
			<div class="in-heading">
				<h2 id="in-title">{route?.title ?? context.title}</h2>
				<Info topic={HELP.map} />
			</div>
			{#if route}
				<ol class="in-steps" data-testid="steps">
					{#each route.steps as step (step.id)}
						{@const i = context.institutions.find((i) => i.id === step.id)!}
						<li>
							<button
								type="button"
								class="in-link"
								onclick={() => (selected = { type: 'node', id: step.id })}
								>{i.acronym ?? i.name}</button
							>: {step.note}
						</li>
					{/each}
				</ol>
			{:else}
				<p>{context.summary}</p>
			{/if}
		</section>
	</Panel>

	<Panel>
		<div class="in-key">
			<p class="hint">
				Select a box or an arrow's label for its details
				<Info topic={HELP.key} />
			</p>
			<ul aria-label="Institutions to show">
				{#each kinds as [kind, style] (kind)}
					<li>
						<button
							type="button"
							class="in-toggle"
							aria-pressed={!hidden.has(kind)}
							data-testid="kind-{kind}"
							onclick={() => toggle(kind)}
						>
							<svg viewBox="0 0 30 16" aria-hidden="true"
								><path
									d={shapePath(style.shape, 15, 8, 28, 14)}
									class="in-swatch"
									style:--kind="var({style.colour})"
									stroke-dasharray={style.dashed ? '4 2' : undefined}
								/></svg
							>{style.label}
						</button>
					</li>
				{/each}
			</ul>
			<ul aria-label="Relations to show">
				{#each Object.entries(FAMILY_STYLE) as [family, style] (family)}
					<li>
						<button
							type="button"
							class="in-toggle"
							aria-pressed={!hidden.has(family)}
							data-testid="family-{family}"
							onclick={() => toggle(family)}
						>
							<svg viewBox="0 0 24 10" aria-hidden="true"
								><line
									x1="1"
									y1="5"
									x2="23"
									y2="5"
									stroke="var({style.colour})"
									stroke-width="2.5"
									stroke-dasharray={style.dash}
								/></svg
							>{style.label}
						</button>
					</li>
				{/each}
			</ul>
		</div>
		{#key `${context.id}/${partId}`}
			<InstitutionGraph
				{context}
				part={part?.ids}
				{hidden}
				steps={route && steps(route)}
				bind:selected
			/>
		{/key}

		<div class="in-end">
			<details class="how">
				<summary>How it works</summary>
				<p>
					Each map is a list of institutions and the relations between them, each with its sources.
					Boxes stand for institutions, arrows for relations.
				</p>
				<p>
					ELK's layered layout draws each part top to bottom, with an overseeing or funding body
					usually above what it acts on. Member, part, implements and appeal arrows point up, to the
					larger or higher body. Ties without a direction have no arrowhead.
				</p>
			</details>
			<p class="in-asof">Facts checked on {context.asOf}. Each detail lists its sources.</p>
		</div>
	</Panel>

	{#if selected}
		<aside class="in-drawer" aria-label="Details" tabindex="-1" bind:this={drawer}>
			<DetailPanel {context} bind:selected onswitch={switchTo} />
		</aside>
	{/if}
</div>

<style>
	.in-pickers {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
		gap: var(--sp-3);
		margin-bottom: var(--sp-2);
	}

	.in-intro {
		margin-top: var(--sp-2);
	}

	.in-heading {
		display: flex;
		align-items: center;
		gap: var(--sp-1);
	}

	.in-intro h2 {
		margin: 0;
		font-size: var(--text-xl);
	}

	.in-intro p,
	.in-steps {
		margin: var(--sp-1) 0 0;
		max-width: 70ch;
		line-height: var(--leading);
	}

	.in-steps {
		display: flex;
		flex-direction: column;
		gap: var(--sp-1);
		padding-left: var(--sp-4);
	}

	.in-link {
		padding: 0;
		font: inherit;
		font-weight: 600;
		color: var(--accent);
		text-decoration: underline;
		background: none;
		border: none;
		cursor: pointer;
	}

	.in-page {
		max-width: none;
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
	}

	.in-key {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
		margin-bottom: var(--sp-3);
	}

	.in-key ul {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-1) var(--sp-3);
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
		color: var(--text-muted);
	}

	.in-key li {
		display: flex;
		align-items: center;
		gap: var(--sp-1);
	}

	.in-key svg {
		width: 1.9rem;
		height: 1rem;
		flex: none;
	}

	.in-swatch {
		fill: color-mix(in srgb, var(--kind) 14%, var(--surface));
		stroke: var(--kind);
		stroke-width: 1.5;
	}

	.in-toggle {
		display: flex;
		align-items: center;
		gap: var(--sp-1);
		min-height: 28px;
		padding: 2px var(--sp-2);
		font: inherit;
		color: var(--text);
		background: var(--surface);
		border: 1px solid var(--border-strong);
		border-radius: 999px;
		cursor: pointer;
	}

	.in-toggle[aria-pressed='false'] {
		color: var(--text-muted);
		text-decoration: line-through;
		background: none;
		border-style: dashed;
	}

	.in-toggle[aria-pressed='false'] svg {
		opacity: 0.35;
	}

	.in-end {
		margin-top: var(--sp-3);
		padding-top: var(--sp-3);
		border-top: 1px solid var(--border);
	}

	.in-end :global(details.how) {
		margin-top: 0;
	}

	.in-asof {
		margin: var(--sp-2) 0 0;
		font-size: var(--text-sm);
		color: var(--text-muted);
	}

	.in-drawer {
		position: fixed;
		top: var(--topbar-h);
		right: 0;
		bottom: 0;
		z-index: 10;
		width: min(26rem, 100vw);
		overflow-y: auto;
		animation: in-slide 0.15s ease-out;
	}

	.in-drawer:focus {
		outline: none;
	}

	.in-drawer:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: -2px;
	}

	.in-drawer > :global(.ui-panel) {
		min-height: 100%;
		border-radius: 0;
	}

	@keyframes in-slide {
		from {
			transform: translateX(100%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.in-drawer {
			animation: none;
		}
	}
</style>
