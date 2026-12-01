import type { InfoTopic } from '#lib/ui/index.js';
import type { MethodId } from '#lib/deconvolution/types.js';

const HOW = { href: '#how', label: 'More in How it works' };

/** The deconvolution tool's ⓘ texts, 1D and 2D. */
export const HELP = {
	model: {
		title: 'Model',
		text: [
			'Pick a signal X and a noise Y: you observe their sum Z.',
			'The charts show all three and a sample drawn from Z.'
		]
	},
	noiseY: {
		title: 'Noise Y',
		text: [
			'Continuous noise is centred on 0, so X carries the data’s location.',
			'Discrete noise counts from 0.'
		]
	},
	noiseY2: {
		title: 'Noise Y',
		text: ['The noise is centred on 0, so X carries the data’s location.']
	},
	noise: {
		title: 'Noise assumption',
		text: [
			'Say how much you know about the noise.',
			'The less you know, the fewer methods work, and Methods offers only those.'
		]
	},
	fitNoise: {
		title: 'Fitting the noise',
		text: [
			'Only the parametric fit can estimate the noise, since it knows the signal’s family.',
			'Some pairs, like two normals, still can’t be told apart: the results say so.'
		],
		more: HOW
	},
	compare: {
		title: 'Compare signal families',
		text: ['Refits every family for X with this noise.', 'They’re ranked by BIC: lower is better.']
	},
	bootstrap: {
		title: 'Bootstrap bands',
		text: ['Refits the method on resampled data.', 'The band shades where 90% of the refits fall.']
	},
	bootstrap2: {
		title: 'Bootstrap bands',
		text: [
			'Refits the Gaussian mixture on resampled data.',
			'The bands shade where 90% of its marginals fall.'
		]
	},
	bayes: {
		title: 'Bayesian fit',
		text: [
			'Samples the parametric model’s posterior under an objective (Jeffreys) prior.',
			'Its credible intervals hold up better than the 95% intervals near a range’s edge and in small samples.'
		]
	},
	npmlePosterior: {
		title: 'NPMLE posterior',
		text: [
			'Samples the NPMLE’s grid masses under an objective Dirichlet prior.',
			'It shades where 90% of the draws fall, with the noise the other methods used.'
		]
	}
} satisfies Record<string, InfoTopic>;

/** What each method does, beside its box in Methods (1D). */
export const METHOD_HELP = {
	mle: {
		title: 'Parametric MLE',
		text: ['Fits the chosen families by maximum likelihood, with 95% intervals.']
	},
	npmle: {
		title: 'NPMLE',
		text: [
			'The most likely signal of any shape on a grid, with no tuning.',
			'It comes out as a few point masses.'
		]
	},
	gmodel: {
		title: 'g-modeling',
		text: ['A smooth signal from a penalised spline family.']
	},
	kernel: {
		title: 'Kernel deconvolution',
		text: [
			'The classic Fourier estimator: it divides the noise out.',
			'It converges slowly under normal noise.'
		]
	},
	gmm: {
		title: 'Gaussian mixture',
		text: ['The signal as a mix of 1 to 6 normals, picked by BIC.', 'It needs normal noise.']
	},
	phase: {
		title: 'Phase',
		text: ['Reads the signal from the data’s phase, so the noise only needs to be symmetric.']
	},
	kotlarski: {
		title: 'Kotlarski',
		text: ['Uses two or more readings of each X to recover both the signal and the noise.']
	}
} satisfies Record<MethodId, InfoTopic>;

/** What each 2D method does. */
export const METHOD2_HELP = {
	mle: {
		title: 'Parametric MLE',
		text: ['Fits the chosen 2D families by maximum likelihood, with 95% intervals.']
	},
	npmle: {
		title: 'NPMLE',
		text: ['The most likely signal of any shape on a 64 × 64 grid, with no tuning.']
	},
	gmm: {
		title: 'Gaussian mixture',
		text: [
			'The signal as a mix of 1 to 6 correlated Gaussians, picked by BIC.',
			'It needs Gaussian noise.'
		]
	}
} satisfies Record<'mle' | 'npmle' | 'gmm', InfoTopic>;
