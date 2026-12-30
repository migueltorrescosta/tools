<!--
	The map: OpenFreeMap's streets with the shading under their names. MapLibre and its worker load
	with this component, so on no other page. Without the map service the shading stays, over the
	roads the page has loaded itself.
-->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import type { GeoJSONSource, Map as MapLibreMap, Marker, StyleSpecification } from 'maplibre-gl';
	import { theme } from '#lib/theme.svelte.js';
	import type { Roads } from '#lib/near-everything/area.worker.js';
	import { gridSize } from '#lib/near-everything/distance.js';
	import type { Box } from '#lib/near-everything/geometry.js';
	import { ShadeLayer } from '#lib/near-everything/shade-layer.js';

	export interface Spot {
		lon: number;
		lat: number;
	}

	let {
		label,
		area,
		cells,
		spot,
		roads,
		onview,
		onpoint,
		onpick
	}: {
		label: string;
		/** The searched area, outlined: nothing is shown outside it. */
		area: Box | null;
		cells: Uint8Array | null;
		/** The picked spot. */
		spot: Spot | null;
		/** The area's own roads, asked for only when the map service fails. */
		roads: () => Promise<Roads>;
		/** The map settled: by the visitor's hand, or because the page moved or resized it. */
		onview: (view: Box, byVisitor: boolean) => void;
		/** The spot under the pointer, or null once it leaves. */
		onpoint: (spot: Spot | null) => void;
		/** A spot was picked, or let go (null). */
		onpick: (spot: Spot | null) => void;
	} = $props();

	const STYLES = {
		light: 'https://tiles.openfreemap.org/styles/positron',
		dark: 'https://tiles.openfreemap.org/styles/dark'
	};
	/** Its name for the map data in both styles. */
	const SERVICE = 'openmaptiles';
	/** How long the map service has to send its style. */
	const STYLE_TIMEOUT = 10_000;

	let host = $state<HTMLElement>();
	let probe = $state<HTMLElement>();
	let map: MapLibreMap | undefined;
	let ready = $state(false);
	/** The style is in and takes layers. */
	let drawn = $state(false);
	let service = $state<'ok' | 'down'>('ok');
	/** Whether any map data came since the style was asked for. */
	let tiles = false;
	/** No WebGL, or the library did not load: there is no map at all. */
	let broken = $state(false);
	let marker: Marker | undefined;
	let makeMarker: (() => Marker) | undefined;
	const shading = new ShadeLayer();
	let start: Box | undefined;

	/** Width and height of the map in px, to choose an area of its shape. */
	export const size = () => ({ width: host?.clientWidth || 1, height: host?.clientHeight || 1 });

	export function show(box: Box) {
		start = box;
		map?.fitBounds([box.west, box.south, box.east, box.north], { animate: false, padding: 0 });
	}
	/** Before any area: a continent or two. */
	const FAR_OUT = { center: [8, 42], zoom: 2.5 } as { center: [number, number]; zoom: number };
	export function home() {
		start = undefined;
		map?.jumpTo(FAR_OUT);
	}
	/** The focus, for when a control on the map goes away. */
	export function focus() {
		map?.getCanvas().focus({ preventScroll: true });
	}
	/** Moves the map when a card over it hides the spot. */
	export function clear(at: Spot, card: DOMRect) {
		if (!map || !host) return;
		const { left, top } = host.getBoundingClientRect();
		const { x, y } = map.project([at.lon, at.lat]);
		const over = top + y - card.top + 12;
		if (over > 0 && left + x > card.left - 14 && left + x < card.right + 14)
			map.panBy([0, over], { duration: 200 });
	}
	const view = (m: MapLibreMap): Box => {
		const b = m.getBounds();
		return { west: b.getWest(), south: b.getSouth(), east: b.getEast(), north: b.getNorth() };
	};

	/** The rgb of a colour token in the current theme, 0 to 1 each. */
	function colour(token: string): [number, number, number] {
		if (!probe) return [0, 0, 0];
		probe.style.color = `var(${token})`;
		const [r, g, b] = getComputedStyle(probe)
			.color.match(/[\d.]+/g)!
			.map(Number);
		return [r / 255, g / 255, b / 255];
	}
	const css = (token: string) =>
		`rgb(${colour(token)
			.map((v) => Math.round(v * 255))
			.join(',')})`;

	const blank = (): StyleSpecification => ({
		version: 8,
		sources: {},
		layers: [
			{ id: 'background', type: 'background', paint: { 'background-color': css('--surface-2') } }
		]
	});

	/**
	 * The dark style writes names in dark grey on black, 1.5 to 2.9:1. Here they are the page's own
	 * light text with a dark edge, which also holds over the shading.
	 */
	function readable(style: StyleSpecification): StyleSpecification {
		if (theme.current !== 'dark') return style;
		for (const layer of style.layers)
			if (layer.type === 'symbol')
				layer.paint = {
					...layer.paint,
					'text-color': css('--text'),
					'text-halo-color': 'rgba(0, 0, 0, 0.85)',
					'text-halo-width': 1.4,
					'text-halo-blur': 0
				};
		return style;
	}

	let loading: AbortController | undefined;
	async function loadStyle() {
		if (!map) return;
		loading?.abort();
		tiles = false;
		const mine = (loading = new AbortController());
		let style: StyleSpecification;
		try {
			const answer = await fetch(STYLES[theme.current], {
				signal: AbortSignal.any([mine.signal, AbortSignal.timeout(STYLE_TIMEOUT)])
			});
			if (!answer.ok) throw new Error(String(answer.status));
			style = readable(await answer.json());
			service = 'ok';
		} catch {
			if (mine.signal.aborted) return;
			style = blank();
			service = 'down';
		}
		if (mine.signal.aborted) return;
		drawn = false;
		map.setStyle(style, { diff: false });
	}

	type Shapes = Exclude<Parameters<GeoJSONSource['setData']>[0], string>;
	const outline = (box: Box | null): Shapes => ({
		type: 'FeatureCollection',
		features: box
			? [
					{
						type: 'Feature',
						properties: {},
						geometry: {
							type: 'LineString',
							coordinates: [
								[box.west, box.south],
								[box.east, box.south],
								[box.east, box.north],
								[box.west, box.north],
								[box.west, box.south]
							]
						}
					}
				]
			: []
	});
	const lines = (roads: Roads): Shapes => ({
		type: 'Feature',
		properties: {},
		geometry: { type: 'MultiLineString', coordinates: roads }
	});

	function addLayers() {
		if (!map) return;
		const m = map;
		// Under the streets and names, so both stay easy to read.
		const streets = m
			.getStyle()
			.layers.find((l) => 'source-layer' in l && l['source-layer'] === 'transportation')?.id;
		m.addSource('roads', { type: 'geojson', data: lines([]) });
		m.addLayer(
			{
				id: 'own-roads',
				type: 'line',
				source: 'roads',
				paint: { 'line-color': css('--border-strong'), 'line-width': 1 }
			},
			streets
		);
		m.addLayer(shading, 'own-roads');
		m.addSource('area', { type: 'geojson', data: outline(untrack(() => area)) });
		m.addLayer({
			id: 'area',
			type: 'line',
			source: 'area',
			paint: { 'line-color': css('--text'), 'line-width': 1.5, 'line-dasharray': [4, 3] }
		});
		drawn = true;
	}

	onMount(() => {
		let gone = false;
		void (async () => {
			try {
				const [lib, worker] = await Promise.all([
					import('maplibre-gl'),
					import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'),
					import('maplibre-gl/dist/maplibre-gl.css')
				]);
				if (gone) return;
				lib.setWorkerUrl(worker.default);
				const m = new lib.Map({
					container: host!,
					style: blank(),
					...FAR_OUT,
					// The credits stand under the map, where they always show.
					attributionControl: false,
					dragRotate: false,
					pitchWithRotate: false,
					touchPitch: false,
					maxPitch: 0,
					fadeDuration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200,
					locale: { 'Map.Title': label }
				});
				map = m;
				m.touchZoomRotate.disableRotation();
				m.keyboard.disableRotation();
				m.addControl(new lib.NavigationControl({ showCompass: false }), 'top-right');
				m.addControl(new lib.ScaleControl({}), 'bottom-right');
				makeMarker = () => new lib.Marker({ color: css('--text') });
				m.on('style.load', addLayers);
				// One tile can fail and its neighbours come: the service is down when nothing has come.
				m.on('error', (e) => {
					if ((e as { sourceId?: string }).sourceId === SERVICE && !tiles) service = 'down';
				});
				m.on('sourcedata', (e) => {
					if (e.sourceId !== SERVICE || !e.tile) return;
					tiles = true;
					service = 'ok';
				});
				m.on('moveend', (e) => onview(view(m), 'originalEvent' in e && !!e.originalEvent));
				m.on('mousemove', (e) => onpoint({ lon: e.lngLat.lng, lat: e.lngLat.lat }));
				m.on('mouseout', () => onpoint(null));
				m.on('click', (e) => onpick({ lon: e.lngLat.lng, lat: e.lngLat.lat }));
				m.getCanvas().addEventListener('keydown', (e) => {
					if (e.key === 'Escape') onpick(null);
					if (e.key !== 'Enter' && e.key !== ' ') return;
					e.preventDefault();
					const c = m.getCenter();
					onpick({ lon: c.lng, lat: c.lat });
				});
				if (start) show(start);
				ready = true;
			} catch (e) {
				console.warn('No map:', e);
				if (!gone) broken = true;
			}
		})();
		return () => {
			gone = true;
			loading?.abort();
			map?.remove();
		};
	});

	// The first style, and again when the theme changes.
	$effect(() => {
		void theme.current;
		if (ready) untrack(() => void loadStyle());
	});
	$effect(() => {
		if (drawn) (map!.getSource('area') as GeoJSONSource).setData(outline(area));
	});
	$effect(() => {
		void theme.current;
		if (!drawn) return;
		shading.set(
			area && cells ? { box: area, ...gridSize(area), cells, colour: colour('--data-3') } : null
		);
	});
	$effect(() => {
		if (!drawn || service === 'ok' || !cells) return;
		void area;
		const m = map!;
		void roads().then((r) => {
			if (map === m && drawn)
				(m.getSource('roads') as GeoJSONSource | undefined)?.setData(lines(r));
		});
	});
	$effect(() => {
		if (!ready) return;
		marker?.remove();
		marker = undefined;
		if (!spot) return;
		marker = makeMarker!().setLngLat([spot.lon, spot.lat]).addTo(map!);
		// The spot is described in words beside the map.
		marker.getElement().setAttribute('aria-hidden', 'true');
	});
</script>

<div
	class="map"
	class:dark={theme.current === 'dark'}
	data-testid="map"
	data-service={service}
	data-drawn={drawn || undefined}
	aria-hidden={broken || undefined}
>
	<div class="host" bind:this={host}></div>
	<span class="probe" bind:this={probe} aria-hidden="true"></span>
	<!-- For keyboards: Enter picks the spot under it. -->
	<span class="cross" aria-hidden="true"></span>
</div>
{#if broken}
	<p class="broken" role="status">
		This browser can’t draw the map: it needs WebGL. The shares above still count.
	</p>
{:else if service === 'down'}
	<div class="down" role="status">
		The map service does not answer, so the page draws the main roads itself.
		<button
			type="button"
			onclick={() => {
				focus();
				void loadStyle();
			}}>Load the map again</button
		>
	</div>
{/if}

<style>
	.map,
	.host {
		position: absolute;
		inset: 0;
	}
	.map {
		overflow: hidden;
		border-radius: var(--radius);
	}
	.host {
		background: var(--surface-2);
	}
	.probe {
		display: none;
	}
	.cross {
		display: none;
		position: absolute;
		left: 50%;
		top: 50%;
		width: 24px;
		height: 24px;
		translate: -50% -50%;
		pointer-events: none;
		background:
			linear-gradient(var(--text), var(--text)) center / 2px 100% no-repeat,
			linear-gradient(var(--text), var(--text)) center / 100% 2px no-repeat;
	}
	.map:has(:global(canvas:focus-visible)) .cross {
		display: block;
	}
	.map :global(canvas:focus-visible) {
		outline-offset: -3px;
	}
	.broken,
	.down {
		position: absolute;
		z-index: 2;
		left: var(--sp-2);
		right: 56px;
		bottom: 88px;
		width: fit-content;
		margin: 0;
		padding: var(--sp-1) var(--sp-2);
		border-radius: var(--radius);
		background: var(--surface);
		box-shadow: 0 0 0 1px var(--border-strong);
		font-size: var(--text-sm);
	}
	.down button {
		min-height: 24px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		text-decoration: underline;
		cursor: pointer;
	}
	/* MapLibre's own controls, in the page's colours. */
	.map :global(.maplibregl-ctrl-group) {
		background: var(--surface);
		border: 1px solid var(--border-strong);
		box-shadow: none;
	}
	.map :global(.maplibregl-ctrl-group button) {
		width: var(--control-h);
		height: var(--control-h);
	}
	.map :global(.maplibregl-ctrl-group button + button) {
		border-top-color: var(--border-strong);
	}
	.map.dark :global(.maplibregl-ctrl-icon) {
		filter: invert(1);
	}
	.map :global(.maplibregl-ctrl-scale) {
		border-color: var(--text);
		background: var(--surface);
		color: var(--text);
	}
</style>
