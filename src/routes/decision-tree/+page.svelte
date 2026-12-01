<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { browserStorage, createPersistGate } from '#lib/persist-gate.js';
	import { buildGraph, encodePath, restorePath } from '#lib/decision-tree/graph.js';
	import DecisionTree from '#lib/decision-tree/DecisionTree.svelte';
	import { PageHeader, Panel } from '#lib/ui/index.js';
	import { validateGraph } from '#lib/decision-tree/validation.js';
	import rawTreeData from '#lib/decision-tree/data/tree.json';
	import type { DecisionGraph, TraversalPath, RawTree } from '#lib/decision-tree/types.js';
	const treeData = rawTreeData as RawTree;

	// Build the graph once
	const graph: DecisionGraph = buildGraph(treeData);

	// Validate in dev mode
	if (import.meta.env.DEV) {
		const errors = validateGraph(graph);
		if (errors.length > 0) {
			console.error('Decision tree validation errors:', errors);
		}
	}

	// --- State ---
	let traversalPath = $state<TraversalPath>([]);
	// Set in onMount; e2e tests wait for it so clicks are not lost before hydration
	let hydrated = $state(false);
	// SvelteKit's shallow routing throws (in dev) until the router has started,
	// which happens after onMount, so the URL is synced only once this is set
	let routerReady = $state(false);

	// --- URL helpers ---
	function writePathToUrl(path: TraversalPath) {
		// Untracked: the shallow goto must not make the sync effect depend on page
		const url = untrack(() => new URL(page.url.href));
		if (path.length > 0) {
			url.searchParams.set('p', encodePath(graph, path));
		} else {
			url.searchParams.delete('p');
		}
		goto(url, { shallow: true, replace: true });
	}

	// --- Autosave & URL sync ---
	const STORAGE_KEY = 'decision-tree-path';
	// Closed until onMount has restored the saved path: this effect runs before
	// onMount and would otherwise overwrite the saved path and ?p with [].
	const persist = createPersistGate(browserStorage());

	$effect(() => {
		const path = traversalPath;
		const json = JSON.stringify(path);
		if (!persist.isOpen) return;
		try {
			persist.write(STORAGE_KEY, json);
		} catch {
			// Storage full or blocked: the URL still carries the path
		}
		if (routerReady) writePathToUrl(path);
	});

	// --- Init ---
	onMount(() => {
		// Restore state: URL takes priority, then localStorage
		let saved: string | null = null;
		try {
			saved = localStorage.getItem(STORAGE_KEY);
		} catch {
			// Storage blocked: start from the URL or the root
		}
		traversalPath = restorePath(graph, page.url.searchParams.get('p'), saved);
		persist.open();
		hydrated = true;
		// A macrotask runs after SvelteKit finishes starting the router
		const timer = setTimeout(() => (routerReady = true));
		return () => clearTimeout(timer);
	});
</script>

<div class="container" data-hydrated={hydrated || undefined}>
	<PageHeader path="/decision-tree" />

	<div class="tree-box">
		<Panel>
			<DecisionTree {graph} bind:path={traversalPath}>
				{#snippet end()}
					<details class="how" id="how" data-testid="how">
						<summary>How it works</summary>
						<p>
							Pick a guide and answer one question at a time until you reach a recommendation.
							Change an earlier answer to take another branch.
						</p>
						<p>
							Your answers stay in this browser and the page address, so you can share the link. The
							unit guide's sources are in the
							<a href="https://github.com/migueltorrescosta/tools/blob/main/docs/decision-tree.md"
								>docs</a
							>.
						</p>
					</details>
				{/snippet}
			</DecisionTree>
		</Panel>
	</div>
</div>

<style>
	/* One centred box: the recommendation, the path to it, then Start over and How it works */
	.tree-box {
		max-width: 48rem;
		margin-inline: auto;
	}
</style>
