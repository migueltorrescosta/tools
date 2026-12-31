<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { copyToClipboard } from '#lib/clipboard.js';
	import { browserStorage, clearSaved, createPersistGate } from '#lib/persist-gate.js';
	import {
		FontError,
		inspectFont,
		patchFont,
		simulate,
		type Rule,
		type RuleErrors
	} from '#lib/two-faced-font/index.js';
	import {
		Alert,
		Button,
		Field,
		Fold,
		PageHeader,
		Panel,
		Select,
		ShareActions,
		tooltip
	} from '#lib/ui/index.js';
	import {
		DEFAULT_STATE,
		EXAMPLES,
		decodeShareParams,
		encodeShareParams,
		hasShareParams,
		type BuiltInFont,
		type ShareState
	} from './lib/share.js';

	const BUILT_IN: Record<BuiltInFont, { label: string; file: string }> = {
		regular: { label: 'Go Regular', file: 'Go-Regular.ttf' },
		mono: { label: 'Go Mono', file: 'Go-Mono.ttf' }
	};
	const UPLOADED = 'uploaded';

	let rules = $state<Rule[]>(structuredClone(DEFAULT_STATE.rules));
	let text = $state(DEFAULT_STATE.text);
	let builtIn = $state<BuiltInFont>(DEFAULT_STATE.font);
	/** The font loaded from a file, while picked. */
	let uploaded = $state<{ name: string; bytes: Uint8Array; hasGsub: boolean } | null>(null);
	let useUploaded = $state(false);
	let uploadError = $state('');
	/** Bytes of the built-in fonts fetched so far. */
	let builtInBytes = $state<Partial<Record<BuiltInFont, Uint8Array>>>({});
	let loadError = $state('');

	const base = $derived(useUploaded && uploaded ? uploaded.bytes : builtInBytes[builtIn]);
	const baseName = $derived(
		useUploaded && uploaded
			? uploaded.name.replace(/\.ttf$/i, '')
			: BUILT_IN[builtIn].file.slice(0, -4)
	);

	const patched = $derived.by(() => {
		if (!base) return null;
		try {
			return patchFont(base, $state.snapshot(rules) as Rule[]);
		} catch (e) {
			return { error: e instanceof Error ? e.message : String(e) };
		}
	});
	const errors = $derived<(RuleErrors | null)[]>(
		patched && 'errors' in patched ? patched.errors : rules.map(() => null)
	);
	const hasErrors = $derived(errors.some((e) => e !== null));
	const buildError = $derived(patched && 'error' in patched ? patched.error : '');

	/** The last font that built, kept on screen while a rule has an error. */
	let good = $state<{
		font: Uint8Array<ArrayBuffer>;
		contexts: Parameters<typeof simulate>[1];
	} | null>(null);
	$effect(() => {
		if (patched && 'font' in patched && patched.font)
			good = { font: patched.font, contexts: patched.contexts };
	});
	const segments = $derived(good ? simulate(text, good.contexts) : []);

	// The patched font, installed under a fresh family name each time it changes.
	let family = $state('');
	let fontCount = 0;
	$effect(() => {
		const font = good?.font;
		if (!font) return;
		const name = `TwoFaced${++fontCount}`;
		const face = new FontFace(name, font.slice().buffer);
		let live = true;
		face
			.load()
			.then(() => {
				if (!live) return;
				document.fonts.add(face);
				family = name;
			})
			.catch(() => {
				if (live) loadError = 'The browser refused the patched font';
			});
		return () => {
			live = false;
			setTimeout(() => document.fonts.delete(face), 1000);
		};
	});

	async function fetchBuiltIn(which: BuiltInFont) {
		if (builtInBytes[which]) return;
		try {
			const res = await fetch(`/two-faced-font/${BUILT_IN[which].file}`);
			if (!res.ok) throw new Error(String(res.status));
			builtInBytes = { ...builtInBytes, [which]: new Uint8Array(await res.arrayBuffer()) };
			loadError = '';
		} catch {
			loadError = `${BUILT_IN[which].label} could not be loaded: reload the page`;
		}
	}
	$effect(() => {
		fetchBuiltIn(builtIn);
	});

	async function onFile(e: Event & { currentTarget: HTMLInputElement }) {
		const file = e.currentTarget.files?.[0];
		if (!file) return;
		uploadError = '';
		try {
			const bytes = new Uint8Array(await file.arrayBuffer());
			const info = inspectFont(bytes);
			uploaded = { name: file.name, bytes, hasGsub: info.hasGsub };
			useUploaded = true;
		} catch (err) {
			uploadError = err instanceof FontError ? err.message : 'This file could not be read';
		}
	}

	/** The Font line opens by itself when a loaded file is refused, so the error is seen. */
	let fontOpen = $state(false);
	$effect(() => {
		if (uploadError) fontOpen = true;
	});
	const fontLabel = $derived(
		useUploaded && uploaded ? uploaded.name : `${BUILT_IN[builtIn].label} (built in)`
	);

	/** The panes grow with the text, from three lines. */
	const paneRows = $derived(Math.max(3, text.split('\n').length));

	const fontOptions = $derived([
		...Object.entries(BUILT_IN).map(([value, f]) => ({ value, label: `${f.label} (built in)` })),
		...(uploaded ? [{ value: UPLOADED, label: uploaded.name }] : [])
	]);

	// --- Rules ---
	function addRule() {
		rules.push({ kind: 'literal', match: '', to: '' });
	}
	function removeRule(i: number) {
		rules.splice(i, 1);
	}
	function moveRule(i: number, by: -1 | 1) {
		const [r] = rules.splice(i, 1);
		rules.splice(i + by, 0, r);
	}
	function useExample(id: string) {
		const ex = EXAMPLES.find((e) => e.id === id);
		if (!ex) return;
		rules = structuredClone(ex.rules);
		text = ex.text;
	}

	// --- Output ---
	type CopyStatus = 'idle' | 'copied' | 'failed';
	let copyStatus = $state<CopyStatus>('idle');
	let copyTimer: ReturnType<typeof setTimeout> | undefined;
	async function copyText() {
		clearTimeout(copyTimer);
		try {
			await copyToClipboard(text);
			copyStatus = 'copied';
		} catch {
			copyStatus = 'failed';
		}
		copyTimer = setTimeout(() => (copyStatus = 'idle'), 1500);
	}

	function download() {
		if (!good) return;
		const url = URL.createObjectURL(new Blob([good.font], { type: 'font/ttf' }));
		const a = document.createElement('a');
		a.href = url;
		a.download = `${baseName}-two-faced.ttf`;
		a.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}

	const codePoints = $derived([...text]);
	const sliceText = (start: number, end: number) => codePoints.slice(start, end).join('');

	// --- Share and persistence ---
	const STORAGE_PREFIX = 'two-faced-font:';
	const STATE_KEY = `${STORAGE_PREFIX}state`;
	const storage = browserStorage();
	const persist = createPersistGate(storage);
	const shareState = $derived<ShareState>({ rules, text, font: builtIn });
	const DEFAULT_PARAMS = encodeShareParams(DEFAULT_STATE).toString();
	let shareUrl = $state('');
	let hydrated = $state(false);
	let routerReady = false;
	let touched = false;

	$effect(() => {
		const params = encodeShareParams($state.snapshot(shareState) as ShareState).toString();
		if (!persist.isOpen) return;
		const url = untrack(() => new URL(page.url.href));
		url.search = params;
		shareUrl = url.toString();
		if (params !== DEFAULT_PARAMS) touched = true;
		if (!touched) return;
		persist.write(STATE_KEY, params);
		if (routerReady) goto(url, { shallow: true, replace: true });
	});

	function apply(s: ShareState) {
		rules = s.rules;
		text = s.text;
		builtIn = s.font;
	}

	function clearAll() {
		if (storage) clearSaved(storage, STORAGE_PREFIX);
		window.location.replace(page.url.pathname);
	}

	onMount(() => {
		const params = new URLSearchParams(page.url.search);
		const saved = storage?.getItem(STATE_KEY);
		if (hasShareParams(params)) apply(decodeShareParams(params));
		else if (saved) apply(decodeShareParams(new URLSearchParams(saved)));
		persist.open();
		hydrated = true;
		const t = setTimeout(() => (routerReady = true));
		return () => clearTimeout(t);
	});
</script>

<div class="container" data-hydrated={hydrated || undefined}>
	<PageHeader path="/two-faced-font">
		{#snippet actions()}<ShareActions
				url={shareUrl}
				onClear={clearAll}
				description="the rules and the text"
			/>{/snippet}
	</PageHeader>

	<div class="stack">
		<Panel title="Try it">
			{#snippet actions()}
				<!-- Shown once a font has built, never disabled: nothing to download before that. -->
				{#if good}<Button variant="primary" onclick={download}>Download font</Button>{/if}
			{/snippet}
			<div class="split-view">
				<Field label="What people see" error={loadError}>
					{#snippet children(props)}
						<textarea
							class="control shown"
							{...props}
							rows={paneRows}
							bind:value={text}
							spellcheck="false"
							style:font-family={family ? `'${family}', var(--font-mono)` : undefined}
							data-family={family || undefined}
						></textarea>
					{/snippet}
				</Field>
				<div class="actual">
					<div class="actual-head">
						<span class="label" id="actual-label">What gets copied</span>
						<Button
							size="sm"
							variant={copyStatus === 'failed' ? 'danger' : 'ghost'}
							onclick={copyText}
							>{copyStatus === 'copied'
								? 'Copied'
								: copyStatus === 'failed'
									? 'Copy failed'
									: 'Copy text'}</Button
						>
					</div>
					<div class="out" role="region" aria-labelledby="actual-label" data-testid="actual">
						{#each segments as s, k (k)}{#if s.rule === null}{sliceText(s.start, s.end)}{:else}<mark
									class="hit"
									style:--hit="var(--data-{(s.rule % 12) + 1})"
									title="Rule {s.rule + 1} draws this as “{s.shown}”"
									>{sliceText(s.start, s.end)}</mark
								>{/if}{/each}
					</div>
				</div>
			</div>
			{#if hasErrors}
				<Alert tone="warning"
					>A rule has an error, so the font shows the last rules that worked</Alert
				>
			{/if}
			{#if buildError}
				<Alert tone="danger">{buildError}</Alert>
			{/if}
		</Panel>

		<Panel title="Rules">
			<div class="stack">
				<p class="hint">
					Each rule draws the text it matches as other text. The first rule that fits wins.
				</p>
				<div class="cluster examples">
					<span class="hint">Examples:</span>
					{#each EXAMPLES as ex (ex.id)}
						<Button variant="link" onclick={() => useExample(ex.id)}>{ex.label}</Button>
					{/each}
				</div>
				<div class="rules-block">
					{#if rules.length}
						<div class="rule-cols" aria-hidden="true">
							<span>Match</span><span>Show as</span>
						</div>
					{/if}
					<ol class="rules">
						{#each rules as rule, i (i)}
							<li class="rule">
								<span class="num" style:--hit="var(--data-{(i % 12) + 1})" aria-hidden="true"
									>{i + 1}</span
								>
								<Field label="Rule {i + 1} match" hideLabel error={errors[i]?.match}>
									{#snippet children(props)}
										<div class="with-toggle">
											<input
												class="control mono"
												{...props}
												placeholder="Match"
												bind:value={rule.match}
												autocomplete="off"
												spellcheck="false"
											/>
											<button
												type="button"
												class="regex"
												aria-pressed={rule.kind === 'pattern'}
												aria-label="Rule {i + 1} is a regular expression"
												use:tooltip={'Regular expression'}
												onclick={() =>
													(rule.kind = rule.kind === 'pattern' ? 'literal' : 'pattern')}>.*</button
											>
										</div>
									{/snippet}
								</Field>
								<Field label="Rule {i + 1} show as" hideLabel error={errors[i]?.to}>
									{#snippet children(props)}
										<input
											class="control mono"
											{...props}
											placeholder="Show as"
											bind:value={rule.to}
											autocomplete="off"
											spellcheck="false"
										/>
									{/snippet}
								</Field>
								<div class="moves">
									<Button
										size="sm"
										variant="ghost"
										disabled={i === 0}
										onclick={() => moveRule(i, -1)}
										aria-label="Move rule {i + 1} up"
										tooltip="Move rule {i + 1} up">↑</Button
									>
									<Button
										size="sm"
										variant="ghost"
										disabled={i === rules.length - 1}
										onclick={() => moveRule(i, 1)}
										aria-label="Move rule {i + 1} down"
										tooltip="Move rule {i + 1} down">↓</Button
									>
									<Button
										size="sm"
										variant="ghost"
										onclick={() => removeRule(i)}
										aria-label="Remove rule {i + 1}"
										tooltip="Remove rule {i + 1}">✕</Button
									>
								</div>
							</li>
						{/each}
					</ol>
				</div>
				<p class="hint">
					<code>.*</code> makes the match a regular expression of fixed length: no + or *, use {'{1,8}'}.
				</p>
				<div class="cluster">
					<Button onclick={addRule}>Add rule</Button>
				</div>
			</div>

			<Fold label="Font" summary={fontLabel} bind:open={fontOpen} class="part">
				<div class="stack font">
					<Select
						label="Font to patch"
						options={fontOptions}
						bind:value={
							() => (useUploaded && uploaded ? UPLOADED : builtIn),
							(v) => {
								if (v === UPLOADED) useUploaded = true;
								else {
									useUploaded = false;
									builtIn = v as BuiltInFont;
								}
							}
						}
					/>
					<Field
						label="Load your own .ttf"
						hint="It stays in your browser. Check its licence allows changes before you share the result."
						error={uploadError}
					>
						{#snippet children(props)}
							<input
								class="control"
								type="file"
								accept=".ttf,font/ttf"
								{...props}
								onchange={onFile}
							/>
						{/snippet}
					</Field>
					{#if useUploaded && uploaded?.hasGsub}
						<Alert tone="info"
							>This font's own ligatures and alternates are replaced by the rules; its kerning stays</Alert
						>
					{/if}
				</div>
			</Fold>

			<details class="how last" id="how">
				<summary>How it works</summary>
				<p>
					Fonts carry substitution rules (the OpenType GSUB table) that tell the text engine to draw
					some characters as other glyphs, for ligatures such as fi. This tool writes one such rule
					per match, under the contextual alternates feature (<code>calt</code>), reusing the font's
					own letters. The text itself never changes, so copying, searching and screen readers get
					the real characters while the screen shows the replacement. Everything runs in your
					browser.
				</p>
				<p>
					A pattern is expanded into every fixed-length run of characters it can match, since a font
					rule matches a set number of characters. <code>\b</code> becomes a rule that blocks the match
					after or before a letter or digit. Extra characters in the replacement go to the first matched
					letters, and matched letters with nothing left are drawn as an empty glyph.
				</p>
				<p>
					To defend against it, read what you paste in a plain-text editor, or turn off web fonts.
					Idea from <a href="https://ttf.wtf/">ttf.wtf</a>; the Go fonts are by Bigelow &amp; Holmes
					(<a href="/two-faced-font/LICENSE-go-fonts.txt">BSD licence</a>).
				</p>
			</details>
		</Panel>
	</div>
</div>

<style>
	.shown {
		font-size: var(--text-lg);
		field-sizing: content;
		min-height: 0;
	}

	.actual {
		display: flex;
		flex-direction: column;
		gap: var(--sp-1);
		min-width: 0;
	}

	.actual-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--sp-2);
		min-height: 1.5rem;
	}

	/* As a Field label, so the two columns read as a pair. */
	.label {
		font-size: var(--text-sm);
		font-weight: 500;
	}

	.out {
		flex: 1;
		padding: var(--sp-1) var(--sp-2);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-2);
		font-family: var(--font-mono);
		font-size: var(--text-md);
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	.hit {
		color: inherit;
		background: color-mix(in srgb, var(--hit) 22%, transparent);
		box-shadow: inset 0 -2px 0 var(--hit);
		border-radius: var(--radius-sm);
	}

	.examples {
		align-items: baseline;
	}

	/* One row per rule: number, Match, Show as, buttons; the labels are one header row. */
	.rules-block {
		--rule-cols: 1.5rem minmax(0, 1fr) minmax(0, 1fr) auto;
		display: flex;
		flex-direction: column;
		gap: var(--sp-1);
	}

	.rule-cols,
	.rule {
		display: grid;
		grid-template-columns: var(--rule-cols);
		gap: var(--sp-2);
		align-items: start;
	}

	.rule-cols {
		font-size: var(--text-sm);
		font-weight: 500;
	}

	.rule-cols span:first-child {
		grid-column: 2;
	}

	.rules {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}

	.num {
		display: inline-grid;
		place-items: center;
		width: 1.5rem;
		height: 1.5rem;
		margin-top: calc((var(--control-h) - 1.5rem) / 2);
		border-radius: 50%;
		font-size: var(--text-xs);
		font-weight: 600;
		background: color-mix(in srgb, var(--hit) 22%, transparent);
		box-shadow: inset 0 0 0 2px var(--hit);
	}

	.with-toggle {
		position: relative;
	}

	.with-toggle input {
		padding-right: 2.75rem;
	}

	/* The regex toggle sits inside the Match field, as in code editors. */
	.regex {
		position: absolute;
		top: 50%;
		right: var(--sp-1);
		transform: translateY(-50%);
		min-width: 2rem;
		height: calc(var(--control-h) - 10px);
		padding: 0 var(--sp-1);
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
		color: var(--text-muted);
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		cursor: pointer;
	}

	.regex[aria-pressed='true'] {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--on-accent);
	}

	.regex:focus-visible {
		outline: 2px solid var(--focus-ring);
		outline-offset: 2px;
	}

	.moves {
		display: flex;
		gap: var(--sp-1);
		min-height: var(--control-h);
		align-items: center;
	}

	.mono {
		font-family: var(--font-mono);
	}

	/* The Font line and How it works close the Rules box, each under a hairline. */
	.how.last,
	:global(.ui-fold.part) {
		margin-top: var(--sp-3);
		padding-top: var(--sp-3);
		border-top: 1px solid var(--border);
	}

	.font {
		padding-top: var(--sp-2);
	}

	/* On a phone the buttons stack beside the two fields, which stack too. */
	@media (max-width: 40rem) {
		.rules-block {
			--rule-cols: 1.5rem minmax(0, 1fr) auto;
		}

		.rule-cols {
			display: none;
		}

		.rule {
			grid-template-rows: auto auto;
		}

		.rule > :global(.ui-field:nth-of-type(1)) {
			grid-column: 2;
			grid-row: 1;
		}

		.rule > :global(.ui-field:nth-of-type(2)) {
			grid-column: 2;
			grid-row: 2;
		}

		.moves {
			grid-column: 3;
			grid-row: 1 / span 2;
			flex-direction: column;
		}
	}
</style>
