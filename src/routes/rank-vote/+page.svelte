<script lang="ts">
	import { onMount } from 'svelte';
	import QRCode from 'qrcode';
	import { copyToClipboard } from '#lib/clipboard.js';
	import CopyIconButton from './lib/CopyIconButton.svelte';
	import FileMenu from './lib/FileMenu.svelte';
	import Results from './lib/Results.svelte';
	import { HELP } from './lib/help.js';
	import {
		Alert,
		Button,
		Field,
		PageHeader,
		Panel,
		SegmentedControl,
		Stepper
	} from '#lib/ui/index.js';
	import {
		MIN_CHOICES,
		MAX_CHOICES,
		computeChecksum,
		encodeElection,
		decodeElection,
		encodeVote,
		hasDuplicateChoices,
		parseStoredVotes,
		parseVoteLines,
		profileFromVotes,
		voteMessage,
		votesStorageKey,
		votesToText,
		type Election
	} from '#lib/rank-vote.js';
	import { totalVoters } from '#lib/rank-vote/ballots.js';
	import { countAll, KIND_SHORT, summarise } from '#lib/rank-vote/count.js';
	import { fmt } from '#lib/rank-vote/methods.js';
	import { FORMAT_NAMES, parseVoteFile, type ParseOptions } from '#lib/rank-vote/parse.js';

	// --- State ---
	type Mode = 'create' | 'vote' | 'tally' | 'file' | 'error';
	let mode = $state<Mode>('create');
	let title = $state('');
	let choices = $state<string[]>(['', '']);
	let election = $state<Election | null>(null);
	let encodedBallot = $state('');
	let ranking = $state<number[]>([]);
	/** The paste box: one vote per line. The votes are read from it. */
	let votesText = $state('');
	/** Setup (0) or Results (1), for the ballot's tally and for a vote file. */
	let tallyStep = $state(0);
	let toastMessage = $state('');
	let toastVisible = $state(false);
	let qrDialog = $state<HTMLDialogElement>();
	let qrDataUrl = $state('');
	/** An uploaded vote file: its name, its text, and the user's fixes to how it is read. */
	let fileName = $state('');
	let fileText = $state('');
	let fileOptions = $state<ParseOptions>({});
	let fileStep = $state(0);
	/** The start screen's choice; it has its own link (#create, #upload). */
	let start = $state<'ballot' | 'upload'>('ballot');
	const STARTS = [
		{ value: 'ballot', label: 'Create a new ballot' },
		{ value: 'upload', label: 'Count uploaded votes' }
	] as const;
	/** Picking a way in moves to its link, so Back returns to the other. */
	function pickStart(v: 'ballot' | 'upload') {
		start = v;
		window.location.hash = v === 'upload' ? '#upload' : '#create';
	}
	// Set once onMount has run, so e2e tests do not click before hydration
	let hydrated = $state(false);

	// --- Toast ---
	let toastTimer: ReturnType<typeof setTimeout> | undefined;
	function showToast(message: string) {
		clearTimeout(toastTimer);
		toastMessage = message;
		toastVisible = true;
		toastTimer = setTimeout(() => {
			toastVisible = false;
		}, 2000);
	}

	const copyFailed = () => showToast('Could not copy. Check clipboard permissions.');

	// --- Ballot validation ---
	let duplicateChoices = $derived(
		choices.filter((c) => c.trim()).length > 1 &&
			hasDuplicateChoices(choices.filter((c) => c.trim()))
	);

	function isBallotValid(): boolean {
		return (
			title.trim().length > 0 &&
			choices.length >= MIN_CHOICES &&
			choices.every((c) => c.trim()) &&
			!hasDuplicateChoices(choices)
		);
	}

	// --- Get vote URL ---
	function getVoteURL(): string {
		return window.location.origin + window.location.pathname + '#vote=' + encodedBallot;
	}

	// --- QR dialog ---
	// QRCode's default colours (black modules on white) in both themes, so it stays scannable.
	async function openQRDialog(text: string) {
		try {
			qrDataUrl = await QRCode.toDataURL(text, { width: 200, margin: 2 });
		} catch {
			qrDataUrl = '';
		}
		// showModal moves focus into the dialog and restores it to the trigger on close
		qrDialog?.showModal();
	}

	// --- Actions ---
	function addChoice() {
		if (choices.length < MAX_CHOICES) {
			choices = [...choices, ''];
		}
	}

	function removeChoice(index: number) {
		if (choices.length > MIN_CHOICES) {
			choices = choices.filter((_, i) => i !== index);
		}
	}

	async function createBallot() {
		const trimmedTitle = title.trim();
		const trimmedChoices = choices.map((c) => c.trim());
		if (
			!trimmedTitle ||
			trimmedChoices.length < MIN_CHOICES ||
			trimmedChoices.some((c) => !c) ||
			hasDuplicateChoices(trimmedChoices)
		)
			return;

		const cs = await computeChecksum(trimmedTitle, trimmedChoices);
		const encoded = encodeElection(trimmedTitle, trimmedChoices, cs);

		mode = 'tally';
		election = { v: 1, title: trimmedTitle, choices: trimmedChoices, cs };
		encodedBallot = encoded;
		votesText = '';
		tallyStep = 0;
		window.location.hash = '#tally=' + encoded;
	}

	function moveUp(rank: number) {
		if (rank > 0) {
			[ranking[rank], ranking[rank - 1]] = [ranking[rank - 1], ranking[rank]];
			ranking = [...ranking];
		}
	}

	function moveDown(rank: number) {
		if (rank < ranking.length - 1) {
			[ranking[rank], ranking[rank + 1]] = [ranking[rank + 1], ranking[rank]];
			ranking = [...ranking];
		}
	}

	// --- Send my vote: the share sheet where there is one, else copy the message ---
	let copiedMessage = $state('');

	async function sendVote() {
		if (!election) return;
		const text = voteMessage(election.title, currentVoteCode);
		if (navigator.share) {
			try {
				await navigator.share({ text });
				return;
			} catch (e) {
				if (e instanceof DOMException && e.name === 'AbortError') return;
			}
		}
		try {
			await copyToClipboard(text);
			copiedMessage = text;
		} catch {
			copyFailed();
		}
	}

	// --- Saved votes (per election, so a reload or vote-page visit keeps them) ---
	// The paste box text is saved as typed, unrecognised lines included; the
	// votes are saved too, in the format older versions of the page read.
	const textStorageKey = (cs: string) => `rank-vote:votes-text:${cs}`;

	function saveVotes() {
		if (!election) return;
		try {
			localStorage.setItem(textStorageKey(election.cs), votesText);
			localStorage.setItem(votesStorageKey(election.cs), JSON.stringify(votes));
		} catch {
			// Storage unavailable (private mode, quota): votes stay in memory only
		}
	}

	function loadVotesText(e: { cs: string; choices: string[] }): string {
		try {
			const text = localStorage.getItem(textStorageKey(e.cs));
			if (text !== null) return text;
			return votesToText(
				parseStoredVotes(localStorage.getItem(votesStorageKey(e.cs)), e.choices.length, e.cs)
			);
		} catch {
			return '';
		}
	}

	let parsed = $derived(
		election
			? parseVoteLines(votesText, election.choices.length, election.cs)
			: { votes: [], unrecognised: [], replaced: [] }
	);
	let votes = $derived(parsed.votes);

	const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
	/** "Ana, Ben and 3 more": the names after the vote count. */
	let voterNames = $derived(
		votes.length <= 8
			? votes.map((v) => v.name).join(', ')
			: `${votes
					.slice(0, 6)
					.map((v) => v.name)
					.join(', ')} and ${votes.length - 6} more`
	);

	// --- Computed values ---
	let currentVoteCode = $derived(
		election && ranking.length > 0 ? encodeVote(ranking, election.cs) : ''
	);

	// Every counting method over the valid codes
	let profile = $derived(election ? profileFromVotes(election.choices, votes, election.cs) : null);
	let outcomes = $derived(profile ? countAll(profile) : []);
	let answer = $derived(profile ? summarise(profile, outcomes) : null);

	let tallySummary = $derived(
		election
			? [
					plural(votes.length, 'vote'),
					plural(election.choices.length, 'option'),
					KIND_SHORT.ranking,
					...(parsed.unrecognised.length
						? [`${plural(parsed.unrecognised.length, 'line')} not read`]
						: [])
				].join(' · ')
			: ''
	);

	// --- Vote file ---
	let parsedFile = $derived(fileText ? parseVoteFile(fileText, fileOptions) : null);
	let fileOutcomes = $derived(parsedFile?.profile ? countAll(parsedFile.profile) : []);
	let fileAnswer = $derived(
		parsedFile?.profile ? summarise(parsedFile.profile, fileOutcomes) : null
	);

	let fileSummary = $derived.by(() => {
		const p = parsedFile?.profile;
		if (!p || !parsedFile) return '';
		return [
			`${fmt(totalVoters(p))} voter${totalVoters(p) === 1 ? '' : 's'}`,
			plural(p.choices.length, 'option'),
			KIND_SHORT[p.kind],
			...(p.seats ? [plural(p.seats, 'seat')] : []),
			...(parsedFile.skipped.length
				? [`${plural(parsedFile.skipped.length, 'line')} skipped`]
				: []),
			FORMAT_NAMES[parsedFile.options.format]
		].join(' · ');
	});

	async function openFile(e: Event & { currentTarget: HTMLInputElement }) {
		const file = e.currentTarget.files?.[0];
		if (!file) return;
		fileText = await file.text();
		fileName = file.name;
		fileOptions = {};
		fileStep = 0;
		mode = 'file';
		window.location.hash = '#file';
	}

	/** A ballot's upload: vote codes join the box; any other vote file is counted on its own. */
	async function uploadToBallot(e: Event & { currentTarget: HTMLInputElement }) {
		const input = e.currentTarget;
		const file = input.files?.[0];
		if (!file || !election) return;
		const text = await file.text();
		input.value = '';
		if (parseVoteLines(text, election.choices.length, election.cs).votes.length) {
			votesText = [votesText.trim(), text.trim()].filter(Boolean).join('\n');
			saveVotes();
			return;
		}
		fileText = text;
		fileName = file.name;
		fileOptions = {};
		fileStep = 0;
		mode = 'file';
		window.location.hash = '#file';
	}

	// The file stays for this browser session, so a reload keeps it
	const FILE_KEY = 'rank-vote:file';
	$effect(() => {
		if (!fileText) return;
		const saved = { name: fileName, text: fileText, options: fileOptions, step: fileStep };
		try {
			sessionStorage.setItem(FILE_KEY, JSON.stringify(saved));
		} catch {
			// Too large or storage blocked: the file stays in memory only
		}
	});
	function restoreFile(): boolean {
		try {
			const saved = JSON.parse(sessionStorage.getItem(FILE_KEY) ?? 'null');
			if (typeof saved?.text !== 'string' || !saved.text) return false;
			fileText = saved.text;
			fileName = String(saved.name ?? 'Votes');
			fileOptions = saved.options ?? {};
			fileStep = saved.step === 1 ? 1 : 0;
			return true;
		} catch {
			return false;
		}
	}

	// --- Init ---
	onMount(() => {
		function handleHashChange() {
			const hash = window.location.hash;

			if (hash === '#file' && (fileText || restoreFile())) {
				mode = 'file';
				return;
			}
			if (hash === '#upload' || hash === '#file') {
				mode = 'create';
				start = 'upload';
				return;
			}
			if (!hash || hash === '#' || hash === '#create') {
				// A fresh form when arriving from a ballot; switching tabs keeps what was typed
				if (mode !== 'create') {
					title = '';
					choices = ['', ''];
				}
				mode = 'create';
				start = 'ballot';
				return;
			}

			const match = hash.match(/^#(vote|tally)=(.+)$/);
			if (!match) {
				mode = 'error';
				return;
			}

			const [, hashMode, encoded] = match;
			const decodedElection = decodeElection(encoded);
			if (!decodedElection) {
				mode = 'error';
				return;
			}

			// Verify checksum
			computeChecksum(decodedElection.title, decodedElection.choices).then((cs) => {
				if (cs !== decodedElection.cs) {
					mode = 'error';
					return;
				}

				election = decodedElection;
				encodedBallot = encoded;

				if (hashMode === 'vote') {
					mode = 'vote';
					ranking = [...Array(decodedElection.choices.length).keys()];
				} else {
					mode = 'tally';
					votesText = loadVotesText(decodedElection);
					tallyStep = votesText.trim() ? 1 : 0;
				}
			});
		}

		handleHashChange();
		window.addEventListener('hashchange', handleHashChange);
		hydrated = true;
		return () => window.removeEventListener('hashchange', handleHashChange);
	});
</script>

<!-- Before PageHeader, so the ballot title wins over its plain "Rank Vote" title -->
<svelte:head>
	<title
		>{election && (mode === 'vote' || mode === 'tally')
			? `${election.title} — Rank Vote`
			: 'Rank Vote'}</title
	>
</svelte:head>

<div class="rv-toast" class:shown={toastVisible} role="status">
	{toastVisible ? toastMessage : ''}
</div>

<dialog bind:this={qrDialog} class="rv-qr" aria-labelledby="rv-qr-title" closedby="any">
	<h2 id="rv-qr-title">Scan to vote</h2>
	{#if qrDataUrl}
		<img src={qrDataUrl} alt="QR code of the vote link" width="200" height="200" />
	{:else}
		<p class="hint">QR generation failed. Copy the link instead.</p>
	{/if}
	<form method="dialog">
		<Button type="submit">Close</Button>
	</form>
</dialog>

<div class="container" data-hydrated={hydrated || undefined}>
	<PageHeader path="/rank-vote">
		{#snippet actions()}
			{#if mode === 'tally' && election}
				<CopyIconButton text={getVoteURL()} label="Copy vote link" onerror={copyFailed} />
				<Button
					class="rv-icon-btn"
					aria-label="QR code"
					tooltip="Show a QR code voters can scan"
					onclick={() => openQRDialog(getVoteURL())}
				>
					<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
						<rect x="4" y="4" width="6" height="6" rx="1" />
						<rect x="14" y="4" width="6" height="6" rx="1" />
						<rect x="4" y="14" width="6" height="6" rx="1" />
						<path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2" />
					</svg>
				</Button>
			{/if}
		{/snippet}
	</PageHeader>

	{#if mode === 'create'}
		<div class="rv-create stack">
			<SegmentedControl
				legend="What do you want to do?"
				options={STARTS}
				bind:value={() => start, pickStart}
			/>
			{#if start === 'ballot'}
				<Panel title="New ballot" info={HELP.ballot}>
					<div class="stack">
						<Field label="Title">
							{#snippet children(props)}
								<input
									class="control"
									type="text"
									{...props}
									bind:value={title}
									placeholder="What are we voting on?"
								/>
							{/snippet}
						</Field>
						<fieldset class="rv-choices">
							<legend>Options</legend>
							{#each choices as _, i (i)}
								<div class="rv-choice-input">
									<Field label="Option {i + 1}" hideLabel>
										{#snippet children(props)}
											<input
												class="control"
												type="text"
												{...props}
												bind:value={choices[i]}
												placeholder="Option {i + 1}"
											/>
										{/snippet}
									</Field>
									{#if choices.length > MIN_CHOICES}
										<Button
											variant="ghost"
											aria-label="Remove option {i + 1}"
											tooltip="Remove option {i + 1}"
											onclick={() => removeChoice(i)}>×</Button
										>
									{/if}
								</div>
							{/each}
							{#if duplicateChoices}
								<Alert tone="danger">Options must all be different.</Alert>
							{/if}
							{#if choices.length < MAX_CHOICES}
								<div>
									<Button size="sm" onclick={addChoice}>+ Add option</Button>
								</div>
							{/if}
						</fieldset>
						<div>
							<Button variant="primary" disabled={!isBallotValid()} onclick={createBallot}>
								Create ballot
							</Button>
						</div>
					</div>
				</Panel>
			{:else}
				<Panel title="Upload votes" info={HELP.file}>
					<Field label="Vote file" hint="A spreadsheet export, or a BLT, PrefLib or ABIF file">
						{#snippet children(props)}
							<input
								class="control"
								type="file"
								accept=".csv,.tsv,.txt,.blt,.soc,.soi,.toc,.toi,.cat,.abif,.cvotes,text/*"
								{...props}
								onchange={openFile}
							/>
						{/snippet}
					</Field>
				</Panel>
			{/if}
		</div>
	{/if}

	{#if mode === 'file' && parsedFile}
		<div class="stack">
			<div class="rv-title-row">
				<Button href="#upload" variant="ghost" size="sm" tooltip="Pick another file"
					>← Upload</Button
				>
				<h2 class="rv-ballot-title">{fileName}</h2>
			</div>
			<Stepper
				label="Steps"
				current={parsedFile.profile ? fileStep : 0}
				steps={[{ label: 'Setup' }, { label: 'Results', disabled: !parsedFile.profile }]}
				onselect={(i) => (fileStep = i)}
			/>
			{#if fileStep === 0 || !parsedFile.profile}
				<Panel title="Check the file" level={3} info={HELP.check}>
					<div class="stack">
						{#key fileText}
							<FileMenu parsed={parsedFile} onchange={(o) => (fileOptions = o)} />
						{/key}
						<div>
							<Button
								variant="primary"
								disabled={!parsedFile.profile}
								tooltip="Count the votes every way"
								onclick={() => (fileStep = 1)}>See results</Button
							>
						</div>
					</div>
				</Panel>
			{:else}
				<Results
					profile={parsedFile.profile}
					outcomes={fileOutcomes}
					answer={fileAnswer}
					summary={fileSummary}
				/>
			{/if}
		</div>
	{/if}

	{#if mode === 'vote' && election}
		<div class="rv-vote stack">
			<div class="rv-title-row">
				<Button href={'#tally=' + encodedBallot} variant="ghost" size="sm">← Tally</Button>
				<h2>{election.title}</h2>
			</div>
			<p class="hint">Rank the options with the arrows, your favourite first</p>

			<ol class="rv-ranking" aria-label="Your ranking">
				{#each ranking as choiceIdx, r (choiceIdx)}
					<li class="rv-rank-row">
						<span class="rv-rank-num" aria-hidden="true">{r + 1}.</span>
						<div class="rv-choice-row">
							<span class="rv-choice-text" data-testid="ranked-choice"
								>{election.choices[choiceIdx]}</span
							>
							<Button
								size="sm"
								variant="ghost"
								class="rv-arrow"
								disabled={r === 0}
								aria-label="Move up: {election.choices[choiceIdx]}"
								tooltip="Move up: {election.choices[choiceIdx]}"
								onclick={() => moveUp(r)}>↑</Button
							>
							<Button
								size="sm"
								variant="ghost"
								class="rv-arrow"
								disabled={r === election.choices.length - 1}
								aria-label="Move down: {election.choices[choiceIdx]}"
								tooltip="Move down: {election.choices[choiceIdx]}"
								onclick={() => moveDown(r)}>↓</Button
							>
						</div>
					</li>
				{/each}
			</ol>

			<div class="rv-send">
				<div>
					<Button variant="primary" onclick={sendVote}>Send my vote</Button>
				</div>
				<p class="hint">
					Sends your vote code (<output class="rv-code" data-testid="vote-code"
						>{currentVoteCode}</output
					>) to whoever shared this link.
				</p>
				{#if copiedMessage && copiedMessage === voteMessage(election.title, currentVoteCode)}
					<Alert tone="success">
						Copied “{copiedMessage}”. Paste it in a message to whoever shared the link.
					</Alert>
				{/if}
			</div>
		</div>
	{/if}

	{#if mode === 'tally' && election}
		<div class="stack">
			<h2 class="rv-ballot-title">{election.title}</h2>
			<Stepper
				label="Steps"
				current={votes.length ? tallyStep : 0}
				steps={[{ label: 'Setup' }, { label: 'Results', disabled: !votes.length }]}
				onselect={(i) => (tallyStep = i)}
			/>
			{#if tallyStep === 0 || !votes.length || !profile}
				<Panel title="Votes" level={3}>
					<div class="stack">
						<p class="hint">
							<span data-testid="vote-count">{plural(votes.length, 'vote')}</span
							>{#if votes.length}<span data-testid="voter-names">{` · ${voterNames}`}</span>{/if}
						</p>
						<Field
							label="Votes, one per line"
							hint="Paste the codes voters send you. Share the vote link from the top bar."
							info={HELP.votes}
						>
							{#snippet children(props)}
								<textarea
									class="control rv-mono rv-paste"
									rows={Math.max(5, votesText.split('\n').length + 1)}
									{...props}
									bind:value={votesText}
									oninput={saveVotes}
									placeholder="Ana 0Z"
									autocapitalize="off"
									spellcheck="false"
								></textarea>
							{/snippet}
						</Field>
						{#if votesText.trim()}
							{#if parsed.unrecognised.length}
								<Alert tone="warning">
									<p class="rv-status-line" data-testid="paste-status">
										{plural(votes.length, 'vote')} read · {plural(
											parsed.unrecognised.length,
											'line'
										)} not recognised ({parsed.unrecognised.length === 1 ? 'line' : 'lines'}
										{parsed.unrecognised.map((u) => u.line).join(', ')})
									</p>
									<ul class="rv-bad-lines">
										{#each parsed.unrecognised as u (u.line)}
											<li><span class="hint">Line {u.line}:</span> {u.text}</li>
										{/each}
									</ul>
								</Alert>
							{:else}
								<p class="hint" data-testid="paste-status">
									{plural(votes.length, 'vote')} read
								</p>
							{/if}
							{#if parsed.replaced.length}
								<p class="hint">
									A later line replaces the earlier vote from {parsed.replaced.join(', ')}.
								</p>
							{/if}
						{/if}
						<Field label="Or upload a file of votes" hint="Codes, or a spreadsheet of rankings">
							{#snippet children(props)}
								<input
									class="control"
									type="file"
									accept=".csv,.tsv,.txt,.blt,.soc,.soi,.toc,.toi,.cat,.abif,.cvotes,text/*"
									{...props}
									onchange={uploadToBallot}
								/>
							{/snippet}
						</Field>
						<div>
							<Button
								variant="primary"
								disabled={!votes.length}
								tooltip="Count the votes every way"
								onclick={() => (tallyStep = 1)}>See results</Button
							>
						</div>
					</div>
				</Panel>
			{:else}
				<Results {profile} {outcomes} {answer} summary={tallySummary} />
			{/if}
		</div>
	{/if}

	{#if mode === 'error'}
		<div class="stack rv-error">
			<Alert tone="danger">
				<strong>Invalid ballot link</strong>
				<p>This link appears to be corrupted or invalid.</p>
			</Alert>
			<div>
				<Button href="#create" variant="primary">Create a new ballot</Button>
			</div>
		</div>
	{/if}

	<details class="how" id="how">
		<summary>How it works</summary>
		<p>
			Ranked-choice voting with no server. The ballot lives in the link, and each vote is a short
			code the voter sends you. A check symbol in the code catches typos and codes from another
			ballot.
		</p>
		<p>
			The page counts the votes many ways. For ranked votes, the answer is the choice that beats
			every other head to head, else the instant-runoff winner. You can also upload a file of votes
			from a form, a spreadsheet or another voting tool, check how it was read, and count it the
			same ways. Each method is in the
			<a href="https://github.com/migueltorrescosta/tools/blob/main/docs/rank-vote.md">docs</a>.
		</p>
		<p>
			Forked from Jonathan Demirgian's
			<a href="https://tools.jonathandemirgian.com/rank-vote.html" target="_blank" rel="noopener"
				>Rank Vote</a
			>.
		</p>
	</details>
</div>

<style>
	h2 {
		font-size: var(--text-lg);
		margin: 0;
	}

	.rv-note {
		margin: 0;
		font-size: var(--text-xs);
		color: var(--text-muted);
	}

	.rv-mono {
		font-family: var(--font-mono);
	}

	/* Create */
	.rv-create {
		max-width: 40rem;
	}

	.rv-choices {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
		margin: 0;
		padding: 0;
		border: none;
		min-width: 0;
	}

	.rv-choices legend {
		padding: 0;
		margin-bottom: var(--sp-1);
		font-size: var(--text-sm);
		font-weight: 500;
	}

	.rv-choice-input {
		display: flex;
		align-items: center;
		gap: var(--sp-1);
	}

	.rv-choice-input > :global(.ui-field) {
		flex: 1;
	}

	/* Vote */
	.rv-vote {
		max-width: 36rem;
	}

	.rv-title-row {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
	}

	.rv-ranking,
	.rv-bad-lines {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
	}

	.rv-ranking {
		gap: var(--sp-1);
	}

	.rv-rank-row {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
	}

	.rv-rank-num {
		min-width: 2ch;
		text-align: right;
		font-weight: 600;
		color: var(--text-muted);
	}

	/* A choice: a plain bordered row, like the other rows on the site */
	.rv-choice-row {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		flex: 1;
		min-width: 0;
		min-height: var(--control-h);
		padding: 0 var(--sp-1) 0 var(--sp-3);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}

	.rv-choice-text {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.rv-choice-row :global(.rv-arrow) {
		min-width: var(--control-h-sm);
		font-size: var(--text-lg);
	}

	.rv-send {
		display: flex;
		flex-direction: column;
		gap: var(--sp-1);
		margin-top: var(--sp-2);
	}

	.rv-code {
		font-family: var(--font-mono);
		font-weight: 700;
		letter-spacing: 0.05em;
		color: var(--text);
	}

	/* Tally */
	.rv-ballot-title {
		font-size: var(--text-xl);
	}

	.rv-status-line {
		margin: 0;
	}

	/* A disclosure line with its triangle, tall enough to tap */
	.rv-paste {
		width: 100%;
		min-height: 8rem;
		resize: vertical;
	}

	.rv-bad-lines {
		gap: var(--sp-0);
		margin-top: var(--sp-1);
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
	}

	.rv-bad-lines .hint {
		font-size: inherit;
	}

	/* Error */
	.rv-error {
		max-width: 36rem;
	}

	.rv-error p {
		margin: 0;
	}

	/* Toast: always in the DOM so screen readers announce it */
	.rv-toast {
		position: fixed;
		bottom: var(--sp-5);
		left: 50%;
		transform: translateX(-50%);
		z-index: 2000;
		padding: var(--sp-2) var(--sp-4);
		background: var(--surface);
		color: var(--text);
		border: 1px solid var(--border-strong);
		border-radius: var(--radius);
		font-size: var(--text-sm);
		white-space: nowrap;
		visibility: hidden;
	}

	.rv-toast.shown {
		visibility: visible;
	}

	/* QR dialog */
	.rv-qr {
		padding: var(--sp-4);
		background: var(--surface);
		color: var(--text);
		border: 1px solid var(--border-strong);
		border-radius: var(--radius);
		text-align: center;
	}

	.rv-qr::backdrop {
		background: color-mix(in srgb, var(--bg) 80%, transparent);
	}

	.rv-qr h2 {
		margin-bottom: var(--sp-3);
	}

	.rv-qr img {
		display: block;
		margin: 0 auto var(--sp-3);
		border: 1px solid var(--border);
	}
</style>
