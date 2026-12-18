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
//   100 in the country's last year with a value (denominators.pricesBase). Today's euros (euros
//   of pricesBase) = value x 100 / prices[y]: deflated in national currency and converted at
//   the base year's rate, so exchange-rate moves don't count as real.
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
//     whole parent, either way round (SM: G1112 = 0, G1111 = G111), is treated as not
//     published; a split not published at all is null and leaves the other as it is.
//   A split (incomeTax, corporateTax, vat) that is not published stays null and its money stays
//   in otherTaxes, so the groups still add up to total revenue; a split an override leaves out
//   moves to otherTaxes even where otherTaxes is otherwise null. No group is shown in a year
//   without total revenue.
// - Spending: ESA TE / OECD Table 12 OTE; GFSM G2M (expense + net investment in non-financial
//   assets), else G2 + G31_A, else G2 or COFOG TOTOUT alone (flagged d). Balance: ESA B9 (the
//   EDP notification B9 where gov_10a_main has none, and then revenue = TE + B9); GFSM GNLB; UK
//   Table 12 B9; WEO GGXCNL. LI: the national Finanzstatistik, unconsolidated (etabMoney).
// - COFOG: level 1 GF01..GF10 and level 2 GF0101..GF1009. IMF codes are mapped: GF071 and GF0140
//   style (two-digit function, one-digit group, optional trailing 0) become GF0701 and GF0104;
//   GF0712, the IMF's code for 07.1, becomes GF0701; other level 3 codes only fill a missing
//   group as their sum. Sub-functions are dropped in years without their function.
// - Revenue layers (detail files; docs "Revenue layers"): bases refine the revenue groups, so
//   taxIncome + taxGoods + taxProperty = incomeTax + corporateTax + vat + otherTaxes,
//   the contribution bases = socialContributions, salesFees + propertyIncome = sales and
//   grants = transfers. taxIncome is D51 / G111, taxGoods D21 - D214C / G114 + G115, and
//   taxProperty the rest of taxes (D29 + D59 + D91 + D214C / G112 + G113 + G116). Items: the
//   summary's income tax, corporate tax and VAT; excise D214A + D212 / G1142 + G115; property
//   D29A + D59A + D91 + D214C / G113; payroll D29C / G112; from the EU D7REC_S212 + D9REC_S212;
//   each base's residual item (incomeOther, goodsOther, taxOther, grantsOther) takes the rest.
//   Employers' contributions D611 + D612 / G1212 + G1222 + G1223 (UK D611 + D612_D614),
//   households' D613 / G1211 + G1213 + G1221, other contributions the rest of D61 / G12.
// - Spending by economic type (detail files): ESA gov_10a_exp and OECD Table 11 by COFOG level
//   1 and in total: staff D1, purchases P2_D29_D5_D8 (DK P2 + D29_D5_D8; UK OTE minus the
//   listed transactions, as Table 11 lists no D29, D5, D8), subsidies D3,
//   interest D4, benefits D62_D632 (UK D62 + D632), transfers D7 + D9, investment OP5ANP (UK P5
//   + NP). A blank cell is a zero where the function has types that year.
// - Denominators: population, GDP and the consumer price index each come from one source per
//   country: Eurostat, unless the IMF WEO covers more of the years with money data, or
//   DENOMINATOR_SOURCE says otherwise. Households are EU-LFS counts; where there is none,
//   population / EU-SILC average household size (a centred 3-year mean of the rounded size),
//   spliced to the nearest counted year and flagged as estimated. Countries without EU-LFS
//   counts use national counts and sizes the same way (HOUSEHOLD_RULES). Denominators are kept only in
//   the years between the first and last year with money data.
// - Breaks: population and households get a "b" flag where the population or the average
//   household size moves more than 5 % in a year; BREAKS adds known breaks, each with its note.
import {
	COUNTRIES,
	ECON_TYPES,
	FUNCTIONS,
	REVENUE_BASES,
	REVENUE_GROUPS,
	REVENUE_ITEMS,
	SUB_FUNCTIONS,
	type Cofog1,
	type EconType,
	type Plan,
	type Country,
	type Detail,
	type RevenueBase,
	type RevenueGroup,
	type RevenueItem,
	type Series,
	type SourceFile,
	type SourceSeries,
	type Summary
} from './schema.ts';

const FIRST_YEAR = 1995;
/** Revenue groups split out of taxes; where one is not published its money stays in otherTaxes. */
const SPLITS: readonly RevenueGroup[] = ['incomeTax', 'corporateTax', 'vat'];
/** Relative tolerance of the sum checks. */
const TOLERANCE = 0.005;
/**
 * Within TOLERANCE of `base`, or within the rounding of the parts: publishers round each value
 * to 0.1 million, so `parts` values can be off by up to 0.05 each.
 */
const close = (sum: number, total: number, base = Math.abs(total), parts = 1) =>
	Math.abs(sum - total) <= Math.max(TOLERANCE * base, 0.05 * Math.max(parts, 1));

/** COFOG level 2 codes of a level 1 function. */
const groupsOf = (fn: string) => SUB_FUNCTIONS.filter((g) => g.id.startsWith(fn)).map((g) => g.id);

/**
 * A function whose published sub-functions (`subs`, every COFOG group of it, null where missing)
 * add up to less than it while some groups are missing that year: IMF COFOG then publishes only
 * some groups. Not a sum-check failure.
 */
function partialL2(total: number | null, subs: (number | null)[]): boolean {
	if (total === null || !subs.some((v) => v === null) || subs.every((v) => v === null))
		return false;
	const sum = subs.reduce<number>((a, v) => a + (v ?? 0), 0);
	return (
		sum < total && !close(sum, total, Math.abs(total), subs.filter((v) => v !== null).length + 1)
	);
}
/**
 * Significant digits kept in the output, population and households included (rounding error at
 * most 0.05 %, well inside the sum checks' 0.5 %).
 */
const SIGNIFICANT_DIGITS = 4;

type Check =
	| 'revenueGroups'
	| 'functions'
	| 'subfunctions'
	| 'balance'
	| 'revenueBases'
	| 'revenueItems'
	| 'types';

interface SumCheckException {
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
 * on any failure not listed here and on any entry that no longer matches a failure. Functions are
 * checked against their own source's COFOG total (gov_10a_exp TOTAL, OECD Table 11 total, IMF
 * TOTOUT); where that total differs from total spending, a generated note says so.
 */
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
	e(
		'AL',
		'functions',
		2007,
		2010,
		'IMF COFOG functions add up to 1-2 % less than total outlays (TOTOUT, equal to G2M)',
		'the IMF publishes functions that add up to 1-2 % less than its total outlays'
	),
	e(
		'BY',
		'functions',
		2004,
		2006,
		'IMF COFOG functions differ from total outlays (TOTOUT) by up to 1 %',
		'the IMF publishes functions that differ from its total outlays by up to 1 %'
	),
	e(
		'SM',
		'subfunctions',
		2003,
		2003,
		'IMF GFS_COFOG economic affairs groups add up to 9 % more than the function'
	)
];

/** Why the functions' own COFOG total differs from total spending, by plan (page note). */
const COFOG_GAP: Partial<Record<Plan, string>> = {
	eurostat:
		"Eurostat's spending by function adds up to its own COFOG total, which is revised separately from total spending",
	oecd: "the OECD's spending by function is an older release than total spending",
	imf: "the IMF's spending by function adds up to its own total outlays, which differ from total spending",
	etab: "the Finanzstatistik's spending by function differs from its total spending"
};

/**
 * Published values left out because the source is wrong or not comparable, found in the
 * December 2026 verification (data/sources/verification/<ISO2>.md). `codes` are output keys:
 * 'functions' (every COFOG level 1 and 2 code), 'subfunctions' (level 2 only), a COFOG code, or
 * a revenue group id. `years` is inclusive; a null end means every later year.
 */
interface Override {
	country: string;
	codes: string[];
	years: [number, number | null];
	note: string;
}
const o = (country: string, codes: string[], from: number, to: number | null, note: string) => ({
	country,
	codes,
	years: [from, to] as [number, number | null],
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
		null,
		'San Marino has no VAT: its single-stage import tax (imposta monofase) is counted in Other taxes.'
	),
	o(
		'BA',
		['vat'],
		1995,
		null,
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

/**
 * Breaks and definition changes the publishers do not flag: each adds a "b" flag in `year` to
 * `keys` (as in Country.flags) and its note to the page.
 */
interface Break {
	country: string;
	year: number;
	keys: string[];
	/** The note, or a function giving it from the country's source file. */
	note: string | ((r: Reader) => string);
}
const BY_CLASSIFICATION =
	'In 2014-2015 spending moves between general public services and housing (classification).';
export const BREAKS: Break[] = [
	{
		country: 'UK',
		year: 2011,
		keys: ['households'],
		note: '2011: the ONS household estimates change definition, so earlier years are not fully comparable.'
	},
	{
		country: 'UA',
		year: 2014,
		keys: ['households'],
		note: 'From 2014 the household figures exclude Crimea, Sevastopol and the occupied parts of Donbas.'
	},
	{
		country: 'GE',
		year: 2014,
		keys: ['households'],
		note: (r) => {
			// Eurostat's population on 1 January 2014 (before the census) and 2015 (after it).
			const pop = r.get('eurostat:demo_pjan', 'POP', 'PERSON');
			const at = (y: number) => pop[r.years.indexOf(y)] ?? null;
			const [before, after] = [at(2014), at(2015)];
			const gap =
				before !== null && after !== null
					? `about ${Math.round((before / after - 1) * 100)} % above`
					: 'above';
			return `Households before 2014 are estimated from the population estimate before the 2014 census, which is ${gap} the population the census found, so they are not comparable with 2014 onwards.`;
		}
	},
	{
		country: 'MD',
		year: 2014,
		keys: ['households'],
		note: 'Household sizes before 2014 are on the resident-population basis, from 2014 on the usual-resident basis (a break).'
	},
	{
		country: 'AT',
		year: 1997,
		keys: ['revenueGroups.sales', 'functions.GF05', 'functions.GF06'],
		note: '1997: municipal enterprises (waste, water, housing) left general government, so sales, environmental protection and housing drop; this is not a spending cut.'
	},
	{
		country: 'HR',
		year: 1998,
		keys: ['revenueGroups.vat', 'revenueGroups.otherTaxes'],
		note: 'VAT was introduced in January 1998; before that, sales tax is counted in Other taxes.'
	},
	{
		country: 'FR',
		year: 2014,
		keys: ['households'],
		note: 'The household count covers metropolitan France only until 2013 and adds the overseas departments from 2014.'
	},
	{
		country: 'IE',
		year: 2015,
		keys: ['gdp'],
		note: 'GDP is inflated by multinational companies, sharply from 2015. Irish authorities use modified gross national income (GNI*), about 55-60 % of GDP, so ratios to GDP understate the size of government.'
	},
	{
		country: 'IT',
		year: 1998,
		keys: [
			'revenueGroups.corporateTax',
			'revenueGroups.otherTaxes',
			'revenueGroups.socialContributions'
		],
		note: '1998: the regional tax on productive activities (IRAP) replaced local income tax and health contributions, so money moves from corporate tax and social contributions to Other taxes.'
	},
	{
		country: 'NL',
		year: 2006,
		keys: ['functions.GF07', 'revenueGroups.socialContributions'],
		note: '2006: the health insurance reform (Zvw) brought basic health insurance into government, raising health spending and social contributions.'
	},
	{
		country: 'SK',
		year: 2013,
		keys: ['functions.GF07', 'functions.GF10'],
		note: 'Health and social protection before 2013 are not comparable with later years (reclassification).'
	},
	{
		country: 'SI',
		year: 1999,
		keys: ['revenueGroups.vat', 'revenueGroups.otherTaxes'],
		note: 'VAT was introduced on 1 July 1999; before that, sales tax is counted in Other taxes.'
	},
	{
		country: 'ES',
		year: 2001,
		keys: ['functions.GF0702', 'functions.GF0703'],
		note: 'Before 2001, hospital services are counted under outpatient services.'
	},
	{
		country: 'SE',
		year: 1998,
		keys: ['revenueGroups.socialContributions', 'revenueGroups.otherTaxes'],
		note: "Most employers' social fees (arbetsgivaravgifter) are taxes on production in ESA 2010, so they are in Other taxes, not social contributions; the 1998 pension reform moved more of them there."
	},
	{
		country: 'TR',
		year: 2018,
		keys: ['functions.GF1002', 'functions.GF1003'],
		note: 'From 2018, survivors’ pensions are a separate line rather than part of old age.'
	},
	{
		country: 'GE',
		year: 2008,
		keys: ['revenueGroups.incomeTax', 'revenueGroups.socialContributions'],
		note: '2008: the social tax was abolished and merged into personal income tax.'
	},
	{
		country: 'MD',
		year: 2014,
		keys: ['functions.GF0702', 'functions.GF0703', 'functions.GF0704'],
		note: 'Before 2014 nearly all health spending is under public health services.'
	},
	{
		country: 'BY',
		year: 2014,
		keys: ['functions.GF01', 'functions.GF06'],
		note: BY_CLASSIFICATION
	},
	{
		country: 'BY',
		year: 2015,
		keys: ['functions.GF01', 'functions.GF06'],
		note: BY_CLASSIFICATION
	},
	{
		country: 'XK',
		year: 2020,
		keys: ['functions.GF04'],
		note: '2020: classification break in economic affairs.'
	},
	{
		country: 'XK',
		year: 2023,
		keys: ['functions.GF02', 'functions.GF09'],
		note: '2023: classification breaks in defence and education.'
	},
	{
		country: 'SM',
		year: 2021,
		keys: ['revenueGroups.incomeTax', 'revenueGroups.corporateTax', 'revenueGroups.otherTaxes'],
		note: 'Corporate tax is published separately only from 2021; before that, income taxes are counted in Other taxes.'
	},
	{
		country: 'RS',
		year: 2013,
		keys: ['revenue', 'spending', 'revenueGroups.sales'],
		note: 'From 2013 the IMF data cover a wider set of government units: revenue and spending levels are not comparable with 2012 and earlier; the balance is.'
	},
	{
		country: 'LI',
		year: 2014,
		keys: ['revenueGroups.incomeTax', 'revenueGroups.otherTaxes'],
		note: '2014: the OECD moves money from Other taxes into income tax on people, probably a reclassification after the 2011 tax law.'
	}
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
	BG: [
		'Bulgaria adopted the euro on 1 January 2026.',
		'2007: foreign economic aid includes a one-off of about €0.9 billion, most likely a debt write-off.'
	],
	HR: [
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
		'Income tax on people includes the CSG and CRDS social levies, so it is far larger than the impôt sur le revenu; the 1998 shift from social contributions to income tax is the CSG reform.'
	],
	DE: [
		'1995: spending includes the Treuhand debt assumption (about €119 billion, a capital transfer), so the deficit is 9.4 % of GDP.'
	],
	GR: ['Economic affairs includes bank recapitalisation in 2012-2015 (€30.6 billion in 2013).'],
	IE: [
		'2024: transfers received and the surplus include the one-off €14.2 billion Apple state-aid recovery, recorded as a capital transfer.'
	],
	IT: [
		'Housing in 2020-2023 includes the Superbonus building tax credits, recorded as capital transfers.'
	],
	LT: [
		'1997: general public services and the deficit include the restitution of Soviet-era savings.'
	],
	LU: [
		'About 47 % of the people working in Luxembourg live abroad: they pay Luxembourg taxes and receive some benefits but are not in its population, so amounts per person are high.'
	],
	NL: [
		'1995: housing includes the one-off settlement with housing corporations (bruteringsoperatie), so the deficit is 8.7 % of GDP.'
	],
	PL: [
		'1996: transfers received and economic affairs include a one-off capital transfer of €4.4 billion.'
	],
	RO: [
		'Population has census breaks in 2002 and 2008.',
		'The household count repeats the same survey value in 2014-2016.'
	],
	SK: [
		'Every year of spending by function is provisional.',
		'2023: defence includes the donation of fighter jets and air defence systems to Ukraine (military defence negative, foreign military aid €1.5 billion).'
	],
	SI: ['1995: general public services include one-off transfers (deficit 8.1 % of GDP).'],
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
		'Households are the ONS Labour Force Survey estimates (April-June, families and households), for the whole series: Eurostat stopped collecting UK household survey data after 2019. The ONS reweighted its 2020 and 2021 estimates for the pandemic.'
	],
	TR: [
		'Sales, fees and property income includes property income and miscellaneous revenue; it jumps in 2023.',
		'TÜİK’s headline general government balance (ESA 2010) differs from these IMF GFS figures.'
	],
	GE: [
		'Economic affairs is negative in 2005-2007: sales of non-financial assets (privatisation, land) are netted against it.'
	],
	MD: [
		'Population is the IMF WEO usual-resident series; Eurostat’s series counts long-term emigrants until 2013.'
	],
	UA: [
		'From 2014 the figures exclude Crimea, Sevastopol and the occupied parts of Donbas, and from 2022 all territory occupied by Russia.',
		'From 2022, transfers received are mainly foreign grants, and defence excludes weapons donated in kind.',
		'Early-2000s IMF GFS figures differ from the IMF WEO compilation.',
		'Population after 1 January 2022 is left out: the IMF counts it as an estimate.'
	],
	AL: [
		'2016: IMF income tax data are incomplete; the Ministry of Finance reports revenue of 407.0 billion ALL against the IMF’s 389.5 billion.'
	],
	BY: [
		'IMF COFOG puts most health spending under public health services and most social protection, pensions included, under not elsewhere classified, so these sub-functions are not comparable with other countries.'
	],
	XK: [
		'2022: IMF spending is 172 million above the Ministry of Finance figure, so the deficit is about 2 points of GDP larger.',
		'Population falls 9 % in 2023 because the IMF series moves to the 2024 census basis without revising earlier years.'
	],
	SM: [
		'San Marino publishes no general government accounts of its own; national figures cover central government only.'
	],
	AD: [
		'Figures are consolidated (transfers between levels of government are counted once), so they are lower than the IMF Article IV totals.'
	],
	RS: ['Grants received are negative in 2013-2014 in the IMF source.'],
	MK: [
		'The IMF publishes no figures for 2008-2012.',
		'Population and GDP are IMF WEO series, consistent with the IMF fiscal data.'
	],
	ME: ['Figures for 2002-2005, before independence, may not be comparable with 2006 onwards.'],
	LI: [
		'Figures are not consolidated: transfers between the Land, the municipalities and social insurance count in both revenue and spending, so both are larger than on the consolidated definition the other countries use (by 10-22 %), and the current transfers received are in Sales, fees and property income. The balance is not affected.',
		'2012: spending includes the recapitalisation of the state staff pension fund; 2020 corporate tax includes a one-time tax effect.'
	]
};

/** Notes on the method that apply to every country (Summary.methodNotes). */
export const METHOD_NOTES = [
	'General government: central, state and local government and social security funds, consolidated. National budget figures in the news often cover the central state budget alone, on a cash basis.',
	'Amounts are converted to euros at each year’s market rate (ECU before 1999, also for euro members before they adopted the euro), so national euro figures for those years differ. Today’s euros adjust for consumer prices in national currency and convert at the rate of the country’s latest year with consumer prices, so exchange-rate moves do not count as real change.',
	'Countries from IMF GFS (GFSM 2014) leave out some own-account output that ESA 2010 counts on both sides: their revenue and spending are 1-3 % lower and their sales 13-25 % lower than for an ESA 2010 country with the same finances; the balance is the same. IMF COFOG may also count long-term care under health rather than social protection.',
	'Defence by function (COFOG) is narrower than NATO’s definition of defence spending.',
	'Each figure is the latest release at retrieval; a national release may be newer or older.',
	'Households are counted by the EU Labour Force Survey, whose counts have breaks (most in 2021), or, for countries outside it, by the national statistics office (a survey, census or register; register counts are marked d). A break (b) is also marked where the population or the average household size moves by more than 5 % in a year.'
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
const map2 = (a: V, b: V, f: (x: number, y: number) => number): V =>
	a.map((x, i) => (x === null || b[i] === null ? null : f(x, b[i] as number)));
const plus = (...xs: V[]): V => xs.reduce((a, b) => map2(a, b, (x, y) => x + y));
const minus = (a: V, b: V): V => map2(a, b, (x, y) => x - y);
const orElse = (a: V, b: V): V => a.map((x, i) => x ?? b[i]);
/** Missing values count as zero where the base `like` has data. */
const zeroIfMissing = (a: V, like: V): V => a.map((x, i) => (like[i] === null ? null : (x ?? 0)));
/** `total` minus its published parts (a missing part counts as zero). */
const rest = (total: V, ...parts: V[]): V =>
	minus(total, plus(...parts.map((p) => zeroIfMissing(p, total))));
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

const mergeFlags = (...fs: Record<string, string>[]) => {
	const out: Record<string, string> = {};
	for (const f of fs)
		for (const [y, v] of Object.entries(f))
			out[y] = [...new Set((out[y] ?? '') + v)].sort().join('');
	return out;
};
/** The flags of `f` in the years where `pick` is true (the years its series supplied the value). */
const flagsIn = (years: number[], f: Record<string, string>, pick: boolean[]) =>
	Object.fromEntries(Object.entries(f).filter(([y]) => pick[years.indexOf(Number(y))]));
/** Years where `a` has no value and `b` has one: where orElse(a, b) takes `b`. */
const fills = (a: V, b: V) => a.map((x, i) => x === null && b[i] !== null);
/** Years where `a` has a value. */
const has = (a: V) => a.map((x) => x !== null);

class Reader {
	file: SourceFile;
	years: number[];
	private index = new Map<string, SourceSeries>();
	/** Eurostat's national currency per EUR, the WEO-implied rate, and rate() (both combined). */
	private estatRate: V;
	private weoRate: V;
	private nacPerEur: V;
	constructor(file: SourceFile, years: number[]) {
		this.file = file;
		this.years = years;
		for (const s of file.series) {
			const key = `${s.source}|${s.code}|${s.unit}`;
			if (!this.index.has(key)) this.index.set(key, s);
		}
		// Eurostat's annual average, else the rate implied by IMF WEO GDP in national currency and
		// in USD, times Eurostat's USD per EUR.
		this.estatRate = this.get('eurostat:ert_bil_eur_a', `EUR_${file.currency}`, 'NAC_PER_EUR');
		this.weoRate = map2(
			map2(
				this.get('imf:weo', 'NGDP', 'MIO_NAC'),
				this.get('imf:weo', 'NGDPD', 'MIO_USD'),
				(nac, usd) => nac / usd
			),
			this.get('eurostat:ert_bil_eur_a', 'EUR_USD', 'NAC_PER_EUR'),
			(a, b) => a * b
		);
		this.nacPerEur =
			file.currency === 'EUR' ? years.map(() => 1) : orElse(this.estatRate, this.weoRate);
	}
	find(source: string, code: string, unit: string) {
		return this.index.get(`${source}|${code}|${unit}`);
	}
	get(source: string, code: string, unit: string): V {
		const s = this.find(source, code, unit);
		if (!s) return nulls(this.years.length);
		return this.years.map((y) => s.values[y] ?? null);
	}
	flags(source: string, codes: string[], unit: string): Record<string, string> {
		const [first, last] = [this.years[0], this.years[this.years.length - 1]];
		return mergeFlags(
			...codes.map((code) =>
				Object.fromEntries(
					Object.entries(this.find(source, code, unit)?.flags ?? {}).filter(
						([y]) => Number(y) >= first && Number(y) <= last
					)
				)
			)
		);
	}
	/** National currency per EUR. */
	rate(): V {
		return this.nacPerEur;
	}
	/** Sources behind rate() in the years where `values` has data. */
	rateSources(values: V): string[] {
		if (this.file.currency === 'EUR') return [];
		const usesWeo = values.some(
			(v, i) => v !== null && this.estatRate[i] === null && this.weoRate[i] !== null
		);
		return ['eurostat:ert_bil_eur_a', ...(usesWeo ? ['imf:weo'] : [])];
	}
	eur(source: string, code: string): V {
		return map2(this.get(source, code, 'MIO_NAC'), this.nacPerEur, (x, r) => x / r);
	}
}

interface Money {
	revenue: V;
	spending: V;
	balance: V;
	groups: Record<RevenueGroup, V>;
	functions: Record<string, V>; // level 1 and 2
	/** The functions' own source's COFOG total (gov_10a_exp TOTAL, Table 11 total, IMF TOTOUT). */
	cofogTotal: V;
	/** Inputs of the revenue layers (null when the plan has none). */
	layers: Layers | null;
	/** Spending by economic type, by COFOG level 1 id or 'total' (null when not published). */
	types: Record<string, Record<EconType, V>> | null;
	sources: Record<string, string[]>;
	flags: Flags;
	notes: string[];
}

/**
 * What a plan publishes below the revenue groups, million EUR, null where not published. The
 * bases and residual items are derived from these and the groups in revenueLayers().
 */
interface Layers {
	taxIncome: V;
	taxGoods: V;
	excise: V;
	property: V;
	payroll: V;
	employers: V;
	households: V;
	propertyIncome: V;
	fromEU: V;
	sources: string[];
}

type Flags = Record<string, Record<string, string>>;

const emptyGroups = (len: number) =>
	Object.fromEntries(REVENUE_GROUPS.map((g) => [g.id, nulls(len)])) as Record<RevenueGroup, V>;

const emptyMoney = (len: number): Money => ({
	revenue: nulls(len),
	spending: nulls(len),
	balance: nulls(len),
	groups: emptyGroups(len),
	functions: {},
	cofogTotal: nulls(len),
	layers: null,
	types: null,
	sources: {},
	flags: {},
	notes: []
});

const ALL_COFOG = [...FUNCTIONS, ...SUB_FUNCTIONS].map((f) => f.id);

/** COFOG levels 1 and 2 from a source that uses the Eurostat codes, with their flags. */
function cofogFrom(r: Reader, source: string, unit: string, get: (code: string) => V) {
	const functions: Record<string, V> = {};
	const flags: Flags = {};
	for (const code of ALL_COFOG) {
		functions[code] = get(code);
		flags[`functions.${code}`] = r.flags(source, [code], unit);
	}
	return { functions, flags };
}

/** Flags of each revenue group: those of the source codes it is built from. */
const groupFlags = (
	r: Reader,
	source: string,
	unit: string,
	codes: Partial<Record<RevenueGroup, string[]>>
): Flags =>
	Object.fromEntries(
		Object.entries(codes).map(([g, c]) => [`revenueGroups.${g}`, r.flags(source, c, unit)])
	);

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
		otherTaxes: rest(plus(base, zeroIfMissing(p.D91, base)), p.D211, p.income, p.corp),
		socialContributions: p.D61,
		transfers: p.transfers,
		sales: p.sales
	};
}

/** A series summed over its parts, a missing part counting as zero, null where all are missing. */
const sumSome = (...xs: V[]): V =>
	xs[0].map((_, i) =>
		xs.every((x) => x[i] === null) ? null : xs.reduce((a, x) => a + (x[i] ?? 0), 0)
	);

/**
 * Spending by economic type for each COFOG level 1 function and the total, from `get(prefix)`
 * (the type's series for that function). A blank cell is a structural zero in a year where the
 * function has any type; a year with none has no types.
 */
function typesFrom(
	prefixes: Record<string, string>,
	get: (prefix: string) => Record<EconType, V>
): Record<string, Record<EconType, V>> {
	const out: Record<string, Record<EconType, V>> = {};
	for (const [id, prefix] of Object.entries(prefixes)) {
		const t = get(prefix);
		const any = sumSome(...ECON_TYPES.map((x) => t[x.id]));
		out[id] = Object.fromEntries(
			ECON_TYPES.map((x) => [x.id, zeroIfMissing(t[x.id], any)])
		) as Record<EconType, V>;
	}
	return out;
}
const fnPrefixes = (total: string) =>
	Object.fromEntries([...FUNCTIONS.map((f) => [f.id, f.id]), ['total', total]]);

function eurostatMoney(r: Reader): Money {
	const MAIN = 'eurostat:gov_10a_main';
	const m = (code: string) => r.get(MAIN, code, 'MIO_EUR');
	const t = (code: string) => r.get('eurostat:gov_10a_taxag', code, 'MIO_EUR');
	const sales = m('P11_P12_P131');
	// D9REC - D91REC where D92_D99REC is missing; a missing D91REC counts as zero, as for the OECD.
	const otherTransfers = rest(m('D9REC'), m('D91REC'));
	const groups = esaGroups({
		D2: m('D2REC'),
		D211: m('D211REC'),
		D5: m('D5REC'),
		D91: m('D91REC'),
		income: orElse(m('D51A_C1REC'), t('D51A_C1')),
		corp: orElse(m('D51B_C2REC'), t('D51B_C2')),
		D61: m('D61REC'),
		transfers: plus(m('D7REC'), orElse(m('D92_D99REC'), otherTransfers)),
		sales: plus(sales, m('D4REC'), zeroIfMissing(m('D39REC'), sales))
	});
	const EXP = 'eurostat:gov_10a_exp';
	const cofog = cofogFrom(r, EXP, 'MIO_EUR', (code) => r.get(EXP, code, 'MIO_EUR'));
	const functions = cofog.functions;
	const TAXAG = 'eurostat:gov_10a_taxag';
	const y = r.years;
	// Each group's flags come from the series that supplied its value that year.
	const split = (main: string, alt: string) =>
		mergeFlags(
			r.flags(MAIN, [main], 'MIO_EUR'),
			flagsIn(y, r.flags(TAXAG, [alt], 'MIO_EUR'), fills(m(main), t(alt)))
		);
	const d9 = fills(m('D92_D99REC'), otherTransfers);
	const flags: Flags = {
		revenue: r.flags(MAIN, ['TR'], 'MIO_EUR'),
		spending: r.flags(MAIN, ['TE'], 'MIO_EUR'),
		balance: r.flags(MAIN, ['B9'], 'MIO_EUR'),
		...cofog.flags,
		...groupFlags(r, MAIN, 'MIO_EUR', {
			vat: ['D211REC'],
			otherTaxes: ['D2REC', 'D5REC', 'D91REC'],
			socialContributions: ['D61REC'],
			sales: ['P11_P12_P131', 'D4REC', 'D39REC']
		}),
		'revenueGroups.incomeTax': split('D51A_C1REC', 'D51A_C1'),
		'revenueGroups.corporateTax': split('D51B_C2REC', 'D51B_C2'),
		'revenueGroups.transfers': mergeFlags(
			r.flags(MAIN, ['D7REC', 'D92_D99REC'], 'MIO_EUR'),
			flagsIn(y, r.flags(MAIN, ['D9REC', 'D91REC'], 'MIO_EUR'), d9)
		)
	};
	const taxag =
		fills(m('D51A_C1REC'), t('D51A_C1')).some(Boolean) ||
		fills(m('D51B_C2REC'), t('D51B_C2')).some(Boolean)
			? [TAXAG]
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
		// In those years the flags are the EDP B9's (and TE's for revenue), plus d.
		const edpFlags = flagsIn(y, r.flags(EDP, ['B9'], 'MIO_EUR'), fromEdp);
		const d = flagWhere(y, fromEdp, 'd');
		flags.revenue = mergeFlags(
			flags.revenue,
			edpFlags,
			flagsIn(y, r.flags(MAIN, ['TE'], 'MIO_EUR'), fromEdp),
			d
		);
		flags.balance = mergeFlags(flags.balance, edpFlags, d);
		notes.push(
			`In ${yearText(r.years, fromEdp)} Eurostat's main table leaves total revenue and the balance blank: the balance is the EDP notification's and revenue is spending plus that balance.`
		);
	}
	// A year where any group is missing while revenue is published shows no groups at all, so
	// a partial breakdown is never read as complete.
	const partial = revenue.map(
		(x, i) =>
			x !== null && REVENUE_GROUPS.some((g) => groups[g.id][i] === null && !SPLITS.includes(g.id))
	);
	if (partial.some(Boolean)) {
		for (const g of REVENUE_GROUPS)
			groups[g.id] = groups[g.id].map((x, i) => (partial[i] ? null : x));
		notes.push(
			`Revenue by type is not shown for ${yearText(r.years, partial)}: Eurostat leaves part of it unpublished.`
		);
	}
	// Revenue layers. D214C (taxes on financial and capital transactions) is moved from goods and
	// services to property, as in GFSM (G1134). A missing leaf is a zero where its parent is
	// published (no such tax), except excise duties (EE before 2007: kept in the residual).
	const D21 = orElse(m('D21REC'), t('D21'));
	const D214C = zeroIfMissing(t('D214C'), D21);
	const layers: Layers = {
		taxIncome: orElse(m('D51REC'), t('D51')),
		taxGoods: minus(D21, D214C),
		excise: plus(t('D214A'), zeroIfMissing(t('D212'), t('D214A'))),
		property: sumSome(t('D29A'), t('D59A'), m('D91REC'), t('D214C')),
		payroll: t('D29C'),
		employers: plus(orElse(m('D611REC'), t('D611')), zeroIfMissing(t('D612'), m('D61REC'))),
		households: orElse(m('D613REC'), t('D613')),
		propertyIncome: m('D4REC'),
		fromEU: sumSome(m('D7REC_S212'), m('D9REC_S212')),
		sources: [MAIN, TAXAG]
	};
	const e = (code: string) => r.get(EXP, code, 'MIO_EUR');
	const types = typesFrom(fnPrefixes('TOTAL'), (f) => ({
		staff: e(`${f}.D1`),
		// DK publishes P2 and D29_D5_D8 instead of their sum.
		purchases: orElse(e(`${f}.P2_D29_D5_D8`), sumSome(e(`${f}.P2`), e(`${f}.D29_D5_D8`))),
		subsidies: e(`${f}.D3`),
		interest: e(`${f}.D4`),
		benefits: e(`${f}.D62_D632`),
		transfers: sumSome(e(`${f}.D7`), e(`${f}.D9`)),
		investment: e(`${f}.OP5ANP`)
	}));
	return {
		revenue,
		spending: te,
		balance,
		groups,
		functions,
		cofogTotal: r.get(EXP, 'TOTAL', 'MIO_EUR'),
		layers,
		types,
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
		transfers: plus(x('D7'), rest(x('D9'), x('D91'))),
		sales: plus(sales, x('D4'), zeroIfMissing(x('D39'), sales))
	});
	// Spending and balance from Table 12, the same vintage as revenue; Table 11's COFOG total
	// lags it (see SUM_CHECK_EXCEPTIONS).
	const EXPT = 'oecd:table12_exp';
	const BAL = 'oecd:table12_bal';
	const spending = r.eur(EXPT, 'OTE');
	const cofog = cofogFrom(r, T11, 'MIO_NAC', (code) => r.eur(T11, code));
	const functions = cofog.functions;
	const flags: Flags = {
		revenue: r.flags(REV, ['OTR'], 'MIO_NAC'),
		spending: r.flags(EXPT, ['OTE'], 'MIO_NAC'),
		balance: r.flags(BAL, ['B9'], 'MIO_NAC'),
		...cofog.flags
	};
	const rate = r.rateSources(orElse(revenue, spending));
	// Revenue layers: Table 12 has no excise, property or payroll split, nor EU receipts.
	const none = nulls(r.years.length);
	const layers: Layers = {
		taxIncome: x('D51'),
		taxGoods: x('D21'),
		excise: none,
		property: none,
		payroll: none,
		employers: plus(x('D611'), zeroIfMissing(x('D612_D614'), x('D611'))),
		households: x('D613'),
		propertyIncome: x('D4'),
		fromEU: none,
		sources: [REV, ...rate]
	};
	// Table 11 lists no D29, D5 or D8 (other taxes on production, current taxes, pension
	// adjustment paid), which ESA's purchases type P2_D29_D5_D8 includes: purchases are P2 plus
	// them, i.e. the function's OTE minus the listed transactions, in years with P2.
	const e = (code: string) => r.eur(T11, code);
	const types = typesFrom(fnPrefixes('_T'), (f) => {
		const listed = {
			staff: e(`${f}.D1`),
			subsidies: e(`${f}.D3`),
			interest: e(`${f}.D4`),
			benefits: sumSome(e(`${f}.D62`), e(`${f}.D632`)),
			transfers: sumSome(e(`${f}.D7`), e(`${f}.D9`)),
			investment: sumSome(e(`${f}.P5`), e(`${f}.NP`))
		};
		const ote = e(f);
		const purchases = map2(e(`${f}.P2`), rest(ote, ...Object.values(listed)), (_, x) => x);
		return { ...listed, purchases };
	});
	return {
		revenue,
		spending,
		balance: r.eur(BAL, 'B9'),
		groups,
		functions,
		cofogTotal: r.eur(T11, '_T'),
		layers,
		types,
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
	const G144 = orElse(minus(G14, parts), zeroIfMissing(nulls(r.years.length), G14));
	const noParts = G14.map((x, i) => x !== null && parts[i] === null);
	if (noParts.some(Boolean))
		notes.push(
			`In ${yearText(r.years, noParts)} other revenue is not broken down, so transfers received are grants only and the rest is counted in sales.`
		);
	// A split published as 0 while the other split holds the whole parent is not published. A
	// split that is not published at all is null, not 0, and leaves the other one as it is.
	const G111 = s('G111');
	const G1111 = s('G1111');
	const G1112 = s('G1112');
	const unsplit = G111.map((p, i) => {
		const [a, b] = [G1111[i], G1112[i]];
		if (p === null || p <= 0 || a === null || b === null) return false;
		const whole = (x: number) => Math.abs(x - p) <= 1e-9 * p;
		return (b === 0 && whole(a)) || (a === 0 && whole(b));
	});
	const income = G1111.map((x, i) => (unsplit[i] ? null : x));
	const corp = G1112.map((x, i) => (unsplit[i] ? null : x));
	const vat = s('G11411');
	const groups: Record<RevenueGroup, V> = {
		incomeTax: income,
		corporateTax: corp,
		vat,
		otherTaxes: rest(G11, income, corp, vat),
		socialContributions: G12,
		transfers: plus(G13, G144),
		sales: minus(G14, G144)
	};
	const revenue = G1;
	// Spending: G2M, else expense plus net investment; then, flagged d, expense alone or COFOG
	// total outlays. The balance is never computed from those last two.
	const G2 = s('G2');
	const G2M = s('G2M');
	const totout = r.eur(COFOG, 'TOTOUT');
	const expensePlus = plus(G2, s('G31_A'));
	const full = orElse(G2M, expensePlus);
	const expenseOnly = full.map((x, i) => x === null && G2[i] !== null);
	const outlaysOnly = full.map((x, i) => x === null && !expenseOnly[i] && totout[i] !== null);
	const spending = orElse(full, orElse(G2, totout));
	if (expenseOnly.some(Boolean))
		notes.push(
			`The IMF publishes no total expenditure for ${yearText(r.years, expenseOnly)}: spending there is expense only (net investment in non-financial assets is not published) and the balance is not shown.`
		);
	if (outlaysOnly.some(Boolean))
		notes.push(
			`In ${yearText(r.years, outlaysOnly)} spending is total outlays from the IMF's spending by function, and the balance is not shown.`
		);
	const functions: Record<string, V> = {};
	const y = r.years;
	const GNLB = s('GNLB');
	// Flags of the series that supplied each year's value.
	const fullFlags = mergeFlags(
		flagsIn(y, r.flags(SOO, ['G2M'], 'MIO_NAC'), has(G2M)),
		flagsIn(y, r.flags(SOO, ['G2', 'G31_A'], 'MIO_NAC'), fills(G2M, expensePlus))
	);
	const balanceFromTotals = fills(GNLB, minus(revenue, full));
	const flags: Flags = {
		revenue: r.flags(SOO, ['G1'], 'MIO_NAC'),
		spending: mergeFlags(
			fullFlags,
			flagsIn(y, r.flags(SOO, ['G2'], 'MIO_NAC'), expenseOnly),
			flagsIn(y, r.flags(COFOG, ['TOTOUT'], 'MIO_NAC'), outlaysOnly),
			flagWhere(y, expenseOnly, 'd'),
			flagWhere(y, outlaysOnly, 'd')
		),
		balance: mergeFlags(
			r.flags(SOO, ['GNLB'], 'MIO_NAC'),
			flagsIn(y, mergeFlags(r.flags(SOO, ['G1'], 'MIO_NAC'), fullFlags), balanceFromTotals)
		),
		...groupFlags(r, SOO, 'MIO_NAC', {
			incomeTax: ['G1111'],
			corporateTax: ['G1112'],
			vat: ['G11411'],
			otherTaxes: ['G11'],
			socialContributions: ['G12'],
			transfers: ['G13'],
			sales: ['G14']
		})
	};
	const level3: Record<string, string[]> = {};
	for (const series of r.file.series) {
		if (series.source !== COFOG) continue;
		const code = imfCofog(series.code);
		if (code) {
			// Two IMF codes for one COFOG id (GF071 and GF0712): the first fills, the second fills
			// its gaps, and each brings its flags for the years it supplied.
			const before = functions[code] ?? nulls(r.years.length);
			const v = r.eur(COFOG, series.code);
			functions[code] = orElse(before, v);
			flags[`functions.${code}`] = mergeFlags(
				flags[`functions.${code}`] ?? {},
				flagsIn(y, r.flags(COFOG, [series.code], 'MIO_NAC'), fills(before, v))
			);
		} else if (/^GF\d{3}[1-9]$/.test(series.code)) {
			const parent = `GF${series.code.slice(2, 4)}0${series.code[4]}`;
			(level3[parent] ??= []).push(series.code);
		}
	}
	// A group published only as its level-3 classes (GF0711..GF0713) is their sum, in the years
	// where the group itself is missing; their flags come along for those years.
	for (const [parent, codes] of Object.entries(level3)) {
		const sum = codes
			.map((c) => r.eur(COFOG, c))
			.reduce((a, b) =>
				a.map((x, i) => (x === null && b[i] === null ? null : (x ?? 0) + (b[i] ?? 0)))
			);
		const before = functions[parent] ?? nulls(r.years.length);
		functions[parent] = orElse(before, sum);
		flags[`functions.${parent}`] = mergeFlags(
			flags[`functions.${parent}`] ?? {},
			flagsIn(y, r.flags(COFOG, codes, 'MIO_NAC'), fills(before, sum))
		);
	}
	const rate = r.rateSources(orElse(revenue, spending));
	const hasCofog = Object.keys(functions).length > 0;
	// Revenue layers (GFSM 2014): taxes on income G111, on goods and services G114 + G115 (trade
	// taxes, mostly import duties, go with excises), the rest of G11 property and other taxes.
	const G115 = zeroIfMissing(s('G115'), s('G114'));
	const layers: Layers = {
		taxIncome: G111,
		taxGoods: plus(s('G114'), G115),
		excise: plus(s('G1142'), zeroIfMissing(s('G115'), s('G1142'))),
		property: s('G113'),
		payroll: s('G112'),
		employers: sumSome(s('G1212'), s('G1222'), s('G1223')),
		households: sumSome(s('G1211'), s('G1213'), s('G1221')),
		propertyIncome: s('G141'),
		fromEU: nulls(r.years.length),
		sources: [SOO, ...rate]
	};
	return {
		revenue,
		spending,
		balance: orElse(GNLB, minus(revenue, full)),
		groups,
		functions,
		cofogTotal: totout,
		layers,
		types: null,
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

function weoMoney(r: Reader): Money {
	const W = 'imf:weo';
	const spending = r.eur(W, 'GGX');
	const revenue = map2(r.eur(W, 'GGR'), spending, (x) => x);
	const rate = r.rateSources(revenue);
	return {
		revenue,
		spending,
		balance: map2(r.eur(W, 'GGXCNL'), spending, (x) => x),
		groups: emptyGroups(r.years.length),
		functions: {},
		cofogTotal: nulls(r.years.length),
		layers: null,
		types: null,
		sources: {
			revenue: [W, ...rate],
			spending: [W, ...rate],
			balance: [W, ...rate],
			revenueGroups: [],
			functions: []
		},
		flags: {},
		notes: []
	};
}

/**
 * Liechtenstein: the Finanzstatistik (eTab, ESA 2010, million CHF), NOT consolidated (owner,
 * 2026-12-18): revenue and spending include the transfers between the Land, the municipalities and
 * social insurance, so the functions add up to spending. Taxes: income tax on people (1100),
 * corporate tax (1200) and VAT (5111) from OECD Global Revenue Statistics, other taxes the rest of
 * the national taxes; social contributions Sozialbeiträge; sales Verkäufe + Sonstige laufende
 * Einnahmen (property income and the internal transfers received, which the unconsolidated total
 * counts there; where one is missing, revenue less the other groups, else the published part,
 * with a note); grants Vermögenstransfereinnahmen. Revenue layers: taxes on income = Direkte
 * Steuern, on goods and services = Indirekte Steuern, property and other taxes = Kapitalsteuern.
 * Types from 501.032: transfers = Sonstige laufende Ausgaben + Vermögenstransferausgaben.
 */
function etabMoney(r: Reader): Money {
	const F = 'etab:501.021';
	const FN = 'etab:501.031';
	const FT = 'etab:501.032';
	const RS = 'oecd:rs_global';
	const x = (code: string) => r.eur(F, code);
	const revenue = x('Einnahmen');
	const taxes = x('Steuern');
	const at = (a: V) => map2(a, revenue, (v) => v);
	const groups = emptyGroups(r.years.length);
	groups.incomeTax = at(r.eur(RS, '1100'));
	groups.corporateTax = at(r.eur(RS, '1200'));
	groups.vat = at(r.eur(RS, '5111'));
	groups.otherTaxes = rest(taxes, groups.incomeTax, groups.corporateTax, groups.vat);
	groups.socialContributions = x('Sozialbeiträge');
	groups.transfers = x('Vermögenstransfereinnahmen');
	// Sales: both parts; where one is missing, what revenue leaves after the other groups (so the
	// groups still add up), or else the published part alone.
	const salesParts = [x('Verkäufe'), x('Sonstige laufende Einnahmen')];
	const salesPartial = r.years.map(
		(_, i) => revenue[i] !== null && salesParts.some((p) => p[i] === null)
	);
	const salesLeft = minus(revenue, plus(taxes, groups.socialContributions, groups.transfers));
	groups.sales = orElse(
		plus(...salesParts),
		orElse(salesLeft, sumSome(...salesParts)).map((v, i) => (salesPartial[i] ? v : null))
	);
	const salesNote = (pick: boolean[], how: string) =>
		pick.some(Boolean)
			? [
					`In ${yearText(r.years, pick)}, Verkäufe or Sonstige laufende Einnahmen is not published: Sales, fees and property income is ${how} there.`
				]
			: [];
	const functions: Record<string, V> = {};
	for (const f of FUNCTIONS) functions[f.id] = r.eur(FN, f.id);
	const types = typesFrom(fnPrefixes('TOTAL'), (f) => {
		const t = (item: string) => r.eur(FT, `${f}.${item}`);
		return {
			staff: t('Arbeitnehmerentgelt'),
			purchases: t('Vorleistungen'),
			subsidies: t('Subventionen'),
			interest: t('Zinsen'),
			benefits: t('Sozialleistungen'),
			transfers: sumSome(t('Sonstige laufende Ausgaben'), t('Vermögenstransferausgaben')),
			investment: t('Investitionsausgaben')
		};
	});
	const none = nulls(r.years.length);
	const rate = r.rateSources(revenue);
	const usesOecd = [groups.incomeTax, groups.corporateTax, groups.vat].some((g) => !isEmpty(g));
	const groupSources = [F, ...(usesOecd ? [RS] : []), ...rate];
	const layers: Layers = {
		taxIncome: x('Direkte Steuern'),
		taxGoods: x('Indirekte Steuern'),
		excise: none,
		property: none,
		payroll: none,
		employers: none,
		households: none,
		propertyIncome: none,
		fromEU: none,
		sources: groupSources
	};
	// The internal transfers, which the consolidated figures leave out, for the country note.
	const internal = r.get(F, 'Transfereinnahmen innerstaatlich', 'MIO_NAC');
	const internalText = r.years
		.map((y, i) => (internal[i] === null || revenue[i] === null ? null : `${y} ${internal[i]}`))
		.filter(Boolean)
		.join(', ');
	return {
		revenue,
		spending: x('Ausgaben'),
		balance: x('Finanzierungssaldo (+)/(-)'),
		groups,
		functions,
		cofogTotal: r.eur(FN, 'TOTAL'),
		layers,
		types,
		sources: {
			revenue: [F, ...rate],
			spending: [F, ...rate],
			balance: [F, ...rate],
			revenueGroups: groupSources,
			functions: [FN, FT, ...rate]
		},
		flags: {},
		notes: [
			...(internalText
				? [
						`Transfers between the Land, the municipalities and social insurance, counted in both revenue and spending here (million CHF): ${internalText}.`
					]
				: []),
			...salesNote(
				salesPartial.map((p, i) => p && salesLeft[i] !== null),
				'revenue less the other groups'
			),
			...salesNote(
				salesPartial.map((p, i) => p && salesLeft[i] === null),
				'the published part alone'
			)
		]
	};
}

type Layer = RevenueBase | RevenueItem;

/**
 * A base's items: the published ones and a residual item with the rest of the base. With no item
 * published in a year, or one of the first `need` items missing, the base has no items that year:
 * the residual is labelled "other", so it must not hold a named item left unpublished.
 */
function split(base: V, named: V[], need = 0): { items: V[]; residual: V } {
	const any = base.map(
		(b, i) =>
			b !== null &&
			named.some((x) => x[i] !== null) &&
			named.slice(0, need).every((x) => x[i] !== null)
	);
	const items = named.map((x) => x.map((v, i) => (any[i] ? v : null)));
	const residual = small(
		rest(
			base.map((b, i) => (any[i] ? b : null)),
			...items
		),
		base,
		named.length + 1
	);
	return { items, residual };
}

/**
 * A residual within the sum checks' tolerance of `base` (0.5 %, or 0.05 million per part) is 0:
 * publishers' rounding and small differences between tables, not money.
 */
const small = (res: V, base: V, parts: number): V =>
	res.map((x, i) => (x !== null && close(x, 0, Math.abs(base[i] as number), parts) ? 0 : x));

/**
 * The revenue layers of a year (docs "Revenue layers"), from the revenue groups after overrides
 * and the plan's Layers. The bases refine the groups: taxes on income, on goods and services, and
 * property and other taxes add up to the four tax groups; the contribution bases to social
 * contributions; sales and fees plus property income to sales; grants to transfers. A year has
 * bases only where total revenue, the tax groups, taxes on income and taxes on goods and services
 * are all known; another base is absent where its group is.
 */
function revenueLayers(g: Record<RevenueGroup, V>, revenue: V, l: Layers): Record<Layer, V> {
	const taxes = g.otherTaxes.map((o, i) =>
		o === null ? null : o + (g.incomeTax[i] ?? 0) + (g.corporateTax[i] ?? 0) + (g.vat[i] ?? 0)
	);
	const ok = revenue.map(
		(x, i) => x !== null && taxes[i] !== null && l.taxIncome[i] !== null && l.taxGoods[i] !== null
	);
	const at = (a: V): V => a.map((x, i) => (ok[i] ? x : null));
	const within = (a: V, parent: V): V => a.map((x, i) => (parent[i] === null ? null : x));
	const taxIncome = at(l.taxIncome);
	const taxGoods = at(l.taxGoods);
	const taxProperty = at(minus(taxes, plus(taxIncome, taxGoods)));
	const sc = at(g.socialContributions);
	const employers = within(l.employers, sc);
	const households = within(l.households, sc);
	// Contributions with no employer/household split are other contributions.
	const contribOther = small(rest(sc, employers, households), sc, 3);
	const sales = at(g.sales);
	const propertyIncome = within(l.propertyIncome, sales);
	const salesFees = minus(sales, zeroIfMissing(propertyIncome, sales));
	const grants = at(g.transfers);
	// A missing split is not "other": other income taxes only where both income-tax splits are
	// published, other taxes on goods only where VAT is (an unpublished VAT, SM and BA, SI before
	// 1999, is not other). Excise is not split everywhere (the UK, EE before 2007): the residual
	// then holds it, and no excise item is drawn beside it.
	const income = split(taxIncome, [g.incomeTax, g.corporateTax], 2);
	const goods = split(taxGoods, [g.vat, l.excise], 1);
	const property = split(taxProperty, [l.property, l.payroll]);
	const transfers = split(grants, [l.fromEU]);
	return {
		taxIncome,
		taxGoods,
		taxProperty,
		contribEmployers: employers,
		contribHouseholds: households,
		contribOther,
		salesFees,
		propertyIncome,
		grants,
		incomePeople: income.items[0],
		incomeCorporate: income.items[1],
		incomeOther: income.residual,
		vat: goods.items[0],
		excise: goods.items[1],
		goodsOther: goods.residual,
		property: property.items[0],
		payroll: property.items[1],
		taxOther: property.residual,
		fromEU: transfers.items[0],
		grantsOther: transfers.residual
	};
}

const coverage = (a: V, years: boolean[]) => a.filter((x, i) => x !== null && years[i]).length;

/**
 * Centred 3-year mean of the available values (smooths a size rounded to 0.1); the mean never
 * reaches across index `cut`, the first year of a new series.
 */
const smooth3 = (a: V, cut = -1): V =>
	a.map((x, i) => {
		if (x === null) return null;
		const w = [i === cut ? null : a[i - 1], x, i + 1 === cut ? null : a[i + 1]].filter(
			(v): v is number => v !== null && v !== undefined
		);
		return w.reduce((p, q) => p + q, 0) / w.length;
	});

/**
 * Gaps between published values filled linearly; 'flat' also holds the first and last value
 * before and after them.
 */
function fillGaps(a: V, mode: 'between' | 'flat'): V {
	const known = a.flatMap((x, i) => (x === null ? [] : [i]));
	return a.map((x, i) => {
		if (x !== null) return x;
		const lo = known.filter((j) => j < i).at(-1);
		const hi = known.find((j) => j > i);
		if (lo !== undefined && hi !== undefined)
			return (a[lo] as number) + (((a[hi] as number) - (a[lo] as number)) * (i - lo)) / (hi - lo);
		if (mode === 'flat' && (lo ?? hi) !== undefined) return a[(lo ?? hi) as number];
		return null;
	});
}

/**
 * How a country's households are counted, and estimated where there is no count (docs:
 * Households): counted years take the count; other years are population ÷ average household
 * size, scaled by count ÷ estimate in the nearest counted year (unscaled with no count).
 */
interface SizeSource {
	source: string;
	window?: [number, number];
}
/** `a` inside the source's window, null outside it. */
const inWindow = (r: Reader, s: SizeSource, a: V): V => {
	const [from, to] = s.window ?? [-Infinity, Infinity];
	return a.map((x, i) => (r.years[i] >= from && r.years[i] <= to ? x : null));
};

interface HouseholdRule {
	/** Count series (code HH, THS_HH) by priority; `flag` marks their years ('d': a register). */
	counts: { source: string; flag?: string }[];
	/** Average household size (persons), null where not published; default population ÷ count. */
	size?: (r: Reader) => V;
	/**
	 * The count's own average size (persons in households ÷ households) in the counted years: the
	 * estimate is then scaled by size ÷ this size, not by count ÷ estimate, so a population on
	 * another basis than the count (GE before 2015) does not distort the scaling.
	 */
	countSize?: (r: Reader) => V;
	/**
	 * Sources behind `size`, each with the years it may supply (all by default); their HH_SIZE flags
	 * pass through in estimated years inside that window.
	 */
	sizeSources?: SizeSource[];
	/** A centred 3-year mean of the size, not across this year (a new series). */
	smooth?: { cut?: number };
	/** Fill size gaps linearly ('between'), and hold the ends ('flat'). */
	fill?: 'between' | 'flat';
	/** First and last year an estimate may cover. */
	window?: [number, number];
	/** Page note: where the size comes from, and the count the estimate is scaled to. */
	sizeText?: string;
	scaledTo?: string;
}

const EU_HOUSEHOLDS: HouseholdRule = {
	counts: [{ source: 'eurostat:lfst_hhnhtych' }],
	size: (r) => r.get('eurostat:ilc_lvph01', 'HH_SIZE', 'PERSON'),
	sizeSources: [{ source: 'eurostat:ilc_lvph01' }],
	smooth: {},
	sizeText: 'EU-SILC, a 3-year mean of the size rounded to 0.1',
	scaledTo: 'the nearest survey count'
};
/**
 * The current table, then the series the statistics office discontinued, newest first; the
 * 2006-2018 series (resident population) only before 2014 (a break).
 */
const MD_SIZE: SizeSource[] = [
	{ source: 'statbank:NIV030100' },
	{ source: 'statbank:NIV030100_2019-2024' },
	{ source: 'statbank:NIV030100rcl' },
	{ source: 'statbank:NIV030100_2006-2018', window: [-Infinity, 2013] }
];
/** Rules where Eurostat has no household count (owner, 2026-12-18); the rest use EU_HOUSEHOLDS. */
const HOUSEHOLD_RULES: Record<string, HouseholdRule> = {
	UK: { counts: [{ source: 'ons:families_households' }] },
	GE: {
		counts: [{ source: 'geostat:census2014_households' }],
		size: (r) =>
			map2(
				r.get('geostat:income', 'INC_PER_HH', 'NAC'),
				r.get('geostat:income', 'INC_PER_PERSON', 'NAC'),
				(h, p) => h / p
			),
		countSize: (r) =>
			map2(
				r.get('geostat:census2014_households', 'PERSONS', 'PERSON'),
				r.get('geostat:census2014_households', 'HH', 'THS_HH'),
				(p, h) => p / h / 1000
			),
		sizeSources: [{ source: 'geostat:income' }],
		sizeText: 'Integrated Household Survey: income per household ÷ income per person',
		scaledTo: 'the average household size of the 2014 census'
	},
	MD: {
		counts: [],
		size: (r) =>
			MD_SIZE.map((s) => inWindow(r, s, r.get(s.source, 'HH_SIZE', 'PERSON'))).reduce(orElse),
		sizeSources: MD_SIZE,
		smooth: { cut: 2014 },
		sizeText: 'Household Budget Survey, a 3-year mean of the size rounded to 0.1'
	},
	UA: {
		counts: [{ source: 'manual:ukrstat' }],
		size: (r) => r.get('manual:ukrstat', 'HH_SIZE', 'PERSON'),
		sizeSources: [{ source: 'manual:ukrstat' }],
		fill: 'between',
		window: [2001, 2022],
		sizeText: 'household living conditions survey, interpolated in years without a published size',
		scaledTo: 'the 2018 survey count'
	},
	BY: {
		counts: [],
		size: (r) => r.get('manual:undesa_household_size', 'HH_SIZE', 'PERSON'),
		sizeSources: [{ source: 'manual:undesa_household_size' }],
		fill: 'flat',
		sizeText: 'UN DESA for 2005, 2012 and 2019, interpolated between them and held flat outside'
	},
	AD: {
		counts: [{ source: 'manual:ad_llars', flag: 'd' }],
		fill: 'flat',
		sizeText: 'of 2021, the first year counted'
	},
	SM: {
		counts: [{ source: 'manual:sm_supplemento', flag: 'd' }],
		fill: 'flat',
		sizeText:
			'of the register counts, interpolated between them and held at the nearest one outside them'
	},
	LI: {
		counts: [{ source: 'etab:251.001d' }, { source: 'etab:411.222', flag: 'd' }],
		fill: 'flat',
		sizeText:
			'of the census and register counts, interpolated between them and held at the nearest one outside them'
	}
};
const householdRule = (country: string) => HOUSEHOLD_RULES[country] ?? EU_HOUSEHOLDS;
/** The sources a country's household rule reads (fetch.ts keeps no others for households). */
export const householdSources = (country: string): string[] => {
	const rule = householdRule(country);
	return [...rule.counts.map((c) => c.source), ...(rule.sizeSources ?? []).map((s) => s.source)];
};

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

/** Relative change above which population or average household size gets a break flag. */
export const BREAK_LIMIT = 0.05;

function denominators(r: Reader, moneyYears: boolean[], plan: string) {
	const sources: Record<string, string[]> = {};
	const flags: Flags = {};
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
	const W = (code: string, unit: string, v = r.get('imf:weo', code, unit)): Cand | null =>
		weo ? { v, source: 'imf:weo', code, unit } : null;
	const population = pick(
		'population',
		E('demo_pjan', 'POP', 'PERSON'),
		W('LP', 'PERSON'),
		prefer.population
	);
	flags.population = mergeFlags(flags.population ?? {}, jumps(population, r.years, BREAK_LIMIT));
	const gdp = pick(
		'gdp',
		E('nama_10_gdp', 'B1GQ', 'MIO_EUR'),
		W('NGDP', 'MIO_NAC', r.eur('imf:weo', 'NGDP')),
		prefer.gdp
	);
	const priceLevel = pick('priceLevel', E('prc_ppp_ind', 'PLI_EU27_2020', 'INDEX'), null);
	const cpi = pick('prices', E('prc_hicp_aind', 'CP00', 'INDEX'), W('PCPI', 'INDEX'));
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
	// Rebased to 100 in the last year with a value (pricesBase), which is not always the last year.
	const baseIndex = raw.findLastIndex((x) => x !== null);
	const prices = baseIndex === -1 ? raw : scale(raw, 100 / (raw[baseIndex] as number));
	const pricesBase = baseIndex === -1 ? null : r.years[baseIndex];
	if (sources.prices && !isEmpty(prices))
		sources.prices = [
			...new Set([...sources.prices, ...(plan === 'eurostat' ? [GDP] : r.rateSources(prices))])
		];
	// Households (HOUSEHOLD_RULES): counts; elsewhere population / average household size,
	// scaled to the nearest year that has both a count and an estimate.
	const rule = householdRule(r.file.country);
	const countOf = rule.counts.map((c) => scale(r.get(c.source, 'HH', 'THS_HH'), 1000));
	const counted = countOf.reduce(orElse, nulls(r.years.length));
	// Which count series supplies each year (-1: none).
	const countFrom = counted.map((_, i) => countOf.findIndex((c) => c[i] !== null));
	const supplied = rule.counts.map((_, n) => countFrom.map((k) => k === n));
	let size = rule.size?.(r) ?? map2(population, counted, (p, c) => p / c);
	if (rule.smooth) size = smooth3(size, r.years.indexOf(rule.smooth.cut ?? -1));
	if (rule.fill) size = fillGaps(size, rule.fill);
	const [from, to] = rule.window ?? [-Infinity, Infinity];
	size = size.map((x, i) => (r.years[i] >= from && r.years[i] <= to ? x : null));
	const raw_ = map2(population, size, (p, x) => p / x);
	const countSize = rule.countSize?.(r);
	// Without the count's own size the estimate would be left unscaled while the note says it is
	// scaled (GE: by about a fifth).
	if (countSize && counted.some((c, i) => c !== null && countSize[i] === null))
		throw new Error(
			`${r.file.country}: households: a counted year has no average household size for the count (countSize)`
		);
	const anchors = raw_.map((x, i) =>
		x === null || counted[i] === null
			? null
			: countSize
				? countSize[i] === null
					? null
					: (size[i] as number) / (countSize[i] as number)
				: (counted[i] as number) / x
	);
	const scaledAt = raw_.map(() => false);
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
		scaledAt[i] = best !== null;
		return x * (best ?? 1);
	});
	const households = orElse(counted, estimate);
	const householdsEstimated = counted.map((c, i) => c === null && estimate[i] !== null);
	const sizeFlags = mergeFlags(
		...(rule.sizeSources ?? []).map((s) =>
			flagsIn(r.years, r.flags(s.source, ['HH_SIZE'], 'PERSON'), has(inWindow(r, s, r.years)))
		)
	);
	const hhFlags = mergeFlags(
		...rule.counts.map((c, n) =>
			mergeFlags(
				flagsIn(r.years, r.flags(c.source, ['HH'], 'THS_HH'), supplied[n]),
				c.flag ? flagWhere(r.years, supplied[n], c.flag) : {}
			)
		),
		Object.fromEntries(
			Object.entries(sizeFlags).filter(([y]) => householdsEstimated[Number(y) - r.years[0]])
		),
		jumps(
			map2(population, households, (p, h) => p / h),
			r.years,
			BREAK_LIMIT
		)
	);
	const countSources = rule.counts.filter((_, n) => countFrom.includes(n)).map((c) => c.source);
	if (countSources.length) sources.households = countSources;
	if (householdsEstimated.some(Boolean))
		sources.households = [
			...new Set([
				...(sources.households ?? []),
				...(rule.sizeSources ?? [])
					.map((s) => s.source)
					.filter((k) => r.file.series.some((x) => x.source === k)),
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
		/** Whether some estimate is scaled to a count (the note says so only then). */
		householdsScaled: trim(scaledAt, false).some((x, i) => x && householdsEstimated[i]),
		gdp: trim(gdp, null),
		priceLevel: trim(priceLevel, null),
		prices,
		pricesBase,
		sources,
		flags
	};
}

/** The series of `o` that have any data: an absent series means no data. */
const present = <K extends string>(o: Record<K, V>) =>
	Object.fromEntries(Object.entries<V>(o).filter(([, v]) => !isEmpty(v))) as Partial<Record<K, V>>;

/** Rounded series of `o` with a non-zero value in some year (zero or null throughout is left out). */
const nonZero = <K extends string>(o: Partial<Record<K, V>>) =>
	Object.fromEntries(
		Object.entries<V | undefined>(o)
			.filter((e): e is [string, V] => e[1] !== undefined)
			.map(([k, v]) => [k, roundAll(v)] as const)
			.filter(([, v]) => v.some((x) => x !== null && x !== 0))
	) as Partial<Record<K, V>>;

/** Significant digits, after dropping float residue of derived sums (3e-08 becomes 0). */
function roundAll(a: V): V {
	return a.map((x) => (x === null ? null : roundSignificant(Math.abs(x) < 1e-6 ? 0 : x)));
}

interface Built {
	country: Country;
	detail: Detail;
}

export function buildCountry(file: SourceFile, firstYear: number, lastYear: number): Built {
	const info = COUNTRIES.find((c) => c.id === file.country);
	if (!info) throw new Error(`unknown country ${file.country}`);
	const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i);
	const r = new Reader(file, years);
	const len = years.length;
	let money: Money;
	switch (info.plan) {
		case 'eurostat':
			money = eurostatMoney(r);
			break;
		case 'oecd':
			money = oecdMoney(r);
			break;
		case 'imf':
			money = imfMoney(r);
			break;
		case 'weo':
			money = weoMoney(r);
			break;
		case 'etab':
			money = etabMoney(r);
			break;
		case 'none':
			money = emptyMoney(len);
	}
	// A year without total revenue shows no revenue groups, the same partial-year rule as
	// eurostatMoney: groups always add up to a revenue.
	for (const g of REVENUE_GROUPS)
		money.groups[g.id] = money.groups[g.id].map((x, i) => (money.revenue[i] === null ? null : x));
	// Overrides: published values left out (OVERRIDES), with their note.
	const breaks = BREAKS.filter((x) => x.country === info.id);
	const notes = [
		...file.notes,
		...(COUNTRY_NOTES[info.id] ?? []),
		...new Set(breaks.map((b) => (typeof b.note === 'string' ? b.note : b.note(r)))),
		...money.notes
	];
	const overrides = OVERRIDES.filter((x) => x.country === info.id);
	const overridden = (ov: Override, i: number) =>
		years[i] >= ov.years[0] && years[i] <= (ov.years[1] ?? Infinity);
	for (const ov of overrides) {
		const inRange = (i: number) => overridden(ov, i);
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
				// The money of a left-out split stays in Other taxes, also where Other taxes itself is
				// not published, so the groups keep the same sum.
				if (SPLITS.includes(t as RevenueGroup))
					money.groups.otherTaxes = money.groups.otherTaxes.map((x, i) =>
						!inRange(i) || a[i] === null ? x : (x ?? 0) + (a[i] as number)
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
	// A split left out by an override already has its note.
	const missingSplit = SPLITS.filter((g) =>
		money.groups[g].some(
			(x, i) =>
				x === null &&
				money.groups.otherTaxes[i] !== null &&
				!overrides.some((ov) => ov.codes.includes(g) && overridden(ov, i))
		)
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
	const { sizeText, scaledTo } = householdRule(info.id);
	if (est.some(Boolean))
		notes.push(
			`Households are estimated in ${est.every((x, i) => x || den.households[i] === null) ? 'every year' : yearText(years, est)}: population divided by the average household size (${sizeText})${scaledTo && den.householdsScaled ? `, scaled to ${scaledTo}` : ''}.`
		);
	if (info.plan !== 'none' && isEmpty(den.households))
		notes.push(
			'Households are not available in the sources used, so amounts per household are not shown.'
		);
	const anyFunction = years.map((_, i) =>
		FUNCTIONS.some((f) => (money.functions[f.id]?.[i] ?? null) !== null)
	);
	const noGroups = REVENUE_GROUPS.every((g) => !groupsPresent(g.id));
	const onlyTotals = noGroups && !anyFunction.some(Boolean);
	if (info.plan !== 'none' && !isEmpty(money.revenue)) {
		if (onlyTotals)
			notes.push(
				'Only totals are published: revenue is not broken down by type, nor spending by function.'
			);
		else if (!groupsPresent('transfers') && groupsPresent('sales'))
			notes.push(
				'Non-tax revenue is not broken down: all of it is counted in Sales, fees and property income.'
			);
	}
	// Coverage: series published for fewer years than revenue and spending.
	if (info.plan !== 'none') {
		const shorter = (label: string, has: boolean[]) => {
			const ys = moneyYears.map((m, i) => m && has[i]);
			return ys.some(Boolean) && ys.filter(Boolean).length < moneyYears.filter(Boolean).length
				? [`${label} for ${yearText(years, ys)}`]
				: [];
		};
		const parts = [
			...shorter('spending by function', anyFunction),
			...shorter(
				'households',
				den.households.map((x) => x !== null)
			),
			...shorter(
				'population',
				den.population.map((x) => x !== null)
			)
		];
		if (parts.length)
			notes.push(`Published for fewer years than revenue and spending: ${parts.join('; ')}.`);
		if (!anyFunction.some(Boolean) && !onlyTotals)
			notes.push('No spending by function is published.');
	}
	// Functions add up to their source's own COFOG total; where that total differs from total
	// spending, say so.
	const gap = years.map(
		(_, i) =>
			anyFunction[i] &&
			money.cofogTotal[i] !== null &&
			money.spending[i] !== null &&
			!close(money.cofogTotal[i] as number, money.spending[i] as number)
	);
	if (gap.some(Boolean))
		notes.push(
			`In ${yearText(years, gap)}, spending by function does not add up exactly to total spending (${COFOG_GAP[info.plan]}).`
		);
	for (const ex of SUM_CHECK_EXCEPTIONS.filter(
		(x) => x.country === info.id && x.check !== 'subfunctions'
	)) {
		const span = yearRanges(
			Array.from({ length: ex.years[1] - ex.years[0] + 1 }, (_, k) => ex.years[0] + k)
		);
		notes.push(
			ex.check === 'functions'
				? `In ${span}, spending by function does not add up exactly to its total (${ex.note ?? ex.reason}).`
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
	const total = roundAll(money.cofogTotal.map((x, i) => (anyFunction[i] ? x : null)));
	// Revenue layers and spending by economic type (detail file only).
	const layers = money.layers && revenueLayers(money.groups, money.revenue, money.layers);
	const revenueLayersOut = layers
		? nonZero(
				Object.fromEntries([...REVENUE_BASES, ...REVENUE_ITEMS].map((x) => [x.id, layers[x.id]]))
			)
		: {};
	const types: NonNullable<Detail['types']> = {};
	for (const [fn, byType] of Object.entries(money.types ?? {})) {
		const parent = fn === 'total' ? total : l1[fn as Cofog1];
		const t = nonZero(
			Object.fromEntries(
				ECON_TYPES.map((x) => [x.id, byType[x.id].map((v, i) => (parent[i] === null ? null : v))])
			) as Record<EconType, V>
		);
		if (Object.keys(t).length) types[fn as Cofog1 | 'total'] = t;
	}
	const hasLayers = Object.keys(revenueLayersOut).length > 0;
	const hasTypes = Object.keys(types).length > 0;
	// IMF COFOG publishes only some groups of a function in some years: say so (the sum check
	// skips those years).
	if (file.method === 'GFSM2014') {
		const partial = years.map((_, i) =>
			FUNCTIONS.some((f) =>
				partialL2(
					l1[f.id][i],
					groupsOf(f.id).map((k) => l2[k]?.[i] ?? null)
				)
			)
		);
		if (partial.some(Boolean))
			notes.push(
				`In ${yearText(years, partial)}, the IMF publishes only some sub-functions of some functions, so the sub-functions shown add up to less than their function.`
			);
	}
	const flags: Flags = {};
	const detailFlags: Flags = {};
	const allFlags: Flags = { ...money.flags, ...den.flags };
	for (const b of breaks)
		for (const k of b.keys) allFlags[k] = mergeFlags(allFlags[k] ?? {}, { [b.year]: 'b' });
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
			...present({
				revenue: roundAll(money.revenue),
				spending: roundAll(money.spending),
				balance: roundAll(money.balance)
			}),
			revenueGroups: present(
				Object.fromEntries(REVENUE_GROUPS.map((g) => [g.id, roundAll(money.groups[g.id])]))
			),
			functions: present(l1)
		},
		denominators: {
			...present({
				population: roundAll(den.population),
				households: roundAll(den.households)
			}),
			householdsEstimated: years.filter((_, i) => den.householdsEstimated[i]),
			...present({
				gdp: roundAll(den.gdp),
				priceLevel: roundAll(den.priceLevel),
				prices: roundAll(den.prices)
			}),
			...(den.pricesBase === null ? {} : { pricesBase: den.pricesBase })
		},
		sources,
		flags,
		notes
	};
	const detail: Detail = {
		id: info.id,
		firstYear,
		...(isEmpty(total) ? {} : { total }),
		functions: l2,
		...(hasLayers ? { revenue: revenueLayersOut } : {}),
		...(hasTypes ? { types } : {}),
		// Every source behind the detail file: sub-functions and types, then revenue layers.
		sources: [
			...new Set([
				...(Object.keys(l2).length || hasTypes ? (sources.functions ?? []) : []),
				...(hasLayers ? (money.layers?.sources ?? []) : [])
			])
		],
		flags: detailFlags
	};
	return { country, detail };
}

/** Last year with any revenue or spending figure across the source files. */
function lastMoneyYear(files: SourceFile[]): number {
	const MONEY =
		/^(eurostat:gov_10a_main|eurostat:gov_10a_exp|oecd:table1|imf:gfs|imf:weo$|etab:501\.0[23]1$)/;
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
			revenueGroups: REVENUE_GROUPS.map(({ id, label }) => ({ id, label })),
			functions: [...FUNCTIONS],
			subFunctions: SUB_FUNCTIONS,
			methodNotes: METHOD_NOTES,
			countries: built.map((b) => b.country)
		},
		details: built.map((b) => b.detail)
	};
}

// ---- Sum checks ---------------------------------------------------------------------------

interface Issue {
	country: string;
	check: Check;
	year: number;
	detail: string;
}

export function sumIssues(country: Country, detail: Detail, firstYear: number): Issue[] {
	const out: Issue[] = [];
	const m = country.money;
	const issue = (check: Check, i: number, text: string) =>
		out.push({ country: country.id, check, year: firstYear + i, detail: text });
	/**
	 * Parts against their total, year by year. `orphans`: a part in a year without its total is an
	 * issue too. `perPart`: the tolerance grows by 0.05 million per published part. `skip`: years
	 * not to check.
	 */
	const tree = (
		check: Check,
		label: string,
		parent: V | undefined,
		parts: V[],
		{
			orphans = true,
			perPart = true,
			skip
		}: { orphans?: boolean; perPart?: boolean; skip?: (total: number, i: number) => boolean } = {}
	) =>
		parts[0]?.forEach((_, i) => {
			const vals = parts.map((p) => p[i]);
			if (vals.every((v) => v === null)) return;
			const total = parent?.[i] ?? null;
			if (total === null) {
				if (orphans) issue(check, i, `${label}: parts without a total`);
				return;
			}
			if (skip?.(total, i)) return;
			const sum = vals.reduce<number>((a, v) => a + (v ?? 0), 0);
			const n = perPart ? vals.filter((v) => v !== null).length + 1 : 1;
			if (!close(sum, total, Math.abs(total), n))
				issue(check, i, `${label}: parts ${sum.toFixed(1)} vs ${total}`);
		});
	const summed = { orphans: false, perPart: false };
	tree('revenueGroups', 'groups', m.revenue, Object.values(m.revenueGroups), summed);
	m.revenue?.forEach((rev, i) => {
		const sp = m.spending?.[i] ?? null;
		const bal = m.balance?.[i] ?? null;
		if (rev !== null && sp !== null && bal !== null && !close(rev - sp, bal, Math.abs(rev)))
			issue('balance', i, `revenue - spending ${(rev - sp).toFixed(1)} vs balance ${bal}`);
	});
	// Functions against their source's own COFOG total, else total spending.
	const fnSeries = Object.values(m.functions);
	const cofogTotal = fnSeries[0]?.map((_, i) => detail.total?.[i] ?? m.spending?.[i] ?? null);
	tree('functions', 'functions', cofogTotal, fnSeries, summed);
	for (const f of FUNCTIONS) {
		const subs = Object.entries(detail.functions)
			.filter(([k]) => k.startsWith(f.id))
			.map(([, v]) => v);
		tree('subfunctions', `${f.id}: sub-functions`, m.functions[f.id], subs, {
			orphans: false,
			// IMF COFOG publishes only some groups in some years.
			skip: (total, i) =>
				country.method === 'GFSM2014' &&
				partialL2(
					total,
					groupsOf(f.id).map((k) => detail.functions[k]?.[i] ?? null)
				)
		});
	}
	// Tree checks on the detail file: bases = total revenue, each base's items = the base, each
	// function's economic types = the function (the total's = the COFOG total). A part in a year
	// without its parent is an issue too.
	const rev = detail.revenue ?? {};
	const present = <T>(xs: (T | undefined)[]) => xs.filter((x): x is T => x !== undefined);
	tree('revenueBases', 'bases', m.revenue, present(REVENUE_BASES.map((b) => rev[b.id])));
	for (const b of REVENUE_BASES)
		tree(
			'revenueItems',
			b.id,
			rev[b.id],
			present(REVENUE_ITEMS.filter((x) => x.base === b.id).map((x) => rev[x.id]))
		);
	for (const [fn, t] of Object.entries(detail.types ?? {}))
		tree(
			'types',
			fn,
			fn === 'total' ? detail.total : m.functions[fn as Cofog1],
			present(ECON_TYPES.map((x) => t[x.id]))
		);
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
// Compact JSON (one series per line) keeps summary.json small and readable in
// diffs; data/ is excluded from Prettier.

const line = (v: unknown) => JSON.stringify(v);

/** One `"key":value` line per entry, comma-separated. */
const obj = (o: object, trailingComma = false) =>
	Object.entries(o).map(
		([k, v], i, a) => `${line(k)}:${line(v)}${i < a.length - 1 || trailingComma ? ',' : ''}`
	);

export function formatSummary(s: Summary): string {
	const country = (c: Country) => {
		const { revenueGroups, functions, ...totals } = c.money;
		const rows: string[] = [
			`"id":${line(c.id)},"name":${line(c.name)},"method":${line(c.method)},`,
			`"money":{`,
			...obj(totals, true),
			`"revenueGroups":{`,
			...obj(revenueGroups),
			`},"functions":{`,
			...obj(functions),
			`}},"denominators":{`,
			...obj(c.denominators),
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
	const rows = (o: object) => Object.entries(o).map(([k, v]) => `${line(k)}:${line(v)}`);
	const total = d.total ? `"total":${line(d.total)},` : '';
	const revenue = d.revenue ? `"revenue":{\n${rows(d.revenue).join(',\n')}\n},` : '';
	const types = d.types
		? `"types":{\n${Object.entries(d.types)
				.map(([fn, t]) => `${line(fn)}:{\n${rows(t).join(',\n')}\n}`)
				.join(',\n')}\n},`
		: '';
	return `{"id":${line(d.id)},"firstYear":${d.firstYear},${total}"functions":{\n${rows(d.functions).join(',\n')}\n},${revenue}${types}"sources":${line(d.sources)},"flags":${line(d.flags)}}\n`;
}
