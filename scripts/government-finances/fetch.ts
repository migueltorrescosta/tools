// Fetch the public statistics behind /government-finances and write one source file per
// country: src/routes/government-finances/data/sources/countries/<ISO2>.json, plus
// data/sources/sources.json. Source files keep native codes and units; the mapping onto the
// page's categories is in src/lib/government-finances/build.ts.
//
// The queries themselves, and the sources.json templates built from them, are in
// src/lib/government-finances/queries.ts. Requests are sequential, paced and retried with
// backoff. Each Eurostat dataset is one request for all countries (split by geo), exchange rates
// one request, IMF WEO one request per country.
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
	type SourceSeries
} from '../../src/lib/government-finances/schema.ts';
import {
	COFOG_CODE,
	ESTAT_DENOMINATORS,
	ESTAT_GOV,
	OECD_QUERIES,
	SOURCES,
	START,
	WEO_DENOMINATORS,
	WEO_TOTALS,
	NATIONAL_QUERIES,
	countryQueries,
	eurostatUrl,
	needsRate,
	rateParams,
	usesWeo,
	type Params
} from '../../src/lib/government-finances/queries.ts';
import {
	formatSourceFile,
	roundSignificant,
	yearRanges
} from '../../src/lib/government-finances/build.ts';
import { parseCsv } from '../../src/lib/symbolic-regression/csv.ts';
import {
	etabFunction,
	etabItem,
	onsHouseholds,
	onsXlsxLink,
	parseJsonStat,
	readXlsxSheet,
	yearOf,
	type ManualSeries,
	type PxRow
} from '../../src/lib/government-finances/national.ts';

const OUT = 'src/routes/government-finances/data/sources';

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

/**
 * A GET of `url`, or a POST of `opts.body` (PxWeb, JSON); `opts.binary` keeps the body as base64
 * (the ONS workbook).
 */
async function get(
	url: string,
	opts: { body?: string; binary?: boolean } = {}
): Promise<Response_> {
	const key = createHash('sha1')
		.update(opts.body === undefined ? url : `${url}\n${opts.body}`)
		.digest('hex');
	const file = cacheDir ? join(cacheDir, `${key}.json`) : null;
	if (file && existsSync(file)) return JSON.parse(readFileSync(file, 'utf8')) as Response_;
	let delay = 5000;
	for (let attempt = 1; ; attempt++) {
		const wait = lastRequest + 700 - Date.now();
		if (wait > 0) await sleep(wait);
		lastRequest = Date.now();
		try {
			const res = await fetch(url, {
				signal: AbortSignal.timeout(180_000),
				...(opts.body === undefined
					? {}
					: { method: 'POST', body: opts.body, headers: { 'content-type': 'application/json' } })
			});
			const body = opts.binary
				? Buffer.from(await res.arrayBuffer()).toString('base64')
				: await res.text();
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

/** Rows of a Eurostat query; null when the API refuses it (any answer but 200). */
async function eurostat(dataset: string, params: Params): Promise<Row[] | null> {
	const res = await get(eurostatUrl(dataset, params));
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

/** Series of an IMF GFS query, keeping the indicators that match `keep`. */
async function imfGfs(source: 'imf:gfs_soo' | 'imf:gfs_cofog', url: string, keep = /./) {
	const res = await get(url);
	const series: SourceSeries[] = [];
	const cash: Record<string, number[]> = {};
	if (res.status !== 200) return { series, cash };
	for (const s of parseSdmxMl(res.body)) {
		if (!keep.test(s.attrs.INDICATOR)) continue;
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
async function weo(url: string) {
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

async function oecd(source: string, url: string) {
	const { codeOf } = OECD_QUERIES[source];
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
	// A query with an open dimension (Table 11's counterpart sector) must still give one row per
	// code and year, or toSeries would keep the last one silently.
	const seen = new Set<string>();
	for (const r of rows) {
		const key = `${codeOf(r.dims)} ${r.year}`;
		if (seen.has(key)) throw new Error(`${source}: two rows for ${key} (${url})`);
		seen.add(key);
	}
	return toSeries(rows, source, 'MIO_NAC', (r) => codeOf(r.dims) as string);
}

// ---- National sources -------------------------------------------------------------------------

/** Cells of a national PxWeb table (NATIONAL_QUERIES), or none when the query fails. */
async function pxweb(key: string): Promise<PxRow[]> {
	const q = NATIONAL_QUERIES[key];
	const res = await get(q.url, { body: q.body });
	if (res.status !== 200) {
		failures.push(`${q.country}: ${key} answered HTTP ${res.status}`);
		return [];
	}
	return parseJsonStat(res.body);
}

/** One series from PxWeb cells, by year (the `time` dimension's label). */
function pxSeries(
	rows: PxRow[],
	source: string,
	code: string,
	unit: string,
	time: string,
	scale = 1
): SourceSeries[] {
	const values: Record<string, number> = {};
	for (const r of rows) values[yearOf(r.labels[time])] = roundSignificant(r.value * scale, 10);
	return Object.keys(values).length ? [{ source, code, unit, values }] : [];
}

/** First year of the ONS series used: the owner's choice, 2005-2025 (docs: Households). */
const ONS_FROM = 2005;

/** Household counts and sizes from national statistics offices (docs: Households). */
async function nationalHouseholds(c: CountryInfo): Promise<SourceSeries[]> {
	if (c.id === 'UK') {
		const key = 'ons:families_households';
		const page = await get(NATIONAL_QUERIES[key].url);
		if (page.status !== 200) {
			failures.push(`UK: ONS dataset page answered HTTP ${page.status}`);
			return [];
		}
		const xlsx = await get(onsXlsxLink(page.body), { binary: true });
		if (xlsx.status !== 200) {
			failures.push(`UK: ONS workbook answered HTTP ${xlsx.status}`);
			return [];
		}
		const all = onsHouseholds(readXlsxSheet(Buffer.from(xlsx.body, 'base64'), '5'));
		const values = Object.fromEntries(Object.entries(all).filter(([y]) => Number(y) >= ONS_FROM));
		return [{ source: key, code: 'HH', unit: 'THS_HH', values }];
	}
	if (c.id === 'GE') {
		const income = await pxweb('geostat:income');
		const target = (t: string) => income.filter((r) => r.labels.Target === t);
		const census = await pxweb('geostat:census2014_households');
		return [
			...pxSeries(target('Per Household'), 'geostat:income', 'INC_PER_HH', 'NAC', 'Year'),
			...pxSeries(target('Per Capita'), 'geostat:income', 'INC_PER_PERSON', 'NAC', 'Year'),
			// The 2014 census (5 November 2014): private households, and the persons living in them.
			...census.map((r) => {
				const persons = /persons/i.test(r.labels['households by size']);
				return {
					source: 'geostat:census2014_households',
					code: persons ? 'PERSONS' : 'HH',
					unit: persons ? 'PERSON' : 'THS_HH',
					values: { '2014': roundSignificant(persons ? r.value : r.value / 1000, 10) }
				};
			})
		];
	}
	if (c.id === 'MD') {
		const out: SourceSeries[] = [];
		for (const key of Object.keys(NATIONAL_QUERIES).filter((k) => k.startsWith('statbank:')))
			out.push(...pxSeries(await pxweb(key), key, 'HH_SIZE', 'PERSON', 'Ani'));
		return out;
	}
	if (c.id === 'LI')
		return [
			...pxSeries(await pxweb('etab:251.001d'), 'etab:251.001d', 'HH', 'THS_HH', 'Stichtag', 1e-3),
			...pxSeries(await pxweb('etab:411.222'), 'etab:411.222', 'HH', 'THS_HH', 'Jahr', 1e-3)
		];
	return [];
}

/**
 * Liechtenstein's Finanzstatistik (ESA 2010, million CHF, not consolidated): revenue and spending
 * by type (501.021, kept under the item's label, e.g. "Steuern"), spending by COFOG function
 * (501.031, GF01 ... and TOTAL) and by function and type (501.032, GF01.Vorleistungen).
 */
async function liFinance(): Promise<SourceSeries[]> {
	const series = (key: string, rows: PxRow[], codeOf: (r: PxRow) => string) => {
		const by = new Map<string, SourceSeries>();
		for (const r of rows) {
			const code = codeOf(r);
			let s = by.get(code);
			if (!s) by.set(code, (s = { source: key, code, unit: 'MIO_NAC', values: {} }));
			const y = yearOf(r.labels.Jahr);
			if (y in s.values) throw new Error(`${key}: two values for ${code} ${y}`);
			s.values[y] = roundSignificant(r.value, 10);
		}
		return [...by.values()];
	};
	const out = [
		...series('etab:501.021', await pxweb('etab:501.021'), (r) => etabItem(r.labels.Art)),
		...series('etab:501.031', await pxweb('etab:501.031'), (r) => etabFunction(r.labels.Funktion)),
		...series(
			'etab:501.032',
			await pxweb('etab:501.032'),
			(r) => `${etabFunction(r.labels.Funktion)}.${etabItem(r.labels.Art)}`
		)
	];
	if (!out.some((s) => s.source === 'etab:501.021'))
		failures.push('LI: Finanzstatistik 501.021 returned no data');
	return out;
}

/** Series typed in from national publications (data/sources/manual.json), by country. */
const MANUAL = (
	JSON.parse(readFileSync(join(OUT, 'manual.json'), 'utf8')) as { series: ManualSeries[] }
).series;
const manualSeries = (c: CountryInfo): SourceSeries[] =>
	MANUAL.filter((m) => m.country === c.id).map(({ source, code, unit, values }) => ({
		source,
		code,
		unit,
		values
	}));

// ---- Per-country queries ------------------------------------------------------------------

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
	const currencies = [...new Set(targets.filter(needsRate).map((c) => c.currency))];
	const rates = currencies.length
		? ((await eurostat('ert_bil_eur_a', rateParams(currencies))) ?? [])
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
	const q = countryQueries(c);

	if (c.plan === 'eurostat') {
		const rows = (dataset: string) => shared.estat.get(dataset)?.get(geo) ?? [];
		const add = (dataset: string, codeOf: (r: Row) => string, keep = (_: Row) => true) =>
			series.push(
				...toSeries(rows(dataset).filter(keep), `eurostat:${dataset}`, 'MIO_EUR', codeOf)
			);
		add('gov_10a_main', (r) => r.dims.na_item);
		add('gov_10a_taxag', (r) => r.dims.na_item);
		// TE under the COFOG code (GF07, GF0701, TOTAL); economic types at level 1 and in total as
		// GF07.D1, TOTAL.D1.
		add(
			'gov_10a_exp',
			(r) => (r.dims.na_item === 'TE' ? r.dims.cofog99 : `${r.dims.cofog99}.${r.dims.na_item}`),
			(r) => r.dims.na_item === 'TE' || /^(TOTAL|GF\d\d)$/.test(r.dims.cofog99)
		);
		add('gov_10dd_edpt1', (r) => r.dims.na_item);
		if (rows('gov_10a_main').length === 0) failures.push(`${c.id}: gov_10a_main returned no data`);
	}

	if (c.plan === 'oecd') {
		for (const s of ['oecd:table12_rev', 'oecd:table11', 'oecd:table12_exp', 'oecd:table12_bal'])
			series.push(...(await oecd(s, q[s])));
		notes.push(
			'Eurostat no longer publishes UK government statistics, so every year comes from the OECD (ESA 2010 general government, in GBP): revenue, spending and the balance from SNA Table 12, spending by function from Table 11.'
		);
	}

	if (c.plan === 'imf') {
		const soo = await imfGfs('imf:gfs_soo', q['imf:gfs_soo']);
		const cofog = await imfGfs('imf:gfs_cofog', q['imf:gfs_cofog'], COFOG_CODE);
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

	// One WEO request per country outside Eurostat GFS: totals for the WEO plans, denominators
	// for all of them.
	const totals = c.plan === 'weo';
	const denominators = usesWeo(c);
	const w = denominators ? await weo(q['imf:weo']) : null;
	const weoSeries = (codes: string[]) => (w?.series ?? []).filter((s) => codes.includes(s.code));

	if (totals) {
		series.push(...weoSeries(WEO_TOTALS));
		notes.push(
			`Revenue, spending and balance are totals from the IMF World Economic Outlook (years to ${w?.lastYear ?? '?'}; later years are IMF estimates or projections and are left out).`
		);
	}
	if (c.plan === 'etab') {
		series.push(...(await liFinance()), ...(await oecd('oecd:rs_global', q['oecd:rs_global'])));
		notes.push(
			'Revenue, spending, the balance and spending by function come from the Finanzstatistik of the Amt für Statistik Liechtenstein (ESA 2010 general government, from 2011); income tax on people, corporate tax and VAT from OECD Global Revenue Statistics.'
		);
	}

	if (c.plan === 'none') {
		notes.push(
			'No comparable government finance statistics: the country does not report to Eurostat, the IMF or the OECD.'
		);
	} else {
		series.push(...eurostatDenominators(c, shared));
		if (denominators) series.push(...exchangeRates(c, shared), ...weoSeries(WEO_DENOMINATORS));
		series.push(...(await nationalHouseholds(c)), ...manualSeries(c));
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
