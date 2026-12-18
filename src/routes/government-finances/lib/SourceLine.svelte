<!--
	A chart's sources: each dataset behind the shown blocks, linked to its page (DOI where there
	is one) and to the exact query that returns the country's numbers, with the retrieval date.
-->
<script lang="ts">
	import { COUNTRIES, type Country, type SourceInfo } from '#lib/government-finances/schema.js';
	import { fillTemplate } from '#lib/government-finances/queries.js';

	let {
		country,
		blocks,
		extra = [],
		sources,
		retrieved,
		flags = []
	}: {
		country: Country;
		/** Keys of `country.sources` the chart draws on (revenue, functions, households…). */
		blocks: string[];
		/** Source keys beyond the blocks', e.g. the detail file's (revenue layers, types). */
		extra?: string[];
		sources: Record<string, SourceInfo>;
		retrieved: string;
		/** Plain words for the year's flags, e.g. "provisional". */
		flags?: string[];
	} = $props();

	const info = $derived(COUNTRIES.find((c) => c.id === country.id));
	const keys = $derived([
		...new Set([...blocks.flatMap((b) => country.sources[b] ?? []), ...extra])
	]);
</script>

<p class="gf-source" data-testid="source">
	{#if flags.length}<span class="gf-flags">Includes {flags.join(', ')} figures.</span>{/if}
	Source{keys.length > 1 ? 's' : ''}:
	{#each keys as k, n (k)}
		{@const s = sources[k]}
		{#if s}
			{n > 0 ? '; ' : ''}{s.publisher},
			<a href={s.doi ?? s.page} target="_blank" rel="noreferrer">{s.title}</a>
			{#if info}(<a
					href={fillTemplate(s.api, info)}
					target="_blank"
					rel="noreferrer"
					aria-label="Query for {s.dataset}, {country.name}">query</a
				>){/if}
		{/if}
	{/each}. Retrieved {retrieved}.
</p>

<style>
	.gf-source {
		margin: var(--sp-2) 0 0;
		font-size: var(--text-xs);
		color: var(--text-muted);
		overflow-wrap: anywhere;
	}
	.gf-flags {
		color: var(--text);
	}
</style>
