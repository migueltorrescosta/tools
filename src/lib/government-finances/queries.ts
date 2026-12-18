// The queries scripts/government-finances/fetch.ts sends, and sources.json with an `api`
// template per source built from the same definitions, so the published templates are the
// exact queries (the spec checks each template against every country's queries).
import type { CountryInfo, SourceInfo } from './schema.ts';

export const START = 1995;
export const ESTAT = 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data';
export const IMF = 'https://api.imf.org/external/sdmx/2.1/data';
export const OECD = 'https://sdmx.oecd.org/public/rest/data';

export type Params = Record<string, string | string[]>;

/** A Eurostat JSON-stat query; repeated parameters for list values (several geo= at once). */
export function eurostatUrl(dataset: string, params: Params): string {
	const qs = new URLSearchParams({ format: 'JSON', lang: 'EN', sinceTimePeriod: String(START) });
	for (const [k, v] of Object.entries(params))
		for (const x of Array.isArray(v) ? v : [v]) qs.append(k, x);
	// Keep template placeholders readable rather than percent-encoded.
	return `${ESTAT}/${dataset}?${qs}`.replace(/%7B(\w+)%7D/g, '{$1}');
}

export type GfsFlow = 'GFS_SOO' | 'GFS_COFOG';
/** An IMF GFS query; an empty indicator list leaves the indicator open. */
export const imfGfsUrl = (flow: GfsFlow, iso3: string, indicators: string[]) =>
	`${IMF}/IMF.STA,${flow}/${iso3}.S13..${indicators.join('+')}.XDC.A?startPeriod=${START}`;
export const weoUrl = (iso3: string, indicators: string[]) =>
	`${IMF}/IMF.RES,WEO/${iso3}.${indicators.join('+')}.A?startPeriod=${START}`;
export const oecdUrl = (flowRef: string, key: string) =>
	`${OECD}/${flowRef}/${key}?startPeriod=${START}&format=csvfile`;

// ---- What is asked ------------------------------------------------------------------------

// gov_10a_main items used by build.ts (ESA 2010, receivable side).
export const MAIN_ITEMS = [
	'TR',
	'TE',
	'B9',
	'D2REC',
	'D211REC',
	'D5REC',
	'D51A_C1REC',
	'D51B_C2REC',
	'D91REC',
	'D61REC',
	'D7REC',
	'D9REC',
	'D92_D99REC',
	'P11_P12_P131',
	'D4REC',
	'D39REC',
	// Revenue layers (detail files): income taxes, taxes on production and imports, actual social
	// contributions (employers', households'), and transfers from the EU institutions (S212).
	'D51REC',
	'D21REC',
	'D611REC',
	'D613REC',
	'D7REC_S212',
	'D9REC_S212'
];
// gov_10a_taxag: fallback for the household/corporate income-tax split, and the tax leaves the
// main table does not publish (revenue layers): import taxes, excises, taxes on financial and
// capital transactions, recurrent property taxes, payroll taxes, employers' imputed
// contributions; D51, D21, D611 and D613 as fallbacks for the main table's items.
export const TAXAG_ITEMS = [
	'D51A_C1',
	'D51B_C2',
	'D51',
	'D21',
	'D212',
	'D214A',
	'D214C',
	'D29A',
	'D29C',
	'D59A',
	'D611',
	'D612',
	'D613'
];
// gov_10a_exp: total spending (TE) by function, and its economic types at COFOG level 1 and in
// total (TE = D1 + P2_D29_D5_D8 + D3 + D4 + D62_D632 + D7 + D9 + OP5ANP); DK publishes P2 and
// D29_D5_D8 instead of their sum.
export const EXP_ITEMS = [
	'TE',
	'D1',
	'P2_D29_D5_D8',
	'P2',
	'D29_D5_D8',
	'D3',
	'D4',
	'D62_D632',
	'D7',
	'D9',
	'OP5ANP'
];

export const SOO_ITEMS = [
	'G1',
	'G11',
	'G111',
	'G1111',
	'G1112',
	'G112',
	'G113',
	'G114',
	'G11411',
	'G1142',
	'G115',
	'G116',
	'G12',
	'G1211',
	'G1212',
	'G1213',
	'G1221',
	'G1222',
	'G1223',
	'G13',
	'G14',
	'G141',
	'G142',
	'G143',
	'G145',
	'G2',
	'G2M',
	'G31_A',
	'GNLB'
].map((c) => `${c}_T`);

// COFOG in IMF GFS: total outlays (TOTOUT), level 1 GF01..GF10, level 2 as GF + 2 digits + 1
// digit (individual or mixed services, GF071) or + 1 digit + 0 (collective services, GF0140),
// and some level 3 lines. Listing all of them overflows the API's 260-character key segment, so
// the COFOG query leaves the indicator open (COFOG_ITEMS is empty) and keeps the codes matching
// COFOG_CODE; it is still filtered by country, sector and unit (about 1 MB per country).
export const COFOG_ITEMS: string[] = [];
export const COFOG_CODE = /^(TOTOUT|GF\d{2,4})_T$/;

export const WEO_TOTALS = ['GGR', 'GGX', 'GGXCNL'];
export const WEO_DENOMINATORS = ['LP', 'NGDP', 'NGDPD', 'PCPI'];
/** One WEO query per country asks all of these; each plan keeps the ones it uses. */
export const WEO_ITEMS = [...WEO_TOTALS, ...WEO_DENOMINATORS];

/** Eurostat queries shared by all countries: one request per dataset, for every geo at once. */
const GOV = { sector: 'S13', unit: 'MIO_EUR' };
export const ESTAT_GOV: Record<string, Params> = {
	gov_10a_main: { ...GOV, na_item: MAIN_ITEMS },
	gov_10a_taxag: { ...GOV, na_item: TAXAG_ITEMS },
	gov_10a_exp: { ...GOV, na_item: EXP_ITEMS },
	// EDP notification balance: fallback where gov_10a_main leaves B9 blank (DK 2024-25).
	gov_10dd_edpt1: { ...GOV, na_item: 'B9' }
};
export const ESTAT_DENOMINATORS: Record<string, Params> = {
	demo_pjan: { age: 'TOTAL', sex: 'T', unit: 'NR' },
	// GDP in national currency too, kept for Eurostat GFS countries: CP_MNAC / CP_MEUR is the
	// rate Eurostat converted with (for euro members, euros at the irrevocable rate per ECU or
	// euro before adoption), which build.ts uses to express real terms in national currency.
	nama_10_gdp: { na_item: 'B1GQ', unit: ['CP_MEUR', 'CP_MNAC'] },
	prc_ppp_ind: { na_item: 'PLI_EU27_2020', ppp_cat: 'GDP' },
	prc_hicp_aind: { coicop: 'CP00', unit: 'INX_A_AVG' },
	lfst_hhnhtych: { n_child: 'TOTAL', phhcomp: 'TOTAL', agechild: 'TOTAL', unit: 'THS_HH' },
	ilc_lvph01: { unit: 'AVG' }
};
/** Annual average rates for these currencies; USD always too (the WEO-implied rate needs it). */
export const rateParams = (currencies: string[]): Params => ({
	currency: [...currencies, 'USD'],
	statinfo: 'AVG'
});

interface OecdQuery {
	flowRef: string;
	key: (iso3: string) => string;
	/** The code a CSV row is kept under, or null to drop the row. */
	codeOf: (r: Record<string, string>) => string | null;
}
/** OECD Table 11 transactions: total spending (OTE) and the economic types. */
export const T11_ITEMS = ['D1', 'P2', 'D3', 'D4', 'D62', 'D632', 'D7', 'D9', 'P5', 'NP', 'OTE'];
const blanks = (n: number) => Array(n).fill('');
export const OECD_QUERIES: Record<string, OecdQuery> = {
	'oecd:table12_rev': {
		flowRef: 'OECD.SDD.NAD,DSD_NASEC10@DF_TABLE12_REV,',
		key: (iso3) => ['A', iso3, 'S13', ...blanks(10)].join('.'),
		codeOf: (r) => (r.UNIT_MEASURE === 'XDC' && r.ACCOUNTING_ENTRY === 'C' ? r.TRANSACTION : null)
	},
	// Spending by function (OTE, kept under the COFOG code) and by function × transaction at COFOG
	// level 1 and in total (kept as GF07.D1, _T.P2). The counterpart sector is left open: D4, D7
	// and D9 are published under counterpart S13, the others under _Z (each code under one
	// counterpart only, checked in the cache; fetch.ts throws if a code and year come twice).
	'oecd:table11': {
		flowRef: 'OECD.SDD.NAD,DSD_NASEC10@DF_TABLE11,',
		key: (iso3) => `A.${iso3}.S13..D.${T11_ITEMS.join('+')}...XDC....`,
		codeOf: (r) =>
			r.TRANSACTION === 'OTE'
				? r.EXPENDITURE
				: /^(_T|GF\d\d)$/.test(r.EXPENDITURE)
					? `${r.EXPENDITURE}.${r.TRANSACTION}`
					: null
	},
	'oecd:table12_exp': {
		flowRef: 'OECD.SDD.NAD,DSD_NASEC10@DF_TABLE12_EXP,',
		key: (iso3) => ['A', iso3, 'S13', '_Z', 'D', 'OTE', ...blanks(7)].join('.'),
		codeOf: (r) => (r.UNIT_MEASURE === 'XDC' ? r.TRANSACTION : null)
	},
	'oecd:table12_bal': {
		flowRef: 'OECD.SDD.NAD,DSD_NASEC10@DF_TABLE12_BAL,',
		key: (iso3) => ['A', iso3, 'S13', '', '', 'B9', ...blanks(7)].join('.'),
		codeOf: (r) => (r.UNIT_MEASURE === 'XDC' ? r.TRANSACTION : null)
	},
	'oecd:rs_global': {
		flowRef: 'OECD.CTP.TPS,DSD_REV_COMP_GLOBAL@DF_RSGLOBAL,',
		key: (iso3) => `${iso3}.TAX_REV.S13.._T.XDC.A`,
		codeOf: (r) =>
			['TOTALTAX', '1100', '1200', '2000', '5111'].includes(r.REVENUE_CODE) ? r.REVENUE_CODE : null
	}
};
const oecdQueryUrl = (source: string, iso3: string) =>
	oecdUrl(OECD_QUERIES[source].flowRef, OECD_QUERIES[source].key(iso3));

// ---- Which queries a country needs ----------------------------------------------------------

export const usesWeo = (c: CountryInfo) => c.plan !== 'eurostat' && c.plan !== 'none';
export const needsRate = (c: CountryInfo) => usesWeo(c) && c.currency !== 'EUR';

/**
 * Every query fetch.ts sends for a country, by source key, in its one-country form. Eurostat
 * datasets and exchange rates are sent once for all countries (several geo= or currency=
 * values) and split; this is the query fetch.ts falls back to for one geo.
 */
export function countryQueries(c: CountryInfo): Record<string, string> {
	const out: Record<string, string> = {};
	const geo = c.eurostat;
	if (geo && c.plan === 'eurostat')
		for (const [dataset, params] of Object.entries(ESTAT_GOV))
			out[`eurostat:${dataset}`] = eurostatUrl(dataset, { geo, ...params });
	if (geo && c.plan !== 'none')
		for (const [dataset, params] of Object.entries(ESTAT_DENOMINATORS))
			out[`eurostat:${dataset}`] = eurostatUrl(dataset, { geo, ...params });
	if (needsRate(c))
		out['eurostat:ert_bil_eur_a'] = eurostatUrl('ert_bil_eur_a', rateParams([c.currency]));
	if (c.plan === 'oecd')
		for (const s of ['oecd:table12_rev', 'oecd:table11', 'oecd:table12_exp', 'oecd:table12_bal'])
			out[s] = oecdQueryUrl(s, c.iso3);
	if (c.plan === 'etab') out['oecd:rs_global'] = oecdQueryUrl('oecd:rs_global', c.iso3);
	if (c.plan === 'imf') {
		out['imf:gfs_soo'] = imfGfsUrl('GFS_SOO', c.iso3, SOO_ITEMS);
		out['imf:gfs_cofog'] = imfGfsUrl('GFS_COFOG', c.iso3, COFOG_ITEMS);
	}
	if (usesWeo(c)) out['imf:weo'] = weoUrl(c.iso3, WEO_ITEMS);
	return out;
}

// ---- National sources -------------------------------------------------------------------------

/** A PxWeb query body: each variable's values ('*' for all), answered as JSON-stat. */
export function pxQuery(selection: Record<string, string[] | '*'>): string {
	return JSON.stringify({
		query: Object.entries(selection).map(([code, values]) => ({
			code,
			selection: values === '*' ? { filter: 'all', values: ['*'] } : { filter: 'item', values }
		})),
		response: { format: 'json-stat' }
	});
}

/**
 * A query to a national statistics office, for one country: a GET of `url`, or a POST of `body`
 * (PxWeb). The ONS page is fetched for its single .xlsx link, which is then downloaded.
 */
export interface NationalQuery {
	country: string;
	url: string;
	body?: string;
}
const GEOSTAT = 'https://pc-axis.geostat.ge/PxWeb/api/v1/en/Database';
const STATBANK_MD =
	'https://statbank.statistica.md/PxWeb/api/v1/en/30 Statistica sociala/04 NIV/NIV030';
const ETAB = 'https://etab.llv.li/PXWEb/api/v1/de/eTab';
const px = (country: string, url: string, selection: Record<string, string[] | '*'>) => ({
	country,
	url: encodeURI(url),
	body: pxQuery(selection)
});
/** MD average household size, whole country: one table per series (docs: Households). */
const mdSize = (table: string) => px('MD', `${STATBANK_MD}/${table}`, { Medii: ['0'] });
export const NATIONAL_QUERIES: Record<string, NationalQuery> = {
	'ons:families_households': {
		country: 'UK',
		url: 'https://www.ons.gov.uk/peoplepopulationandcommunity/birthsdeathsandmarriages/families/datasets/familiesandhouseholdsfamiliesandhouseholds'
	},
	// Integrated Household Survey: average monthly income per household and per person (total
	// income, whole country); their ratio is the average household size.
	'geostat:income': px(
		'GE',
		`${GEOSTAT}/Social Statistics/Living Conditions, Subsistence Minimum/income.px`,
		{ Target: ['1', '2'], Source: ['0'], Year: '*', Area: ['2'] }
	),
	'geostat:census2014_households': px(
		'GE',
		`${GEOSTAT}/Population Census 2014/Households/54_Distribution of private  households by size.px`,
		// Persons living in private households, and the number of private households.
		{ Regions: ['0'], 'Urban/Rural': ['0'], 'households by size': ['0', '1'] }
	),
	'statbank:NIV030100': mdSize('NIV030100.px'),
	'statbank:NIV030100_2019-2024': mdSize(
		'Serii intrerupte/NIV030_2019-2024/NIV030100_2019-2024.px'
	),
	'statbank:NIV030100rcl': mdSize('Serii intrerupte/04 NIV_2014-2018/NIV030100rcl.px'),
	'statbank:NIV030100_2006-2018': mdSize('Serii intrerupte/04 NIV_2006-2018/NIV030100.px'),
	'etab:251.001d': px('LI', `${ETAB}/Bevölkerung/Haushalte, Familien/251.001d.px`, {
		Stichtag: '*',
		Haushaltstyp: ['0'],
		Haushaltsgrösse: ['0'],
		Gemeinde: ['0']
	}),
	'etab:411.222': px(
		'LI',
		`${ETAB}/Soziales/Vermögens- und Einkommensverteilung/Vermögen/411.222.px`,
		{ Jahr: '*', Haushaltsgrösse: ['0'], Vermögen: ['0'], Vermögensklasse: ['0'] }
	),
	// Finanzstatistik, general government (S.13 Staat), every year since 2011.
	'etab:501.021': px('LI', `${ETAB}/Staat und Politik/Öffentliche Finanzen/501.021.px`, {
		Jahr: '*',
		Art: '*',
		Teilsektor: ['0'],
		'Institutionelle Einheit': ['0']
	}),
	'etab:501.031': px('LI', `${ETAB}/Staat und Politik/Öffentliche Finanzen/501.031.px`, {
		Jahr: '*',
		Funktion: '*',
		Teilsektor: ['0']
	}),
	'etab:501.032': px('LI', `${ETAB}/Staat und Politik/Öffentliche Finanzen/501.032.px`, {
		Jahr: '*',
		Funktion: '*',
		Art: '*'
	})
};

/**
 * A source's `api` template filled in for a country: `{geo}` is the country's code at that
 * publisher (Eurostat geo, else ISO alpha-3), `{currency}` its currency.
 */
export function fillTemplate(api: string, c: CountryInfo): string {
	const geo = api.startsWith(ESTAT) ? (c.eurostat ?? '') : c.iso3;
	return api.replaceAll('{geo}', geo).replaceAll('{currency}', c.currency);
}

// ---- sources.json -----------------------------------------------------------------------------

const ESTAT_LICENCE =
	'Eurostat copyright notice: reuse authorised with acknowledgement; modified by the tool';
const estat = (dataset: string, title: string, api: string): SourceInfo => ({
	publisher: 'Eurostat',
	dataset,
	title,
	doi: `https://doi.org/10.2908/${dataset}`,
	page: `https://ec.europa.eu/eurostat/databrowser/view/${dataset}/default/table?lang=en`,
	api,
	licence: ESTAT_LICENCE,
	credit: `Source: Eurostat, ${title} (${dataset}), https://doi.org/10.2908/${dataset}`
});
const estatGeo = (dataset: string, title: string) =>
	estat(
		dataset,
		title,
		eurostatUrl(dataset, { geo: '{geo}', ...(ESTAT_GOV[dataset] ?? ESTAT_DENOMINATORS[dataset]) })
	);
const IMF_LICENCE =
	'IMF copyright and terms of use: free non-commercial redistribution with attribution';
const OECD_LICENCE = 'CC BY 4.0';
const oecdPage = (agency: string, dataset: string) =>
	`https://data-explorer.oecd.org/vis?df[ds]=dsDisseminateFinalDMZ&df[id]=${dataset.replace('@', '%40')}&df[ag]=${agency}`;
const oecd = (source: string, title: string, credit: string): SourceInfo => {
	const [agency, dataset] = OECD_QUERIES[source].flowRef.split(',');
	return {
		publisher: 'OECD',
		dataset,
		title,
		page: oecdPage(agency, dataset),
		api: oecdQueryUrl(source, '{geo}'),
		licence: OECD_LICENCE,
		credit: `Source: OECD, ${credit}, OECD Data Explorer`
	};
};
const imf = (agency: string, dataset: string, title: string, api: string): SourceInfo => ({
	publisher: 'IMF',
	dataset,
	title,
	page: `https://data.imf.org/en/datasets/${agency}:${dataset}`,
	api,
	licence: IMF_LICENCE,
	credit: `Source: International Monetary Fund, ${title.startsWith('World') ? title : `Government Finance Statistics (${dataset})`}, https://data.imf.org/en/datasets/${agency}:${dataset}`
});

const national = (
	key: string,
	info: Omit<SourceInfo, 'api' | 'body' | 'country' | 'credit'> & { credit?: string }
): SourceInfo => {
	const q = NATIONAL_QUERIES[key];
	return {
		...info,
		api: q.url,
		...(q.body ? { body: q.body } : {}),
		country: q.country,
		credit: info.credit ?? `Source: ${info.publisher}, ${info.title}, ${info.page}`
	};
};
const OGL = 'Open Government Licence v3.0';
const ETAB_PAGE = 'https://etab.llv.li';
const ETAB_LICENCE = 'Amt für Statistik Liechtenstein: free reuse with the source named';
const etab = (key: string, dataset: string, title: string) =>
	national(key, {
		publisher: 'Amt für Statistik Liechtenstein',
		dataset,
		title,
		page: ETAB_PAGE,
		licence: ETAB_LICENCE,
		credit: `Source: Amt für Statistik Liechtenstein, ${dataset.startsWith('501') ? 'Finanzstatistik' : title} (eTab ${dataset}), ${ETAB_PAGE}`
	});
const NBS_MD = 'National Bureau of Statistics of the Republic of Moldova';
const NBS_LICENCE = 'NBS Moldova: free reuse with the source named';
const mdSource = (key: string, dataset: string, years: string) =>
	national(key, {
		publisher: NBS_MD,
		dataset,
		title: `Average size of households by area, ${years} (Household Budget Survey)`,
		page: 'https://statbank.statistica.md',
		licence: NBS_LICENCE
	});
const GEOSTAT_LICENCE = 'Geostat: free reuse with the source named';

/**
 * Values typed in from national publications (manual.json): `api` is the main document; each
 * series in manual.json names every document it was read from.
 */
const manual = (country: string, info: Omit<SourceInfo, 'country' | 'credit'>): SourceInfo => ({
	...info,
	country,
	credit: `Source: ${info.publisher}, ${info.title}, ${info.api}`
});

export const SOURCES: Record<string, SourceInfo> = {
	'eurostat:gov_10a_main': estatGeo(
		'gov_10a_main',
		'Government revenue, expenditure and main aggregates'
	),
	'eurostat:gov_10a_taxag': estatGeo('gov_10a_taxag', 'Main national accounts tax aggregates'),
	'eurostat:gov_10a_exp': estatGeo(
		'gov_10a_exp',
		'General government expenditure by function (COFOG)'
	),
	'eurostat:gov_10dd_edpt1': estatGeo(
		'gov_10dd_edpt1',
		'Government deficit/surplus, debt and associated data (EDP notification)'
	),
	'eurostat:demo_pjan': estatGeo('demo_pjan', 'Population on 1 January by age and sex'),
	'eurostat:nama_10_gdp': estatGeo('nama_10_gdp', 'GDP and main components'),
	'eurostat:prc_ppp_ind': estatGeo('prc_ppp_ind', 'Purchasing power parities, price level indices'),
	'eurostat:prc_hicp_aind': estatGeo('prc_hicp_aind', 'HICP, annual data (average index)'),
	'eurostat:ert_bil_eur_a': estat(
		'ert_bil_eur_a',
		'Euro/ECU exchange rates, annual data',
		eurostatUrl('ert_bil_eur_a', rateParams(['{currency}']))
	),
	'eurostat:lfst_hhnhtych': estatGeo(
		'lfst_hhnhtych',
		'Number of households by household composition (EU-LFS)'
	),
	'eurostat:ilc_lvph01': estatGeo('ilc_lvph01', 'Average household size (EU-SILC)'),
	'oecd:table11': oecd(
		'oecd:table11',
		'Annual government expenditure by function (COFOG)',
		'Annual government expenditure by function (COFOG)'
	),
	'oecd:table12_rev': oecd(
		'oecd:table12_rev',
		'Annual government revenue (SNA Table 12)',
		'Annual government revenue (Table 12)'
	),
	'oecd:table12_exp': oecd(
		'oecd:table12_exp',
		'Annual government expenditure (SNA Table 12)',
		'Annual government expenditure (Table 12)'
	),
	'oecd:table12_bal': oecd(
		'oecd:table12_bal',
		'Annual government balance (SNA Table 12)',
		'Annual government balance (Table 12)'
	),
	'oecd:rs_global': oecd(
		'oecd:rs_global',
		'Global Revenue Statistics',
		'Global Revenue Statistics Database'
	),
	'imf:gfs_soo': imf(
		'IMF.STA',
		'GFS_SOO',
		'Government Finance Statistics, Statement of Operations',
		imfGfsUrl('GFS_SOO', '{geo}', SOO_ITEMS)
	),
	'imf:gfs_cofog': imf(
		'IMF.STA',
		'GFS_COFOG',
		'Government Finance Statistics, Expenditure by Function of Government',
		imfGfsUrl('GFS_COFOG', '{geo}', COFOG_ITEMS)
	),
	'imf:weo': imf('IMF.RES', 'WEO', 'World Economic Outlook database', weoUrl('{geo}', WEO_ITEMS)),
	'ons:families_households': national('ons:families_households', {
		publisher: 'Office for National Statistics',
		dataset: 'familiesandhouseholds',
		title: 'Families and households in the UK (households by size, table 5)',
		page: NATIONAL_QUERIES['ons:families_households'].url,
		licence: OGL,
		credit:
			'Source: Office for National Statistics, Families and households in the UK, licensed under the Open Government Licence v3.0'
	}),
	'geostat:income': national('geostat:income', {
		publisher: 'National Statistics Office of Georgia (Geostat)',
		dataset: 'income.px',
		title: 'Average monthly incomes per household and per person (Integrated Household Survey)',
		page: 'https://pc-axis.geostat.ge',
		licence: GEOSTAT_LICENCE
	}),
	'geostat:census2014_households': national('geostat:census2014_households', {
		publisher: 'National Statistics Office of Georgia (Geostat)',
		dataset: '54_Distribution of private households by size.px',
		title: 'Private households, 2014 General Population Census',
		page: 'https://pc-axis.geostat.ge',
		licence: GEOSTAT_LICENCE
	}),
	'statbank:NIV030100': mdSource('statbank:NIV030100', 'NIV030100', 'current year'),
	'statbank:NIV030100_2019-2024': mdSource(
		'statbank:NIV030100_2019-2024',
		'NIV030100_2019-2024',
		'2019-2024'
	),
	'statbank:NIV030100rcl': mdSource(
		'statbank:NIV030100rcl',
		'NIV030100rcl',
		'2014-2018, usual residents'
	),
	'statbank:NIV030100_2006-2018': mdSource(
		'statbank:NIV030100_2006-2018',
		'NIV030100 (2006-2018)',
		'2006-2018, resident population'
	),
	'etab:251.001d': etab('etab:251.001d', '251.001d', 'Private households (census)'),
	'etab:411.222': etab(
		'etab:411.222',
		'411.222',
		'Private households (statistics of household finances, register)'
	),
	'etab:501.021': etab(
		'etab:501.021',
		'501.021',
		'General government revenue and spending by type (Finanzstatistik)'
	),
	'etab:501.031': etab(
		'etab:501.031',
		'501.031',
		'General government spending by function (Finanzstatistik)'
	),
	'etab:501.032': etab(
		'etab:501.032',
		'501.032',
		'General government spending by function and type (Finanzstatistik)'
	),
	'manual:ukrstat': manual('UA', {
		publisher: 'State Statistics Service of Ukraine',
		dataset: 'Household living conditions survey',
		title: 'Number and average size of households (sample survey of household living conditions)',
		page: 'https://ukrstat.gov.ua',
		api: 'https://kr.ukrstat.gov.ua/include/mvc/view/public/plangraf/pkp23/osdhdo2.pdf',
		licence: 'State Statistics Service of Ukraine: free reuse with the source named'
	}),
	'manual:undesa_household_size': manual('BY', {
		publisher: 'United Nations, Department of Economic and Social Affairs, Population Division',
		dataset: 'Database on Household Size and Composition',
		title: 'Average household size (Database on Household Size and Composition)',
		page: 'https://www.un.org/development/desa/pd/data/household-size-and-composition',
		api: 'https://statbase.ru/data/blr-average-household-size/',
		licence: 'United Nations: free reuse with the source named'
	}),
	'manual:ad_llars': manual('AD', {
		publisher: "Departament d'Estadística d'Andorra",
		dataset: 'A013',
		title: 'Estadística de llars (households, from the population estimate)',
		page: 'https://www.estadistica.ad',
		api: 'https://www.altaveu.com/uploads/s1/23/40/80/4/estadi-stica-de-llars-any-2025.pdf',
		licence: "Departament d'Estadística: free reuse with the source named"
	}),
	'manual:sm_supplemento': manual('SM', {
		publisher: 'Ufficio Informatica, Tecnologia, Dati e Statistica, San Marino',
		dataset: 'Supplemento al Bollettino di Statistica',
		title: 'Households in the population register (Supplemento al Bollettino di Statistica)',
		page: 'https://www.statistica.sm',
		api: 'https://www.statistica.sm/pub2/StatisticaSM/dam/jcr:8c8d58b8-903e-4fcd-a59b-22314f7f1621/Supplemento_2025.pdf',
		licence: 'Ufficio di Statistica San Marino: free reuse with the source named'
	})
};
