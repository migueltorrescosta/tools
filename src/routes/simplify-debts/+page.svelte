<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { Alert, Button, PageHeader, Panel, SegmentedControl, Select } from '#lib/ui/index.js';
	import { roundTo, settleFewest, settleThrough, total } from '#lib/simplify-debts.js';
	import BalanceBars from './lib/BalanceBars.svelte';
	import FlowSankey from './lib/FlowSankey.svelte';
	import FlowNetwork from './lib/FlowNetwork.svelte';

	// PROTOTYPE: ?flow=sankey|network|list, ?input=table|paste, ?bars=sorted|input
	const q = (k: string, d: string) => page.url.searchParams.get(k) ?? d;
	const flowVariant = $derived(q('flow', 'sankey'));
	const inputVariant = $derived(q('input', 'table'));
	const barsVariant = $derived(q('bars', 'sorted'));

	let hydrated = $state(false);
	onMount(() => (hydrated = true));

	interface Row {
		name: string;
		amount: string;
	}
	const SAMPLE: Row[] = [
		{ name: 'Ana', amount: '70' },
		{ name: 'Ben', amount: '20' },
		{ name: 'Caro', amount: '20' },
		{ name: 'Dev', amount: '-30' },
		{ name: 'Eli', amount: '-40' },
		{ name: 'Fay', amount: '-40' }
	];
	let rows = $state<Row[]>(SAMPLE.map((r) => ({ ...r })));
	let paste = $state(SAMPLE.map((r) => `${r.name}, ${r.amount}`).join('\n'));

	/** Minor units (cents) from typed text; NaN when not a number. */
	const cents = (t: string) => {
		const s = t.trim().replace(/[\s_]/g, '').replace(',', '.').replace('−', '-');
		return s === '' || !/^[+-]?\d*\.?\d{0,2}$/.test(s) ? NaN : Math.round(Number(s) * 100);
	};
	const parsed = $derived(
		inputVariant === 'paste'
			? paste
					.split('\n')
					.map((l) => l.trim())
					.filter(Boolean)
					.map((l) => {
						const m = l.match(/^(.*?)[\s,;:\t]+([+\-−]?[\d.,]+)$/);
						return { name: m?.[1].trim() ?? l, amount: m?.[2] ?? '' };
					})
			: rows
	);
	const names = $derived(parsed.map((r) => r.name.trim()));
	const amounts = $derived(parsed.map((r) => cents(r.amount)));
	const fmt = (c: number) =>
		(c / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

	const bad = $derived(amounts.some((a) => Number.isNaN(a)) || names.some((n) => !n));
	const gap = $derived(bad ? 0 : total(amounts));
	const ready = $derived(!bad && gap === 0 && parsed.length >= 2);

	// Options
	type Mode = 'fewest' | 'through';
	let mode = $state<Mode>((q('mode', 'fewest') as Mode) ?? 'fewest');
	let hub = $state(q('hub', '0'));
	let step = $state(q('round', '1'));

	let shown = $state(q('result', '') === '1');
	const settled = $derived.by(() => {
		if (!ready) return null;
		const b = roundTo(amounts, Number(step));
		const s = mode === 'through' ? settleThrough(b, Number(hub)) : settleFewest(b);
		return { balances: b, ...s };
	});
	const order = $derived(
		settled
			? names
					.map((_, i) => i)
					.sort((a, z) =>
						barsVariant === 'sorted' ? settled.balances[z] - settled.balances[a] : a - z
					)
			: []
	);
	const maxPay = $derived(settled ? Math.max(1, ...settled.payments.map((p) => p.amount)) : 1);
</script>

<div class="container" data-hydrated={hydrated || undefined}>
	<PageHeader path="/simplify-debts" />

	<div class="split-view">
		<Panel title="Balances">
			<div class="stack">
				<p class="hint">Enter what each person owes (+) or is owed (−).</p>
				{#if inputVariant === 'paste'}
					<textarea
						class="control"
						rows="8"
						aria-label="One person per line: name, amount"
						bind:value={paste}
					></textarea>
					<p class="hint">{parsed.length} people read. One per line: name, amount.</p>
				{:else}
					<table class="rows">
						<thead><tr><th>Name</th><th>Balance</th><th><span class="sr-only">Remove</span></th></tr></thead>
						<tbody>
							{#each rows as r, i (i)}
								<tr>
									<td><input class="control" aria-label="Name {i + 1}" bind:value={r.name} /></td>
									<td
										><input
											class="control num"
											inputmode="decimal"
											aria-label="Balance of {r.name || `person ${i + 1}`}"
											aria-invalid={Number.isNaN(cents(r.amount)) ? 'true' : undefined}
											bind:value={r.amount}
										/></td
									>
									<td
										><Button
											variant="ghost"
											size="sm"
											aria-label="Remove {r.name}"
											tooltip="Remove {r.name}"
											onclick={() => rows.splice(i, 1)}>×</Button
										></td
									>
								</tr>
							{/each}
						</tbody>
					</table>
					<div class="cluster">
						<Button size="sm" onclick={() => rows.push({ name: '', amount: '' })}>Add person</Button>
						<Button size="sm" variant="link" tone="muted">Paste a list</Button>
					</div>
				{/if}
				{#if bad}
					<Alert tone="warning">Give every row a name and an amount.</Alert>
				{:else if gap !== 0}
					<Alert tone="danger"
						>Balances sum to {gap > 0 ? '+' : '−'}{fmt(Math.abs(gap))}, not 0. Fix a row to go on.</Alert
					>
				{:else}
					<Alert tone="success">Balances sum to 0.</Alert>
				{/if}
			</div>
		</Panel>

		<Panel title="Options">
			<div class="stack">
				<SegmentedControl
					legend="Who pays whom"
					bind:value={mode}
					options={[
						{ value: 'fewest', label: 'Fewest payments' },
						{ value: 'through', label: 'Through one person' }
					]}
				/>
				{#if mode === 'through'}
					<Select
						label="Everyone settles with"
						bind:value={hub}
						options={names.map((n, i) => ({ value: String(i), label: n || `Person ${i + 1}` }))}
					/>
				{/if}
				<Select
					label="Round payments to"
					bind:value={step}
					options={[
						{ value: '1', label: '0.01' },
						{ value: '100', label: '1' },
						{ value: '500', label: '5' },
						{ value: '1000', label: '10' }
					]}
				/>
				<Button variant="primary" disabled={!ready} onclick={() => (shown = true)}>Simplify</Button>
			</div>
		</Panel>
	</div>

	{#if shown && settled}
		<div class="results stack">
			<Panel title="{settled.payments.length} payments settle it">
				<ol class="payments">
					{#each settled.payments as p, i (i)}
						<li>
							<span>{names[p.from]}</span><span class="arrow" aria-label="pays">→</span><span
								>{names[p.to]}</span
							>
							<span class="amount">{fmt(p.amount)}</span>
							{#if flowVariant === 'list'}
								<span class="bar" style:width="{(p.amount / maxPay) * 100}%"></span>
							{/if}
						</li>
					{/each}
				</ol>
			</Panel>
			<div class="split-view">
				<Panel title="Balances">
					<BalanceBars
						names={order.map((i) => names[i])}
						balances={order.map((i) => settled.balances[i])}
						format={fmt}
					/>
				</Panel>
				{#if flowVariant !== 'list'}
					<Panel title="Payments">
						{#if flowVariant === 'network'}
							<FlowNetwork {names} balances={settled.balances} payments={settled.payments} format={fmt} />
						{:else}
							<FlowSankey {names} payments={settled.payments} format={fmt} />
						{/if}
					</Panel>
				{/if}
			</div>
		</div>
	{/if}
</div>

<style>
	.rows {
		width: 100%;
		border-collapse: collapse;
	}
	.rows th {
		text-align: left;
		font-size: var(--text-sm);
		color: var(--text-muted);
		font-weight: normal;
	}
	.rows td {
		padding: 2px 4px 2px 0;
	}
	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.results {
		margin-top: var(--sp-3);
	}
	.payments {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: var(--sp-1);
	}
	.payments li {
		display: grid;
		grid-template-columns: 6rem 1.5rem 6rem 6rem 1fr;
		align-items: center;
	}
	.arrow {
		color: var(--text-muted);
	}
	.amount {
		text-align: right;
		font-variant-numeric: tabular-nums;
		padding-right: var(--sp-2);
	}
	.bar {
		height: 10px;
		border-radius: 3px;
		background: var(--data-1);
	}
</style>
