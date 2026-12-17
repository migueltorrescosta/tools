// What /government-finances shows, computed from summary.json: units, the EU average, rankings,
// series over time, the Sankey layout, URL state and the CSV. Pure: no DOM, no fetch.
import type { Cofog1, Country, RevenueGroup, Series, Summary } from './schema.ts';

export type Unit = 'household' | 'person' | 'pps' | 'gdp';

export const UNITS: readonly { value: Unit; label: string; long: string }[] = [
	{ value: 'household', label: 'Per household', long: 'per household' },
	{ value: 'person', label: 'Per person', long: 'per person' },
	{ value: 'pps', label: 'PPS per person', long: 'in PPS per person' },
	{ value: 'gdp', label: '% of GDP', long: 'as a share of GDP' }
];

/** A category on either side: a total, a revenue group or a spending function. */
export type Side = 'revenue' | 'spending';
export type Category = 'total' | RevenueGroup | Cofog1;

/** The EU-27 members, for the EU average. */
export const EU27 = [
	'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE',
	'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'
]; // prettier-ignore

export const at = (s: Series | undefined, i: number): number | null => s?.[i] ?? null;

/** The money series (million EUR) behind a category. */
export function moneySeries(c: Country, side: Side, cat: Category): Series | undefined {
	if (cat === 'total') return c.money[side];
	return side === 'revenue'
		? c.money.revenueGroups[cat as RevenueGroup]
		: c.money.functions[cat as Cofog1];
}

/**
 * The denominator a unit divides by, in the year's index, as a factor that turns million EUR
 * into the unit: EUR per household, per person, PPS per person, or percent of GDP.
 */
export function factor(c: Country, unit: Unit, i: number): number | null {
	const d = c.denominators;
	const v = (s: Series | undefined) => {
		const x = at(s, i);
		return x !== null && x > 0 ? x : null;
	};
	if (unit === 'household') {
		const h = v(d.households);
		return h === null ? null : 1e6 / h;
	}
	if (unit === 'person') {
		const p = v(d.population);
		return p === null ? null : 1e6 / p;
	}
	if (unit === 'pps') {
		const p = v(d.population);
		const pl = v(d.priceLevel);
		return p === null || pl === null ? null : (1e6 / p) * (100 / pl);
	}
	const g = v(d.gdp);
	return g === null ? null : 100 / g;
}

/** A value in a unit; `real` turns money units into euros of the country's prices base year. */
export function inUnit(
	c: Country,
	money: number | null,
	unit: Unit,
	i: number,
	real = false
): number | null {
	if (money === null) return null;
	const f = factor(c, unit, i);
	if (f === null) return null;
	if (!real || unit === 'gdp' || unit === 'pps') return money * f;
	const p = at(c.denominators.prices, i);
	return p === null || p <= 0 ? null : (money * f * 100) / p;
}

export const yearIndex = (s: Summary, year: number) => year - s.firstYear;

/** Years a country has total revenue and spending. */
export function yearsWithData(s: Summary, c: Country): number[] {
	const out: number[] = [];
	for (let y = s.firstYear; y <= s.lastYear; y++) {
		const i = yearIndex(s, y);
		if (at(c.money.revenue, i) !== null && at(c.money.spending, i) !== null) out.push(y);
	}
	return out;
}

const hasAny = (r: Partial<Record<string, Series>>, i: number) =>
	Object.values(r).some((s) => at(s, i) !== null);

/** The year the page opens on: the latest with both breakdowns, else the latest with totals. */
export function defaultYear(s: Summary, c: Country): number | null {
	const years = yearsWithData(s, c);
	const full = years.filter(
		(y) =>
			hasAny(c.money.revenueGroups, yearIndex(s, y)) && hasAny(c.money.functions, yearIndex(s, y))
	);
	return full.at(-1) ?? years.at(-1) ?? null;
}

/**
 * The EU-27 average: the members' money summed over their denominators summed, so large countries
 * weigh more, as one EU budget would. Only members with both in that year count (`members`).
 */
export function euAverage(
	s: Summary,
	side: Side,
	cat: Category,
	unit: Unit,
	i: number,
	real = false
): { value: number; members: number } | null {
	let num = 0;
	let den = 0;
	let members = 0;
	for (const c of s.countries) {
		if (!EU27.includes(c.id)) continue;
		const v = inUnit(c, at(moneySeries(c, side, cat), i), unit, i, real);
		// Each member weighs by what the unit divides by: households, people or GDP.
		const d = c.denominators;
		const w = at(unit === 'household' ? d.households : unit === 'gdp' ? d.gdp : d.population, i);
		if (v === null || w === null || w <= 0) continue;
		num += v * w;
		den += w;
		members++;
	}
	return members === 0 ? null : { value: num / den, members };
}

export interface RankRow {
	id: string;
	name: string;
	value: number;
}

/** Every country with a value for the category in the year, largest first, and those without. */
export function ranking(
	s: Summary,
	side: Side,
	cat: Category,
	unit: Unit,
	i: number
): { rows: RankRow[]; missing: string[] } {
	const rows: RankRow[] = [];
	const missing: string[] = [];
	for (const c of s.countries) {
		const v = inUnit(c, at(moneySeries(c, side, cat), i), unit, i);
		if (v === null) missing.push(c.name);
		else rows.push({ id: c.id, name: c.name, value: v });
	}
	rows.sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
	return { rows, missing };
}

/** A category's values over every year, in the unit, in today's euros for money units. */
export function overTime(
	s: Summary,
	c: Country,
	side: Side,
	cat: Category,
	unit: Unit
): { country: Series; eu: Series } {
	const series = moneySeries(c, side, cat);
	const country: Series = [];
	const eu: Series = [];
	for (let i = 0; i <= s.lastYear - s.firstYear; i++) {
		country.push(inUnit(c, at(series, i), unit, i, true));
		eu.push(euAverage(s, side, cat, unit, i, true)?.value ?? null);
	}
	return { country, eu };
}

// ---- Sankey -------------------------------------------------------------------------------------

export interface FlowNode {
	id: string;
	label: string;
	/** Million EUR. */
	value: number;
	/** Borrowing (a deficit) or a surplus: drawn hatched, not a revenue or spending category. */
	balance?: boolean;
	/** A part with no published breakdown, or a gap between the parts and the total. */
	rest?: boolean;
}

export interface Flows {
	sources: FlowNode[];
	uses: FlowNode[];
	total: number;
}

const SHARE_FLOOR = 0.0005;

/**
 * The year's flows: revenue groups (plus borrowing in a deficit) into the pooled budget, and
 * out to the functions (plus a surplus). Revenue is not earmarked, so nothing links a tax to a
 * function. Parts that don't add up to their total get an "other" node, so the two sides meet.
 */
export function flows(s: Summary, c: Country, i: number): Flows | null {
	const revenue = at(c.money.revenue, i);
	const spending = at(c.money.spending, i);
	if (revenue === null || spending === null) return null;
	const balance = at(c.money.balance, i) ?? revenue - spending;

	const side = (
		total: number,
		parts: { id: string; label: string; value: number | null }[],
		rest: string
	): FlowNode[] => {
		const known = parts.filter((p): p is FlowNode => p.value !== null && p.value > 0);
		if (known.length === 0) return [{ id: 'rest', label: rest, value: total, rest: true }];
		known.sort((a, b) => b.value - a.value);
		const gap = total - known.reduce((n, p) => n + p.value, 0);
		if (gap > total * 0.005) known.push({ id: 'rest', label: 'Other', value: gap, rest: true });
		return known.filter((p) => p.value > total * SHARE_FLOOR);
	};

	const sources = side(
		revenue,
		s.revenueGroups.map((g) => ({ ...g, value: at(c.money.revenueGroups[g.id], i) })),
		'Revenue (no breakdown)'
	);
	const uses = side(
		spending,
		s.functions.map((f) => ({ ...f, value: at(c.money.functions[f.id], i) })),
		'Spending (no breakdown)'
	);
	if (balance < 0)
		sources.push({ id: 'borrowing', label: 'Borrowing', value: -balance, balance: true });
	if (balance > 0) uses.push({ id: 'surplus', label: 'Surplus', value: balance, balance: true });

	const sum = (ns: FlowNode[]) => ns.reduce((n, x) => n + x.value, 0);
	return { sources, uses, total: Math.max(sum(sources), sum(uses)) };
}

export interface PlacedNode extends FlowNode {
	y: number;
	h: number;
	/** Where its label sits, pushed apart so labels never overlap. */
	labelY: number;
}

/**
 * Stacks a side's nodes top to bottom in `height`, with a gap between them, and spaces their
 * labels at least `lineHeight` apart while keeping each as close to its node's middle as it can.
 */
export function stack(
	nodes: FlowNode[],
	total: number,
	height: number,
	gap: number,
	lineHeight: number
): PlacedNode[] {
	const scale = total > 0 ? (height - gap * Math.max(0, nodes.length - 1)) / total : 0;
	let y = 0;
	const placed = nodes.map((n) => {
		const h = Math.max(1, n.value * scale);
		const p = { ...n, y, h, labelY: y + h / 2 };
		y += h + gap;
		return p;
	});
	// Push labels down past the previous one, then pull them back up from the bottom edge.
	for (let k = 1; k < placed.length; k++) {
		placed[k].labelY = Math.max(placed[k].labelY, placed[k - 1].labelY + lineHeight);
	}
	const bottom = height - lineHeight / 2;
	for (let k = placed.length - 1; k >= 0; k--) {
		const limit = k === placed.length - 1 ? bottom : placed[k + 1].labelY - lineHeight;
		placed[k].labelY = Math.min(placed[k].labelY, limit);
	}
	return placed;
}

/** A ribbon from a band on the left (y0..y0+h0) to a band on the right (y1..y1+h1). */
export function ribbon(
	x0: number,
	y0: number,
	h0: number,
	x1: number,
	y1: number,
	h1: number
): string {
	const mx = (x0 + x1) / 2;
	const r = (n: number) => Math.round(n * 10) / 10;
	return [
		`M${r(x0)},${r(y0)}`,
		`C${r(mx)},${r(y0)} ${r(mx)},${r(y1)} ${r(x1)},${r(y1)}`,
		`L${r(x1)},${r(y1 + h1)}`,
		`C${r(mx)},${r(y1 + h1)} ${r(mx)},${r(y0 + h0)} ${r(x0)},${r(y0 + h0)}`,
		'Z'
	].join(' ');
}

// ---- Numbers ------------------------------------------------------------------------------------

/** A value in its unit, rounded to 3 significant figures: "€26,000", "PPS 31,400", "43.2%". */
export function formatValue(v: number | null, unit: Unit): string {
	if (v === null || !Number.isFinite(v)) return 'no data';
	if (unit === 'gdp') return `${v.toFixed(Math.abs(v) < 10 ? 1 : 0)}%`;
	const a = Math.abs(v);
	const rounded = a >= 1000 ? Number(v.toPrecision(3)) : Math.round(v);
	const n = Math.abs(rounded).toLocaleString('en-GB');
	const sign = rounded < 0 ? '−' : '';
	return unit === 'pps' ? `${sign}PPS ${n}` : `${sign}€${n}`;
}

/** A short axis label: "€50k", "PPS 20k", "40%". */
export function formatTick(v: number, unit: Unit): string {
	if (unit === 'gdp') return `${Number(v.toPrecision(3))}%`;
	const a = Math.abs(v);
	const n = a >= 1000 ? `${Number((a / 1000).toPrecision(3))}k` : String(Math.round(a));
	return `${v < 0 ? '−' : ''}${unit === 'pps' ? 'PPS ' : '€'}${n}`;
}

/** Names short enough for a chart's label column. */
const SHORT_NAMES: Record<string, string> = {
	BA: 'Bosnia-Herz.',
	MK: 'N. Macedonia',
	UK: 'UK',
	VA: 'Vatican'
};
export const shortName = (id: string, name: string) => SHORT_NAMES[id] ?? name;

/** "€26.7 bn" for million-EUR totals in the data table. */
export function formatMillions(m: number | null): string {
	if (m === null) return 'no data';
	if (Math.abs(m) >= 1000)
		return `€${Number((m / 1000).toPrecision(3)).toLocaleString('en-GB')} bn`;
	return `€${Number(m.toPrecision(3)).toLocaleString('en-GB')} m`;
}

/** Share of a total, for "of every €100". */
export const per100 = (part: number, total: number) => (total > 0 ? (part / total) * 100 : 0);

// ---- URL state ----------------------------------------------------------------------------------

export interface ViewState {
	country: string;
	year: number;
	unit: Unit;
	revenue: Category;
	spending: Category;
}

/** Reads ?c=PT&y=2024&u=person&r=vat&s=GF07, falling back field by field to `fallback`. */
export function decodeState(s: Summary, q: URLSearchParams, fallback: ViewState): ViewState {
	const c = s.countries.find((x) => x.id === q.get('c')?.toUpperCase());
	const country = c ? c.id : fallback.country;
	const target = s.countries.find((x) => x.id === country)!;
	const years = yearsWithData(s, target);
	const y = Number(q.get('y'));
	const year = years.includes(y) ? y : (defaultYear(s, target) ?? fallback.year);
	const u = q.get('u');
	const unit = UNITS.some((x) => x.value === u) ? (u as Unit) : fallback.unit;
	const r = q.get('r');
	const revenue =
		r === 'total' || s.revenueGroups.some((g) => g.id === r) ? (r as Category) : fallback.revenue;
	const sp = q.get('s');
	const spending =
		sp === 'total' || s.functions.some((f) => f.id === sp) ? (sp as Category) : fallback.spending;
	return { country, year, unit, revenue, spending };
}

export function encodeState(v: ViewState): string {
	const q = new URLSearchParams({ c: v.country, y: String(v.year), u: v.unit });
	if (v.revenue !== 'total') q.set('r', v.revenue);
	if (v.spending !== 'total') q.set('s', v.spending);
	return `?${q}`;
}

/** Each language's main country among ours, for a first guess from the browser's languages. */
const LANGUAGE_COUNTRY: Record<string, string> = {
	bg: 'BG', hr: 'HR', cs: 'CZ', da: 'DK', et: 'EE', fi: 'FI', fr: 'FR', de: 'DE', el: 'GR',
	hu: 'HU', ga: 'IE', it: 'IT', lv: 'LV', lt: 'LT', lb: 'LU', mt: 'MT', nl: 'NL', pl: 'PL',
	pt: 'PT', ro: 'RO', sk: 'SK', sl: 'SI', es: 'ES', sv: 'SE', nb: 'NO', nn: 'NO', no: 'NO',
	is: 'IS', tr: 'TR', ka: 'GE', uk: 'UA', be: 'BY', sq: 'AL', sr: 'RS', mk: 'MK', bs: 'BA',
	cnr: 'ME', ca: 'AD', en: 'UK'
}; // prettier-ignore

/** Region alternatives Eurostat spells differently (GB is UK, EL is Greece). */
const REGION_ALIAS: Record<string, string> = { GB: 'UK', EL: 'GR' };

/** The country a reader likely lives in: a known region in their languages, else the language's. */
export function guessCountry(
	languages: readonly string[],
	known: readonly string[],
	fallback: string
): string {
	for (const tag of languages) {
		const [lang, ...rest] = tag.split('-');
		const region = rest.find((p) => /^[A-Za-z]{2}$/.test(p))?.toUpperCase();
		const id = region ? (REGION_ALIAS[region] ?? region) : undefined;
		if (id && known.includes(id)) return id;
		const byLang = LANGUAGE_COUNTRY[lang.toLowerCase()];
		if (byLang && known.includes(byLang)) return byLang;
	}
	return fallback;
}

// ---- CSV ----------------------------------------------------------------------------------------

const csvCell = (v: string | number) => {
	const t = String(v);
	return /[",\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
};

/** One row per category for the country-year: million EUR and the value in the unit. */
export function toCsv(s: Summary, c: Country, i: number, unit: Unit): string {
	const year = s.firstYear + i;
	const unitLabel = UNITS.find((u) => u.value === unit)!.label;
	const rows: (string | number)[][] = [
		['country', 'year', 'side', 'category', 'million_eur', unitLabel, 'source']
	];
	const add = (
		side: Side | 'balance',
		label: string,
		series: Series | undefined,
		block: string
	) => {
		const m = at(series, i);
		if (m === null) return;
		const v = inUnit(c, m, unit, i);
		rows.push([
			c.name,
			year,
			side,
			label,
			m,
			v === null ? '' : Number(v.toPrecision(4)),
			(c.sources[block] ?? []).join(' ')
		]);
	};
	add('revenue', 'Total revenue', c.money.revenue, 'revenue');
	for (const g of s.revenueGroups)
		add('revenue', g.label, c.money.revenueGroups[g.id], 'revenueGroups');
	add('spending', 'Total spending', c.money.spending, 'spending');
	for (const f of s.functions) add('spending', f.label, c.money.functions[f.id], 'functions');
	add('balance', 'Balance', c.money.balance, 'balance');
	return rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n';
}

/** Flags that apply to the year for the given blocks, as plain words without repeats. */
export function flagWords(c: Country, year: number, blocks: string[]): string[] {
	const words: Record<string, string> = {
		p: 'provisional',
		e: 'estimated',
		b: 'a break in the series',
		d: 'a different definition'
	};
	const out = new Set<string>();
	for (const [key, byYear] of Object.entries(c.flags)) {
		if (!blocks.some((b) => key === b || key.startsWith(`${b}.`))) continue;
		for (const f of byYear[String(year)] ?? '') if (words[f]) out.add(words[f]);
	}
	return [...out];
}
