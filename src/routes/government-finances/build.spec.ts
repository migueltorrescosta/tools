import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
	buildAll,
	buildCountry,
	formatDetail,
	formatSummary,
	imfCofog,
	sumIssues,
	unexplained
} from '#lib/government-finances/build.js';
import {
	COUNTRIES,
	type Detail,
	type SourceFile,
	type SourceInfo,
	type Summary
} from '#lib/government-finances/schema.js';

const DATA = 'src/routes/government-finances/data';
const SOURCES = join(DATA, 'sources');

const read = <T>(path: string) => JSON.parse(readFileSync(path, 'utf8')) as T;
const files = readdirSync(join(SOURCES, 'countries'))
	.sort()
	.map((f) => read<SourceFile>(join(SOURCES, 'countries', f)));
const sources = read<Record<string, SourceInfo>>(join(SOURCES, 'sources.json'));
const summaryText = readFileSync(join(DATA, 'summary.json'), 'utf8');
const summary = JSON.parse(summaryText) as Summary;
const detailTexts = summary.countries.map((c) =>
	readFileSync(join(DATA, 'detail', `${c.id}.json`), 'utf8')
);
const details = detailTexts.map((t) => JSON.parse(t) as Detail);

describe('imfCofog', () => {
	it.each([
		['GF07', 'GF07'],
		['GF071', 'GF0701'],
		['GF0140', 'GF0104'],
		['GF066', 'GF0606'],
		['GF0660', 'GF0606'],
		['GF0712', 'GF0701'],
		['GF0713', null],
		['TOTOUT', null]
	])('maps %s to %s', (code, out) => {
		expect(imfCofog(code)).toBe(out);
	});
});

const file = (country: string, currency: string, series: SourceFile['series']): SourceFile => ({
	country,
	name: country,
	method: 'GFSM2014',
	retrieved: '2026-12-17',
	currency,
	series,
	notes: []
});
const imf = (code: string, values: Record<string, number>) => ({
	source: 'imf:gfs_soo',
	code,
	unit: 'MIO_NAC',
	values
});

describe('build rules', () => {
	it('derives IMF transfers n.e.c. from the parts of other revenue (G144 is never published)', () => {
		const { country } = buildCountry(
			file('AD', 'EUR', [
				imf('G1', { 2020: 100 }),
				imf('G11', { 2020: 60 }),
				imf('G12', { 2020: 20 }),
				imf('G13', { 2020: 2 }),
				imf('G14', { 2020: 18 }),
				imf('G141', { 2020: 3 }),
				imf('G142', { 2020: 5 }),
				imf('G143', { 2020: 1 })
			]),
			2020,
			2020
		);
		expect(country.money.revenueGroups.transfers).toEqual([2 + 9]);
		expect(country.money.revenueGroups.sales).toEqual([9]);
	});

	it('treats a 0 corporate tax as unpublished when income tax on people is all income tax', () => {
		const { country } = buildCountry(
			file('AD', 'EUR', [
				imf('G1', { 2020: 100, 2021: 100 }),
				imf('G11', { 2020: 60, 2021: 60 }),
				imf('G111', { 2020: 30, 2021: 30 }),
				imf('G1111', { 2020: 30, 2021: 20 }),
				imf('G1112', { 2020: 0, 2021: 10 })
			]),
			2020,
			2021
		);
		expect(country.money.revenueGroups.incomeTax).toEqual([null, 20]);
		expect(country.money.revenueGroups.corporateTax).toEqual([null, 10]);
		expect(country.money.revenueGroups.otherTaxes).toEqual([60, 30]);
	});

	it('expresses real terms in national currency: prices = CPI / national currency per EUR', () => {
		const { country } = buildCountry(
			file('TR', 'TRY', [
				imf('G1', { 2020: 100, 2021: 300 }),
				{
					source: 'eurostat:ert_bil_eur_a',
					code: 'EUR_TRY',
					unit: 'NAC_PER_EUR',
					values: { 2020: 10, 2021: 20 }
				},
				{
					source: 'eurostat:prc_hicp_aind',
					code: 'CP00',
					unit: 'INDEX',
					values: { 2020: 100, 2021: 150 }
				}
			]),
			2020,
			2021
		);
		const [p0, p1] = country.denominators.prices as number[];
		const [r0, r1] = country.money.revenue as number[];
		// 100 TRY in 2020 is 150 TRY of 2021, which is 7.5 EUR at the 2021 rate.
		expect(p1).toBe(100);
		expect(r0 * (p1 / p0)).toBeCloseTo(7.5);
		expect(r1).toBe(15);
	});

	it('scales estimated households to the nearest survey count and marks them', () => {
		const { country } = buildCountry(
			{
				...file('AT', 'EUR', [
					{
						source: 'eurostat:gov_10a_main',
						code: 'TE',
						unit: 'MIO_EUR',
						values: { 2004: 1, 2005: 1, 2006: 1 }
					},
					{
						source: 'eurostat:demo_pjan',
						code: 'POP',
						unit: 'PERSON',
						values: { 2004: 1000, 2005: 1000, 2006: 1000 }
					},
					{
						source: 'eurostat:ilc_lvph01',
						code: 'HH_SIZE',
						unit: 'PERSON',
						values: { 2004: 2, 2005: 2, 2006: 2 }
					},
					{ source: 'eurostat:lfst_hhnhtych', code: 'HH', unit: 'THS_HH', values: { 2006: 0.4 } }
				]),
				method: 'ESA2010'
			},
			2004,
			2006
		);
		expect(country.denominators.households).toEqual([400, 400, 400]);
		expect(country.denominators.householdsEstimated).toEqual([2004, 2005]);
	});
});

describe('government finances data', () => {
	it('has one source file per country', () => {
		expect(files.map((f) => f.country).sort()).toEqual(COUNTRIES.map((c) => c.id).sort());
	});

	it('matches a rebuild from the sources', () => {
		const rebuilt = buildAll(files, summary.generated);
		expect(formatSummary(rebuilt.summary)).toBe(summaryText);
		expect(rebuilt.details.map(formatDetail)).toEqual(detailTexts);
	});

	it('names a known source for every series and every block', () => {
		for (const f of files)
			for (const s of f.series)
				expect(sources, `${f.country} ${s.code}`).toHaveProperty([s.source]);
		for (const c of summary.countries)
			for (const keys of Object.values(c.sources))
				for (const k of keys) expect(sources, c.id).toHaveProperty([k]);
		for (const d of details) for (const k of d.sources) expect(sources, d.id).toHaveProperty([k]);
	});

	it('gives every source a page, an API template and a credit', () => {
		for (const [key, s] of Object.entries(sources)) {
			expect(s.page, key).toMatch(/^https:\/\//);
			expect(s.api, key).toContain('{geo}');
			expect(s.credit, key).not.toBe('');
			expect(s.licence, key).not.toBe('');
		}
	});

	it('has every series as long as the year range, and leaves out series with no data', () => {
		const len = summary.lastYear - summary.firstYear + 1;
		for (const c of summary.countries) {
			const { revenueGroups, functions, ...totals } = c.money;
			const { householdsEstimated, ...denominators } = c.denominators;
			const all = [
				...Object.values(totals),
				...Object.values(revenueGroups),
				...Object.values(functions),
				...Object.values(denominators)
			];
			for (const s of all) {
				expect(s, c.id).toHaveLength(len);
				expect(
					s.some((x) => x !== null),
					c.id
				).toBe(true);
			}
			for (const y of householdsEstimated)
				expect(c.denominators.households?.[y - summary.firstYear], c.id).not.toBeNull();
		}
	});

	it('keeps revenue groups non-negative except where a note explains it', () => {
		const negative: string[] = [];
		for (const c of summary.countries)
			for (const [g, v] of Object.entries(c.money.revenueGroups))
				v.forEach((x, i) => {
					if (x !== null && x < -0.5 && !(c.id === 'RS' && g === 'transfers'))
						negative.push(`${c.id} ${g} ${summary.firstYear + i}: ${x}`);
				});
		expect(negative).toEqual([]);
	});

	it('adds up: revenue groups, functions, sub-functions and the balance (0.5 % or a recorded exception)', () => {
		const issues = summary.countries.flatMap((c, i) => sumIssues(c, details[i], summary.firstYear));
		const { issues: open, stale } = unexplained(issues);
		expect(open).toEqual([]);
		expect(stale).toEqual([]);
	});
});
