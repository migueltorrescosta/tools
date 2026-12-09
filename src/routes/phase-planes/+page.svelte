<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { browserStorage, clearSaved, createPersistGate } from '#lib/persist-gate.js';
	import { renderTex } from '#lib/tex.js';
	import { arrowGrid } from '#lib/phase-planes/arrows.js';
	import { findEquilibria, type Equilibrium } from '#lib/phase-planes/equilibria.js';
	import { tex, texNumber } from '#lib/phase-planes/formula/tex.js';
	import {
		classify,
		EXACT_TOL,
		NUMERIC_TOL,
		typeName,
		type Mat2
	} from '#lib/phase-planes/linear.js';
	import { contour } from '#lib/phase-planes/nullclines.js';
	import {
		separatrices,
		trajectory,
		viewBox,
		type Trajectory
	} from '#lib/phase-planes/portrait.js';
	import {
		DEFAULT_PRESET,
		matrixSystem,
		PRESETS,
		type Mode,
		type Param,
		type Preset,
		type View
	} from '#lib/phase-planes/presets.js';
	import {
		decodeShareParams,
		encodeShareParams,
		hasShareParams,
		MAX_SEEDS,
		RADIUS_RANGE,
		STATE_KEY,
		STORAGE_PREFIX,
		TMAX_RANGE,
		type DecodedShare,
		type Direction,
		type Layers,
		type ShareState
	} from '#lib/phase-planes/state.js';
	import { bind, parseSystem, type Parsed } from '#lib/phase-planes/system.js';
	import { retarget } from '#lib/phase-planes/tracedet.js';
	import {
		Alert,
		Answer,
		Button,
		Field,
		Fold,
		Legend,
		NumberInput,
		PageHeader,
		Panel,
		References,
		SegmentedControl,
		Select,
		ShareActions
	} from '#lib/ui/index.js';
	import Tex from '#lib/ui/Tex.svelte';
	import Portrait, { markerShape } from './lib/Portrait.svelte';
	import TimePlot from './lib/TimePlot.svelte';
	import TraceDet from './lib/TraceDet.svelte';
	import { HELP } from './lib/help';
	import { REFERENCES } from './lib/references';

	const DEFAULT_MATRIX: Mat2 = [0, -2, 2, 2];
	const RTOLS = ['1e-3', '1e-4', '1e-6', '1e-8', '1e-10'] as const;

	// --- System ---
	let mode = $state<Mode>(DEFAULT_PRESET.mode);
	let fText = $state(DEFAULT_PRESET.f);
	let gText = $state(DEFAULT_PRESET.g);
	let matrix = $state<Mat2>(DEFAULT_MATRIX);
	let store = $state<Record<string, Param>>(
		Object.fromEntries(DEFAULT_PRESET.params.map((p) => [p.name, { ...p }]))
	);
	let view = $state<View>({ ...DEFAULT_PRESET.view });
	let home = $state<View>({ ...DEFAULT_PRESET.view });
	let seeds = $state<[number, number][]>(
		DEFAULT_PRESET.seeds.map((s) => [...s] as [number, number])
	);
	let direction = $state<Direction>('both');
	let layers = $state<Layers>({ arrows: true, nullclines: true, separatrices: true });
	let rtol = $state(1e-6);
	let tMax = $state(50);
	let selected = $state<number | null>(null);
	let accuracyOpen = $state(false);

	const texts = $derived<[string, string]>(
		mode === 'matrix' ? matrixSystem(matrix) : [fText, gText]
	);
	const parsed = $derived(parseSystem(texts[0], texts[1]));
	/** The last system that parsed, drawn while the text has an error. */
	let good = $state<Parsed>(parseSystem(DEFAULT_PRESET.f, DEFAULT_PRESET.g) as Parsed);
	$effect(() => {
		if (parsed.ok) good = parsed;
	});

	// New parameter names get a slider from −5 to 5, starting at 1.
	$effect(() => {
		for (const name of good.params)
			if (!untrack(() => store[name])) store[name] = { name, value: 1, min: -5, max: 5 };
	});
	const params = $derived(
		good.params.map((n) => store[n] ?? { name: n, value: 1, min: -5, max: 5 })
	);
	const values = $derived(Object.fromEntries(params.map((p) => [p.name, p.value])));

	// --- The portrait ---
	const bound = $derived(bind(good, values));
	const box = $derived(viewBox(view));
	const arrows = $derived(arrowGrid(bound.field, box, 20));
	const nullclines = $derived.by(() => {
		const out = new Float64Array(2);
		const f = (i: 0 | 1) => (x: number, y: number) => {
			bound.field(x, y, out);
			return out[i];
		};
		return { f: contour(f(0), box, 120), g: contour(f(1), box, 120) };
	});
	const found = $derived(
		findEquilibria(bound.field, bound.jacobian, box, { tol: good.affine ? EXACT_TOL : NUMERIC_TOL })
	);
	const equilibria = $derived(found.points);
	const speedScale = $derived(arrows.max || 1);
	const acc = $derived({ rtol, tMax });
	const trajectories = $derived<Trajectory[]>(
		seeds.map((s) => trajectory(bound.field, s, direction, view, acc, speedScale))
	);
	const seps = $derived(
		layers.separatrices
			? equilibria.flatMap((e) => separatrices(bound.field, e, view, acc, speedScale))
			: []
	);
	const current = $derived(
		selected !== null && selected < equilibria.length ? selected : equilibria.length ? 0 : null
	);
	const eq = $derived<Equilibrium | null>(current === null ? null : equilibria[current]);

	// --- Text ---
	const f3 = (v: number) => Number(v.toPrecision(3)).toString().replace('-', '−');
	/** A coordinate of an equilibrium: zero to within a millionth of the view reads as 0. */
	const fc = (v: number) => f3(Math.abs(v) < 1e-6 * view.r ? 0 : v);
	const label = (e: Equilibrium) => (e.type.hyperbolic ? typeName(e.type) : 'non-hyperbolic');

	const answer = $derived.by(() => {
		if (mode === 'matrix') {
			const c = classify(matrix);
			const name = typeName(c);
			return { headline: name[0].toUpperCase() + name.slice(1), text: linearSentence(c) };
		}
		const n = equilibria.length;
		if (n === 0)
			return { headline: 'No equilibria in view', text: 'Zoom out or pan to look further.' };
		const counts = new Map<string, number>();
		for (const e of equilibria) counts.set(label(e), (counts.get(label(e)) ?? 0) + 1);
		const parts = [...counts].map(([k, c]) => {
			if (c === 1) return `1 ${k}${k === 'non-hyperbolic' ? ' point' : ''}`;
			if (k === 'non-hyperbolic') return `${c} non-hyperbolic points`;
			return `${c} ${k.replace(/(line|node|spiral|saddle|centre|flow|matrix)(?=$| of)/, '$1s')}`;
		});
		const list =
			parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
		return {
			headline: `${n} ${n === 1 ? 'equilibrium' : 'equilibria'} in view`,
			text: `${list[0].toUpperCase()}${list.slice(1)}. Select one for its Jacobian and eigenvalues.`
		};
	});

	function linearSentence(c: ReturnType<typeof classify>): string {
		const l =
			c.im[0] !== 0
				? `λ = ${f3(c.re[0])} ± ${f3(c.im[0])}i`
				: `λ = ${f3(c.re[0])} and ${f3(c.re[1])}`;
		return `Trace ${f3(c.trace)}, determinant ${f3(c.det)}, so ${l}.`;
	}

	const num = (v: number, scale = 1) =>
		texNumber(Math.abs(v) < 1e-12 * scale ? 0 : Number(v.toPrecision(4)));
	const pmatrix = (a: string, b: string, c: string, d: string) =>
		`\\begin{pmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\end{pmatrix}`;

	const systemTex = $derived(
		parsed.ok
			? renderTex(`\\dot x = ${tex(parsed.f)}, \\qquad \\dot y = ${tex(parsed.g)}`, true)
			: ''
	);
	let jacobianOpen = $state(false);
	/** Rendered only while its fold is open; null when too long for KaTeX to lay out quickly. */
	const jacobianTex = $derived.by(() => {
		if (good.affine || !jacobianOpen) return '';
		const t = `J(x, y) = ${pmatrix(...(good.jacobian.map(tex) as [string, string, string, string]))}`;
		return t.length > 5000 ? null : renderTex(t, true);
	});
	const detail = $derived.by(() => {
		if (!eq) return null;
		const J = eq.jacobian;
		const s = Math.max(1, Math.hypot(...J));
		const c = eq.type;
		const lambda =
			c.im[0] !== 0
				? `\\lambda = ${num(c.re[0], s)} \\pm ${num(c.im[0], s)}\\,i`
				: `\\lambda_1 = ${num(c.re[0], s)}, \\quad \\lambda_2 = ${num(c.re[1], s)}`;
		const vecs = c.vectors
			.map((v, i) => `v_{${c.vectors.length > 1 ? i + 1 : ''}} = (${num(v[0])}, ${num(v[1])})`)
			.join(', \\quad ');
		return {
			matrix: renderTex(
				`J = ${pmatrix(...(J.map((v) => num(v, s)) as [string, string, string, string]))}`,
				true
			),
			numbers: renderTex(`\\tau = ${num(c.trace, s)}, \\quad \\Delta = ${num(c.det, s * s)}`, true),
			lambda: renderTex(lambda, true),
			vectors: vecs ? renderTex(vecs, true) : ''
		};
	});

	function note(e: Equilibrium): string {
		const c = e.type;
		const linear = good.affine;
		if (c.kind === 'centre')
			return linear
				? 'Closed orbits circle it; it is stable but not attracting.'
				: 'Linearisation inconclusive: the eigenvalues are purely imaginary, so the nonlinear terms decide between a centre and a spiral.';
		if (c.kind === 'line' || c.kind === 'shear' || c.kind === 'zero')
			return linear
				? 'The determinant is zero, so the equilibria are not isolated.'
				: 'Linearisation inconclusive: an eigenvalue is zero, so the nonlinear terms decide its stability.';
		if (!linear && (c.kind === 'star' || c.kind === 'degenerate-node'))
			return 'Repeated eigenvalue: the stability is certain, but the nonlinear terms may turn the node into a spiral.';
		if (c.kind === 'saddle')
			return 'Orbits arrive along one eigenvector and leave along the other.';
		return c.stability === 'stable'
			? 'Nearby orbits are drawn into it.'
			: 'Nearby orbits are pushed away.';
	}

	const rotation = (e: Equilibrium) =>
		e.type.rotation === 0
			? ''
			: e.type.rotation > 0
				? ' Turns anticlockwise.'
				: ' Turns clockwise.';

	const tdPoints = $derived(
		mode === 'matrix'
			? [{ ...classify(matrix), name: 'Matrix A' }].map((c) => ({
					trace: c.trace,
					det: c.det,
					name: c.name
				}))
			: equilibria.map((e) => ({
					trace: e.type.trace,
					det: e.type.det,
					name: `Jacobian at (${fc(e.x)}, ${fc(e.y)})`
				}))
	);

	let dragFrom: Mat2 | null = null;
	function moveMatrix(trace: number, det: number, done: boolean) {
		dragFrom ??= [...matrix] as unknown as Mat2;
		matrix = retarget(dragFrom, trace, det).map((v) =>
			Math.abs(v) < 1e-12 ? 0 : v
		) as unknown as Mat2;
		if (done) dragFrom = null;
	}

	const STOPS: Record<string, string> = {
		time: 'reached the time limit',
		escape: 'left the view',
		blowup: 'blew up',
		nonfinite: 'hit an undefined value',
		equilibrium: 'reached an equilibrium',
		closed: 'closed into a loop',
		steps: 'reached the step limit'
	};
	const last = $derived(trajectories.at(-1) ?? null);
	const stopText = $derived.by(() => {
		if (!last) return '';
		const parts: string[] = [];
		if (last.stops.forward) parts.push(`Forwards it ${STOPS[last.stops.forward]}`);
		if (last.stops.backward) parts.push(`backwards it ${STOPS[last.stops.backward]}`);
		const s = parts.join('; ');
		return `${s[0].toUpperCase()}${s.slice(1)}.`;
	});

	// --- Actions ---
	function load(p: Preset) {
		mode = p.mode;
		if (p.mode === 'matrix' && p.matrix) matrix = [...p.matrix] as unknown as Mat2;
		else {
			fText = p.f;
			gText = p.g;
		}
		for (const q of p.params) store[q.name] = { ...q };
		view = { ...p.view };
		home = { ...p.view };
		seeds = p.seeds.map((s) => [...s] as [number, number]);
		selected = null;
	}

	let presetChoice = $state<string>(DEFAULT_PRESET.id);
	const presetMatch = $derived(
		PRESETS.find((p) => p.mode === mode && p.f === texts[0] && p.g === texts[1])?.id ?? 'custom'
	);
	$effect(() => {
		const id = presetMatch;
		untrack(() => (presetChoice = id));
	});
	function choosePreset() {
		const p = PRESETS.find((q) => q.id === presetChoice);
		if (p) load(p);
	}

	function setMode(m: Mode) {
		if (m === mode) return;
		if (m === 'equations') [fText, gText] = matrixSystem(matrix);
		else if (good.affine && good.params.length === 0) {
			const J = bound.jacobian(0, 0);
			if (J.every(Number.isFinite)) matrix = J;
		}
		mode = m;
		selected = null;
	}

	function addSeed(x: number, y: number) {
		const r = (v: number) => Number(v.toPrecision(4));
		seeds = [...seeds, [r(x), r(y)] as [number, number]].slice(-MAX_SEEDS);
	}

	const zoom = (k: number) =>
		(view = {
			...view,
			r: Math.min(RADIUS_RANGE.max, Math.max(RADIUS_RANGE.min, view.r * k))
		});
	const setEntry = (i: number, v: number) => {
		if (!Number.isFinite(v)) return;
		const m = [...matrix];
		m[i] = v;
		matrix = m as unknown as Mat2;
	};

	// --- Share and persistence ---
	const storage = browserStorage();
	const persist = createPersistGate(storage);
	let hydrated = $state(false);
	let routerReady = false;
	let shareUrl = $state('');
	let touched = false;
	const shareState = $derived<ShareState>({
		mode,
		f: texts[0],
		g: texts[1],
		params: params.map((p) => ({ ...p })),
		matrix: [...matrix] as unknown as Mat2,
		view: { ...view },
		seeds: seeds.map((s) => [...s] as [number, number]),
		direction,
		layers: { ...layers },
		rtol,
		tMax
	});
	const DEFAULT_PARAMS = encodeShareParams({
		mode: DEFAULT_PRESET.mode,
		f: DEFAULT_PRESET.f,
		g: DEFAULT_PRESET.g,
		params: DEFAULT_PRESET.params,
		matrix: DEFAULT_MATRIX,
		view: DEFAULT_PRESET.view,
		seeds: DEFAULT_PRESET.seeds,
		direction: 'both',
		layers: { arrows: true, nullclines: true, separatrices: true },
		rtol: 1e-6,
		tMax: 50
	}).toString();

	$effect(() => {
		const params = encodeShareParams(shareState).toString();
		if (!persist.isOpen) return;
		const url = untrack(() => new URL(page.url.href));
		url.search = params;
		shareUrl = url.toString();
		if (params !== DEFAULT_PARAMS) touched = true;
		if (!touched) return;
		persist.write(STATE_KEY, params);
		if (routerReady) goto(url, { shallow: true, replace: true });
	});

	function apply(s: DecodedShare) {
		if (s.mode) mode = s.mode;
		if (s.matrix) matrix = s.matrix;
		if (s.f !== undefined && s.g !== undefined && s.mode !== 'matrix') {
			fText = s.f;
			gText = s.g;
		}
		for (const p of s.params ?? []) store[p.name] = p;
		if (s.view) {
			view = s.view;
			home = { ...s.view };
		}
		if (s.seeds) seeds = s.seeds;
		if (s.direction) direction = s.direction;
		if (s.layers) layers = s.layers;
		if (s.rtol !== undefined) rtol = s.rtol;
		if (s.tMax !== undefined) tMax = s.tMax;
	}

	function clearAll() {
		if (storage) clearSaved(storage, STORAGE_PREFIX);
		window.location.replace(page.url.pathname);
	}

	onMount(() => {
		const q = new URLSearchParams(page.url.search);
		const saved = storage?.getItem(STATE_KEY);
		if (hasShareParams(q)) apply(decodeShareParams(q));
		else if (saved) apply(decodeShareParams(new URLSearchParams(saved)));
		persist.open();
		hydrated = true;
		const t = setTimeout(() => (routerReady = true));
		return () => clearTimeout(t);
	});

	const portraitLabel = $derived(
		`Phase portrait over x from ${f3(box.minX)} to ${f3(box.maxX)} and y from ${f3(box.minY)} to ${f3(box.maxY)}, with ${equilibria.length} equilibria and ${seeds.length} trajectories.`
	);
	const ENTRIES = ['a', 'b', 'c', 'd'] as const;
	const fmtEntry = (v: number) => String(Number(v.toPrecision(4)));
</script>

<div class="container" data-hydrated={hydrated || undefined}>
	<PageHeader path="/phase-planes">
		{#snippet actions()}<ShareActions
				url={shareUrl}
				onClear={clearAll}
				description="the system, view and trajectories"
			/>{/snippet}
	</PageHeader>

	<div class="layout">
		<div class="portrait-box">
			<Panel title="Phase portrait" info={HELP.portrait}>
				<div class="stack">
					<Portrait
						{view}
						arrows={layers.arrows ? arrows : null}
						{nullclines}
						{equilibria}
						selected={current}
						onselect={(i) => (selected = i)}
						{trajectories}
						separatrices={seps}
						{layers}
						label={portraitLabel}
						onseed={addSeed}
						onview={(v) => (view = v)}
					/>
					<p class="hint">Click to draw a trajectory. Drag to pan; scroll or pinch to zoom.</p>
					<div class="row">
						<div class="links">
							<Button variant="link" size="sm" onclick={() => zoom(0.8)}>Zoom in</Button>
							<Button variant="link" size="sm" onclick={() => zoom(1.25)}>Zoom out</Button>
							<Button
								variant="link"
								size="sm"
								onclick={() => (view = { ...home })}
								data-testid="reset-view">Reset view</Button
							>
						</div>
						<div class="links">
							<Button
								variant="link"
								size="sm"
								tone="muted"
								disabled={!seeds.length}
								onclick={() => (seeds = seeds.slice(0, -1))}
								data-testid="undo">Undo trajectory</Button
							>
							<Button
								variant="link"
								size="sm"
								tone="muted"
								disabled={!seeds.length}
								onclick={() => (seeds = [])}
								data-testid="clear-trajectories">Clear trajectories</Button
							>
						</div>
					</div>
					<div class="keys">
						<Legend
							label="Lines"
							items={[
								{ key: 'fx', label: 'ẋ = 0', colour: 'var(--data-2)' },
								{ key: 'gy', label: 'ẏ = 0', colour: 'var(--data-3)', dashed: true },
								{ key: 'sep', label: 'Separatrix', colour: 'var(--data-6)' },
								{ key: 'orbit', label: 'Trajectory', colour: 'var(--data-4)' }
							]}
						/>
						<ul class="markers" aria-label="Equilibrium markers">
							<li>
								<svg viewBox="-8 -8 16 16" aria-hidden="true"><circle r="5" class="m stable" /></svg
								>Stable
							</li>
							<li>
								<svg viewBox="-8 -8 16 16" aria-hidden="true"><circle r="5" class="m" /></svg
								>Unstable
							</li>
							<li>
								<svg viewBox="-8 -8 16 16" aria-hidden="true"
									><rect x="-4.5" y="-4.5" width="9" height="9" class="m" /></svg
								>Saddle
							</li>
							<li>
								<svg viewBox="-8 -8 16 16" aria-hidden="true"
									><path d="M0 -6L6 0L0 6L-6 0Z" class="m" /></svg
								>Non-hyperbolic
							</li>
						</ul>
						<div
							class="speed"
							aria-label="Arrow colour: speed from {f3(arrows.min)} to {f3(arrows.max)}"
							role="img"
						>
							<span>Speed {f3(arrows.min)}</span>
							{#each [0, 1, 2, 3, 4] as k (k)}<span class="swatch level-{k}"></span>{/each}
							<span>{f3(arrows.max)}</span>
						</div>
					</div>
					<SegmentedControl
						legend="Trajectories run"
						options={[
							{ value: 'both', label: 'Both ways' },
							{ value: 'forward', label: 'Forwards' },
							{ value: 'backward', label: 'Backwards' }
						]}
						bind:value={direction}
					/>
					<fieldset class="layers">
						<legend>Show</legend>
						<label class="check"
							><input type="checkbox" bind:checked={layers.arrows} /> Arrows</label
						>
						<label class="check"
							><input type="checkbox" bind:checked={layers.nullclines} /> Nullclines</label
						>
						<label class="check"
							><input
								type="checkbox"
								bind:checked={layers.separatrices}
								data-testid="separatrices-toggle"
							/> Separatrices</label
						>
					</fieldset>
					<Fold
						label="Accuracy"
						summary="tolerance {rtol.toExponential(0)}, time limit {tMax}"
						bind:open={accuracyOpen}
					>
						<div class="stack">
							<Select
								label="Relative tolerance"
								info={HELP.accuracy}
								options={RTOLS.map((r) => ({ value: r, label: r }))}
								value={(RTOLS.find((r) => Number(r) === rtol) ?? '1e-6') as (typeof RTOLS)[number]}
								onchange={(e) => (rtol = Number((e.currentTarget as HTMLSelectElement).value))}
							/>
							<NumberInput
								label="Time limit each way"
								value={tMax}
								error={tMax >= TMAX_RANGE.min && tMax <= TMAX_RANGE.max
									? undefined
									: `Use ${TMAX_RANGE.min} to ${TMAX_RANGE.max}.`}
								onchange={(v) => {
									if (v >= TMAX_RANGE.min && v <= TMAX_RANGE.max) tMax = v;
								}}
							/>
						</div>
					</Fold>
				</div>
			</Panel>
		</div>

		<div class="system-box">
			<Panel title="System" info={HELP.system}>
				<div class="stack">
					<Select
						label="Preset"
						options={[
							{ value: 'custom', label: 'Custom' },
							...PRESETS.map((p) => ({ value: p.id, label: p.name }))
						]}
						bind:value={presetChoice}
						onchange={choosePreset}
						data-testid="preset"
					/>
					<SegmentedControl
						legend="Enter as"
						options={[
							{ value: 'equations', label: 'Equations' },
							{ value: 'matrix', label: 'Matrix' }
						]}
						bind:value={() => mode, setMode}
					/>
					{#if mode === 'equations'}
						<Field
							label="dx/dt ="
							error={!parsed.ok && parsed.f
								? `${parsed.f.message} (at character ${parsed.f.start + 1})`
								: undefined}
						>
							{#snippet children(props)}
								<input
									class="control formula"
									bind:value={fText}
									spellcheck="false"
									autocomplete="off"
									autocapitalize="off"
									{...props}
									data-testid="f"
								/>
							{/snippet}
						</Field>
						<Field
							label="dy/dt ="
							error={!parsed.ok && parsed.g
								? `${parsed.g.message} (at character ${parsed.g.start + 1})`
								: undefined}
						>
							{#snippet children(props)}
								<input
									class="control formula"
									bind:value={gText}
									spellcheck="false"
									autocomplete="off"
									autocapitalize="off"
									{...props}
									data-testid="g"
								/>
							{/snippet}
						</Field>
						{#each params as p (p.name)}
							{#if store[p.name]}
								<Field label="Parameter {p.name}">
									{#snippet children(props)}
										<div class="slider">
											<input
												type="range"
												min={p.min}
												max={p.max}
												step={(p.max - p.min) / 200}
												bind:value={store[p.name].value}
												aria-label="{p.name} slider"
											/>
											<input
												class="control"
												type="number"
												step="any"
												bind:value={store[p.name].value}
												{...props}
												data-testid="param-{p.name}"
											/>
										</div>
									{/snippet}
								</Field>
							{/if}
						{/each}
					{:else}
						<div class="matrix" data-testid="matrix">
							{#each ENTRIES as name, i (name)}
								<Field label="Entry {name}">
									{#snippet children(props)}
										<div class="slider">
											<input
												type="range"
												min="-5"
												max="5"
												step="0.1"
												value={matrix[i]}
												oninput={(e) => setEntry(i, Number(e.currentTarget.value))}
												aria-label="{name} slider"
											/>
											<input
												class="control"
												type="number"
												step="0.1"
												value={fmtEntry(matrix[i])}
												onchange={(e) => setEntry(i, Number(e.currentTarget.value))}
												{...props}
												data-testid="entry-{name}"
											/>
										</div>
									{/snippet}
								</Field>
							{/each}
						</div>
					{/if}
					{#if systemTex}<div class="tex" data-testid="system-tex">
							<Tex html={systemTex} />
						</div>{/if}
				</div>
			</Panel>
		</div>

		<div class="eq-box">
			<Panel title="Equilibria" info={HELP.equilibria}>
				<div class="stack" aria-live="polite">
					<Answer headline={answer.headline} data-testid="answer">{answer.text}</Answer>
					{#if found.curve}<Alert tone="info" live={false}
							>Equilibria fill a curve here; one marker stands for them.</Alert
						>{/if}
					{#if found.truncated}<Alert tone="info" live={false}
							>Showing the first 50 equilibria.</Alert
						>{/if}
				</div>
				{#if mode === 'equations' && equilibria.length > 1}
					<ul class="eq-list" aria-label="Equilibria">
						{#each equilibria as e, i (i)}
							<li>
								<Button
									size="sm"
									pressed={current === i}
									onclick={() => (selected = i)}
									data-testid="eq-button"
								>
									<svg viewBox="-8 -8 16 16" aria-hidden="true" class="mini">
										{#if markerShape(e) === 'saddle'}<rect
												x="-4.5"
												y="-4.5"
												width="9"
												height="9"
												class="m"
											/>
										{:else if markerShape(e) === 'open'}<path d="M0 -6L6 0L0 6L-6 0Z" class="m" />
										{:else}<circle
												r="5"
												class="m"
												class:stable={markerShape(e) === 'stable'}
											/>{/if}
									</svg>
									({fc(e.x)}, {fc(e.y)}) {label(e)}
								</Button>
							</li>
						{/each}
					</ul>
				{/if}
				{#if eq && detail}
					<div class="detail" data-testid="eq-detail">
						<p class="eq-title">
							<strong
								>({fc(eq.x)}, {fc(eq.y)}): {eq.type.hyperbolic || good.affine
									? typeName(eq.type)
									: `${typeName(eq.type)} in the linearisation`}</strong
							>
						</p>
						<p class="eq-note" data-testid="eq-note">{note(eq)}{rotation(eq)}</p>
						<div class="tex"><Tex html={detail.matrix} /></div>
						<div class="tex"><Tex html={detail.numbers} /></div>
						<div class="tex"><Tex html={detail.lambda} /></div>
						{#if detail.vectors}<div class="tex"><Tex html={detail.vectors} /></div>{/if}
					</div>
				{/if}
				<div class="td">
					<h3>Trace–determinant plane</h3>
					<TraceDet
						points={tdPoints}
						selected={mode === 'matrix' ? 0 : current}
						onselect={(i) => (selected = i)}
						draggable={mode === 'matrix'}
						onmove={moveMatrix}
						label={mode === 'matrix'
							? 'Trace–determinant plane; drag the dot to change the matrix'
							: 'Trace–determinant plane with one dot per equilibrium'}
					/>
					<p class="hint">
						{mode === 'matrix'
							? 'Drag the dot, or use the arrow keys, to move A; its shape is kept.'
							: 'Select a dot to see its equilibrium.'}
					</p>
				</div>
				{#if !good.affine}
					<Fold label="Jacobian" summary="J(x, y) in symbols" bind:open={jacobianOpen}>
						{#if jacobianTex === null}<p class="hint" data-testid="jacobian-too-long">
								Too long to show.
							</p>{:else}<Tex html={jacobianTex} />{/if}
					</Fold>
				{/if}
			</Panel>
		</div>

		<div class="time-box">
			<Panel title="Trajectory over time">
				<div class="stack">
					{#if last && last.t.length > 1}
						<TimePlot trajectory={last} />
						<p class="hint" data-testid="stop-text">
							From ({f3(last.seed[0])}, {f3(last.seed[1])}) at t = 0. {stopText}
						</p>
					{:else}
						<p class="hint">
							Click the portrait to draw a trajectory; its x(t) and y(t) appear here.
						</p>
					{/if}
					<details class="how" id="how" data-testid="how">
						<summary>How it works</summary>
						<p>
							The tool draws arrows of the field on a grid and the nullclines, where ẋ or ẏ is zero,
							by marching squares. It finds equilibria with Newton's method from seeds where both
							nullclines cross a grid cell, using the exact Jacobian, which it derives from your
							formulas.
						</p>
						<p>
							Each equilibrium's type follows from the trace τ, determinant Δ and τ² − 4Δ of its
							Jacobian. If an eigenvalue has zero real part, the equilibrium is non-hyperbolic and
							the linearisation does not settle its type (Hartman–Grobman).
						</p>
						<p>
							Trajectories use the adaptive Dormand–Prince 5(4) method and stop when they leave the
							view, reach an equilibrium, close a loop or blow up. Separatrices start a tiny step
							from each saddle along its eigenvectors. Read more in the
							<a href="https://github.com/migueltorrescosta/tools/blob/main/docs/phase-planes.md"
								>docs</a
							>.
						</p>
					</details>
					<References references={REFERENCES} />
				</div>
			</Panel>
		</div>
	</div>
</div>

<style>
	.layout {
		display: grid;
		gap: var(--sp-3);
		margin-bottom: var(--sp-3);
		grid-template-areas: 'portrait' 'system' 'eq' 'time';
	}
	.portrait-box {
		grid-area: portrait;
	}
	.system-box {
		grid-area: system;
	}
	.eq-box {
		grid-area: eq;
	}
	.time-box {
		grid-area: time;
	}
	.layout > div {
		min-width: 0;
	}

	@media (min-width: 960px) {
		.layout {
			grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
			grid-template-areas:
				'portrait system'
				'portrait eq'
				'time eq';
			grid-template-rows: auto auto 1fr;
			align-items: start;
		}
	}

	.stack {
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
		min-width: 0;
	}

	.hint {
		margin: 0;
	}

	.row,
	.links {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--sp-1) var(--sp-3);
	}
	.row {
		justify-content: space-between;
	}

	.keys {
		display: flex;
		flex-direction: column;
		gap: var(--sp-1);
	}

	.markers {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-1) var(--sp-3);
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
	.markers li {
		display: inline-flex;
		align-items: center;
		gap: var(--sp-1);
	}
	.markers svg,
	.mini {
		width: 14px;
		height: 14px;
		flex: none;
	}
	.m {
		fill: var(--surface);
		stroke: var(--text);
		stroke-width: 2;
	}
	.m.stable {
		fill: var(--text);
	}

	.speed {
		display: flex;
		align-items: center;
		gap: 2px;
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
	.speed span:first-child {
		margin-right: var(--sp-1);
	}
	.speed span:last-child {
		margin-left: var(--sp-1);
	}
	.swatch {
		width: 18px;
		height: 8px;
		border-radius: 2px;
	}
	.level-0 {
		background: color-mix(in oklab, var(--data-1) 30%, var(--sunken));
	}
	.level-1 {
		background: color-mix(in oklab, var(--data-1) 47%, var(--sunken));
	}
	.level-2 {
		background: color-mix(in oklab, var(--data-1) 64%, var(--sunken));
	}
	.level-3 {
		background: color-mix(in oklab, var(--data-1) 82%, var(--sunken));
	}
	.level-4 {
		background: var(--data-1);
	}

	.layers {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-1) var(--sp-3);
		margin: 0;
		padding: 0;
		border: 0;
	}
	.layers legend {
		padding: 0;
		margin-bottom: var(--sp-1);
		font-size: var(--text-sm);
		font-weight: 600;
		width: 100%;
	}
	.check {
		display: inline-flex;
		align-items: center;
		gap: var(--sp-1);
		min-height: var(--control-h);
		font-size: var(--text-sm);
	}

	.formula {
		font-family: var(--font-mono);
	}

	.slider {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
	}
	.slider input[type='range'] {
		flex: 1;
		min-width: 0;
	}
	.slider .control {
		width: 6.5rem;
	}

	.matrix {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--sp-2) var(--sp-3);
	}
	.matrix .slider {
		flex-direction: column;
		align-items: stretch;
	}
	.matrix .slider .control {
		width: 100%;
	}

	.tex {
		overflow-x: auto;
	}

	.eq-list {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-1);
		margin: var(--sp-3) 0 0;
		padding: 0;
		list-style: none;
	}
	.eq-list :global(button) {
		gap: var(--sp-1);
	}

	.detail {
		margin-top: var(--sp-3);
		overflow-x: auto;
	}
	.detail p {
		margin: 0 0 var(--sp-1);
	}
	.eq-note {
		color: var(--text-muted);
		font-size: var(--text-sm);
	}

	.td {
		margin-top: var(--sp-3);
		display: flex;
		flex-direction: column;
		gap: var(--sp-1);
	}
	h3 {
		margin: 0;
		font-size: var(--text-md);
		font-weight: 600;
	}

	.how p {
		margin: var(--sp-1) 0;
	}
	.stack > :global(.references) {
		margin-top: 0;
	}
</style>
