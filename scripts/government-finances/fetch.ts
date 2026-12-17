// Fetch the public statistics behind /government-finances and write one source file per
// country: src/routes/government-finances/data/sources/countries/<ISO2>.json, plus
// data/sources/sources.json. Source files keep native codes and units; the mapping onto the
// page's categories is in src/lib/government-finances/build.ts.
//
// Requests are sequential, paced and retried with backoff. Each Eurostat dataset is one request
// for all countries (split by geo), exchange rates one request, IMF WEO one request per country.
// IMF queries are always filtered by country, sector, indicator list and unit (an unfiltered
// GFS_COFOG call is about 190 MB).
//
// Usage: node scripts/government-finances/fetch.ts [--country PT] [--cache <dir>]
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import {
	COUNTRIES,
	methodOf,
	type CountryInfo,
	type SourceFile,
	type SourceInfo,
	type SourceSeries
} from '../../src/lib/government-finances/schema.ts';
import {
	formatSourceFile,
	roundSignificant,
	yearRanges
} from '../../src/lib/government-finances/build.ts';
import { parseCsv } from '../../src/lib/symbolic-regression/csv.ts';

const OUT = 'src/routes/government-finances/data/sources';
const START = 1995;
const ESTAT = 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data';
const IMF = 'https://api.imf.org/external/sdmx/2.1/data';
const OECD = 'https://sdmx.oecd.org/public/rest/data';

const arg = (name: string): string | undefined => {
	const i = process.argv.indexOf(name);
	return i === -1 ? undefined : process.argv[i + 1];
};
const onlyCountry = arg('--country');
const cacheDir = arg('--cache');
if (cacheDir) mkdirSync(cacheDir, { recursive: true });

// ---- HTTP with cache, pacing and retries ---------------------------------------------------

let lastRequest = 0;

interface Response_ {
	status: number;
	body: string;
}

async function get(url: string): Promise<Response_> {
	const key = createHash('sha1').update(url).digest('hex');
	const file = cacheDir ? join(cacheDir, `${key}.json`) : null;
	if (file && existsSync(file)) return JSON.parse(readFileSync(file, 'utf8')) as Response_;
	let delay = 5000;
	for (let attempt = 1; ; attempt++) {
		const wait = lastRequest + 700 - Date.now();
		if (wait > 0) await sleep(wait);
		lastRequest = Date.now();
		try {
			const res = await fetch(url, { signal: AbortSignal.timeout(180_000) });
			const body = await res.text();
			// 4xx (except 429) means "no such data" at these APIs: cache it as an empty answer.
			if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429)) {
				const out = { status: res.status, body: res.ok ? body : body.slice(0, 500) };
				if (file) writeFileSync(file, JSON.stringify(out));
				return out;
			}
			throw new Error(`HTTP ${res.status}`);
		} catch (err) {
			if (attempt >= 6) throw new Error(`${url}: ${(err as Error).message}`, { cause: err });
			console.warn(`  retry ${attempt} in ${delay / 1000}s: ${(err as Error).message}`);
			await sleep(delay);
			delay *= 2;
		}
	}
}

const failures: string[] = [];

// ---- Eurostat JSON-stat ----------------------------------------------------------------------

interface Row {
	dims: Record<string, string>;
	year: string;
	value: number;
	flag?: string;
}

type Params = Record<string, string | string[]>;

/** Rows of a Eurostat query; null when the API refuses it (any answer but 200). */
async function eurostat(dataset: string, params: Params): Promise<Row[] | null> {
	const qs = new URLSearchParams({ format: 'JSON', lang: 'EN', sinceTimePeriod: String(START) });
	for (const [k, v] of Object.entries(params))
		for (const x of Array.isArray(v) ? v : [v]) qs.append(k, x);
	const url = `${ESTAT}/${dataset}?${qs}`;
	const res = await get(url);
	if (res.status !== 200) return null;
	const d = JSON.parse(res.body) as {
		id: string[];
		size: number[];
		dimension: Record<string, { category: { index: Record<string, number> } }>;
		value: Record<string, number> | number[];
		status?: Record<string, string> | string[];
	};
	const codes = d.id.map((dim) => {
		const out: string[] = [];
		for (const [code, i] of Object.entries(d.dimension[dim].category.index)) out[i] = code;
		return out;
	});
	const rows: Row[] = [];
	for (const [k, value] of Object.entries(d.value)) {
		if (value === null || value === undefined) continue;
		let rest = Number(k);
		const dims: Record<string, string> = {};
		for (let j = d.id.length - 1; j >= 0; j--) {
			dims[d.id[j]] = codes[j][rest % d.size[j]];
			rest = Math.floor(rest / d.size[j]);
		}
		const flag = d.status ? (d.status as Record<string, string>)[k] : undefined;
		rows.push({ dims, year: dims.time, value, flag: flag || undefined });
	}
	return rows;
}

/** Group rows into series by one dimension (or a fixed code). */
function toSeries(
	rows: Row[],
	source: string,
	unit: string,
	codeOf: (r: Row) => string,
	scale = 1
): SourceSeries[] {
	const by = new Map<string, SourceSeries>();
	for (const r of rows) {
		if (Number(r.year) < START) continue;
		const code = codeOf(r);
		let s = by.get(code);
		if (!s) by.set(code, (s = { source, code, unit, values: {} }));
		s.values[r.year] = roundSignificant(r.value * scale, 10);
		if (r.flag) (s.flags ??= {})[r.year] = r.flag;
	}
	return [...by.values()];
}

/**
 * One Eurostat query for every geo (repeated geo= parameters), split by geo. If the API refuses
 * the combined query, each geo is asked on its own.
 */
async function eurostatByGeo(dataset: string, geos: string[], params: Params) {
	const out = new Map<string, Row[]>(geos.map((g) => [g, []]));
	if (geos.length === 0) return out;
	const rows = await eurostat(dataset, { geo: geos, ...params });
	if (rows) {
		for (const r of rows) out.get(r.dims.geo)?.push(r);
		return out;
	}
	if (geos.length > 1) {
		console.warn(`  ${dataset}: combined query refused, asking each geo`);
		for (const g of geos) out.set(g, (await eurostat(dataset, { geo: g, ...params })) ?? []);
	}
	return out;
}

// ---- SDMX-ML (IMF) and SDMX CSV (OECD) --------------------------------------------------------

function attrs(tag: string): Record<string, string> {
	const out: Record<string, string> = {};
	for (const m of tag.matchAll(/([A-Za-z_:]+)="([^"]*)"/g)) out[m[1]] = m[2];
	return out;
}

/** Series of an SDMX 2.1 structure-specific message, values in units. */
function parseSdmxMl(xml: string) {
	const out: { attrs: Record<string, string>; obs: Record<string, string>[] }[] = [];
	for (const m of xml.matchAll(/<Series\s([^>]*?)(\/>|>([\s\S]*?)<\/Series>)/g)) {
		const obs = [...(m[3] ?? '').matchAll(/<Obs\s([^>]*?)\/?>/g)].map((o) => attrs(o[1]));
		out.push({ attrs: attrs(m[1]), obs });
	}
	return out;
}

/** SDMX CSV rows as records keyed by the header. */
function csvRecords(text: string): Record<string, string>[] {
	const { header, rows } = parseCsv(text, ',');
	return rows.map((c) => Object.fromEntries(header.map((h, i) => [h, c[i]])));
}

async function imfGfs(flow: 'GFS_SOO' | 'GFS_COFOG', iso3: string, indicators: string[] | RegExp) {
	const key = Array.isArray(indicators) ? indicators.join('+') : '';
	const url = `${IMF}/IMF.STA,${flow}/${iso3}.S13..${key}.XDC.A?startPeriod=${START}`;
	const res = await get(url);
	const series: SourceSeries[] = [];
	const cash: Record<string, number[]> = {};
	if (res.status !== 200) return { series, cash };
	const source = flow === 'GFS_SOO' ? 'imf:gfs_soo' : 'imf:gfs_cofog';
	for (const s of parseSdmxMl(res.body)) {
		if (!Array.isArray(indicators) && !indicators.test(s.attrs.INDICATOR)) continue;
		const values: Record<string, number> = {};
		const flags: Record<string, string> = {};
		let basis: string | undefined;
		const years = s.obs
			.filter((o) => o.OBS_VALUE !== undefined && o.OBS_VALUE !== '' && o.OBS_VALUE !== 'NaN')
			.sort((a, b) => Number(a.TIME_PERIOD) - Number(b.TIME_PERIOD));
		for (const o of years) {
			const y = o.TIME_PERIOD;
			values[y] = roundSignificant(Number(o.OBS_VALUE) / 1e6, 10);
			// NATURE_OF_DATA: P provisional, E estimated. A change of recording basis (cash CA,
			// accrual AC) between consecutive years is a break.
			let f = IMF_NATURE[o.NATURE_OF_DATA] ?? '';
			const b = o.BASES_OF_RECORDING_CASH_NON_CASH;
			if (basis && b && b !== basis) f += 'b';
			if (b) basis = b;
			if (f) flags[y] = [...new Set(f)].sort().join('');
			if (b === 'CA') (cash[s.attrs.INDICATOR.replace(/_T$/, '')] ??= []).push(Number(y));
		}
		if (Object.keys(values).length === 0) continue;
		series.push({
			source,
			code: s.attrs.INDICATOR.replace(/_T$/, ''),
			unit: 'MIO_NAC',
			values,
			...(Object.keys(flags).length ? { flags } : {})
		});
	}
	return { series, cash };
}

const IMF_NATURE: Record<string, string> = { P: 'p', E: 'e' };

/**
 * WEO mixes actuals and projections. Each country and indicator carries LATEST_ACTUAL_ANNUAL_DATA
 * (on its SDMX Group); years after it are IMF estimates or projections and are dropped. Where
 * the attribute is missing, keep years up to two before the country's WEO update year.
 */
async function weo(iso3: string, indicators: string[]) {
	const url = `${IMF}/IMF.RES,WEO/${iso3}.${indicators.join('+')}.A?startPeriod=${START}`;
	const res = await get(url);
	if (res.status !== 200) return { series: [] as SourceSeries[], lastYear: null as number | null };
	const series: SourceSeries[] = [];
	let lastYear: number | null = null;
	const latest = new Map<string, number>();
	for (const g of res.body.matchAll(/<Group\s([^>]*?)\/?>/g)) {
		const a = attrs(g[1]);
		if (a.INDICATOR && a.LATEST_ACTUAL_ANNUAL_DATA)
			latest.set(a.INDICATOR, Number(a.LATEST_ACTUAL_ANNUAL_DATA));
	}
	for (const s of parseSdmxMl(res.body)) {
		const updated = Number((s.attrs.COUNTRY_UPDATE_DATE ?? '').split('/')[2]);
		if (!updated) continue;
		const ind = s.attrs.INDICATOR;
		const cut = latest.get(ind) || updated - 2;
		if (['GGR', 'GGX', 'GGXCNL'].includes(ind)) lastYear = Math.max(lastYear ?? 0, cut);
		const unit =
			ind === 'LP' ? 'PERSON' : ind === 'PCPI' ? 'INDEX' : ind === 'NGDPD' ? 'MIO_USD' : 'MIO_NAC';
		const scale = unit.startsWith('MIO_') ? 1e-6 : 1;
		const values: Record<string, number> = {};
		for (const o of s.obs) {
			if (!o.OBS_VALUE || Number(o.TIME_PERIOD) > cut) continue;
			values[o.TIME_PERIOD] = roundSignificant(Number(o.OBS_VALUE) * scale, 10);
		}
		if (Object.keys(values).length)
			series.push({ source: 'imf:weo', code: s.attrs.INDICATOR, unit, values });
	}
	return { series, lastYear };
}

const OECD_FLAGS: Record<string, string> = { P: 'p', E: 'e', B: 'b' };

async function oecd(
	flowRef: string,
	key: string,
	source: string,
	codeOf: (r: Record<string, string>) => string | null
) {
	const url = `${OECD}/${flowRef}/${key}?startPeriod=${START}&format=csvfile`;
	const res = await get(url);
	if (res.status !== 200) return [];
	const rows: Row[] = csvRecords(res.body)
		.filter((r) => r.OBS_VALUE !== '' && codeOf(r))
		.map((r) => ({
			dims: r,
			year: r.TIME_PERIOD,
			value: Number(r.OBS_VALUE) * 10 ** (Number(r.UNIT_MULT || 0) - 6),
			flag: OECD_FLAGS[r.OBS_STATUS]
		}));
	return toSeries(rows, source, 'MIO_NAC', (r) => codeOf(r.dims) as string);
}

// ---- Per-country queries ------------------------------------------------------------------

// gov_10a_main items used by build.ts (ESA 2010, receivable side).
const MAIN_ITEMS = [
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
	'D39REC'
];
// gov_10a_taxag fallback for the household/corporate income-tax split.
const TAXAG_ITEMS = ['D51A_C1', 'D51B_C2'];

const SOO_ITEMS = [
	'G1',
	'G11',
	'G111',
	'G1111',
	'G1112',
	'G11411',
	'G12',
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
// the COFOG query leaves the indicator open; it is still filtered by country, sector and unit
// (about 1 MB per country).
const COFOG_CODE = /^(TOTOUT|GF\d{2,4})_T$/;

const WEO_TOTALS = ['GGR', 'GGX', 'GGXCNL'];
const WEO_DENOMINATORS = ['LP', 'NGDP', 'NGDPD', 'PCPI'];

/** Eurostat queries shared by all countries: one request per dataset, split by geo. */
const GOV = { sector: 'S13', unit: 'MIO_EUR' };
const ESTAT_GOV: Record<string, Params> = {
	gov_10a_main: { ...GOV, na_item: MAIN_ITEMS },
	gov_10a_taxag: { ...GOV, na_item: TAXAG_ITEMS },
	gov_10a_exp: { ...GOV, na_item: 'TE' },
	// EDP notification balance: fallback where gov_10a_main leaves B9 blank (DK 2024-25).
	gov_10dd_edpt1: { ...GOV, na_item: 'B9' }
};
const ESTAT_DENOMINATORS: Record<string, Params> = {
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

interface Shared {
	/** dataset -> geo -> rows */
	estat: Map<string, Map<string, Row[]>>;
	/** ert_bil_eur_a rows for every currency needed, and USD. */
	rates: Row[];
}

async function fetchShared(targets: CountryInfo[]): Promise<Shared> {
	const geos = (pick: (c: CountryInfo) => boolean) =>
		targets.filter((c) => c.eurostat && pick(c)).map((c) => c.eurostat as string);
	const gov = geos((c) => c.plan === 'eurostat');
	const den = geos((c) => c.plan !== 'none');
	const estat = new Map<string, Map<string, Row[]>>();
	for (const [dataset, params] of Object.entries(ESTAT_GOV))
		estat.set(dataset, await eurostatByGeo(dataset, gov, params));
	for (const [dataset, params] of Object.entries(ESTAT_DENOMINATORS))
		estat.set(dataset, await eurostatByGeo(dataset, den, params));
	// USD too: build.ts falls back to the rate implied by WEO GDP in national currency and USD.
	const currencies = [
		...new Set(
			targets
				.filter((c) => c.plan !== 'eurostat' && c.plan !== 'none' && c.currency !== 'EUR')
				.map((c) => c.currency)
		)
	];
	const rates = currencies.length
		? ((await eurostat('ert_bil_eur_a', { currency: [...currencies, 'USD'], statinfo: 'AVG' })) ??
			[])
		: [];
	return { estat, rates };
}

function eurostatDenominators(c: CountryInfo, shared: Shared): SourceSeries[] {
	const geo = c.eurostat;
	if (!geo) return [];
	const rows = (dataset: string) => shared.estat.get(dataset)?.get(geo) ?? [];
	const series = (dataset: string, code: string, unit: string, keep = (_: Row) => true) =>
		toSeries(rows(dataset).filter(keep), `eurostat:${dataset}`, unit, () => code);
	return [
		...series('demo_pjan', 'POP', 'PERSON'),
		...series('nama_10_gdp', 'B1GQ', 'MIO_EUR', (r) => r.dims.unit === 'CP_MEUR'),
		...(c.plan === 'eurostat'
			? series('nama_10_gdp', 'B1GQ', 'MIO_NAC', (r) => r.dims.unit === 'CP_MNAC')
			: []),
		...series('prc_ppp_ind', 'PLI_EU27_2020', 'INDEX'),
		...series('prc_hicp_aind', 'CP00', 'INDEX'),
		...series('lfst_hhnhtych', 'HH', 'THS_HH'),
		...series('ilc_lvph01', 'HH_SIZE', 'PERSON')
	];
}

function exchangeRates(c: CountryInfo, shared: Shared): SourceSeries[] {
	if (c.currency === 'EUR') return [];
	const rows = shared.rates.filter((r) => [c.currency, 'USD'].includes(r.dims.currency));
	return toSeries(rows, 'eurostat:ert_bil_eur_a', 'NAC_PER_EUR', (r) => `EUR_${r.dims.currency}`);
}

async function fetchCountry(c: CountryInfo, shared: Shared): Promise<SourceFile> {
	const series: SourceSeries[] = [];
	const notes: string[] = [];
	const geo = c.eurostat as string;

	if (c.plan === 'eurostat') {
		const rows = (dataset: string) => shared.estat.get(dataset)?.get(geo) ?? [];
		const add = (dataset: string, codeOf: (r: Row) => string) =>
			series.push(...toSeries(rows(dataset), `eurostat:${dataset}`, 'MIO_EUR', codeOf));
		add('gov_10a_main', (r) => r.dims.na_item);
		add('gov_10a_taxag', (r) => r.dims.na_item);
		add('gov_10a_exp', (r) => r.dims.cofog99);
		add('gov_10dd_edpt1', (r) => r.dims.na_item);
		if (rows('gov_10a_main').length === 0) failures.push(`${c.id}: gov_10a_main returned no data`);
	}

	if (c.plan === 'oecd') {
		const blanks = (n: number) => Array(n).fill('');
		series.push(
			...(await oecd(
				'OECD.SDD.NAD,DSD_NASEC10@DF_TABLE12_REV,',
				['A', c.iso3, 'S13', ...blanks(10)].join('.'),
				'oecd:table12_rev',
				(r) => (r.UNIT_MEASURE === 'XDC' && r.ACCOUNTING_ENTRY === 'C' ? r.TRANSACTION : null)
			)),
			...(await oecd(
				'OECD.SDD.NAD,DSD_NASEC10@DF_TABLE11,',
				`A.${c.iso3}.S13._Z.D.OTE._Z..XDC....`,
				'oecd:table11',
				(r) => r.EXPENDITURE
			)),
			...(await oecd(
				'OECD.SDD.NAD,DSD_NASEC10@DF_TABLE12_EXP,',
				['A', c.iso3, 'S13', '_Z', 'D', 'OTE', ...blanks(7)].join('.'),
				'oecd:table12_exp',
				(r) => (r.UNIT_MEASURE === 'XDC' ? r.TRANSACTION : null)
			)),
			...(await oecd(
				'OECD.SDD.NAD,DSD_NASEC10@DF_TABLE12_BAL,',
				['A', c.iso3, 'S13', '', '', 'B9', ...blanks(7)].join('.'),
				'oecd:table12_bal',
				(r) => (r.UNIT_MEASURE === 'XDC' ? r.TRANSACTION : null)
			))
		);
		notes.push(
			'Eurostat no longer publishes UK government statistics, so every year comes from the OECD (ESA 2010 general government, in GBP): revenue, spending and the balance from SNA Table 12, spending by function from Table 11.'
		);
	}

	if (c.plan === 'imf') {
		const soo = await imfGfs('GFS_SOO', c.iso3, SOO_ITEMS);
		const cofog = await imfGfs('GFS_COFOG', c.iso3, COFOG_CODE);
		series.push(...soo.series, ...cofog.series);
		const cashRev = soo.cash.G1 ?? [];
		const cashExp = soo.cash.G2M ?? soo.cash.G2 ?? [];
		if (cashRev.length || cashExp.length) {
			const same = yearRanges(cashRev) === yearRanges(cashExp);
			notes.push(
				same
					? `Recorded on a cash basis in ${yearRanges(cashRev)} (IMF GFS), not accrual like the ESA 2010 countries.`
					: `Recorded on a cash basis, not accrual, in these years (IMF GFS): revenue ${yearRanges(cashRev) || 'none'}; spending ${yearRanges(cashExp) || 'none'}.`
			);
		}
		if (!series.some((s) => s.source === 'imf:gfs_soo'))
			failures.push(`${c.id}: IMF GFS_SOO returned no general government data`);
	}

	// One WEO request per country: totals for the WEO plans, denominators outside Eurostat GFS.
	const totals = c.plan === 'weo' || c.plan === 'weo-rs';
	const denominators = c.plan !== 'eurostat' && c.plan !== 'none';
	const w =
		totals || denominators
			? await weo(c.iso3, [
					...(totals ? WEO_TOTALS : []),
					...(denominators ? WEO_DENOMINATORS : [])
				])
			: null;
	const weoSeries = (codes: string[]) => (w?.series ?? []).filter((s) => codes.includes(s.code));

	if (totals) {
		series.push(...weoSeries(WEO_TOTALS));
		notes.push(
			`Revenue, spending and balance are totals from the IMF World Economic Outlook (years to ${w?.lastYear ?? '?'}; later years are IMF estimates or projections and are left out).`
		);
	}
	if (c.plan === 'weo-rs') {
		series.push(
			...(await oecd(
				'OECD.CTP.TPS,DSD_REV_COMP_GLOBAL@DF_RSGLOBAL,',
				`${c.iso3}.TAX_REV.S13.._T.XDC.A`,
				'oecd:rs_global',
				(r) =>
					['TOTALTAX', '1100', '1200', '2000', '5111'].includes(r.REVENUE_CODE)
						? r.REVENUE_CODE
						: null
			))
		);
		notes.push(
			'Taxes by type come from OECD Global Revenue Statistics; non-tax revenue is not split into transfers and sales.'
		);
	}

	if (c.plan === 'none') {
		notes.push(
			'No comparable government finance statistics: the country does not report to Eurostat, the IMF or the OECD.'
		);
	} else {
		series.push(...eurostatDenominators(c, shared));
		if (denominators) series.push(...exchangeRates(c, shared), ...weoSeries(WEO_DENOMINATORS));
	}

	return {
		country: c.id,
		name: c.name,
		method: methodOf(c.plan),
		retrieved: new Date().toISOString().slice(0, 10),
		currency: c.currency,
		series,
		notes
	};
}

// ---- sources.json -----------------------------------------------------------------------------

const ESTAT_LICENCE =
	'Eurostat copyright notice: reuse authorised with acknowledgement; modified by the tool';
const estat = (dataset: string, title: string, query: string): SourceInfo => ({
	publisher: 'Eurostat',
	dataset,
	title,
	doi: `https://doi.org/10.2908/${dataset}`,
	page: `https://ec.europa.eu/eurostat/databrowser/view/${dataset}/default/table?lang=en`,
	api: `${ESTAT}/${dataset}?format=JSON&lang=EN&geo={geo}${query}`,
	licence: ESTAT_LICENCE,
	credit: `Source: Eurostat, ${title} (${dataset}), https://doi.org/10.2908/${dataset}`
});
const IMF_LICENCE =
	'IMF copyright and terms of use: free non-commercial redistribution with attribution';
const OECD_LICENCE = 'CC BY 4.0';

const SOURCES: Record<string, SourceInfo> = {
	'eurostat:gov_10a_main': estat(
		'gov_10a_main',
		'Government revenue, expenditure and main aggregates',
		'&sector=S13'
	),
	'eurostat:gov_10a_taxag': estat(
		'gov_10a_taxag',
		'Main national accounts tax aggregates',
		'&sector=S13'
	),
	'eurostat:gov_10a_exp': estat(
		'gov_10a_exp',
		'General government expenditure by function (COFOG)',
		'&sector=S13&na_item=TE'
	),
	'eurostat:gov_10dd_edpt1': estat(
		'gov_10dd_edpt1',
		'Government deficit/surplus, debt and associated data (EDP notification)',
		'&sector=S13&na_item=B9'
	),
	'eurostat:demo_pjan': estat(
		'demo_pjan',
		'Population on 1 January by age and sex',
		'&age=TOTAL&sex=T&unit=NR'
	),
	'eurostat:nama_10_gdp': estat('nama_10_gdp', 'GDP and main components', '&na_item=B1GQ'),
	'eurostat:prc_ppp_ind': estat(
		'prc_ppp_ind',
		'Purchasing power parities, price level indices',
		'&na_item=PLI_EU27_2020&ppp_cat=GDP'
	),
	'eurostat:prc_hicp_aind': estat(
		'prc_hicp_aind',
		'HICP, annual data (average index)',
		'&coicop=CP00&unit=INX_A_AVG'
	),
	'eurostat:ert_bil_eur_a': {
		...estat('ert_bil_eur_a', 'Euro/ECU exchange rates, annual data', ''),
		api: `${ESTAT}/ert_bil_eur_a?format=JSON&lang=EN&currency={geo}&statinfo=AVG`
	},
	'eurostat:lfst_hhnhtych': estat(
		'lfst_hhnhtych',
		'Number of households by household composition (EU-LFS)',
		'&n_child=TOTAL&phhcomp=TOTAL&agechild=TOTAL&unit=THS_HH'
	),
	'eurostat:ilc_lvph01': estat('ilc_lvph01', 'Average household size (EU-SILC)', '&unit=AVG'),
	'oecd:table11': {
		publisher: 'OECD',
		dataset: 'DSD_NASEC10@DF_TABLE11',
		title: 'Annual government expenditure by function (COFOG)',
		page: 'https://data-explorer.oecd.org/vis?df[ds]=dsDisseminateFinalDMZ&df[id]=DSD_NASEC10%40DF_TABLE11&df[ag]=OECD.SDD.NAD',
		api: `${OECD}/OECD.SDD.NAD,DSD_NASEC10@DF_TABLE11,/A.{geo}.S13._Z.D.OTE._Z..XDC....?startPeriod=${START}&format=csvfile`,
		licence: OECD_LICENCE,
		credit: 'Source: OECD, Annual government expenditure by function (COFOG), OECD Data Explorer'
	},
	'oecd:table12_rev': {
		publisher: 'OECD',
		dataset: 'DSD_NASEC10@DF_TABLE12_REV',
		title: 'Annual government revenue (SNA Table 12)',
		page: 'https://data-explorer.oecd.org/vis?df[ds]=dsDisseminateFinalDMZ&df[id]=DSD_NASEC10%40DF_TABLE12_REV&df[ag]=OECD.SDD.NAD',
		api: `${OECD}/OECD.SDD.NAD,DSD_NASEC10@DF_TABLE12_REV,/A.{geo}.S13..........?startPeriod=${START}&format=csvfile`,
		licence: OECD_LICENCE,
		credit: 'Source: OECD, Annual government revenue (Table 12), OECD Data Explorer'
	},
	'oecd:table12_exp': {
		publisher: 'OECD',
		dataset: 'DSD_NASEC10@DF_TABLE12_EXP',
		title: 'Annual government expenditure (SNA Table 12)',
		page: 'https://data-explorer.oecd.org/vis?df[ds]=dsDisseminateFinalDMZ&df[id]=DSD_NASEC10%40DF_TABLE12_EXP&df[ag]=OECD.SDD.NAD',
		api: `${OECD}/OECD.SDD.NAD,DSD_NASEC10@DF_TABLE12_EXP,/A.{geo}.S13._Z.D.OTE.......?startPeriod=${START}&format=csvfile`,
		licence: OECD_LICENCE,
		credit: 'Source: OECD, Annual government expenditure (Table 12), OECD Data Explorer'
	},
	'oecd:table12_bal': {
		publisher: 'OECD',
		dataset: 'DSD_NASEC10@DF_TABLE12_BAL',
		title: 'Annual government balance (SNA Table 12)',
		page: 'https://data-explorer.oecd.org/vis?df[ds]=dsDisseminateFinalDMZ&df[id]=DSD_NASEC10%40DF_TABLE12_BAL&df[ag]=OECD.SDD.NAD',
		api: `${OECD}/OECD.SDD.NAD,DSD_NASEC10@DF_TABLE12_BAL,/A.{geo}.S13...B9.......?startPeriod=${START}&format=csvfile`,
		licence: OECD_LICENCE,
		credit: 'Source: OECD, Annual government balance (Table 12), OECD Data Explorer'
	},
	'oecd:rs_global': {
		publisher: 'OECD',
		dataset: 'DSD_REV_COMP_GLOBAL@DF_RSGLOBAL',
		title: 'Global Revenue Statistics',
		page: 'https://data-explorer.oecd.org/vis?df[ds]=dsDisseminateFinalDMZ&df[id]=DSD_REV_COMP_GLOBAL%40DF_RSGLOBAL&df[ag]=OECD.CTP.TPS',
		api: `${OECD}/OECD.CTP.TPS,DSD_REV_COMP_GLOBAL@DF_RSGLOBAL,/{geo}.TAX_REV.S13.._T.XDC.A?startPeriod=${START}&format=csvfile`,
		licence: OECD_LICENCE,
		credit: 'Source: OECD, Global Revenue Statistics Database, OECD Data Explorer'
	},
	'imf:gfs_soo': {
		publisher: 'IMF',
		dataset: 'GFS_SOO',
		title: 'Government Finance Statistics, Statement of Operations',
		page: 'https://data.imf.org/en/datasets/IMF.STA:GFS_SOO',
		api: `${IMF}/IMF.STA,GFS_SOO/{geo}.S13..G1_T+G11_T+G12_T+G13_T+G14_T+G2M_T+GNLB_T.XDC.A?startPeriod=${START}`,
		licence: IMF_LICENCE,
		credit:
			'Source: International Monetary Fund, Government Finance Statistics (GFS_SOO), https://data.imf.org/en/datasets/IMF.STA:GFS_SOO'
	},
	'imf:gfs_cofog': {
		publisher: 'IMF',
		dataset: 'GFS_COFOG',
		title: 'Government Finance Statistics, Expenditure by Function of Government',
		page: 'https://data.imf.org/en/datasets/IMF.STA:GFS_COFOG',
		api: `${IMF}/IMF.STA,GFS_COFOG/{geo}.S13..TOTOUT_T+GF01_T+GF02_T+GF03_T+GF04_T+GF05_T+GF06_T+GF07_T+GF08_T+GF09_T+GF10_T.XDC.A?startPeriod=${START}`,
		licence: IMF_LICENCE,
		credit:
			'Source: International Monetary Fund, Government Finance Statistics (GFS_COFOG), https://data.imf.org/en/datasets/IMF.STA:GFS_COFOG'
	},
	'imf:weo': {
		publisher: 'IMF',
		dataset: 'WEO',
		title: 'World Economic Outlook database',
		page: 'https://data.imf.org/en/datasets/IMF.RES:WEO',
		api: `${IMF}/IMF.RES,WEO/{geo}.GGR+GGX+GGXCNL+LP+NGDP+PCPI.A?startPeriod=${START}`,
		licence: IMF_LICENCE,
		credit:
			'Source: International Monetary Fund, World Economic Outlook database, https://data.imf.org/en/datasets/IMF.RES:WEO'
	}
};

// ---- Main ---------------------------------------------------------------------------------

mkdirSync(join(OUT, 'countries'), { recursive: true });
writeFileSync(join(OUT, 'sources.json'), JSON.stringify(SOURCES, null, '\t') + '\n');

const targets = onlyCountry ? COUNTRIES.filter((c) => c.id === onlyCountry) : COUNTRIES;
if (targets.length === 0) throw new Error(`unknown country ${onlyCountry}`);
console.log('Eurostat datasets and exchange rates');
const shared = await fetchShared(targets);
for (const c of targets) {
	console.log(`${c.id} ${c.name}`);
	try {
		const file = await fetchCountry(c, shared);
		writeFileSync(join(OUT, 'countries', `${c.id}.json`), formatSourceFile(file));
		console.log(`  ${file.series.length} series`);
	} catch (err) {
		failures.push(`${c.id}: ${(err as Error).message}`);
		console.error(`  failed: ${(err as Error).message}`);
	}
}
if (failures.length) {
	console.log('\nProblems:');
	for (const f of failures) console.log(`  ${f}`);
}
