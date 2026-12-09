import { describe, expect, it } from 'vitest';
import { applyPreset, matchPreset, PRESETS } from './presets';

describe('presets', () => {
	it('keep the numbers of their sources', () => {
		const by = Object.fromEntries(PRESETS.map((p) => [p.id, p]));
		expect([by.mammo.sensitivity, by.mammo.specificity, by.mammo.prevalence]).toEqual([
			0.869, 0.889, 0.0059
		]);
		expect([by['covid-sym'].sensitivity, by['covid-sym'].specificity]).toEqual([0.73, 0.991]);
		expect([by['covid-asym'].sensitivity, by['covid-asym'].specificity]).toEqual([0.547, 0.997]);
		expect([by.psa.sensitivity, by.psa.specificity, by.psa.prevalence]).toEqual([
			0.205,
			0.938,
			null
		]);
		expect([by.hiv.sensitivity, by.hiv.specificity, by.hiv.prevalence]).toEqual([
			0.885,
			0.991,
			null
		]);
	});

	it('keep the current prevalence when the source sets none', () => {
		const psa = PRESETS.find((p) => p.id === 'psa')!;
		expect(applyPreset(psa, { prevalence: 0.07, sensitivity: 0.5, specificity: 0.5 })).toEqual({
			prevalence: 0.07,
			sensitivity: 0.205,
			specificity: 0.938
		});
	});

	it('are recognised from their numbers', () => {
		expect(matchPreset({ prevalence: 0.0059, sensitivity: 0.869, specificity: 0.889 })?.id).toBe(
			'mammo'
		);
		expect(matchPreset({ prevalence: 0.2, sensitivity: 0.885, specificity: 0.991 })?.id).toBe(
			'hiv'
		);
		expect(matchPreset({ prevalence: 0.2, sensitivity: 0.869, specificity: 0.889 })).toBeNull();
	});

	it('have unique ids', () => {
		expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
	});
});
