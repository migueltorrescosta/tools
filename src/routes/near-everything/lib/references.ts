import type { Reference } from '#lib/ui/index.js';

/** Everything the page is made with, and what each part does. Licences read at their source. */
export const REFERENCES: readonly Reference[] = [
	{
		cite: 'OpenStreetMap contributors.',
		title: 'OpenStreetMap.',
		venue: 'Open Database License (ODbL).',
		href: 'https://www.openstreetmap.org/copyright',
		impact: 'Every place, street and city name here, mapped by volunteers.'
	},
	{
		cite: 'University of Freiburg.',
		title: 'QLever.',
		venue: 'Apache License 2.0.',
		href: 'https://github.com/ad-freiburg/qlever',
		impact: 'The public server that finds the cities, places and streets.'
	},
	{
		cite: 'University of Freiburg.',
		title: 'osm2rdf.',
		venue: 'GPL 3.0.',
		href: 'https://github.com/ad-freiburg/osm2rdf',
		impact: 'Turns OpenStreetMap into the form QLever searches.'
	},
	{
		cite: 'OpenFreeMap.',
		title: 'OpenFreeMap.',
		venue: 'MIT License.',
		href: 'https://openfreemap.org',
		impact: 'Serves the background map, free of charge.'
	},
	{
		cite: 'OpenMapTiles contributors.',
		title: 'OpenMapTiles.',
		venue: 'Code BSD 3-Clause, design CC BY 4.0.',
		href: 'https://openmaptiles.org/',
		impact: 'How the background map’s data is laid out.'
	},
	{
		cite: 'OpenMapTiles, after CARTO and Stamen Design.',
		title: 'Positron.',
		venue: 'Code BSD 3-Clause, design CC BY 4.0.',
		href: 'https://github.com/openmaptiles/positron-gl-style',
		impact: 'The look of the light map, in OpenFreeMap’s version.'
	},
	{
		cite: 'OpenMapTiles, after CARTO and Stamen Design.',
		title: 'Dark Matter.',
		venue: 'Code BSD 3-Clause, design CC BY 4.0.',
		href: 'https://github.com/openmaptiles/dark-matter-gl-style',
		impact: 'The look of the dark map, in OpenFreeMap’s version.'
	},
	{
		cite: 'The Noto Project Authors.',
		title: 'Noto Sans.',
		venue: 'SIL Open Font License 1.1.',
		href: 'https://fonts.google.com/noto',
		impact: 'The lettering on the map.'
	},
	{
		cite: 'MapLibre contributors.',
		title: 'MapLibre GL JS.',
		venue: 'BSD 3-Clause.',
		href: 'https://maplibre.org/',
		impact: 'Draws the map in your browser.'
	},
	{
		cite: 'Dijkstra, E. W. (1959).',
		title: 'A note on two problems in connexion with graphs.',
		venue: 'Numerische Mathematik 1, 269–271.',
		href: 'https://doi.org/10.1007/BF01386390',
		impact: 'The method that finds the shortest walk along the streets.'
	}
];
