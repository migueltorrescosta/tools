<!--
	A calm wait of some seconds: a soft light drifts along a thin line, above a plain sentence on
	what is happening. For a wait whose length is unknown; after 15 `seconds` it says that it is
	still going. Under reduced motion the line rests. Reserve the result's space around it, so
	nothing jumps when it arrives.

	Not `aria-busy`: screen readers skip live regions inside a busy box, and these are the message.
-->
<script lang="ts">
	let {
		label,
		seconds
	}: {
		/** What is happening, e.g. "Counting restaurants in OpenStreetMap." */
		label: string;
		/** How long it has taken so far. */
		seconds?: number;
	} = $props();
</script>

<div class="ui-waiting">
	<span class="ui-waiting-line" aria-hidden="true"><span></span></span>
	<p>
		<span role="status">{label}</span>
		<span class="ui-waiting-still" role="status"
			>{#if seconds !== undefined && seconds >= 15}Still going.{/if}</span
		>
	</p>
</div>

<style>
	.ui-waiting {
		display: grid;
		justify-items: inherit;
		gap: var(--sp-2);
		width: 100%;
		font-size: var(--text-sm);
	}
	p {
		margin: 0;
	}
	.ui-waiting-still {
		color: var(--text-muted);
	}
	.ui-waiting-line {
		position: relative;
		width: min(100%, 14rem);
		height: 3px;
		border-radius: 2px;
		overflow: hidden;
		background: color-mix(in oklab, var(--text-muted) 25%, transparent);
	}
	/* Slow and eased at both ends: one pass takes three seconds. */
	.ui-waiting-line span {
		position: absolute;
		inset: 0 60% 0 0;
		background: linear-gradient(to right, transparent, var(--accent), transparent);
		animation: ui-waiting-drift 3s ease-in-out infinite alternate;
	}
	@keyframes ui-waiting-drift {
		to {
			transform: translateX(150%);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.ui-waiting-line span {
			inset: 0;
			animation: none;
		}
	}
</style>
