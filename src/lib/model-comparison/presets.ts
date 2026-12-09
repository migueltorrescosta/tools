/**
 * The example datasets. Two are real and public domain: US census counts
 * (works of the US government, 17 U.S.C. §105) and Carlson's 1913 yeast
 * counts (published before 1929; measurements are facts). The third is
 * generated: a logistic curve seen from long before its turning point to
 * after it. No DOM or Svelte imports.
 */
import type { Dataset, GenerateSpec } from './data';
import type { ModelId, Noise } from './models';

export type PresetId = 'census' | 'yeast';

export interface Preset {
	id: PresetId;
	name: string;
	data: Dataset;
	xLabel: string;
	yLabel: string;
	noise: Noise;
	models: ModelId[];
	/** Where the numbers come from, and their licence. */
	source: { text: string; href: string };
}

const years = Array.from({ length: 17 }, (_, i) => 1790 + 10 * i);

export const PRESETS: Record<PresetId, Preset> = {
	census: {
		id: 'census',
		name: 'US population, 1790 to 1950',
		data: {
			x: years,
			// Resident population in millions, as each year's census.gov "Historical Facts" page states it.
			y: [
				3.929214, 5.308483, 7.239881, 9.638453, 12.860702, 17.063353, 23.191876, 31.443321,
				38.558371, 50.189209, 62.979766, 76.212168, 92.228496, 106.021537, 123.202624, 132.164569,
				151.325798
			]
		},
		xLabel: 'Year',
		yLabel: 'Population (millions)',
		noise: 'multiplicative',
		models: ['exponential', 'logistic', 'gompertz', 'quadratic'],
		source: {
			text: 'U.S. Census Bureau, Decennial Census Historical Facts (public domain). Pearl and Reed fitted a logistic curve to these counts in 1920.',
			href: 'https://www.census.gov/programs-surveys/decennial-census/decade/decennial-facts.html'
		}
	},
	yeast: {
		id: 'yeast',
		name: 'Yeast growth (Carlson, 1913)',
		data: {
			x: Array.from({ length: 19 }, (_, i) => i),
			y: [
				9.6, 18.3, 29.0, 47.2, 71.1, 119.1, 174.6, 257.3, 350.7, 441.0, 513.3, 559.7, 594.8, 629.4,
				640.8, 651.1, 655.9, 659.6, 661.8
			]
		},
		xLabel: 'Hours',
		yLabel: 'Amount of yeast',
		noise: 'gaussian',
		models: ['exponential', 'logistic', 'gompertz', 'quadratic'],
		source: {
			text: 'Carlson, Biochemische Zeitschrift 57:313 (1913), as reproduced by Pearl (1927); public domain. Table from Lomen and Lovelock’s data page.',
			href: 'https://math.arizona.edu/~dsl/byeast.htm'
		}
	}
};

/** The generated example: logistic K = 1, r = 1, turning at x = 6, seen from x = 0 to 10. */
export const DEFAULT_SPEC: GenerateSpec = {
	model: 'logistic',
	params: [1, 1, 6],
	n: 41,
	xMin: 0,
	xMax: 10,
	noise: 'gaussian',
	sigma: 0.02,
	seed: 1
};

/** Default parameters of each true model for the generator, on x from 0 to 10. */
export const DEFAULT_PARAMS: Record<ModelId, number[]> = {
	linear: [0.2, 0.1],
	quadratic: [0.2, 0.05, 0.01],
	exponential: [0.01, 0.5],
	logistic: [1, 1, 6],
	gompertz: [1, 0.8, 5],
	power: [0.05, 1.5]
};

export const DEFAULT_MODELS: ModelId[] = ['linear', 'exponential', 'logistic', 'gompertz'];
