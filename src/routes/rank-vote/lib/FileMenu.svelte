<script lang="ts">
	// How a vote file was read: what it holds, its first ballots as read, and
	// every guess open to correction.
	import { untrack } from 'svelte';
	import { Alert, Button, DataTable, Field, Fold, Select, type Column } from '#lib/ui/index.js';
	import { totalVoters, type Ballot } from '#lib/rank-vote/ballots.js';
	import { KIND_TEXT } from '#lib/rank-vote/count.js';
	import { fmt } from '#lib/rank-vote/methods.js';
	import {
		FORMAT_NAMES,
		type ColumnRole,
		type FileFormat,
		type BlankScores,
		type ListMeaning,
		type MarkMeaning,
		type ParsedFile,
		type ParseOptions
	} from '#lib/rank-vote/parse.js';
	import type { Delimiter } from '#lib/symbolic-regression/csv.js';
	import { HELP } from './help.js';

	let { parsed, onchange }: { parsed: ParsedFile; onchange: (options: ParseOptions) => void } =
		$props();

	const FORMATS = (Object.keys(FORMAT_NAMES) as FileFormat[]).map((value) => ({
		value,
		label: FORMAT_NAMES[value]
	}));
	const DELIMITERS = [
		{ value: ',', label: 'Comma' },
		{ value: '\t', label: 'Tab' },
		{ value: ';', label: 'Semicolon' }
	] as const;
	const ROLES: { value: ColumnRole; label: string }[] = [
		{ value: 'ignore', label: 'Not a vote' },
		{ value: 'count', label: 'Number of voters' },
		{ value: 'rank', label: 'A rank (cells name options)' },
		{ value: 'mark', label: 'An option (cells are marks)' },
		{ value: 'list', label: 'Several options in each cell' }
	];
	const MARKS: { value: MarkMeaning; label: string }[] = [
		{ value: 'rank', label: 'Rank (1 is best)' },
		{ value: 'score', label: 'Score (higher is better)' },
		{ value: 'approval', label: 'Approval (any mark approves)' }
	];
	const LISTS: { value: ListMeaning; label: string }[] = [
		{ value: 'ranking', label: 'An order, best first' },
		{ value: 'approval', label: 'Approved options' }
	];

	const BLANKS: { value: BlankScores; label: string }[] = [
		{ value: 'zero', label: '0 (standard)' },
		{ value: 'skip', label: 'Skipped (average of scores given)' }
	];

	const o = $derived(parsed.options);
	const change = (patch: ParseOptions) => onchange({ ...o, ...patch });
	const setRole = (c: number, role: ColumnRole) =>
		change({ roles: o.roles.map((r, k) => (k === c ? role : r)) });

	let profile = $derived(parsed.profile);
	let voters = $derived(
		profile
			? [
					`${fmt(totalVoters(profile))}`,
					...(parsed.skipped.length
						? [`${parsed.skipped.length} line${parsed.skipped.length === 1 ? '' : 's'} skipped`]
						: [])
				].join(' · ')
			: ''
	);

	// --- The first ballots: the file's text beside how it was read ---
	type PreviewRow = { line: number; file: string; read: string };
	const previewColumns: Column<PreviewRow>[] = [
		{ key: 'line', label: 'Line', align: 'right' },
		{ key: 'file', label: 'In the file' },
		{ key: 'read', label: 'Read as' }
	];
	function readAs(b: Ballot): string {
		if (!profile) return '';
		const name = (c: number) => profile!.choices[c];
		const times = b.count === 1 ? '' : `${fmt(b.count)} × `;
		let what: string;
		if (b.scores)
			what = b.scores.map((v, c) => `${name(c)} ${v === null ? '–' : fmt(v)}`).join(', ');
		else if (profile.kind === 'approval') what = (b.ranking[0] ?? []).map(name).join(', ');
		else what = b.ranking.map((g) => g.map(name).join(' = ')).join(' > ');
		return times + (what || 'no options');
	}
	// Every line that holds a ballot, or was skipped, by line number
	let byLine = $derived(
		new Map<number, { file: string; read: string }>([
			...parsed.read.map(
				(b) => [b.from?.line ?? 0, { file: b.from?.text ?? '', read: readAs(b) }] as const
			),
			...parsed.skipped.map(
				(k) => [k.line, { file: k.text, read: `Skipped: ${k.reason}` }] as const
			)
		])
	);
	let lastLine = $derived(Math.max(0, ...byLine.keys()));

	/** Lines in the preview: the first five ballots, then whatever the user adds or removes. */
	let lines = $state<number[]>(
		untrack(() => parsed.read.slice(0, 5).map((b) => b.from?.line ?? 0))
	);
	let previewRows = $derived(
		[...lines]
			.sort((a, b) => a - b)
			.flatMap((line) => {
				const e = byLine.get(line);
				return e ? [{ line, ...e }] : [];
			})
	);
	const hide = (line: number) => (lines = lines.filter((l) => l !== line));
	function addRandom() {
		const left = [...byLine.keys()].filter((l) => !lines.includes(l));
		const picked: number[] = [];
		while (picked.length < 3 && left.length)
			picked.push(left.splice(Math.floor(Math.random() * left.length), 1)[0]);
		lines = [...lines, ...picked];
	}
	let lineInput = $state('');
	let lineError = $state('');
	/** "12", "12, 40-42": show those lines. */
	function addTyped(e: SubmitEvent) {
		e.preventDefault();
		const wanted: number[] = [];
		for (const part of lineInput.split(/[\s,]+/).filter(Boolean)) {
			const m = part.match(/^(\d+)(?:-(\d+))?$/);
			if (!m) {
				lineError = `Type line numbers, such as 12 or 40-45.`;
				return;
			}
			const [from, to] = [Number(m[1]), Number(m[2] ?? m[1])];
			for (let l = from; l <= Math.min(to, from + 50); l++) wanted.push(l);
		}
		const missing = wanted.filter((l) => !byLine.has(l));
		const found = wanted.filter((l) => byLine.has(l) && !lines.includes(l));
		lines = [...lines, ...found];
		lineError = missing.length
			? `No ballot on line ${missing.slice(0, 3).join(', ')}${missing.length > 3 ? '…' : ''}: it is a header, a blank or past the end (line ${lastLine}).`
			: '';
		if (!missing.length) lineInput = '';
	}
</script>

<div class="stack">
	{#if parsed.error}
		<Alert tone="warning">{parsed.error}</Alert>
	{:else if profile}
		<dl class="rv-facts">
			<dt>Options</dt>
			<dd data-testid="file-choices">{profile.choices.join(', ')}</dd>
			<dt>Ballots</dt>
			<dd data-testid="file-kind">{KIND_TEXT[profile.kind]}</dd>
			<dt>Voters</dt>
			<dd data-testid="file-voters">{voters}</dd>
		</dl>
		<section class="stack" aria-labelledby="rv-preview-title">
			<h4 id="rv-preview-title">Ballots, as read</h4>
			{#if previewRows.length}
				<DataTable
					caption="Ballots, as read"
					hideCaption
					columns={previewColumns}
					rows={previewRows}
					rowKey={(r) => r.line}
				>
					{#snippet action(row)}
						<Button
							size="sm"
							variant="ghost"
							aria-label="Hide line {row.line}"
							tooltip="Hide line {row.line}"
							onclick={() => hide(row.line)}
						>
							<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" class="rv-bin">
								<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
							</svg>
						</Button>
					{/snippet}
				</DataTable>
			{/if}
			<div class="rv-line-tools">
				<Button size="sm" onclick={addRandom} disabled={lines.length >= byLine.size}
					>See 3 more votes at random</Button
				>
				<form class="rv-line-form" onsubmit={addTyped}>
					<Field label="Show lines" hideLabel error={lineError || undefined}>
						{#snippet children(props)}
							<input
								class="control"
								type="text"
								inputmode="numeric"
								placeholder="Line numbers, e.g. 12, 40-45"
								{...props}
								bind:value={lineInput}
							/>
						{/snippet}
					</Field>
					<Button size="sm" type="submit" tooltip="Show these lines of the file">Show</Button>
				</form>
			</div>
		</section>
	{/if}
	<div class="rv-menu">
		{#if parsed.profile?.kind === 'score'}
			<Select
				label="Blank scores count as"
				options={BLANKS}
				value={o.blanks}
				onchange={(e) => change({ blanks: e.currentTarget.value as BlankScores })}
			/>
		{/if}
		<Select
			label="Format"
			options={FORMATS}
			value={o.format}
			info={HELP.formats}
			onchange={(e) => onchange({ format: e.currentTarget.value as FileFormat })}
		/>
		{#if o.format === 'table'}
			<Select
				label="Columns split by"
				options={DELIMITERS}
				value={o.delimiter}
				onchange={(e) =>
					change({
						delimiter: e.currentTarget.value as Delimiter,
						header: undefined,
						roles: undefined,
						marks: undefined,
						lists: undefined
					})}
			/>
			{#if o.roles.includes('mark')}
				<Select
					label="Marks mean"
					options={MARKS}
					value={o.marks}
					onchange={(e) => change({ marks: e.currentTarget.value as MarkMeaning })}
				/>
			{/if}
			{#if o.roles.includes('list')}
				<Select
					label="A list in a cell is"
					options={LISTS}
					value={o.lists}
					onchange={(e) => change({ lists: e.currentTarget.value as ListMeaning })}
				/>
			{/if}
		{/if}
	</div>
	{#if o.format === 'table'}
		<label class="rv-check">
			<input
				type="checkbox"
				checked={o.header}
				onchange={(e) =>
					change({
						header: e.currentTarget.checked,
						roles: undefined,
						marks: undefined,
						lists: undefined
					})}
			/>
			First row names the columns
		</label>
		<Fold label="Columns" summary="{parsed.columns.length} columns" boxed>
			<p class="hint">Set what each column holds. Pick Not a vote for names, times and ids.</p>
			<ul class="rv-columns">
				{#each parsed.columns as col, c (c)}
					<li>
						<Select
							label={col.header}
							hint={col.sample.join(', ')}
							options={ROLES}
							value={o.roles[c]}
							onchange={(e) => setRole(c, e.currentTarget.value as ColumnRole)}
						/>
					</li>
				{/each}
			</ul>
		</Fold>
	{/if}
	{#each parsed.notes as note (note)}
		<p class="hint">{note}</p>
	{/each}
	{#if parsed.skipped.length}
		<Fold label="Skipped lines" summary={String(parsed.skipped.length)}>
			<ul class="rv-skipped">
				{#each parsed.skipped as s (s.line)}
					<li><span class="hint">Line {s.line}, {s.reason}:</span> {s.text}</li>
				{/each}
			</ul>
		</Fold>
	{/if}
</div>

<style>
	.rv-menu {
		display: grid;
		gap: var(--sp-2);
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
		align-items: end;
	}

	.rv-check {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		font-size: var(--text-sm);
	}

	h4 {
		margin: 0;
		font-size: var(--text-base);
	}

	.rv-bin {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.rv-line-tools {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-2);
		align-items: start;
	}

	.rv-line-form {
		display: flex;
		gap: var(--sp-1);
		align-items: start;
		flex: 1 1 16rem;
	}

	.rv-line-form > :global(:first-child) {
		flex: 1;
	}

	.rv-facts {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: var(--sp-1) var(--sp-3);
		margin: 0;
	}

	.rv-facts dt {
		font-weight: 600;
	}

	.rv-facts dd {
		margin: 0;
		overflow-wrap: anywhere;
	}

	.rv-columns,
	.rv-skipped {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--sp-2);
	}

	.rv-columns {
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
	}

	.rv-skipped {
		gap: var(--sp-0);
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
	}

	p {
		margin: 0;
	}
</style>
