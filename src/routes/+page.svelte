<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { GROUP_EMOJI, isNew, routes, TOOL_GROUPS } from '#lib/routes.js';
	import { Panel } from '#lib/ui/index.js';

	const groups = TOOL_GROUPS.map((group) => ({
		group,
		id: `group-${group.toLowerCase().replaceAll(' ', '-')}`,
		tools: routes.filter((route) => route.group === group)
	}));

	// New is decided in the browser, so a page built weeks ago doesn't keep the badge.
	let now: Date | undefined = $state();
	onMount(() => (now = new Date()));
</script>

<svelte:head>
	<title>Tools</title>
</svelte:head>

<div class="container home">
	<h1 class="sr-only">Tools</h1>

	<div class="groups">
		{#each groups as { group, id, tools } (group)}
			<div class="group">
				<Panel title={group} icon={GROUP_EMOJI[group]} headingId={id}>
					<ul class="tools-list">
						{#each tools as route (route.path)}
							<li>
								<a class="tool" href={resolve(route.path as '/')}>
									<span class="tool-name"
										><span class="emoji" aria-hidden="true">{route.emoji}</span
										>{route.name}{#if now && isNew(route, now)}<span class="new">New</span
											>{/if}</span
									>
									<span class="tool-desc">{route.description}</span>
								</a>
							</li>
						{/each}
					</ul>
				</Panel>
			</div>
		{/each}
	</div>
</div>

<style>
	/* One box per group: stacked on a phone, in columns on a wider screen. */
	.groups {
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
	}
	@media (min-width: 48rem) {
		.groups {
			display: block;
			columns: 2;
			column-gap: var(--sp-4);
		}
		.group {
			break-inside: avoid;
			margin-bottom: var(--sp-4);
		}
	}
	@media (min-width: 72rem) {
		.groups {
			columns: 3;
		}
	}
	.tools-list {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.tool {
		display: block;
		margin: 0 calc(-1 * var(--sp-2));
		padding: var(--sp-2);
		border-radius: var(--radius);
		color: var(--text);
		text-decoration: none;
	}
	.tool:hover {
		background: var(--surface-2);
	}
	.tool:hover .tool-name {
		color: var(--accent);
	}
	.tool-name {
		display: block;
		font-size: 1rem;
		font-weight: 600;
	}
	.emoji {
		display: inline-block;
		width: 1.6em;
	}
	.new {
		margin-left: var(--sp-2);
		padding: 1px 6px;
		border-radius: var(--radius-sm);
		background: var(--accent-bg);
		color: var(--text);
		font-size: var(--text-xs);
		font-weight: 600;
		vertical-align: 2px;
	}
	.tool-desc {
		display: block;
		margin-top: 2px;
		padding-left: 1.6em;
		color: var(--text-muted);
		font-size: var(--text-md);
	}
</style>
