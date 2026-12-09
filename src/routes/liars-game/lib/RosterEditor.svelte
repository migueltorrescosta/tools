<!-- The bots in the game: a preset or family per row, its parameters and how many copies. -->
<script lang="ts">
	import {
		FAMILIES,
		PRESETS,
		familyById,
		matchPreset,
		preset,
		specProblems
	} from '#lib/liars-game/bots.js';
	import { LIMITS } from '#lib/liars-game/state.js';
	import type { Entry } from '#lib/liars-game/tournament.js';
	import { Alert, Button, Field, NumberInput } from '#lib/ui/index.js';

	let { roster = $bindable() }: { roster: Entry[] } = $props();

	/** The picker's value: a preset id, or "family:<id>" for a custom bot. */
	const pick = (e: Entry) => {
		const p = matchPreset(e.spec);
		return p ? p.id : `family:${e.spec.family}`;
	};

	function choose(k: number, value: string) {
		if (value.startsWith('family:')) {
			const f = familyById.get(value.slice(7));
			if (!f) return;
			// Keep the parameters when they fit the family, else start from its first preset
			const base = PRESETS.find((p) => p.family === f.id);
			roster[k].spec = {
				family: f.id,
				params: base ? [...base.params] : f.params.map((p) => p.min)
			};
		} else roster[k].spec = preset(value);
	}

	function add() {
		roster.push({ spec: preset('half'), copies: 1 });
	}
</script>

<ol class="roster" data-testid="roster">
	{#each roster as entry, k (k)}
		{@const family = familyById.get(entry.spec.family)}
		{@const problems = specProblems(entry.spec)}
		<li class="row" data-testid="bot-row">
			<div class="main">
				<Field label="Bot {k + 1}">
					{#snippet children(props)}
						<select
							class="control"
							value={pick(entry)}
							onchange={(e) => choose(k, e.currentTarget.value)}
							data-testid="bot-pick"
							{...props}
						>
							<optgroup label="From the notebook">
								{#each PRESETS as p (p.id)}<option value={p.id}>{p.label}</option>{/each}
							</optgroup>
							<optgroup label="Custom">
								{#each FAMILIES as f (f.id)}<option value="family:{f.id}">{f.label}</option>{/each}
							</optgroup>
						</select>
					{/snippet}
				</Field>
				<div class="copies">
					<NumberInput
						label="Copies"
						name="Copies of bot {k + 1}"
						value={entry.copies}
						onchange={(v) => (roster[k].copies = v)}
						error={Number.isInteger(entry.copies) &&
						entry.copies >= 1 &&
						entry.copies <= LIMITS.maxCopies
							? undefined
							: `Use 1 to ${LIMITS.maxCopies}.`}
					/>
				</div>
				<Button
					variant="link"
					tone="muted"
					onclick={() => roster.splice(k, 1)}
					disabled={roster.length <= 1}
					aria-label="Remove bot {k + 1}">Remove</Button
				>
			</div>
			{#if family}
				<p class="about">{family.about}</p>
				{#if family.params.length}
					<div class="params">
						{#each family.params as p, j (p.key)}
							<NumberInput
								label={p.label}
								name="{p.label} of bot {k + 1}"
								value={entry.spec.params[j]}
								onchange={(v) => (roster[k].spec.params[j] = v)}
							/>
						{/each}
					</div>
				{/if}
			{/if}
			{#each problems as msg, i (i)}<Alert tone="warning" live={false}>{msg}</Alert>{/each}
		</li>
	{/each}
</ol>
<Button onclick={add} size="sm" data-testid="add-bot">Add a bot</Button>

<style>
	.roster {
		list-style: none;
		margin: 0 0 var(--sp-2);
		padding: 0;
		display: grid;
		gap: var(--sp-3);
	}
	.row {
		display: grid;
		gap: var(--sp-1);
		padding-bottom: var(--sp-3);
		border-bottom: 1px solid var(--border);
	}
	.main {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--sp-2) var(--sp-3);
	}
	.copies {
		width: 6rem;
	}
	.params {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
		gap: var(--sp-2);
		max-width: 30rem;
	}
	.about {
		margin: 0;
		font-size: var(--text-sm);
		color: var(--text-muted);
	}
</style>
