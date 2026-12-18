import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
	buildAll,
	buildCountry,
	formatDetail,
	formatSummary,
	householdSources,
	imfCofog,
	sumIssues,
	unexplained
} from './build.ts';
import {
	COUNTRIES,
	ECON_TYPES,
	REVENUE_BASES,
	REVENUE_GROUPS,
	REVENUE_ITEMS,
	type Detail,
	type RevenueBase,
	type RevenueGroup,
	type SourceFile,
	type SourceInfo,
	type Summary
} from './schema.ts';
import { NATIONAL_QUERIES, SOURCES, countryQueries, fillTemplate } from './queries.ts';
import type { ManualSeries } from './national.ts';

const DATA = 'src/routes/government-finances/data';
const SOURCE_DIR = join(DATA, 'sources');

const read = <T>(path: string) => JSON.parse(readFileSync(path, 'utf8')) as T;
const files = readdirSync(join(SOURCE_DIR, 'countries'))
	.sort()
	.map((f) => read<SourceFile>(join(SOURCE_DIR, 'countries', f)));
const sourcesText = readFileSync(join(SOURCE_DIR, 'sources.json'), 'utf8');
const sources = JSON.parse(sourcesText) as Record<string, SourceInfo>;
const summaryText = readFileSync(join(DATA, 'summary.json'), 'utf8');
const summary = JSON.parse(summaryText) as Summary;
const detailTexts = summary.countries.map((c) =>
	readFileSync(join(DATA, 'detail', `${c.id}.json`), 'utf8')
);
const details = detailTexts.map((t) => JSON.parse(t) as Detail);
const manual = read<{ series: ManualSeries[] }>(join(SOURCE_DIR, 'manual.json')).series;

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
const imf = (
	code: string,
	values: Record<string, number>,
	flags?: Record<string, string>,
	source = 'imf:gfs_soo'
) => ({
	source,
	code,
	unit: 'MIO_NAC',
	values,
	...(flags ? { flags } : {})
});
const estat = (code: string, values: Record<string, number>) => ({
	source: 'eurostat:gov_10a_main',
	code,
	unit: 'MIO_EUR',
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

	it('treats a 0 income tax on people as unpublished when corporate tax is all income tax', () => {
		const { country } = buildCountry(
			file('AD', 'EUR', [
				imf('G1', { 2020: 100 }),
				imf('G11', { 2020: 60 }),
				imf('G111', { 2020: 30 }),
				imf('G1111', { 2020: 0 }),
				imf('G1112', { 2020: 30 })
			]),
			2020,
			2020
		);
		expect(country.money.revenueGroups.incomeTax).toBeUndefined();
		expect(country.money.revenueGroups.corporateTax).toBeUndefined();
		expect(country.money.revenueGroups.otherTaxes).toEqual([60]);
	});

	it('keeps income tax on people where corporate tax is missing, not published as 0', () => {
		const { country } = buildCountry(
			file('AD', 'EUR', [
				imf('G1', { 2020: 100 }),
				imf('G11', { 2020: 60 }),
				imf('G111', { 2020: 30 }),
				imf('G1111', { 2020: 30 })
			]),
			2020,
			2020
		);
		expect(country.money.revenueGroups.incomeTax).toEqual([30]);
		expect(country.money.revenueGroups.corporateTax).toBeUndefined();
		expect(country.money.revenueGroups.otherTaxes).toEqual([30]);
	});

	it('moves a split an override leaves out into Other taxes even where Other taxes is null', () => {
		// SM's VAT is left out by OVERRIDES; G11 (total taxes) is not published here.
		const { country } = buildCountry(
			file('SM', 'EUR', [
				imf('G1', { 2020: 100 }),
				imf('G11411', { 2020: 40 }),
				imf('G12', { 2020: 50 }),
				imf('G13', { 2020: 10 }),
				imf('G14', { 2020: 0 })
			]),
			2020,
			2020
		);
		const g = country.money.revenueGroups;
		expect(g.vat).toBeUndefined();
		expect(g.otherTaxes).toEqual([40]);
		const sum = Object.values(g).reduce((a, v) => a + (v[0] ?? 0), 0);
		expect(sum).toBe(100);
	});

	it('maps the Liechtenstein Finanzstatistik, unconsolidated, with OECD tax splits', () => {
		const li = (code: string, values: Record<string, number>, source = 'etab:501.021') =>
			imf(code, values, undefined, source);
		const { country, detail } = buildCountry(
			{
				...file('LI', 'EUR', [
					li('Einnahmen', { 2011: 100 }),
					li('Steuern', { 2010: 70, 2011: 60 }),
					li('Direkte Steuern', { 2011: 40 }),
					li('Indirekte Steuern', { 2011: 19 }),
					li('Kapitalsteuern', { 2011: 1 }),
					li('Sozialbeiträge', { 2011: 20 }),
					li('Verkäufe', { 2011: 5 }),
					li('Sonstige laufende Einnahmen', { 2011: 14 }),
					li('Vermögenstransfereinnahmen', { 2011: 1 }),
					li('Ausgaben', { 2011: 90 }),
					li('Finanzierungssaldo (+)/(-)', { 2011: 10 }),
					li('Transfereinnahmen innerstaatlich', { 2011: 12 }),
					li('TOTAL', { 2011: 90 }, 'etab:501.031'),
					li('GF01', { 2011: 30 }, 'etab:501.031'),
					li('GF10', { 2011: 60 }, 'etab:501.031'),
					li('GF10.Sozialleistungen', { 2011: 50 }, 'etab:501.032'),
					li('GF10.Sonstige laufende Ausgaben', { 2011: 6 }, 'etab:501.032'),
					li('GF10.Vermögenstransferausgaben', { 2011: 4 }, 'etab:501.032'),
					// OECD taxes in a year without the national revenue are not shown.
					li('1100', { 2010: 20, 2011: 15 }, 'oecd:rs_global'),
					li('1200', { 2011: 10 }, 'oecd:rs_global'),
					li('5111', { 2011: 12 }, 'oecd:rs_global')
				]),
				method: 'ESA2010'
			},
			2010,
			2011
		);
		const g = country.money.revenueGroups;
		expect(country.money.revenue).toEqual([null, 100]);
		expect(g.incomeTax).toEqual([null, 15]);
		expect(g.otherTaxes).toEqual([null, 60 - 15 - 10 - 12]);
		expect(g.sales).toEqual([null, 19]);
		expect(g.transfers).toEqual([null, 1]);
		expect(country.money.functions.GF10).toEqual([null, 60]);
		expect(country.money.functions.GF02).toBeUndefined();
		expect(detail.types?.GF10?.transfers).toEqual([null, 10]);
		expect(detail.revenue?.taxIncome).toEqual([null, 40]);
		expect(detail.revenue?.incomeOther).toEqual([null, 15]);
		expect(detail.revenue?.goodsOther).toEqual([null, 7]);
		expect(detail.revenue?.taxProperty).toEqual([null, 1]);
		expect(country.notes.join(' ')).toContain('(million CHF): 2011 12.');
	});

	it('keeps LI sales when one of its parts is missing, so the groups still add up', () => {
		const li = (code: string, values: Record<string, number>) =>
			imf(code, values, undefined, 'etab:501.021');
		const { country } = buildCountry(
			{
				...file('LI', 'EUR', [
					li('Einnahmen', { 2011: 100, 2012: 100, 2013: 100 }),
					li('Steuern', { 2011: 60, 2012: 60, 2013: 60 }),
					li('Sozialbeiträge', { 2011: 20, 2012: 20, 2013: 20 }),
					li('Verkäufe', { 2011: 5 }),
					li('Sonstige laufende Einnahmen', { 2011: 14, 2012: 13, 2013: 13 }),
					li('Vermögenstransfereinnahmen', { 2011: 1, 2012: 1 }),
					li('Ausgaben', { 2011: 90, 2012: 90, 2013: 90 })
				]),
				method: 'ESA2010'
			},
			2011,
			2013
		);
		const g = country.money.revenueGroups;
		// 2012: what revenue leaves, 100 - 60 - 20 - 1, so the groups add up; 2013 (no transfers
		// either): the published part alone.
		expect(g.sales).toEqual([19, 19, 13]);
		const sum = (i: number) =>
			(['otherTaxes', 'socialContributions', 'sales', 'transfers'] as const).reduce(
				(a, k) => a + (g[k]?.[i] ?? 0),
				0
			);
		expect(sum(1)).toBe(100);
		const notes = country.notes.join(' ');
		expect(notes).toContain(
			'In 2012, Verkäufe or Sonstige laufende Einnahmen is not published: Sales, fees and property income is revenue less the other groups there.'
		);
		expect(notes).toContain(
			'In 2013, Verkäufe or Sonstige laufende Einnahmen is not published: Sales, fees and property income is the published part alone there.'
		);
	});

	it('takes national household counts and estimates from count-based sizes (LI)', () => {
		const { country } = buildCountry(
			{
				...file('LI', 'EUR', [
					imf('Ausgaben', { 2010: 1, 2011: 1, 2012: 1, 2013: 1 }, undefined, 'etab:501.021'),
					{
						source: 'eurostat:demo_pjan',
						code: 'POP',
						unit: 'PERSON',
						values: { 2010: 2000, 2011: 2050, 2012: 2100, 2013: 2150 }
					},
					{ source: 'etab:251.001d', code: 'HH', unit: 'THS_HH', values: { 2010: 1 } },
					{
						source: 'etab:411.222',
						code: 'HH',
						unit: 'THS_HH',
						values: { 2010: 0.9, 2012: 1 },
						// 2010 comes from the census, so the register's 2010 flag is not passed through.
						flags: { 2010: 'p', 2012: 'e' }
					}
				]),
				method: 'ESA2010'
			},
			2010,
			2013
		);
		// 2010 census (size 2), 2012 register (size 2.1): 2011 at size 2.05, 2013 held at 2.1.
		expect(country.denominators.households).toEqual([1000, 1000, 1000, 1024]);
		expect(country.denominators.householdsEstimated).toEqual([2011, 2013]);
		expect(country.flags.households).toEqual({ 2012: 'de' });
		expect(country.sources.households).toEqual([
			'etab:251.001d',
			'etab:411.222',
			'eurostat:demo_pjan'
		]);
	});

	it('scales GE survey sizes by the census household size, not the population', () => {
		const { country } = buildCountry(
			file('GE', 'EUR', [
				imf('G2M', { 2014: 1, 2015: 1 }),
				{
					source: 'eurostat:demo_pjan',
					code: 'POP',
					unit: 'PERSON',
					values: { 2014: 4000, 2015: 3000 }
				},
				{
					...imf('INC_PER_HH', { 2014: 400, 2015: 300 }, undefined, 'geostat:income'),
					unit: 'NAC'
				},
				{
					...imf('INC_PER_PERSON', { 2014: 100, 2015: 100 }, undefined, 'geostat:income'),
					unit: 'NAC'
				},
				{
					source: 'geostat:census2014_households',
					code: 'HH',
					unit: 'THS_HH',
					values: { 2014: 0.9 }
				},
				{
					source: 'geostat:census2014_households',
					code: 'PERSONS',
					unit: 'PERSON',
					values: { 2014: 2700 }
				}
			]),
			2014,
			2015
		);
		// Survey size 4 in 2014 against the census's 3, so 2015 is 3000 ÷ 3 (its survey size) × 4 ÷ 3.
		expect(country.denominators.households).toEqual([900, 1333]);
		expect(country.denominators.householdsEstimated).toEqual([2015]); // The break note gives the pre-census population's gap from the data: 4000 ÷ 3000.
		expect(country.notes.join(' ')).toContain('which is about 33 % above the population');
	});

	it('refuses to leave GE estimates unscaled when the census household size is missing', () => {
		const ge = file('GE', 'EUR', [
			imf('G2M', { 2014: 1, 2015: 1 }),
			{
				source: 'eurostat:demo_pjan',
				code: 'POP',
				unit: 'PERSON',
				values: { 2014: 4000, 2015: 3000 }
			},
			{ ...imf('INC_PER_HH', { 2014: 400, 2015: 300 }, undefined, 'geostat:income'), unit: 'NAC' },
			{
				...imf('INC_PER_PERSON', { 2014: 100, 2015: 100 }, undefined, 'geostat:income'),
				unit: 'NAC'
			},
			{ source: 'geostat:census2014_households', code: 'HH', unit: 'THS_HH', values: { 2014: 0.9 } }
		]);
		expect(() => buildCountry(ge, 2014, 2015)).toThrow(/countSize/);
	});

	it('takes the MD 2006-2018 size series, and its flags, only before 2014', () => {
		const size = (
			source: string,
			values: Record<string, number>,
			flags?: Record<string, string>
		) => ({
			source,
			code: 'HH_SIZE',
			unit: 'PERSON',
			values,
			...(flags ? { flags } : {})
		});
		const { country } = buildCountry(
			file('MD', 'EUR', [
				imf('G2M', { 2012: 1, 2013: 1, 2014: 1, 2015: 1 }),
				{
					source: 'eurostat:demo_pjan',
					code: 'POP',
					unit: 'PERSON',
					values: { 2012: 3000, 2013: 3000, 2014: 3000, 2015: 3000 }
				},
				size(
					'statbank:NIV030100_2006-2018',
					{ 2012: 3, 2013: 3, 2014: 2, 2015: 2 },
					{ 2013: 'e', 2014: 'p' }
				),
				size('statbank:NIV030100', { 2014: 3, 2015: 3 })
			]),
			2012,
			2015
		);
		// Sizes are 3-year means within each side of 2014; the old series' 2014-2015 values (2) are left out.
		expect(country.denominators.households).toEqual([1000, 1000, 1000, 1000]);
		// 2014 'b' is the listed break (BREAKS), not the old series' 2014 flag.
		expect(country.flags.households).toEqual({ 2013: 'e', 2014: 'b' });
	});

	it('counts a missing D91REC as zero in Eurostat transfers', () => {
		const { country } = buildCountry(
			{
				...file('AT', 'EUR', [
					estat('TR', { 2020: 95 }),
					estat('D2REC', { 2020: 50 }),
					estat('D5REC', { 2020: 20 }),
					estat('D61REC', { 2020: 10 }),
					estat('P11_P12_P131', { 2020: 5 }),
					estat('D4REC', { 2020: 2 }),
					estat('D7REC', { 2020: 5 }),
					estat('D9REC', { 2020: 3 })
				]),
				method: 'ESA2010'
			},
			2020,
			2020
		);
		expect(country.money.revenueGroups.transfers).toEqual([8]);
	});

	it('takes flags from the series that supplied the value, merging them', () => {
		const cofog = (code: string, values: Record<string, number>, flags?: Record<string, string>) =>
			imf(code, values, flags, 'imf:gfs_cofog');
		const { country, detail } = buildCountry(
			file('AD', 'EUR', [
				imf('G1', { 2020: 100, 2021: 100 }),
				imf('G2M', { 2020: 90 }, { 2020: 'p' }),
				imf('G2', { 2020: 80, 2021: 85 }, { 2020: 'b', 2021: 'e' }),
				cofog('GF07', { 2020: 10, 2021: 10 }),
				cofog('GF071', { 2020: 2 }, { 2020: 'p' }),
				cofog('GF0712', { 2020: 9, 2021: 3 }, { 2020: 'b', 2021: 'e' })
			]),
			2020,
			2021
		);
		// 2020 spending is G2M (p); 2021 is expense only, so G2's flag e plus d.
		expect(country.flags.spending).toEqual({ 2020: 'p', 2021: 'de' });
		// GF071 supplies 2020, GF0712 only fills 2021.
		expect(detail.functions.GF0701).toEqual([2, 3]);
		expect(detail.flags['functions.GF0701']).toEqual({ 2020: 'p', 2021: 'e' });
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
		expect(country.denominators.pricesBase).toBe(2021);
		expect(p1).toBe(100);
		expect((r0 * 100) / p0).toBeCloseTo(7.5);
		expect(r1).toBe(15);
	});

	it('rebases prices to 100 in the last year with prices and names that year', () => {
		const { country } = buildCountry(
			file('TR', 'TRY', [
				imf('G1', { 2020: 100, 2021: 300 }),
				{
					source: 'eurostat:ert_bil_eur_a',
					code: 'EUR_TRY',
					unit: 'NAC_PER_EUR',
					values: { 2020: 10, 2021: 20 }
				},
				{ source: 'eurostat:prc_hicp_aind', code: 'CP00', unit: 'INDEX', values: { 2020: 100 } }
			]),
			2020,
			2021
		);
		expect(country.denominators.pricesBase).toBe(2020);
		expect(country.denominators.prices).toEqual([100, null]);
	});

	it('splits IMF revenue into bases and items, with residual items and unsplit contributions', () => {
		const { detail } = buildCountry(
			file('AD', 'EUR', [
				imf('G1', { 2020: 100 }),
				imf('G11', { 2020: 60 }),
				imf('G111', { 2020: 25 }),
				imf('G1111', { 2020: 15 }),
				imf('G1112', { 2020: 8 }),
				imf('G113', { 2020: 4 }),
				imf('G114', { 2020: 22 }),
				imf('G11411', { 2020: 12 }),
				imf('G1142', { 2020: 6 }),
				imf('G115', { 2020: 3 }),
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
		const r = detail.revenue ?? {};
		// Taxes on goods and services are G114 + G115 (trade taxes go with excises); the rest of
		// taxes is property and other taxes.
		expect(r.taxIncome).toEqual([25]);
		expect(r.taxGoods).toEqual([25]);
		expect(r.taxProperty).toEqual([10]);
		expect([r.incomePeople, r.incomeCorporate, r.incomeOther]).toEqual([[15], [8], [2]]);
		expect([r.vat, r.excise, r.goodsOther]).toEqual([[12], [9], [4]]);
		expect([r.property, r.payroll, r.taxOther]).toEqual([[4], undefined, [6]]);
		// No employer/household split: all contributions are other contributions.
		expect(r.contribEmployers).toBeUndefined();
		expect(r.contribOther).toEqual([20]);
		// Sales 9 (G14 - G144), of which property income 3; grants 2 + G144 9.
		expect([r.salesFees, r.propertyIncome, r.grants]).toEqual([[6], [3], [11]]);
		expect(r.fromEU).toBeUndefined();
	});

	it('moves taxes on financial and capital transactions (D214C) to property taxes', () => {
		const taxag = (code: string, values: Record<string, number>) => ({
			...estat(code, values),
			source: 'eurostat:gov_10a_taxag'
		});
		const { detail } = buildCountry(
			{
				...file('PT', 'EUR', [
					estat('TR', { 2020: 100 }),
					estat('D2REC', { 2020: 50 }),
					estat('D21REC', { 2020: 40 }),
					estat('D211REC', { 2020: 20 }),
					estat('D5REC', { 2020: 20 }),
					estat('D51REC', { 2020: 18 }),
					estat('D91REC', { 2020: 1 }),
					estat('D61REC', { 2020: 19 }),
					estat('P11_P12_P131', { 2020: 5 }),
					estat('D4REC', { 2020: 2 }),
					estat('D7REC', { 2020: 3 }),
					estat('D92_D99REC', { 2020: 0 }),
					taxag('D214A', { 2020: 6 }),
					taxag('D214C', { 2020: 2 }),
					taxag('D29A', { 2020: 1 })
				]),
				method: 'ESA2010'
			},
			2020,
			2020
		);
		const r = detail.revenue ?? {};
		expect(r.taxGoods).toEqual([38]);
		expect([r.vat, r.excise, r.goodsOther]).toEqual([[20], [6], [12]]);
		// D29 + D59 + D91 + D214C = 50 + 20 + 1 - 18 - 38; property D29A + D91 + D214C.
		expect(r.taxProperty).toEqual([15]);
		expect([r.property, r.taxOther]).toEqual([[4], [11]]);
		// No income-tax split published: taxes on income have no items.
		expect(r.incomeOther).toBeUndefined();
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

	it('keeps Eurostat household series only where the household rule reads them', () => {
		for (const f of files)
			for (const s of f.series)
				if (['eurostat:lfst_hhnhtych', 'eurostat:ilc_lvph01'].includes(s.source))
					expect(householdSources(f.country), `${f.country} ${s.source}`).toContain(s.source);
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
			// A national source is one country's own query (or document): no placeholders.
			if (s.country) expect(s.api, key).toMatch(/^https:\/\/[^{}\s]+$/);
			else expect(s.api, key).toMatch(/\{(geo|currency)\}/);
			expect(s.credit, key).not.toBe('');
			expect(s.licence, key).not.toBe('');
		}
	});

	it('has sources.json as written from the query definitions', () => {
		expect(sourcesText).toBe(JSON.stringify(SOURCES, null, '\t') + '\n');
	});

	it('gives each source an API template that is, filled in, the query fetch sends', () => {
		const used = new Set<string>();
		for (const c of COUNTRIES)
			for (const [key, url] of Object.entries(countryQueries(c))) {
				used.add(key);
				expect(sources[key], `${c.id} ${key}`).toBeDefined();
				expect(fillTemplate(sources[key].api, c), `${c.id} ${key}`).toBe(url);
			}
		for (const [key, q] of Object.entries(NATIONAL_QUERIES)) {
			used.add(key);
			expect(sources[key], key).toMatchObject({ api: q.url, country: q.country });
			expect(sources[key].body, key).toBe(q.body);
		}
		for (const m of manual) used.add(m.source);
		expect([...used].sort()).toEqual(Object.keys(sources).sort());
	});

	it('names the documents behind every typed-in series, and merges each into its country', () => {
		for (const m of manual) {
			const key = `${m.country} ${m.source} ${m.code}`;
			expect(m.urls.length, key).toBeGreaterThan(0);
			for (const u of m.urls) expect(u, key).toMatch(/^https:\/\/\S+$/);
			expect(sources[m.source]?.country, key).toBe(m.country);
			expect(Object.keys(m.values).length, key).toBeGreaterThan(0);
			const f = files.find((x) => x.country === m.country);
			expect(f?.series, key).toContainEqual({
				source: m.source,
				code: m.code,
				unit: m.unit,
				values: m.values
			});
		}
	});

	it('has every series as long as the year range, and leaves out series with no data', () => {
		const len = summary.lastYear - summary.firstYear + 1;
		for (const c of summary.countries) {
			const { revenueGroups, functions, ...totals } = c.money;
			const { householdsEstimated, pricesBase: _base, ...denominators } = c.denominators;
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

	it('shows no revenue group without revenue and no function without spending', () => {
		const orphans: string[] = [];
		for (const c of summary.countries) {
			const { revenue, spending, revenueGroups, functions } = c.money;
			const check = (kind: string, parts: object, total: (number | null)[] | undefined) => {
				for (const [k, v] of Object.entries(parts) as [string, (number | null)[]][])
					v.forEach((x, i) => {
						if (x !== null && (total?.[i] ?? null) === null)
							orphans.push(`${c.id} ${kind} ${k} ${summary.firstYear + i}`);
					});
			};
			check('revenue group', revenueGroups, revenue);
			check('function', functions, spending);
		}
		expect(orphans).toEqual([]);
	});

	it('has prices = 100 in pricesBase, the last year with prices', () => {
		for (const c of summary.countries) {
			const { prices, pricesBase } = c.denominators;
			if (!prices) {
				expect(pricesBase, c.id).toBeUndefined();
				continue;
			}
			expect(pricesBase, c.id).toBe(summary.firstYear + prices.findLastIndex((x) => x !== null));
			expect(prices[(pricesBase as number) - summary.firstYear], c.id).toBe(100);
		}
	});

	it('refines the revenue groups with the revenue bases', () => {
		// Taxes compare as one (taxIncome and taxGoods span several groups); the rest group by group.
		const ofGroup = (g: (typeof REVENUE_GROUPS)[number]) => (g.type === 'taxes' ? 'taxes' : g.id);
		const ofBase = (b: (typeof REVENUE_BASES)[number]) =>
			b.type === 'taxes' ? 'taxes' : 'group' in b ? b.group : undefined;
		const pairs = [...new Set(REVENUE_GROUPS.map(ofGroup))].map(
			(k): [string, RevenueGroup[], RevenueBase[]] => [
				k,
				REVENUE_GROUPS.filter((g) => ofGroup(g) === k).map((g) => g.id),
				REVENUE_BASES.filter((b) => ofBase(b) === k).map((b) => b.id)
			]
		);
		const off: string[] = [];
		summary.countries.forEach((c, k) => {
			const r = details[k].revenue;
			if (!r) return;
			const g = c.money.revenueGroups;
			const at = (s: (number | null)[] | undefined, i: number) => s?.[i] ?? 0;
			r.taxIncome?.forEach((x, i) => {
				if (x === null) return;
				for (const [name, groups, bases] of pairs) {
					const a = groups.reduce((t, id) => t + at(g[id], i), 0);
					const b = bases.reduce((t, id) => t + at(r[id], i), 0);
					if (
						Math.abs(a - b) > Math.max(0.005 * Math.abs(a), 0.05 * (groups.length + bases.length))
					)
						off.push(`${c.id} ${summary.firstYear + i} ${name}: groups ${a} vs bases ${b}`);
				}
			});
		});
		expect(off).toEqual([]);
	});

	it('has every detail series as long as the year range, with a non-zero value', () => {
		const len = summary.lastYear - summary.firstYear + 1;
		const ids = new Set([...REVENUE_BASES, ...REVENUE_ITEMS].map((x) => x.id as string));
		const typeIds = new Set(ECON_TYPES.map((x) => x.id as string));
		for (const d of details) {
			const all = [
				...Object.entries(d.revenue ?? {}).map(([k, v]) => [k, v, ids.has(k)] as const),
				...Object.entries(d.types ?? {}).flatMap(([fn, t]) =>
					Object.entries(t).map(([k, v]) => [`${fn}.${k}`, v, typeIds.has(k)] as const)
				)
			];
			for (const [k, v, known] of all) {
				expect(known, `${d.id} ${k}`).toBe(true);
				expect(v, `${d.id} ${k}`).toHaveLength(len);
				expect(
					v?.some((x) => x !== null && x !== 0),
					`${d.id} ${k}`
				).toBe(true);
			}
		}
	});

	it('names the sources of the revenue layers and types in the detail file', () => {
		summary.countries.forEach((c, k) => {
			const d = details[k];
			if (d.revenue) expect(d.sources, c.id).toContain(c.sources.revenueGroups[0]);
			if (d.types) for (const s of c.sources.functions) expect(d.sources, c.id).toContain(s);
		});
	});

	it('never shows a named item left unpublished as "other" (VAT, either income-tax split)', () => {
		const bad: string[] = [];
		const need: [string, string[]][] = [
			['goodsOther', ['vat']],
			['incomeOther', ['incomePeople', 'incomeCorporate']]
		];
		for (const d of details)
			for (const [other, named] of need)
				d.revenue?.[other as 'vat']?.forEach((x, i) => {
					const missing = named.filter((n) => d.revenue?.[n as 'vat']?.[i] == null);
					if (x !== null && missing.length)
						bad.push(`${d.id} ${d.firstYear + i}: ${other} without ${missing.join(', ')}`);
				});
		expect(bad).toEqual([]);
	});

	it('keeps revenue bases and items non-negative except where the source is', () => {
		// Published negatives: [country, series, from, to, reason].
		const allowed: [string, string, number, number, string][] = [
			[
				'DK',
				'grantsOther',
				2014,
				2014,
				'other capital transfers received (D92_D99REC) are negative, so receipts from the EU exceed grants'
			]
		];
		const negative: string[] = [];
		const used = new Set<number>();
		summary.countries.forEach((c, k) => {
			for (const [key, v] of Object.entries(details[k].revenue ?? {}))
				v?.forEach((x, i) => {
					const y = summary.firstYear + i;
					if (x === null || x >= -0.5) return;
					const a = allowed.findIndex(
						([id, s, from, to]) => id === c.id && s === key && y >= from && y <= to
					);
					if (a === -1) negative.push(`${c.id} ${key} ${y}: ${x}`);
					else used.add(a);
				});
		});
		expect(negative).toEqual([]);
		expect(allowed.filter((_, i) => !used.has(i))).toEqual([]);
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

	it('adds up: revenue groups, functions, sub-functions, the balance, revenue bases and items, and types (0.5 % or a recorded exception)', () => {
		const issues = summary.countries.flatMap((c, i) => sumIssues(c, details[i], summary.firstYear));
		const { issues: open, stale } = unexplained(issues);
		expect(open).toEqual([]);
		expect(stale).toEqual([]);
	});
});
