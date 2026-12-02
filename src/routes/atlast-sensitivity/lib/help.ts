import type { InfoTopic } from '#lib/ui/index.js';

/** AtLAST Sensitivity's ⓘ texts, one per field, panel or chart that needs one. */
export const HELP = {
	windows: {
		title: 'Atmospheric windows',
		text: [
			'Frequency ranges where the sky lets most of the signal through.',
			"Each button sets a window's centre and the bandwidth with the best continuum sensitivity there."
		]
	},
	polarisations: {
		title: 'Polarisations',
		text: [
			'Most receivers record both polarisations at once.',
			'Using both cuts the time to reach the same noise.'
		]
	},
	weather: {
		title: 'Weather',
		text: [
			'The share of the year at least this dry: 5% is the driest weather, 95% very wet.',
			'Water vapour absorbs the signal and adds noise, most at high frequencies.'
		],
		more: true
	},
	elevation: {
		title: 'Elevation',
		text: [
			'How high the source sits above the horizon.',
			'A low source shines through more air, so it needs more time.'
		]
	},
	instrument: {
		title: 'Instrument',
		text: [
			'The receivers and cameras the original calculator models.',
			'The list offers only those that take the whole band.'
		]
	},
	result: {
		title: 'Result',
		text: [
			"The noise is the 1σ uncertainty on a source's brightness.",
			'System temperature adds up every source of noise.',
			'SEFD is that noise as a flux density, for one second and one hertz.'
		],
		more: true
	},
	budget: {
		title: 'Noise sources',
		text: [
			'How much each part adds to the system temperature, counted above the atmosphere.',
			"Cameras show shares of the detector's noise power instead."
		]
	},
	sweep: {
		title: 'Across frequencies',
		text: [
			'The result with the band centred on each frequency.',
			'Dips in what the sky lets through are water and oxygen lines.',
			"The strips below show each instrument's coverage."
		]
	},
	contours: {
		title: 'Weather and elevation',
		text: [
			'Lines join setups with the same result.',
			'The dot is your setup.',
			'Drier weather and higher sources do better.'
		]
	},
	time: {
		title: 'Time and noise',
		text: [
			'How the noise falls as you look longer.',
			'Four times as long halves the noise.',
			'The dot is your setup.'
		]
	}
} satisfies Record<string, InfoTopic>;
