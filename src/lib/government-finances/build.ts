// Pure build rules behind scripts/government-finances/build.ts, which only does the file I/O.
// The spec rebuilds summary.json and detail/<ISO2>.json from the source files with these to
// keep them in sync, and runs the sum checks. Method: docs/government-finances.md.
//
// Rules:
// - Money is general government (S13), consolidated, in million EUR at current prices, at each
//   year's market rate. Eurostat series are used in MIO_EUR as published (ECU before 1999, also
//   for euro members before they adopted the euro). National currency (MIO_NAC) from the OECD
//   and IMF is divided by Eurostat's annual average rate (ert_bil_eur_a, national currency per
//   EUR), or the IMF WEO implied rate; years without a rate stay null.
// - Real terms: `prices` is the consumer price index divided by the national currency per EUR
//   (for Eurostat countries the rate behind MIO_EUR, nama_10_gdp CP_MNAC / CP_MEUR; for euro
//   members before adoption that is euros at the irrevocable rate per ECU or euro), rebased to
//   latest = 100. Today's euros = value x prices[last] / prices[y]: deflated in national
//   currency and converted at the latest rate, so exchange-rate moves don't count as real.
// - Revenue groups (codes picked against the fetched data, December 2026):
//   ESA 2010 (Eurostat gov_10a_main, receivable side; TR = P11+P12+P131 + D2 + D39 + D4 + D5
//   + D61 + D7 + D9, checked against PT, DE and UK):
//     incomeTax    D51A_C1REC (households' income taxes incl. holding gains); gov_10a_taxag D51A_C1
//                  where gov_10a_main has no split
//     corporateTax D51B_C2REC; gov_10a_taxag D51B_C2 as fallback (ES publishes the split only there)
//     vat          D211REC
//     otherTaxes   D2REC + D5REC + D91REC - vat - incomeTax - corporateTax
//     socialContributions D61REC
//     transfers    D7REC + D92_D99REC (D9REC - D91REC where D92_D99REC is missing); EU receipts
//                  (D7REC_S212, D9REC_S212) are inside
//     sales        P11_P12_P131 + D4REC + D39REC
//   The UK uses the same ESA codes from OECD Table 12, where D51M is households' and D51O other
//   sectors' income taxes, and D9 includes D91.
//   GFSM 2014 (IMF GFS_SOO; G1 = G11 + G12 + G13 + G14):
//     incomeTax G1111, corporateTax G1112, vat G11411,
//     otherTaxes G11 - those three (so G1113 unallocable income tax, payroll, property, excises,
//     trade and other taxes),
//     socialContributions G12, transfers G13 + G144, sales G14 - G144. The IMF publishes no
//     G144 (transfers n.e.c.), so it is derived as G14 - G141 - G142 - G143 - G145 where G141
//     and G142 are published (fines G143 and insurance G145 stay in sales); G14 itself, when
//     missing, is G1 - G11 - G12 - G13. A split published as 0 while the other split holds the
//     whole parent (SM: G1112 = 0, G1111 = G111) is treated as not published.
//   A split (incomeTax, corporateTax, vat) that is not published stays null and its money stays
//   in otherTaxes, so the groups still add up to total revenue.
// - Spending: ESA TE / OECD Table 12 OTE; GFSM G2M (expense + net investment in non-financial
//   assets), else G2 + G31_A, else G2 or COFOG TOTOUT alone (flagged d). Balance: ESA B9 (the
//   EDP notification B9 where gov_10a_main has none, and then revenue = TE + B9); GFSM GNLB; UK
//   Table 12 B9; WEO GGXCNL.
// - COFOG: level 1 GF01..GF10 and level 2 GF0101..GF1009. IMF codes are mapped: GF071 and GF0140
//   style (two-digit function, one-digit group, optional trailing 0) become GF0701 and GF0104;
//   GF0712, the IMF's code for 07.1, becomes GF0701; other level 3 codes only fill a missing
//   group as their sum. Sub-functions are dropped in years without their function.
// - Denominators: population, GDP and the consumer price index each come from one source per
//   country: Eurostat, unless the IMF WEO covers more of the years with money data, or
//   DENOMINATOR_SOURCE says otherwise. Households are EU-LFS counts; where there is none,
//   population / EU-SILC average household size (a centred 3-year mean of the rounded size),
//   spliced to the nearest counted year and flagged as estimated. Denominators are kept only in
//   the years between the first and last year with money data.
// - Breaks: population and households get a "b" flag where the population or the average
//   household size moves more than 5 % in a year; FLAG_OVERRIDES adds known breaks.
import {
	COUNTRIES,
	FUNCTIONS,
	REVENUE_GROUPS,
	SUB_FUNCTIONS,
	type Cofog1,
	type Country,
	type Detail,
	type RevenueGroup,
	type Series,
	type SourceFile,
	type Summary
} from './schema.ts';

export const FIRST_YEAR = 1995;
/** Relative tolerance of the sum checks. */
export const TOLERANCE = 0.005;
/** Significant digits kept in the output (rounding error well under 0.01 %). */
export const SIGNIFICANT_DIGITS = 5;

export type Check = 'revenueGroups' | 'functions' | 'subfunctions' | 'balance';

export interface SumCheckException {
	country: string;
	check: Check;
	/** Inclusive year range the exception covers. */
	years: [number, number];
	reason: string;
	/** Short reader-facing reason for the page note; defaults to a generic one. */
	note?: string;
}

/**
 * Sum-check failures that are in the published data, each with the reason found. The spec fails
 * on any failure not listed here and on any entry that no longer matches a failure.
 */
const COFOG_VS_TE =
	"gov_10a_exp's COFOG total differs from TE in gov_10a_main: the functions add up to the COFOG total, and the two tables are revised separately";
const IMF_PARTIAL_L2 = 'IMF GFS_COFOG publishes only some groups of these functions in these years';
const e = (
	country: string,
	check: Check,
	from: number,
	to: number,
	reason: string,
	note?: string
) => ({
	country,
	check,
	years: [from, to] as [number, number],
	reason,
	...(note ? { note } : {})
});
export const SUM_CHECK_EXCEPTIONS: SumCheckException[] = [
	e('HR', 'functions', 2023, 2024, COFOG_VS_TE),
	e('CZ', 'functions', 2022, 2024, COFOG_VS_TE),
	e('EE', 'functions', 2024, 2024, COFOG_VS_TE),
	e(
		'LV',
		'functions',
		2018,
		2023,
		"Eurostat's COFOG table is one vintage behind the national release (CSB, December 2026), where functions add up to total spending; re-check at the next Eurostat COFOG update"
	),
	e('LT', 'functions', 2023, 2024, COFOG_VS_TE),
	e('LU', 'functions', 2009, 2025, COFOG_VS_TE),
	e('CH', 'functions', 2024, 2024, COFOG_VS_TE),
	e(
		'UA',
		'functions',
		2001,
		2010,
		'IMF COFOG total outlays (TOTOUT) exceed expenditure (G2M) by about 1 %; the functions add up to TOTOUT',
		"the IMF's spending by function adds up to its own total outlays, which differ from total spending"
	),
	e(
		'AL',
		'functions',
		2007,
		2010,
		'IMF COFOG functions add up to 1-2 % less than total outlays (TOTOUT, equal to G2M)',
		"the IMF's spending by function adds up to 1-2 % less than its total"
	),
	e(
		'UK',
		'functions',
		1995,
		1996,
		"OECD Table 11's COFOG total is an older vintage than Table 12's total spending (OTE); the functions add up to the COFOG total",
		"the OECD's spending by function is an older release than total spending"
	),
	e(
		'UK',
		'functions',
		2024,
		2024,
		"OECD Table 11's COFOG total is an older vintage than Table 12's total spending (OTE); the functions add up to the COFOG total",
		"the OECD's spending by function is an older release than total spending"
	),
	e(
		'XK',
		'functions',
		2020,
		2022,
		'IMF COFOG total outlays (TOTOUT) are up to 15 % below expenditure (G2M); the functions add up to TOTOUT',
		"the IMF's spending by function adds up to its own total outlays, which differ from total spending"
	),
	e(
		'BY',
		'functions',
		2003,
		2010,
		'IMF COFOG functions exceed expenditure (G2M) by up to 1 %; in some years they also differ from total outlays (TOTOUT)',
		"the IMF's spending by function adds up to its own total outlays, which differ from total spending"
	),
	e('GE', 'subfunctions', 1995, 2004, IMF_PARTIAL_L2),
	e('BY', 'subfunctions', 2003, 2013, IMF_PARTIAL_L2),
	e('MD', 'subfunctions', 2002, 2012, IMF_PARTIAL_L2),
	e('UA', 'subfunctions', 2001, 2013, IMF_PARTIAL_L2),
	e('AL', 'subfunctions', 2005, 2010, IMF_PARTIAL_L2),
	e('SM', 'subfunctions', 2002, 2004, IMF_PARTIAL_L2),
	e('RS', 'subfunctions', 2007, 2012, IMF_PARTIAL_L2),
	e(
		'LI',
		'revenueGroups',
		2011,
		2024,
		'Non-tax revenue (WEO revenue minus OECD taxes) has no breakdown, so the groups cover taxes only',
		'non-tax revenue has no breakdown'
	)
];

/**
 * Published values left out because the source is wrong or not comparable, found in the
 * December 2026 verification (data/sources/verification/<ISO2>.md). `codes` are output keys:
 * 'functions' (every COFOG level 1 and 2 code), 'subfunctions' (level 2 only), a COFOG code, or
 * a revenue group id.
 */
export interface Override {
	country: string;
	codes: string[];
	years: [number, number];
	note: string;
}
const o = (country: string, codes: string[], from: number, to: number, note: string) => ({
	country,
	codes,
	years: [from, to] as [number, number],
	note
});
export const OVERRIDES: Override[] = [
	o(
		'XK',
		['functions'],
		2019,
		2019,
		'Spending by function for 2019 is left out: the IMF source repeats 2017.'
	),
	o(
		'XK',
		['GF0107'],
		2022,
		2022,
		'Public debt transactions for 2022 are published as 0 and are left out.'
	),
	o(
		'UA',
		['functions'],
		2011,
		2011,
		'Spending by function for 2011 is left out: the IMF source moves a third of social protection into general public services for that year only.'
	),
	o(
		'TR',
		['subfunctions'],
		2014,
		2014,
		'Sub-functions for 2014 follow an older classification and are left out.'
	),
	o(
		'SM',
		['vat'],
		1995,
		2100,
		'San Marino has no VAT: its single-stage import tax (imposta monofase) is counted in Other taxes.'
	),
	o(
		'BA',
		['vat'],
		1995,
		2100,
		'The IMF does not separate VAT from the other indirect taxes (excises, customs, road tolls), so VAT is counted in Other taxes.'
	),
	o(
		'BA',
		['incomeTax'],
		2005,
		2008,
		'Income tax on people for 2005-2008 is incomplete in the IMF source and is counted in Other taxes.'
	)
];

/** Breaks and definition changes the publishers do not flag; `key` as in Country.flags. */
export const FLAG_OVERRIDES: { country: string; keys: string[]; year: number; flag: string }[] = [
	{ country: 'RS', keys: ['revenue', 'spending', 'revenueGroups.sales'], year: 2013, flag: 'b' },
	{
		country: 'GE',
		keys: ['revenueGroups.incomeTax', 'revenueGroups.socialContributions'],
		year: 2008,
		flag: 'b'
	},
	{ country: 'HR', keys: ['revenueGroups.vat', 'revenueGroups.otherTaxes'], year: 1998, flag: 'b' },
	{ country: 'SI', keys: ['revenueGroups.vat', 'revenueGroups.otherTaxes'], year: 1999, flag: 'b' },
	{
		country: 'IT',
		keys: [
			'revenueGroups.corporateTax',
			'revenueGroups.otherTaxes',
			'revenueGroups.socialContributions'
		],
		year: 1998,
		flag: 'b'
	},
	{
		country: 'SE',
		keys: ['revenueGroups.socialContributions', 'revenueGroups.otherTaxes'],
		year: 1998,
		flag: 'b'
	},
	{
		country: 'NL',
		keys: ['functions.GF07', 'revenueGroups.socialContributions'],
		year: 2006,
		flag: 'b'
	},
	{
		country: 'AT',
		keys: ['revenueGroups.sales', 'functions.GF05', 'functions.GF06'],
		year: 1997,
		flag: 'b'
	},
	{ country: 'IE', keys: ['gdp'], year: 2015, flag: 'b' },
	{ country: 'SK', keys: ['functions.GF07', 'functions.GF10'], year: 2013, flag: 'b' },
	{ country: 'BY', keys: ['functions.GF01', 'functions.GF06'], year: 2014, flag: 'b' },
	{ country: 'BY', keys: ['functions.GF01', 'functions.GF06'], year: 2015, flag: 'b' },
	{ country: 'XK', keys: ['functions.GF04'], year: 2020, flag: 'b' },
	{ country: 'XK', keys: ['functions.GF02', 'functions.GF09'], year: 2023, flag: 'b' },
	{
		country: 'LI',
		keys: ['revenueGroups.incomeTax', 'revenueGroups.otherTaxes'],
		year: 2014,
		flag: 'b'
	},
	{ country: 'TR', keys: ['functions.GF1002', 'functions.GF1003'], year: 2018, flag: 'b' },
	{
		country: 'MD',
		keys: ['functions.GF0702', 'functions.GF0703', 'functions.GF0704'],
		year: 2014,
		flag: 'b'
	},
	{ country: 'ES', keys: ['functions.GF0702', 'functions.GF0703'], year: 2001, flag: 'b' },
	{
		country: 'SM',
		keys: ['revenueGroups.incomeTax', 'revenueGroups.corporateTax', 'revenueGroups.otherTaxes'],
		year: 2021,
		flag: 'b'
	},
	{ country: 'FR', keys: ['households'], year: 2014, flag: 'b' }
];

/**
 * Which source a denominator takes where the default (Eurostat unless WEO covers more years)
 * is wrong: MD Eurostat population counts long-term emigrants until 2013; MK Eurostat
 * population is not back-revised for the 2021 census and its GDP is a newer vintage than the
 * IMF fiscal data; GE WEO population switches to the 2024 census in 2024 only.
 */
export const DENOMINATOR_SOURCE: Record<
	string,
	Partial<Record<'population' | 'gdp', 'eurostat' | 'weo'>>
> = {
	MD: { population: 'weo' },
	MK: { population: 'weo', gdp: 'weo' },
	GE: { population: 'eurostat' }
};

/** Country notes for readers: real one-offs, definitions and breaks found in verification. */
export const COUNTRY_NOTES: Record<string, string[]> = {
	AT: [
		'1997: municipal enterprises (waste, water, housing) left general government, so sales, environmental protection and housing drop; this is not a spending cut.'
	],
	BG: [
		'Bulgaria adopted the euro on 1 January 2026.',
		'2007: foreign economic aid includes a one-off of about €0.9 billion, most likely a debt write-off.'
	],
	HR: [
		'VAT was introduced in January 1998; before that, sales tax is counted in Other taxes.',
		'1995-2001 figures are Eurostat back-calculations from before Croatia reported under ESA 2010.'
	],
	CY: [
		'Economic affairs includes bank support in 2012, 2014 and 2018-2021.',
		'Health rises in 2019-2020 with the start of the national health system (GESY).'
	],
	CZ: ['2003: transfers received include a one-off capital transfer, before EU accession.'],
	EE: [
		'Environmental protection is negative in 2010-2011: sales of emission allowances are recorded as negative spending.',
		'Population has a census break in 2000.'
	],
	FR: [
		'Income tax on people includes the CSG and CRDS social levies, so it is far larger than the impôt sur le revenu; the 1998 shift from social contributions to income tax is the CSG reform.',
		'The household count covers metropolitan France only until 2013 and adds the overseas departments from 2014.'
	],
	DE: [
		'1995: spending includes the Treuhand debt assumption (about €119 billion, a capital transfer), so the deficit is 9.4 % of GDP.'
	],
	GR: ['Economic affairs includes bank recapitalisation in 2012-2015 (€30.6 billion in 2013).'],
	IE: [
		'GDP is inflated by multinational companies, sharply from 2015. Irish authorities use modified gross national income (GNI*), about 55-60 % of GDP, so ratios to GDP understate the size of government.',
		'2024: transfers received and the surplus include the one-off €14.2 billion Apple state-aid recovery, recorded as a capital transfer.'
	],
	IT: [
		'1998: the regional tax on productive activities (IRAP) replaced local income tax and health contributions, so money moves from corporate tax and social contributions to Other taxes.',
		'Housing in 2020-2023 includes the Superbonus building tax credits, recorded as capital transfers.'
	],
	LT: [
		'1997: general public services and the deficit include the restitution of Soviet-era savings.'
	],
	LU: [
		'About 47 % of the people working in Luxembourg live abroad: they pay Luxembourg taxes and receive some benefits but are not in its population, so amounts per person are high.'
	],
	NL: [
		'1995: housing includes the one-off settlement with housing corporations (bruteringsoperatie), so the deficit is 8.7 % of GDP.',
		'2006: the health insurance reform (Zvw) brought basic health insurance into government, raising health spending and social contributions.'
	],
	PL: [
		'1996: transfers received and economic affairs include a one-off capital transfer of €4.4 billion.'
	],
	RO: [
		'Population has census breaks in 2002 and 2008.',
		'The household count repeats the same survey value in 2014-2016.'
	],
	SK: [
		'Spending by function is published from 2010 only, and every year is provisional.',
		'Health and social protection before 2013 are not comparable with later years (reclassification).',
		'2023: defence includes the donation of fighter jets and air defence systems to Ukraine (military defence negative, foreign military aid €1.5 billion).'
	],
	SI: [
		'VAT was introduced on 1 July 1999; before that, sales tax is counted in Other taxes.',
		'1995: general public services include one-off transfers (deficit 8.1 % of GDP).'
	],
	ES: ['Before 2001, hospital services are counted under outpatient services.'],
	SE: [
		"Most employers' social fees (arbetsgivaravgifter) are taxes on production in ESA 2010, so they are in Other taxes, not social contributions; the 1998 pension reform moved more of them there."
	],
	NO: [
		'Sales, fees and property income is mostly the return of the Government Pension Fund Global and petroleum dividends; corporate tax is mostly petroleum tax.'
	],
	IS: [
		"2016: Other taxes include one-off stability contributions from the failed banks' estates.",
		'2008: economic affairs includes the recapitalisation of banks and the central bank.',
		'Population has a break in 2024 (revised basis).'
	],
	CH: [
		'Compulsory basic health insurance is run by private insurers outside government, so health spending is low compared with other countries.'
	],
	UK: [
		'One-off receipts: the BNFL nuclear liabilities transfer (2005), Bank of England Asset Purchase Facility transfers recorded as dividends (2013) and a capital transfer of £20.9 billion (2022).',
		'Households end in 2019, when Eurostat stopped collecting UK survey data.'
	],
	TR: [
		'From 2018, survivors’ pensions are a separate line rather than part of old age.',
		'Sales, fees and property income includes property income and miscellaneous revenue; it jumps in 2023.',
		'TÜİK’s headline general government balance (ESA 2010) differs from these IMF GFS figures.'
	],
	GE: [
		'Economic affairs is negative in 2005-2007: sales of non-financial assets (privatisation, land) are netted against it.',
		'2008: the social tax was abolished and merged into personal income tax.'
	],
	MD: [
		'Before 2014 nearly all health spending is under public health services.',
		'Population is the IMF WEO usual-resident series; Eurostat’s series counts long-term emigrants until 2013.'
	],
	UA: [
		'From 2014 the figures exclude Crimea, Sevastopol and the occupied parts of Donbas, and from 2022 all territory occupied by Russia.',
		'From 2022, transfers received are mainly foreign grants, and defence excludes weapons donated in kind.',
		'Early-2000s IMF GFS figures differ from the IMF WEO compilation.',
		'Population ends on 1 January 2022 (Eurostat): the IMF counts later years as estimates.'
	],
	AL: [
		'2016: IMF income tax data are incomplete; the Ministry of Finance reports revenue of 407.0 billion ALL against the IMF’s 389.5 billion.',
		'No spending by function is published for 2009.'
	],
	BY: [
		'IMF COFOG puts most health spending under public health services and most social protection, pensions included, under not elsewhere classified, so these sub-functions are not comparable with other countries.',
		'In 2014-2015 spending moves between general public services and housing (classification).'
	],
	XK: [
		'2022: IMF spending is 172 million above the Ministry of Finance figure, so the deficit is about 2 points of GDP larger.',
		'Population falls 9 % in 2023 because the IMF series moves to the 2024 census basis without revising earlier years.',
		'Classification breaks in spending by function: economic affairs in 2020, defence and education in 2023.'
	],
	SM: [
		'Corporate tax is published separately only from 2021; before that, income taxes are counted in Other taxes.',
		'San Marino publishes no general government accounts of its own; national figures cover central government only.'
	],
	AD: [
		'Figures are consolidated (transfers between levels of government are counted once), so they are lower than the IMF Article IV totals.'
	],
	RS: [
		'From 2013 the IMF data cover a wider set of government units: revenue and spending levels are not comparable with 2012 and earlier; the balance is.',
		'Grants received are negative in 2013-2014 in the IMF source.',
		'Spending by function is published only for 2007-2012.'
	],
	MK: [
		'The IMF publishes no figures for 2008-2012 and no spending by function.',
		'Population and GDP are IMF WEO series, consistent with the IMF fiscal data.'
	],
	BA: ['No spending by function is published.'],
	ME: ['Figures for 2002-2005, before independence, may not be comparable with 2006 onwards.'],
	LI: [
		'WEO figures are not consolidated: transfers between the Land, the municipalities and social insurance count twice, so revenue and spending are 10-20 % above the consolidated national figures. The balance is not affected.',
		'Revenue before 2011 is left out: WEO revenue then covers taxes only.',
		'2012: spending includes the recapitalisation of the state staff pension fund; 2020 corporate tax includes a one-time tax effect.'
	]
};

/** Notes on the method that apply to every country (Summary.methodNotes). */
export const METHOD_NOTES = [
	'General government: central, state and local government and social security funds, consolidated. National budget figures in the news often cover the central state budget alone, on a cash basis.',
	'Amounts are converted to euros at each year’s market rate (ECU before 1999, also for euro members before they adopted the euro), so national euro figures for those years differ. Today’s euros adjust for consumer prices in national currency and convert at the latest rate, so exchange-rate moves do not count as real change.',
	'Countries from IMF GFS (GFSM 2014) leave out some own-account output that ESA 2010 counts on both sides: their revenue and spending are 1-3 % lower and their sales 13-25 % lower than for an ESA 2010 country with the same finances; the balance is the same. IMF COFOG may also count long-term care under health rather than social protection.',
	'Defence by function (COFOG) is narrower than NATO’s definition of defence spending.',
	'Each figure is the latest release at retrieval; a national release may be newer or older.',
	'Households are counted by the EU Labour Force Survey, whose counts have breaks (most in 2021). A break (b) is also marked where the population or the average household size moves by more than 5 % in a year.'
];

/** Source file as JSON with one series per line, so diffs show which series changed. */
export function formatSourceFile(file: SourceFile): string {
	const { series, ...head } = file;
	const lines = series.map((s) => '\t\t' + JSON.stringify(s));
	const top = JSON.stringify(head, null, '\t').slice(0, -2);
	return `${top},\n\t"series": [\n${lines.join(',\n')}\n\t]\n}\n`;
}

export function roundSignificant(value: number, digits = SIGNIFICANT_DIGITS): number {
	if (value === 0 || !Number.isFinite(value)) return value;
	return Number(value.toPrecision(digits));
}

// ---- Series arithmetic (null means no data) ------------------------------------------------

type V = Series;
const n = (a: V) => a.length;
const map2 = (a: V, b: V, f: (x: number, y: number) => number): V =>
	a.map((x, i) => (x === null || b[i] === null ? null : f(x, b[i] as number)));
const plus = (...xs: V[]): V => xs.reduce((a, b) => map2(a, b, (x, y) => x + y));
const minus = (a: V, b: V): V => map2(a, b, (x, y) => x - y);
const orElse = (a: V, b: V): V => a.map((x, i) => x ?? b[i]);
/** Missing values count as zero where the base `like` has data. */
const zeroIfMissing = (a: V, like: V): V => a.map((x, i) => (like[i] === null ? null : (x ?? 0)));
const scale = (a: V, k: number): V => a.map((x) => (x === null ? null : x * k));
const isEmpty = (a: V) => a.every((x) => x === null);
/** "2005-2010, 2012" from a sorted list of years. */
export function yearRanges(years: number[]): string {
	const out: string[] = [];
	for (let i = 0; i < years.length;) {
		let j = i;
		while (j + 1 < years.length && years[j + 1] === years[j] + 1) j++;
		out.push(i === j ? `${years[i]}` : `${years[i]}-${years[j]}`);
		i = j + 1;
	}
	return out.join(', ');
}
/** yearRanges of the years where `pick` is true. */
const yearText = (years: number[], pick: boolean[]) => yearRanges(years.filter((_, i) => pick[i]));
const flagWhere = (years: number[], pick: boolean[], flag: string) =>
	Object.fromEntries(years.filter((_, i) => pick[i]).map((y) => [String(y), flag]));
const nulls = (len: number): V => Array(len).fill(null);

class Reader {
	file: SourceFile;
	years: number[];
	used = new Set<string>();
	constructor(file: SourceFile, years: number[]) {
		this.file = file;
		this.years = years;
	}
	find(source: string, code: string, unit: string) {
		return this.file.series.find((s) => s.source === source && s.code === code && s.unit === unit);
	}
	get(source: string, code: string, unit: string): V {
		const s = this.find(source, code, unit);
		if (!s) return nulls(this.years.length);
		this.used.add(source);
		return this.years.map((y) => s.values[y] ?? null);
	}
	flags(source: string, codes: string[], unit: string): Record<string, string> {
		const out: Record<string, string> = {};
		for (const code of codes) {
			for (const [y, f] of Object.entries(this.find(source, code, unit)?.flags ?? {})) {
				if (Number(y) < this.years[0] || Number(y) > this.years[this.years.length - 1]) continue;
				out[y] = [...new Set((out[y] ?? '') + f)].sort().join('');
			}
		}
		return out;
	}
	/**
	 * National currency per EUR: Eurostat's annual average, else the rate implied by IMF WEO GDP
	 * in national currency and in USD, times Eurostat's USD per EUR.
	 */
	rate(): V {
		if (this.file.currency === 'EUR') return this.years.map(() => 1);
		const estat = this.get('eurostat:ert_bil_eur_a', `EUR_${this.file.currency}`, 'NAC_PER_EUR');
		return orElse(estat, this.weoRate());
	}
	weoRate(): V {
		const perUsd = map2(
			this.get('imf:weo', 'NGDP', 'MIO_NAC'),
			this.get('imf:weo', 'NGDPD', 'MIO_USD'),
			(nac, usd) => nac / usd
		);
		return map2(
			perUsd,
			this.get('eurostat:ert_bil_eur_a', 'EUR_USD', 'NAC_PER_EUR'),
			(a, b) => a * b
		);
	}
	/** Sources behind rate() in the years where `values` has data. */
	rateSources(values: V): string[] {
		if (this.file.currency === 'EUR') return [];
		const estat = this.get('eurostat:ert_bil_eur_a', `EUR_${this.file.currency}`, 'NAC_PER_EUR');
		const weo = this.weoRate();
		const usesWeo = values.some((v, i) => v !== null && estat[i] === null && weo[i] !== null);
		return ['eurostat:ert_bil_eur_a', ...(usesWeo ? ['imf:weo'] : [])];
	}
	eur(source: string, code: string): V {
		return map2(this.get(source, code, 'MIO_NAC'), this.rate(), (x, r) => x / r);
	}
}

interface Money {
	revenue: V;
	spending: V;
	balance: V;
	groups: Record<RevenueGroup, V>;
	functions: Record<string, V>; // level 1 and 2
	sources: Record<string, string[]>;
	flags: Record<string, Record<string, string>>;
	notes: string[];
}

const emptyGroups = (len: number) =>
	Object.fromEntries(REVENUE_GROUPS.map((g) => [g.id, nulls(len)])) as Record<RevenueGroup, V>;

function esaGroups(p: {
	D2: V;
	D211: V;
	D5: V;
	D91: V;
	income: V;
	corp: V;
	D61: V;
	transfers: V;
	sales: V;
}): Record<RevenueGroup, V> {
	const base = plus(p.D2, p.D5);
	return {
		incomeTax: p.income,
		corporateTax: p.corp,
		vat: p.D211,
		otherTaxes: minus(
			plus(base, zeroIfMissing(p.D91, base)),
			plus(zeroIfMissing(p.D211, base), zeroIfMissing(p.income, base), zeroIfMissing(p.corp, base))
		),
		socialContributions: p.D61,
		transfers: p.transfers,
		sales: p.sales
	};
}

function eurostatMoney(r: Reader): Money {
	const MAIN = 'eurostat:gov_10a_main';
	const m = (code: string) => r.get(MAIN, code, 'MIO_EUR');
	const t = (code: string) => r.get('eurostat:gov_10a_taxag', code, 'MIO_EUR');
	const sales = m('P11_P12_P131');
	const groups = esaGroups({
		D2: m('D2REC'),
		D211: m('D211REC'),
		D5: m('D5REC'),
		D91: m('D91REC'),
		income: orElse(m('D51A_C1REC'), t('D51A_C1')),
		corp: orElse(m('D51B_C2REC'), t('D51B_C2')),
		D61: m('D61REC'),
		transfers: plus(m('D7REC'), orElse(m('D92_D99REC'), minus(m('D9REC'), m('D91REC')))),
		sales: plus(sales, m('D4REC'), zeroIfMissing(m('D39REC'), sales))
	});
	const EXP = 'eurostat:gov_10a_exp';
	const functions: Record<string, V> = {};
	const flags: Record<string, Record<string, string>> = {
		revenue: r.flags(MAIN, ['TR'], 'MIO_EUR'),
		spending: r.flags(MAIN, ['TE'], 'MIO_EUR'),
		balance: r.flags(MAIN, ['B9'], 'MIO_EUR')
	};
	for (const code of [...FUNCTIONS.map((f) => f.id), ...SUB_FUNCTIONS.map((f) => f.id)]) {
		functions[code] = r.get(EXP, code, 'MIO_EUR');
		flags[`functions.${code}`] = r.flags(EXP, [code], 'MIO_EUR');
	}
	const groupCodes: Record<RevenueGroup, string[]> = {
		incomeTax: ['D51A_C1REC'],
		corporateTax: ['D51B_C2REC'],
		vat: ['D211REC'],
		otherTaxes: ['D2REC', 'D5REC', 'D91REC'],
		socialContributions: ['D61REC'],
		transfers: ['D7REC', 'D92_D99REC'],
		sales: ['P11_P12_P131', 'D4REC', 'D39REC']
	};
	for (const [g, codes] of Object.entries(groupCodes))
		flags[`revenueGroups.${g}`] = r.flags(MAIN, codes, 'MIO_EUR');
	const fills = (main: string, alt: string) =>
		m(main).some((x, i) => x === null && t(alt)[i] !== null);
	const taxag =
		fills('D51A_C1REC', 'D51A_C1') || fills('D51B_C2REC', 'D51B_C2')
			? ['eurostat:gov_10a_taxag']
			: [];
	const notes: string[] = [];
	// Where gov_10a_main leaves the balance blank (DK 2024-25), take the EDP notification's B9
	// and revenue = TE + B9.
	const EDP = 'eurostat:gov_10dd_edpt1';
	const edpB9 = r.get(EDP, 'B9', 'MIO_EUR');
	const te = m('TE');
	const fromEdp = m('B9').map((b, i) => b === null && edpB9[i] !== null && te[i] !== null);
	const balance = orElse(m('B9'), edpB9);
	const revenue = orElse(m('TR'), plus(te, edpB9));
	const extra = fromEdp.some(Boolean) ? [EDP] : [];
	if (extra.length) {
		Object.assign(flags.revenue, flagWhere(r.years, fromEdp, 'd'));
		Object.assign(flags.balance, flagWhere(r.years, fromEdp, 'd'));
		notes.push(
			`In ${yearText(r.years, fromEdp)} Eurostat's main table leaves total revenue and the balance blank: the balance is the EDP notification's and revenue is spending plus that balance.`
		);
	}
	// A year where any group is missing while revenue is published shows no groups at all, so
	// a partial breakdown is never read as complete.
	const partial = revenue.map(
		(x, i) =>
			x !== null &&
			REVENUE_GROUPS.some(
				(g) => groups[g.id][i] === null && !['incomeTax', 'corporateTax', 'vat'].includes(g.id)
			)
	);
	if (partial.some(Boolean)) {
		for (const g of REVENUE_GROUPS)
			groups[g.id] = groups[g.id].map((x, i) => (partial[i] ? null : x));
		notes.push(
			`Revenue by type is not shown for ${yearText(r.years, partial)}: Eurostat leaves part of it unpublished.`
		);
	}
	return {
		revenue,
		spending: te,
		balance,
		groups,
		functions,
		sources: {
			revenue: [MAIN, ...extra],
			spending: [MAIN],
			balance: [MAIN, ...extra],
			revenueGroups: [MAIN, ...taxag],
			functions: [EXP]
		},
		flags,
		notes
	};
}

function oecdMoney(r: Reader): Money {
	const REV = 'oecd:table12_rev';
	const T11 = 'oecd:table11';
	const x = (code: string) => r.eur(REV, code);
	const sales = plus(x('P11'), x('P12'), x('P131'));
	const revenue = x('OTR');
	const groups = esaGroups({
		D2: x('D2'),
		D211: x('D211'),
		D5: x('D5'),
		D91: x('D91'),
		income: x('D51M'),
		corp: x('D51O'),
		D61: x('D61'),
		transfers: plus(x('D7'), minus(x('D9'), zeroIfMissing(x('D91'), x('D9')))),
		sales: plus(sales, x('D4'), zeroIfMissing(x('D39'), sales))
	});
	// Spending and balance from Table 12, the same vintage as revenue; Table 11's COFOG total
	// lags it (see SUM_CHECK_EXCEPTIONS).
	const EXPT = 'oecd:table12_exp';
	const BAL = 'oecd:table12_bal';
	const spending = r.eur(EXPT, 'OTE');
	const functions: Record<string, V> = {};
	const flags: Record<string, Record<string, string>> = {
		revenue: r.flags(REV, ['OTR'], 'MIO_NAC'),
		spending: r.flags(EXPT, ['OTE'], 'MIO_NAC'),
		balance: r.flags(BAL, ['B9'], 'MIO_NAC')
	};
	for (const code of [...FUNCTIONS.map((f) => f.id), ...SUB_FUNCTIONS.map((f) => f.id)]) {
		functions[code] = r.eur(T11, code);
		flags[`functions.${code}`] = r.flags(T11, [code], 'MIO_NAC');
	}
	const rate = r.rateSources(orElse(revenue, spending));
	return {
		revenue,
		spending,
		balance: r.eur(BAL, 'B9'),
		groups,
		functions,
		sources: {
			revenue: [REV, ...rate],
			spending: [EXPT, ...rate],
			balance: [BAL, ...rate],
			revenueGroups: [REV, ...rate],
			functions: [T11, ...rate]
		},
		flags,
		notes: []
	};
}

/**
 * IMF COFOG code to the Eurostat form: GF07 stays, GF071 / GF0710 -> GF0701. GF0712 is how the
 * IMF codes 07.1 (medical products), so it maps to GF0701; other level 3 codes give null.
 */
export function imfCofog(code: string): string | null {
	if (/^GF\d\d$/.test(code)) return code;
	if (code === 'GF0712') return 'GF0701';
	const m = /^GF(\d\d)(\d)(0?)$/.exec(code);
	return m && m[2] !== '0' ? `GF${m[1]}0${m[2]}` : null;
}

function imfMoney(r: Reader): Money {
	const SOO = 'imf:gfs_soo';
	const COFOG = 'imf:gfs_cofog';
	const s = (code: string) => r.eur(SOO, code);
	const notes: string[] = [];
	const G1 = s('G1');
	const G11 = s('G11');
	const G12 = s('G12');
	const G13 = s('G13');
	// G14 (other revenue) where it is missing: the rest of G1.
	const G14 = orElse(s('G14'), minus(minus(G1, plus(G11, G12)), zeroIfMissing(G13, G1)));
	// The IMF publishes no G144 (transfers n.e.c.): derive it from G14's other parts where
	// property income (G141) and sales (G142) are published; otherwise it counts as 0.
	const parts = plus(
		s('G141'),
		s('G142'),
		zeroIfMissing(s('G143'), G14),
		zeroIfMissing(s('G145'), G14)
	);
	const G144 = orElse(
		s('G144'),
		orElse(minus(G14, parts), zeroIfMissing(nulls(r.years.length), G14))
	);
	const noParts = G14.map((x, i) => x !== null && parts[i] === null);
	if (noParts.some(Boolean))
		notes.push(
			`In ${yearText(r.years, noParts)} other revenue is not broken down, so transfers received are grants only and the rest is counted in sales.`
		);
	// A split published as 0 while the other split holds the whole parent is not published.
	const G111 = s('G111');
	const unsplit = map2(
		zeroIfMissing(s('G1112'), G111),
		zeroIfMissing(s('G1111'), G111),
		(corp, inc) => (corp === 0 ? inc : NaN)
	).map(
		(inc, i) =>
			inc !== null &&
			G111[i] !== null &&
			G111[i] > 0 &&
			Math.abs((inc as number) - (G111[i] as number)) < 1e-9
	);
	const income = s('G1111').map((x, i) => (unsplit[i] ? null : x));
	const corp = s('G1112').map((x, i) => (unsplit[i] ? null : x));
	const vat = s('G11411');
	const groups: Record<RevenueGroup, V> = {
		incomeTax: income,
		corporateTax: corp,
		vat,
		otherTaxes: minus(
			G11,
			plus(zeroIfMissing(income, G11), zeroIfMissing(corp, G11), zeroIfMissing(vat, G11))
		),
		socialContributions: G12,
		transfers: plus(G13, G144),
		sales: minus(G14, G144)
	};
	const revenue = G1;
	// Spending: G2M, else expense plus net investment; then, flagged d, expense alone or COFOG
	// total outlays. The balance is never computed from those last two.
	const full = orElse(s('G2M'), plus(s('G2'), s('G31_A')));
	const expenseOnly = full.map((x, i) => x === null && s('G2')[i] !== null);
	const outlaysOnly = full.map(
		(x, i) => x === null && !expenseOnly[i] && r.eur(COFOG, 'TOTOUT')[i] !== null
	);
	const spending = orElse(full, orElse(s('G2'), r.eur(COFOG, 'TOTOUT')));
	if (expenseOnly.some(Boolean))
		notes.push(
			`The IMF publishes no total expenditure for ${yearText(r.years, expenseOnly)}: spending there is expense only (net investment in non-financial assets is not published) and the balance is not shown.`
		);
	if (outlaysOnly.some(Boolean))
		notes.push(
			`In ${yearText(r.years, outlaysOnly)} spending is total outlays from the IMF's spending by function, and the balance is not shown.`
		);
	const functions: Record<string, V> = {};
	const flags: Record<string, Record<string, string>> = {
		revenue: r.flags(SOO, ['G1'], 'MIO_NAC'),
		spending: {
			...r.flags(SOO, ['G2M'], 'MIO_NAC'),
			...flagWhere(r.years, expenseOnly, 'd'),
			...flagWhere(r.years, outlaysOnly, 'd')
		},
		balance: r.flags(SOO, ['GNLB'], 'MIO_NAC')
	};
	const groupCodes: Record<RevenueGroup, string[]> = {
		incomeTax: ['G1111'],
		corporateTax: ['G1112'],
		vat: ['G11411'],
		otherTaxes: ['G11'],
		socialContributions: ['G12'],
		transfers: ['G13'],
		sales: ['G14']
	};
	for (const [g, codes] of Object.entries(groupCodes))
		flags[`revenueGroups.${g}`] = r.flags(SOO, codes, 'MIO_NAC');
	const level3: Record<string, V[]> = {};
	for (const series of r.file.series) {
		if (series.source !== COFOG) continue;
		const code = imfCofog(series.code);
		if (code) {
			functions[code] = orElse(functions[code] ?? nulls(r.years.length), r.eur(COFOG, series.code));
			flags[`functions.${code}`] = {
				...flags[`functions.${code}`],
				...r.flags(COFOG, [series.code], 'MIO_NAC')
			};
		} else if (/^GF\d{3}[1-9]$/.test(series.code)) {
			const parent = `GF${series.code.slice(2, 4)}0${series.code[4]}`;
			(level3[parent] ??= []).push(r.eur(COFOG, series.code));
		}
	}
	// A group published only as its level-3 classes (GF0711..GF0713) is their sum, in the years
	// where the group itself is missing.
	for (const [parent, parts] of Object.entries(level3)) {
		const sum = parts.reduce((a, b) =>
			a.map((x, i) => (x === null && b[i] === null ? null : (x ?? 0) + (b[i] ?? 0)))
		);
		functions[parent] = orElse(functions[parent] ?? nulls(r.years.length), sum);
	}
	const rate = r.rateSources(orElse(revenue, spending));
	const hasCofog = Object.keys(functions).length > 0;
	return {
		revenue,
		spending,
		balance: orElse(s('GNLB'), minus(revenue, full)),
		groups,
		functions,
		sources: {
			revenue: [SOO, ...rate],
			spending: [SOO, ...(outlaysOnly.some(Boolean) ? [COFOG] : []), ...rate],
			balance: [SOO, ...rate],
			revenueGroups: [SOO, ...rate],
			functions: hasCofog ? [COFOG, ...rate] : []
		},
		flags,
		notes
	};
}

function weoMoney(r: Reader, withTaxes: boolean): Money {
	const W = 'imf:weo';
	const RS = 'oecd:rs_global';
	// Revenue only in years with spending: before that LI's WEO revenue is taxes only.
	const spending = r.eur(W, 'GGX');
	const revenue = map2(r.eur(W, 'GGR'), spending, (x) => x);
	const groups = emptyGroups(r.years.length);
	if (withTaxes) {
		const t = (code: string) => r.eur(RS, code);
		const total = t('TOTALTAX');
		groups.incomeTax = t('1100');
		groups.corporateTax = t('1200');
		groups.vat = t('5111');
		groups.socialContributions = t('2000');
		groups.otherTaxes = minus(
			total,
			plus(
				zeroIfMissing(t('1100'), total),
				zeroIfMissing(t('1200'), total),
				zeroIfMissing(t('5111'), total),
				zeroIfMissing(t('2000'), total)
			)
		);
	}
	const rate = r.rateSources(revenue);
	return {
		revenue,
		spending,
		balance: map2(r.eur(W, 'GGXCNL'), spending, (x) => x),
		groups,
		functions: {},
		sources: {
			revenue: [W, ...rate],
			spending: [W, ...rate],
			balance: [W, ...rate],
			revenueGroups: withTaxes ? [RS, ...rate] : [],
			functions: []
		},
		flags: {},
		notes: []
	};
}

/** Any level 1 function value, year by year. */
const l1Any = (fns: Record<string, V>): V => {
	const l1 = FUNCTIONS.map((f) => fns[f.id]).filter(Boolean);
	return l1.length ? l1.reduce((a, b) => orElse(a, b)) : [null];
};

const coverage = (a: V, years: boolean[]) => a.filter((x, i) => x !== null && years[i]).length;

/** Centred 3-year mean of the available values (smooths a size rounded to 0.1). */
const smooth3 = (a: V): V =>
	a.map((x, i) => {
		if (x === null) return null;
		const w = [a[i - 1], x, a[i + 1]].filter((v): v is number => v !== null && v !== undefined);
		return w.reduce((p, q) => p + q, 0) / w.length;
	});

/** "b" where a series moves by more than `limit` from one year to the next. */
const jumps = (a: V, years: number[], limit: number): Record<string, string> => {
	const out: Record<string, string> = {};
	a.forEach((x, i) => {
		const prev = a[i - 1];
		if (
			i > 0 &&
			x !== null &&
			prev !== null &&
			prev !== undefined &&
			Math.abs(x / prev - 1) > limit
		)
			out[String(years[i])] = 'b';
	});
	return out;
};

const mergeFlags = (...fs: Record<string, string>[]) => {
	const out: Record<string, string> = {};
	for (const f of fs)
		for (const [y, v] of Object.entries(f))
			out[y] = [...new Set((out[y] ?? '') + v)].sort().join('');
	return out;
};

/** Relative change above which population or average household size gets a break flag. */
export const BREAK_LIMIT = 0.05;

function denominators(r: Reader, moneyYears: boolean[], plan: string) {
	const sources: Record<string, string[]> = {};
	const flags: Record<string, Record<string, string>> = {};
	const prefer = DENOMINATOR_SOURCE[r.file.country] ?? {};
	type Cand = { v: V; source: string; code: string; unit: string };
	const pick = (name: string, a: Cand, b: Cand | null, choice?: 'eurostat' | 'weo'): V => {
		const useB =
			b !== null &&
			!isEmpty(b.v) &&
			(choice === 'weo' ||
				(choice !== 'eurostat' && coverage(b.v, moneyYears) > coverage(a.v, moneyYears)));
		const c = useB ? b : a;
		if (isEmpty(c.v)) return c.v;
		sources[name] = [...new Set([c.source, ...(c.unit === 'MIO_NAC' ? r.rateSources(c.v) : [])])];
		const f = r.flags(c.source, [c.code], c.unit);
		if (Object.keys(f).length) flags[name] = f;
		return c.v;
	};
	const E = (dataset: string, code: string, unit: string) => ({
		v: r.get(`eurostat:${dataset}`, code, unit),
		source: `eurostat:${dataset}`,
		code,
		unit
	});
	const weo = r.file.series.some(
		(s) => s.source === 'imf:weo' && ['LP', 'NGDP', 'PCPI'].includes(s.code)
	);
	const population = pick(
		'population',
		E('demo_pjan', 'POP', 'PERSON'),
		weo
			? { v: r.get('imf:weo', 'LP', 'PERSON'), source: 'imf:weo', code: 'LP', unit: 'PERSON' }
			: null,
		prefer.population
	);
	flags.population = mergeFlags(flags.population ?? {}, jumps(population, r.years, BREAK_LIMIT));
	const gdp = pick(
		'gdp',
		E('nama_10_gdp', 'B1GQ', 'MIO_EUR'),
		weo ? { v: r.eur('imf:weo', 'NGDP'), source: 'imf:weo', code: 'NGDP', unit: 'MIO_NAC' } : null,
		prefer.gdp
	);
	const priceLevel = pick('priceLevel', E('prc_ppp_ind', 'PLI_EU27_2020', 'INDEX'), null);
	const cpi = pick(
		'prices',
		E('prc_hicp_aind', 'CP00', 'INDEX'),
		weo
			? { v: r.get('imf:weo', 'PCPI', 'INDEX'), source: 'imf:weo', code: 'PCPI', unit: 'INDEX' }
			: null
	);
	// National currency per EUR behind the money: for Eurostat GFS countries the rate behind
	// MIO_EUR (GDP in national currency over GDP in EUR), else the rate build.ts converts with.
	const GDP = 'eurostat:nama_10_gdp';
	const rate =
		plan === 'eurostat'
			? map2(r.get(GDP, 'B1GQ', 'MIO_NAC'), r.get(GDP, 'B1GQ', 'MIO_EUR'), (a, b) => a / b)
			: r.rate();
	const first = moneyYears.indexOf(true);
	const lastM = moneyYears.lastIndexOf(true);
	const trim = <T>(a: T[], empty: T) => a.map((x, i) => (i >= first && i <= lastM ? x : empty));
	const raw = trim(
		map2(cpi, rate, (c, x) => c / x),
		null
	);
	const last = [...raw].reverse().find((x) => x !== null);
	const prices = last ? scale(raw, 100 / last) : raw;
	if (sources.prices && !isEmpty(prices))
		sources.prices = [
			...new Set([...sources.prices, ...(plan === 'eurostat' ? [GDP] : r.rateSources(prices))])
		];
	// Households: EU-LFS counts; elsewhere population / smoothed EU-SILC size, scaled to the
	// nearest year that has both a count and an estimate.
	const counted = scale(r.get('eurostat:lfst_hhnhtych', 'HH', 'THS_HH'), 1000);
	const size = smooth3(r.get('eurostat:ilc_lvph01', 'HH_SIZE', 'PERSON'));
	const raw_ = map2(population, size, (p, x) => p / x);
	const anchors = raw_.map((x, i) =>
		x !== null && counted[i] !== null ? (counted[i] as number) / x : null
	);
	const estimate = raw_.map((x, i) => {
		if (x === null) return null;
		let best: number | null = null;
		let dist = Infinity;
		anchors.forEach((a, j) => {
			if (a !== null && Math.abs(j - i) < dist) {
				best = a;
				dist = Math.abs(j - i);
			}
		});
		return x * (best ?? 1);
	});
	const households = orElse(counted, estimate);
	const householdsEstimated = counted.map((c, i) => c === null && estimate[i] !== null);
	const silcFlags = r.flags('eurostat:ilc_lvph01', ['HH_SIZE'], 'PERSON');
	const hhFlags = mergeFlags(
		isEmpty(counted) ? {} : r.flags('eurostat:lfst_hhnhtych', ['HH'], 'THS_HH'),
		Object.fromEntries(
			Object.entries(silcFlags).filter(([y]) => householdsEstimated[Number(y) - r.years[0]])
		),
		jumps(
			map2(population, households, (p, h) => p / h),
			r.years,
			BREAK_LIMIT
		)
	);
	if (!isEmpty(counted)) sources.households = ['eurostat:lfst_hhnhtych'];
	if (householdsEstimated.some(Boolean))
		sources.households = [
			...new Set([
				...(sources.households ?? []),
				'eurostat:ilc_lvph01',
				...(sources.population ?? [])
			])
		];
	flags.households = hhFlags;
	// Keep denominators only between the first and last year with money data.
	for (const k of Object.keys(flags))
		flags[k] = Object.fromEntries(
			Object.entries(flags[k]).filter(([y]) => {
				const i = Number(y) - r.years[0];
				return i >= first && i <= lastM;
			})
		);
	return {
		population: trim(population, null),
		households: trim(households, null),
		householdsEstimated: trim(householdsEstimated, false),
		gdp: trim(gdp, null),
		priceLevel: trim(priceLevel, null),
		prices,
		sources,
		flags
	};
}

/** Significant digits, after dropping float residue of derived sums (3e-08 becomes 0). */
function roundAll(a: V): V {
	return a.map((x) => (x === null ? null : roundSignificant(Math.abs(x) < 1e-6 ? 0 : x)));
}

export interface Built {
	country: Country;
	detail: Detail;
}

export function buildCountry(file: SourceFile, firstYear: number, lastYear: number): Built {
	const info = COUNTRIES.find((c) => c.id === file.country);
	if (!info) throw new Error(`unknown country ${file.country}`);
	const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i);
	const r = new Reader(file, years);
	const len = years.length;
	const money: Money =
		info.plan === 'eurostat'
			? eurostatMoney(r)
			: info.plan === 'oecd'
				? oecdMoney(r)
				: info.plan === 'imf'
					? imfMoney(r)
					: info.plan === 'weo' || info.plan === 'weo-rs'
						? weoMoney(r, info.plan === 'weo-rs')
						: {
								revenue: nulls(len),
								spending: nulls(len),
								balance: nulls(len),
								groups: emptyGroups(len),
								functions: {},
								sources: {},
								flags: {},
								notes: []
							};
	// Overrides: published values left out (OVERRIDES), with their note.
	const notes = [...file.notes, ...(COUNTRY_NOTES[info.id] ?? []), ...money.notes];
	for (const ov of OVERRIDES.filter((x) => x.country === info.id)) {
		const inRange = (i: number) => years[i] >= ov.years[0] && years[i] <= ov.years[1];
		const targets = ov.codes.flatMap((c) =>
			c === 'functions'
				? Object.keys(money.functions)
				: c === 'subfunctions'
					? Object.keys(money.functions).filter((k) => k.length === 6)
					: [c]
		);
		let hit = false;
		for (const t of targets) {
			const isGroup = t in money.groups;
			const a = isGroup ? money.groups[t as RevenueGroup] : money.functions[t];
			if (!a) continue;
			const b = a.map((x, i) => (inRange(i) ? null : x));
			if (b.some((x, i) => x !== a[i])) hit = true;
			if (isGroup) {
				// The money of a left-out split stays in Other taxes.
				if (['incomeTax', 'corporateTax', 'vat'].includes(t))
					money.groups.otherTaxes = money.groups.otherTaxes.map((x, i) =>
						x === null || !inRange(i) ? x : x + (a[i] ?? 0)
					);
				money.groups[t as RevenueGroup] = b;
			} else money.functions[t] = b;
		}
		if (!years.some((_, i) => inRange(i))) continue;
		if (!hit) throw new Error(`override ${info.id} ${ov.codes.join(',')} matches no data`);
		notes.push(ov.note);
	}
	// Sub-functions only in years where their function is published.
	for (const k of Object.keys(money.functions))
		if (k.length === 6) {
			const parent = money.functions[k.slice(0, 4)] ?? nulls(len);
			money.functions[k] = money.functions[k].map((x, i) => (parent[i] === null ? null : x));
		}
	const moneyYears = years.map((_, i) => money.revenue[i] !== null || money.spending[i] !== null);
	const den = denominators(r, moneyYears, info.plan);
	const groupsPresent = (id: RevenueGroup) => !isEmpty(money.groups[id]);
	const missingSplit = (['incomeTax', 'corporateTax', 'vat'] as const).filter(
		(g) =>
			!isEmpty(money.groups.otherTaxes) &&
			money.groups[g].some((x, i) => x === null && money.groups.otherTaxes[i] !== null)
	);
	if (missingSplit.length && info.plan !== 'none')
		notes.push(
			`Where ${missingSplit
				.map((g) => REVENUE_GROUPS.find((x) => x.id === g)?.label)
				.join(', ')} is not published separately, it is counted in Other taxes.`
		);
	if (r.rateSources(orElse(money.revenue, money.spending)).includes('imf:weo'))
		notes.push(
			'In years Eurostat has no exchange rate, national currency is converted at the rate implied by IMF WEO GDP in national currency and in US dollars.'
		);
	const est = den.householdsEstimated;
	if (est.some(Boolean))
		notes.push(
			`Households are estimated in ${est.every((x, i) => x || den.households[i] === null) ? 'every year' : yearText(years, est)}: population divided by the average household size (EU-SILC, a 3-year mean of the size rounded to 0.1)${est.some((x, i) => !x && den.households[i] !== null) ? ', scaled to the nearest survey count' : ''}.`
		);
	if (info.plan !== 'none' && isEmpty(den.households))
		notes.push(
			'Households are not available in the sources used, so amounts per household are not shown.'
		);
	const noGroups = REVENUE_GROUPS.every((g) => !groupsPresent(g.id));
	if (info.plan !== 'none' && !isEmpty(money.revenue)) {
		if (noGroups && isEmpty(l1Any(money.functions)))
			notes.push(
				'Only totals are published: revenue is not broken down by type, nor spending by function.'
			);
		else if (!groupsPresent('transfers') && info.plan !== 'weo-rs')
			notes.push('Non-tax revenue is not broken down into transfers and sales.');
	}
	for (const ex of SUM_CHECK_EXCEPTIONS.filter(
		(x) => x.country === info.id && x.check !== 'subfunctions'
	)) {
		const span = ex.years[0] === ex.years[1] ? `${ex.years[0]}` : `${ex.years[0]}-${ex.years[1]}`;
		notes.push(
			ex.check === 'functions'
				? `In ${span}, spending by function does not add up exactly to total spending (${ex.note ?? 'the publisher revises the two separately'}).`
				: `In ${span}, revenue by type does not add up to total revenue (${ex.note ?? ex.reason}).`
		);
	}

	const l1 = Object.fromEntries(
		FUNCTIONS.map((f) => [f.id, roundAll(money.functions[f.id] ?? nulls(len))])
	) as Record<Cofog1, Series>;
	const l2: Record<string, Series> = {};
	for (const f of SUB_FUNCTIONS) {
		const v = money.functions[f.id];
		if (v && !isEmpty(v)) l2[f.id] = roundAll(v);
	}
	const flags: Record<string, Record<string, string>> = {};
	const detailFlags: Record<string, Record<string, string>> = {};
	const allFlags: Record<string, Record<string, string>> = { ...money.flags, ...den.flags };
	for (const f of FLAG_OVERRIDES.filter((x) => x.country === info.id))
		for (const k of f.keys) allFlags[k] = mergeFlags(allFlags[k] ?? {}, { [f.year]: f.flag });
	for (const [k, v] of Object.entries(allFlags)) {
		if (Object.keys(v).length === 0) continue;
		if (/^functions\.GF\d{4}$/.test(k)) detailFlags[k] = v;
		else flags[k] = v;
	}
	const sources: Record<string, string[]> = {};
	for (const [k, v] of Object.entries({ ...money.sources, ...den.sources }))
		if (v.length) sources[k] = v;

	const country: Country = {
		id: info.id,
		name: info.name,
		method: file.method,
		money: {
			revenue: roundAll(money.revenue),
			spending: roundAll(money.spending),
			balance: roundAll(money.balance),
			revenueGroups: Object.fromEntries(
				REVENUE_GROUPS.map((g) => [g.id, roundAll(money.groups[g.id])])
			) as Record<RevenueGroup, Series>,
			functions: l1
		},
		denominators: {
			population: den.population.map((x) => (x === null ? null : Math.round(x))),
			households: den.households.map((x) => (x === null ? null : Math.round(x))),
			householdsEstimated: years.filter((_, i) => den.householdsEstimated[i]),
			gdp: roundAll(den.gdp),
			priceLevel: roundAll(den.priceLevel),
			prices: roundAll(den.prices)
		},
		sources,
		flags,
		notes
	};
	const detail: Detail = {
		id: info.id,
		firstYear,
		functions: l2,
		sources: Object.keys(l2).length ? (sources.functions ?? []) : [],
		flags: detailFlags
	};
	return { country, detail };
}

/** Last year with any revenue or spending figure across the source files. */
export function lastMoneyYear(files: SourceFile[]): number {
	const MONEY = /^(eurostat:gov_10a_main|eurostat:gov_10a_exp|oecd:table1|imf:gfs|imf:weo$)/;
	let last = FIRST_YEAR;
	for (const f of files)
		for (const s of f.series) {
			if (!MONEY.test(s.source) || s.unit === 'PERSON' || s.unit === 'INDEX') continue;
			if (s.source === 'imf:weo' && !['GGR', 'GGX'].includes(s.code)) continue;
			for (const y of Object.keys(s.values)) last = Math.max(last, Number(y));
		}
	return last;
}

export function buildAll(
	files: SourceFile[],
	generated: string
): { summary: Summary; details: Detail[] } {
	const order = new Map(COUNTRIES.map((c, i) => [c.id, i]));
	const sorted = [...files].sort(
		(a, b) => (order.get(a.country) ?? 0) - (order.get(b.country) ?? 0)
	);
	const lastYear = lastMoneyYear(files);
	const built = sorted.map((f) => buildCountry(f, FIRST_YEAR, lastYear));
	return {
		summary: {
			generated,
			firstYear: FIRST_YEAR,
			lastYear,
			revenueGroups: REVENUE_GROUPS.map((g) => ({ id: g.id, label: g.label })),
			functions: FUNCTIONS.map((f) => ({ id: f.id, label: f.label })),
			subFunctions: SUB_FUNCTIONS,
			methodNotes: METHOD_NOTES,
			countries: built.map((b) => b.country)
		},
		details: built.map((b) => b.detail)
	};
}

// ---- Sum checks ---------------------------------------------------------------------------

export interface Issue {
	country: string;
	check: Check;
	year: number;
	detail: string;
}

/**
 * Within TOLERANCE of `base`, or within the rounding of the parts: publishers round each value
 * to 0.1 million, so `parts` values can be off by up to 0.05 each.
 */
const close = (sum: number, total: number, base = Math.abs(total), parts = 1) =>
	Math.abs(sum - total) <= Math.max(TOLERANCE * base, 0.05 * Math.max(parts, 1));

export function sumIssues(country: Country, detail: Detail, firstYear: number): Issue[] {
	const out: Issue[] = [];
	const m = country.money;
	const issue = (check: Check, i: number, text: string) =>
		out.push({ country: country.id, check, year: firstYear + i, detail: text });
	m.revenue.forEach((rev, i) => {
		const groups = Object.values(m.revenueGroups).map((g) => g[i]);
		if (rev !== null && groups.some((g) => g !== null)) {
			const sum = groups.reduce<number>((a, g) => a + (g ?? 0), 0);
			if (!close(sum, rev)) issue('revenueGroups', i, `groups ${sum.toFixed(1)} vs revenue ${rev}`);
		}
		const sp = m.spending[i];
		const bal = m.balance[i];
		if (rev !== null && sp !== null && bal !== null && !close(rev - sp, bal, Math.abs(rev)))
			issue('balance', i, `revenue - spending ${(rev - sp).toFixed(1)} vs balance ${bal}`);
	});
	m.spending.forEach((sp, i) => {
		const fns = Object.values(m.functions).map((f) => f[i]);
		if (sp !== null && fns.some((f) => f !== null)) {
			const sum = fns.reduce<number>((a, f) => a + (f ?? 0), 0);
			if (!close(sum, sp)) issue('functions', i, `functions ${sum.toFixed(1)} vs spending ${sp}`);
		}
	});
	for (const f of FUNCTIONS) {
		const subs = Object.entries(detail.functions).filter(([k]) => k.startsWith(f.id));
		m.functions[f.id].forEach((total, i) => {
			const vals = subs.map(([, v]) => v[i]);
			if (total === null || vals.every((v) => v === null)) return;
			const sum = vals.reduce<number>((a, v) => a + (v ?? 0), 0);
			const parts = vals.filter((v) => v !== null).length + 1;
			if (!close(sum, total, Math.abs(total), parts))
				issue('subfunctions', i, `${f.id}: sub-functions ${sum.toFixed(1)} vs ${total}`);
		});
	}
	return out;
}

/** Issues not covered by an exception, and exceptions that cover no issue. */
export function unexplained(issues: Issue[], exceptions = SUM_CHECK_EXCEPTIONS) {
	const covers = (e: SumCheckException, i: Issue) =>
		e.country === i.country && e.check === i.check && i.year >= e.years[0] && i.year <= e.years[1];
	return {
		issues: issues.filter((i) => !exceptions.some((e) => covers(e, i))),
		stale: exceptions.filter((e) => !issues.some((i) => covers(e, i)))
	};
}

// ---- Output formatting --------------------------------------------------------------------
// Compact JSON (one series per line) keeps summary.json under the 300 KB budget and readable in
// diffs; data/ is excluded from Prettier.

const line = (v: unknown) => JSON.stringify(v);

export function formatSummary(s: Summary): string {
	const country = (c: Country) => {
		const rows: string[] = [
			`"id":${line(c.id)},"name":${line(c.name)},"method":${line(c.method)},`,
			`"money":{"revenue":${line(c.money.revenue)},`,
			`"spending":${line(c.money.spending)},`,
			`"balance":${line(c.money.balance)},`,
			`"revenueGroups":{`,
			...Object.entries(c.money.revenueGroups).map(
				([k, v], i, a) => `${line(k)}:${line(v)}${i < a.length - 1 ? ',' : ''}`
			),
			`},"functions":{`,
			...Object.entries(c.money.functions).map(
				([k, v], i, a) => `${line(k)}:${line(v)}${i < a.length - 1 ? ',' : ''}`
			),
			`}},"denominators":{`,
			...Object.entries(c.denominators).map(
				([k, v], i, a) => `${line(k)}:${line(v)}${i < a.length - 1 ? ',' : ''}`
			),
			`},"sources":${line(c.sources)},`,
			`"flags":${line(c.flags)},`,
			`"notes":${line(c.notes)}`
		];
		return `{\n${rows.join('\n')}\n}`;
	};
	const { countries, ...head } = s;
	const top = JSON.stringify(head).slice(0, -1);
	return `${top},"countries":[\n${countries.map(country).join(',\n')}\n]}\n`;
}

export function formatDetail(d: Detail): string {
	const fns = Object.entries(d.functions).map(([k, v]) => `${line(k)}:${line(v)}`);
	return `{"id":${line(d.id)},"firstYear":${d.firstYear},"functions":{\n${fns.join(',\n')}\n},"sources":${line(d.sources)},"flags":${line(d.flags)}}\n`;
}
