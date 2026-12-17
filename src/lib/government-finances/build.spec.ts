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
} from './build.ts';
import {
	COUNTRIES,
	type Detail,
	type SourceFile,
	type SourceInfo,
	type Summary
} from './schema.ts';
import { SOURCES, countryQueries, fillTemplate } from './queries.ts';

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

	it('shows no revenue groups in a year without total revenue (LI taxes before WEO revenue)', () => {
		const rs = (code: string, values: Record<string, number>) =>
			imf(code, values, undefined, 'oecd:rs_global');
		const weo = (code: string, values: Record<string, number>) =>
			imf(code, values, undefined, 'imf:weo');
		const { country } = buildCountry(
			file('LI', 'EUR', [
				weo('GGX', { 2011: 90 }),
				weo('GGR', { 2010: 50, 2011: 100 }),
				rs('TOTALTAX', { 2010: 50, 2011: 80 }),
				rs('1100', { 2010: 20, 2011: 30 })
			]),
			2010,
			2011
		);
		expect(country.money.revenue).toEqual([null, 100]);
		expect(country.money.revenueGroups.incomeTax).toEqual([null, 30]);
		expect(country.money.revenueGroups.otherTaxes).toEqual([null, 50]);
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
			expect(s.api, key).toMatch(/\{(geo|currency)\}/);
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
		expect([...used].sort()).toEqual(Object.keys(sources).sort());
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
