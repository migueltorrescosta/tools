<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { page } from '$app/state';
	import { copyToClipboard } from '#lib/clipboard.js';
	import { Alert, Button, PageHeader, Panel } from '#lib/ui/index.js';
	import {
		EXACT_LIMIT,
		parseAmount,
		parseList,
		settle,
		total,
		type Settlement
	} from '#lib/simplify-debts.js';
	import BalanceBars from './lib/BalanceBars.svelte';
	import FlowSankey from './lib/FlowSankey.svelte';
	import { decodeRows, encodeRows, paymentsText, type Row } from './lib/share.js';

	// PROTOTYPE for the layout round: ?layout=columns|inline|wide, ?go=button
	const layout = $derived(page.url.searchParams.get('layout') ?? 'columns');
	const live = $derived(page.url.searchParams.get('go') !== 'button');
	let pressed = $state(false);

	const EXAMPLE: Row[] = [
		{ name: 'Ana', amount: '-70' },
		{ name: 'Ben', amount: '-20' },
		{ name: 'Caro', amount: '-20' },
		{ name: 'Dev', amount: '30' },
		{ name: 'Eli', amount: '40' },
		{ name: 'Fay', amount: '40' }
	];

	let rows = $state<Row[]>(EXAMPLE.map((r) => ({ ...r })));
	let isExample = $state(true);
	let pasting = $state(false);
	let pasteText = $state('');
	const PASTE_HINT = 'Ana, 25\nBen, -10.50\nCaro, -14.50';
	let hydrated = $state(false);

	onMount(() => {
		const fromLink = decodeRows(location.hash);
		if (fromLink.length) {
			rows = fromLink;
			isExample = false;
		}
		hydrated = true;
	});

	// ---- Reading the rows -------------------------------------------------------

	const amounts = $derived(rows.map((r) => parseAmount(r.amount)));
	const names = $derived(rows.map((r, i) => r.name.trim() || `Person ${i + 1}`));
	const blank = (r: Row) => !r.name.trim() && !r.amount.trim();
	const filled = $derived(rows.map((r, i) => i).filter((i) => !blank(rows[i])));
	const badAmount = $derived(filled.filter((i) => Number.isNaN(amounts[i])));
	const gap = $derived(badAmount.length ? 0 : total(filled.map((i) => amounts[i])));
	const ready = $derived(filled.length >= 2 && badAmount.length === 0 && gap === 0);
	const cents = $derived(filled.some((i) => amounts[i] % 100 !== 0));
	const fmt = (c: number) =>
		(c / 100).toLocaleString('en-GB', {
			minimumFractionDigits: cents ? 2 : 0,
			maximumFractionDigits: 2
		});

	// ---- Settling ---------------------------------------------------------------

	/** Above this many people with a balance, settle in the worker. */
	const SYNC_LIMIT = 16;
	let worker: Worker | undefined;
	let request = 0;
	let settled = $state<{ key: string; s: Settlement } | null>(null);
	const balances = $derived(filled.map((i) => amounts[i]));
	const key = $derived(ready ? balances.join(',') : '');

	$effect(() => {
		const k = key;
		if (!k) return;
		const b = untrack(() => balances);
		if (b.filter((x) => x !== 0).length <= SYNC_LIMIT) {
			settled = { key: k, s: settle(b) };
			return;
		}
		worker ??= new Worker(new URL('../../lib/simplify-debts.worker.ts', import.meta.url), {
			type: 'module'
		});
		const id = ++request;
		worker.onmessage = (e) => {
			if (e.data.id === request) settled = { key: k, s: e.data.settlement };
		};
		worker.postMessage({ id, balances: b });
	});
	onMount(() => () => worker?.terminate());

	const current = $derived(ready && settled?.key === key && (live || pressed) ? settled.s : null);
	const busy = $derived(ready && settled?.key !== key);
	const people = $derived(filled.map((i) => names[i]));
	const lines = $derived(current ? paymentsText(people, current.payments, fmt) : '');

	// Edits after a press hide the result until the next press.
	$effect(() => {
		void key;
		untrack(() => (pressed = false));
	});

	// ---- Editing ----------------------------------------------------------------

	function edited() {
		isExample = false;
		history.replaceState(history.state, '', location.pathname + location.search);
	}
	function addRow() {
		rows.push({ name: '', amount: '' });
		edited();
	}
	function removeRow(i: number) {
		rows.splice(i, 1);
		if (rows.length === 0) rows.push({ name: '', amount: '' });
		edited();
	}
	function clearAll() {
		rows = [
			{ name: '', amount: '' },
			{ name: '', amount: '' }
		];
		edited();
	}
	function usePaste() {
		const read = parseList(pasteText);
		if (read.length) rows = read;
		pasting = false;
		edited();
	}

	let copied = $state<'text' | 'link' | null>(null);
	async function copy(what: 'text' | 'link') {
		const text =
			what === 'text'
				? lines
				: `${location.origin}${location.pathname}#${encodeRows(filled.map((i) => rows[i]))}`;
		try {
			await copyToClipboard(text);
			copied = what;
			setTimeout(() => (copied = null), 2000);
		} catch {
			copied = null;
		}
	}

	const maxAbs = $derived(Math.max(1, ...filled.map((i) => Math.abs(amounts[i]) || 0)));
</script>

<div class="container" data-hydrated={hydrated || undefined}>
	<PageHeader path="/simplify-debts" />

	<div class="layout {layout}">
		<section class="input">
			<Panel title="Balances">
				{#snippet actions()}
					<Button size="sm" variant="link" tone="muted" onclick={() => (pasting = !pasting)}
						>{pasting ? 'Back to table' : 'Paste a list'}</Button
					>
					<Button size="sm" variant="link" tone="muted" onclick={clearAll}>Clear</Button>
				{/snippet}
				<div class="stack tight">
					{#if pasting}
						<textarea
							class="control"
							rows="8"
							aria-label="List of people, one per line: name, amount"
							placeholder={PASTE_HINT}
							bind:value={pasteText}
						></textarea>
						<div class="cluster">
							<Button size="sm" variant="primary" onclick={usePaste}
								>Use {parseList(pasteText).length} people</Button
							>
						</div>
					{:else}
						{#if isExample}<p class="hint">Example group. Type over it, or Clear.</p>{/if}
						<table class="rows">
							<thead>
								<tr>
									<th scope="col">Name</th>
									<th scope="col" class="num">Owed + / owes −</th>
									{#if layout === 'inline'}<th scope="col" class="barhead"
											><span class="sr-only">Bar</span></th
										>{/if}
									<th scope="col"><span class="sr-only">Remove</span></th>
								</tr>
							</thead>
							<tbody>
								{#each rows as r, i (i)}
									{@const bad = !blank(r) && Number.isNaN(amounts[i])}
									<tr>
										<td
											><input
												class="control"
												aria-label="Name {i + 1}"
												autocomplete="off"
												bind:value={r.name}
												oninput={edited}
											/></td
										>
										<td
											><input
												class="control num"
												inputmode="decimal"
												autocomplete="off"
												aria-label="Balance of {names[i]}"
												aria-invalid={bad ? 'true' : undefined}
												bind:value={r.amount}
												oninput={edited}
											/></td
										>
										{#if layout === 'inline'}
											<td class="barcell" aria-hidden="true">
												{#if !bad && amounts[i]}
													<span
														class="minibar {amounts[i] > 0 ? 'owed' : 'owes'}"
														style:width="{(Math.abs(amounts[i]) / maxAbs) * 50}%"
													></span>
												{/if}
											</td>
										{/if}
										<td
											><Button
												variant="ghost"
												size="sm"
												aria-label="Remove {names[i]}"
												tooltip="Remove {names[i]}"
												onclick={() => removeRow(i)}>×</Button
											></td
										>
									</tr>
								{/each}
							</tbody>
						</table>
						<div class="cluster">
							<Button size="sm" onclick={addRow}>Add person</Button>
						</div>
					{/if}
					<div aria-live="polite">
						{#if badAmount.length}
							<Alert tone="warning" live={false}
								>Fix the amount for {badAmount.map((i) => names[i]).join(', ')}.</Alert
							>
						{:else if filled.length < 2}
							<Alert tone="info" live={false}>Add at least 2 people.</Alert>
						{:else if gap !== 0}
							<Alert tone="danger" live={false}
								>Balances add up to {gap > 0 ? '+' : '−'}{fmt(Math.abs(gap))}. Change them until
								they add up to 0.</Alert
							>
						{/if}
					</div>
					{#if !live}
						<Button variant="primary" disabled={!ready} onclick={() => (pressed = true)}
							>Simplify</Button
						>
					{/if}
				</div>
			</Panel>
		</section>

		<section class="payments">
			<Panel title={current ? `${current.payments.length} payments` : 'Payments'}>
				{#snippet actions()}
					{#if current}
						<Button size="sm" variant="link" tone="muted" onclick={() => copy('text')}
							>{copied === 'text' ? 'Copied' : 'Copy'}</Button
						>
						<Button size="sm" variant="link" tone="muted" onclick={() => copy('link')}
							>{copied === 'link' ? 'Copied' : 'Copy link'}</Button
						>
					{/if}
				{/snippet}
				{#if current}
					{#if current.payments.length === 0}
						<p class="hint">Nobody owes anything.</p>
					{:else}
						<ol class="paylist">
							{#each current.payments as p, i (i)}
								<li data-testid="payment">
									<span class="who">{people[p.from]}</span>
									<span class="to">pays</span>
									<span class="who">{people[p.to]}</span>
									<span class="amount">{fmt(p.amount)}</span>
								</li>
							{/each}
						</ol>
					{/if}
					{#if !current.exact}
						<p class="hint">
							More than {EXACT_LIMIT} people: this may not be the fewest payments.
						</p>
					{/if}
				{:else if busy}
					<p class="hint">Finding the fewest payments…</p>
				{:else}
					<p class="hint">
						{ready ? 'Press Simplify.' : 'Payments appear once the balances add up to 0.'}
					</p>
				{/if}
			</Panel>
			{#if current && current.payments.length}
				<Panel title="Who pays whom">
					<FlowSankey names={people} payments={current.payments} format={fmt} />
				</Panel>
			{/if}
		</section>

		{#if layout !== 'inline'}
			<section class="bars">
				<Panel title="Balances chart">
					<BalanceBars
						names={people}
						balances={filled.map((i) => (Number.isNaN(amounts[i]) ? 0 : amounts[i]))}
						format={fmt}
					/>
				</Panel>
			</section>
		{/if}
	</div>
</div>

<style>
	.layout {
		display: grid;
		gap: var(--sp-3);
		align-items: start;
	}
	.layout > section {
		display: grid;
		gap: var(--sp-3);
		min-width: 0;
	}
	/* Three columns: input | payments and flow | balances chart. */
	@media (min-width: 1000px) {
		.layout.columns {
			grid-template-columns: minmax(300px, 1fr) minmax(320px, 1.2fr) minmax(280px, 1fr);
		}
		.layout.inline {
			grid-template-columns: minmax(360px, 1fr) minmax(360px, 1.2fr);
		}
		.layout.wide {
			grid-template-columns: 1fr 1fr;
		}
		.layout.wide .input {
			grid-column: 1 / -1;
		}
		.layout.wide .rows tbody {
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
			column-gap: var(--sp-3);
		}
		.layout.wide .rows thead {
			display: none;
		}
		.layout.wide .rows tr {
			display: grid;
			grid-template-columns: 1fr 6.5rem 2.25rem;
		}
	}
	@media (min-width: 700px) and (max-width: 999px) {
		.layout {
			grid-template-columns: 1fr 1fr;
		}
	}
	.tight {
		--gap: var(--sp-2);
	}
	.rows {
		width: 100%;
		border-collapse: collapse;
		table-layout: fixed;
	}
	.rows th:nth-child(2) {
		width: 6.5rem;
	}
	.rows th:last-child {
		width: 2.25rem;
	}
	.rows th.barhead {
		width: 28%;
	}
	.rows th {
		text-align: left;
		font-size: var(--text-xs);
		color: var(--text-muted);
		font-weight: normal;
		padding-bottom: var(--sp-1);
	}
	.rows th.num {
		text-align: right;
	}
	.rows td {
		padding: 1px var(--sp-1) 1px 0;
	}
	.rows .control {
		min-height: var(--control-h-sm);
		padding-block: 2px;
	}
	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.barcell {
		position: relative;
		height: var(--control-h-sm);
		background: linear-gradient(var(--border-strong), var(--border-strong)) center / 1px 100%
			no-repeat;
	}
	.minibar {
		position: absolute;
		top: 25%;
		height: 50%;
		border-radius: 2px;
	}
	.minibar.owed {
		left: 50%;
		background: var(--success-fill);
		border: 1px solid var(--success);
	}
	.minibar.owes {
		right: 50%;
		background: var(--danger-fill);
		border: 1px solid var(--danger);
	}
	.paylist {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		grid-template-columns: auto auto auto 1fr;
		column-gap: var(--sp-2);
		row-gap: var(--sp-1);
	}
	.paylist li {
		display: contents;
	}
	.to {
		color: var(--text-muted);
	}
	.amount {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
</style>
