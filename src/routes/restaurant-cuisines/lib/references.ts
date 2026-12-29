import type { Reference } from '#lib/ui/index.js';

/** What the page is built on; each licence checked at its source on 2026-12-29. */
export const REFERENCES: readonly Reference[] = [
	{
		cite: 'OpenStreetMap contributors.',
		title: 'OpenStreetMap.',
		venue: 'Open Database License (ODbL).',
		href: 'https://www.openstreetmap.org/copyright',
		impact: 'The places, what they serve, their brands and the borders for counting.'
	},
	{
		cite: 'University of Freiburg.',
		title: 'QLever.',
		venue: 'Apache License 2.0.',
		href: 'https://github.com/ad-freiburg/qlever',
		impact: 'Counts the places per country, live, on its public server.'
	},
	{
		cite: 'University of Freiburg.',
		title: 'osm2rdf.',
		venue: 'GNU GPL 3.0.',
		href: 'https://github.com/ad-freiburg/osm2rdf',
		impact: 'Turns OpenStreetMap into the data that QLever searches.'
	},
	{
		cite: 'Natural Earth.',
		title: 'Admin 0 – Countries, 1:10m.',
		venue: 'Public domain.',
		href: 'https://www.naturalearthdata.com/about/terms-of-use/',
		impact: 'The country shapes drawn on the map.'
	}
];
