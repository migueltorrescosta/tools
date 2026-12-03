<script lang="ts">
	// Merit profile: each choice's scores as one bar from lowest (pale) to
	// highest (deep), with the median line at half its graders.
	import { Legend } from '#lib/ui/index.js';
	import type { MeritProfile } from '#lib/rank-vote/charts.js';

	let { profile }: { profile: MeritProfile } = $props();

	const shade = (k: number) =>
		`color-mix(in oklab, var(--data-1) ${Math.round(35 + (65 * k) / Math.max(1, profile.bands.length - 1))}%, var(--surface))`;
	const pct = (x: number) => `${Math.round(x * 100)}%`;
</script>

<figure class="rv-merit">
	<figcaption>Spread of scores</figcaption>
	<Legend
		label="Scores"
		items={profile.bands.map((b, k) => ({ key: k, label: b.label, colour: shade(k) }))}
	/>
	<ul>
		{#each profile.rows as row (row.index)}
			<li>
				<span class="name">{row.label}</span>
				<span
					class="bar"
					role="img"
					aria-label="{row.label}: {profile.bands
						.map((b, k) => `${b.label} ${pct(row.shares[k])}`)
						.join(', ')}"
				>
					{#each row.shares as s, k (k)}
						{#if s > 0}<span style:width={pct(s)} style:background={shade(k)}></span>{/if}
					{/each}
					<span class="median" aria-hidden="true"></span>
				</span>
			</li>
		{/each}
	</ul>
	<p class="key">The line marks half the voters: the score there is the median.</p>
</figure>

<style>
	figure {
		margin: 0;
		display: grid;
		gap: var(--sp-1);
		min-width: 0;
	}
	figcaption {
		font-size: var(--text-sm);
		font-weight: 600;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: minmax(4rem, max-content) minmax(6rem, 1fr);
		gap: var(--sp-1) var(--sp-2);
		align-items: center;
	}
	li {
		display: contents;
	}
	.name {
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
		max-width: 12rem;
	}
	.bar {
		position: relative;
		display: flex;
		gap: 2px;
		height: 0.9rem;
	}
	.bar > span:not(.median) {
		height: 100%;
	}
	.bar > span:first-child {
		border-radius: 4px 0 0 4px;
	}
	.median {
		position: absolute;
		left: 50%;
		top: -3px;
		bottom: -3px;
		border-left: 1px dashed var(--text);
	}
	.key {
		margin: 0;
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
</style>
