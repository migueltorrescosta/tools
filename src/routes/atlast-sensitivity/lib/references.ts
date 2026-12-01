import type { Reference } from '#lib/ui/index.js';

/** The work behind AtLAST Sensitivity: a short reference, its link, and what it changed here. */
export const REFERENCES: readonly Reference[] = [
	{
		cite: 'UK Astronomy Technology Centre (2024–2026).',
		title: 'AtLAST Sensitivity Calculator, version 2.0.0.',
		venue: 'GitHub, MIT licence.',
		href: 'https://github.com/ukatc/AtLAST_sensitivity_calculator',
		impact: 'The model ported here: the formulas, the instruments and the atmosphere tables.'
	},
	{
		cite: 'Paine, S. (2024).',
		title: 'The am atmospheric model.',
		venue: 'Zenodo, version 14.0.',
		href: 'https://zenodo.org/records/13748403',
		impact: 'Computed the opacity and sky temperature for the site at five water-vapour levels.'
	},
	{
		cite: 'Di Mascolo, L. et al. (2025).',
		title:
			'Atacama Large Aperture Submillimeter Telescope (AtLAST) science: Resolving the hot and ionized Universe through the Sunyaev-Zeldovich effect.',
		venue: 'Open Research Europe 4, 113.',
		href: 'https://doi.org/10.12688/openreseurope.17449.2',
		impact: 'The widest useful continuum band in each atmospheric window, offered as presets.'
	},
	{
		cite: 'Ruze, J. (1966).',
		title: 'Antenna tolerance theory—A review.',
		venue: 'Proceedings of the IEEE 54 (4), 633–640.',
		href: 'https://doi.org/10.1109/PROC.1966.4784',
		impact: 'How surface errors on the dish cut its efficiency at high frequencies.'
	}
];
