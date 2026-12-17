import { describe, expect, it } from 'vitest';
import summaryJson from '../../routes/government-finances/data/summary.json';
import type { Country, Summary } from './schema.ts';
import {
	decodeState,
	defaultYear,
	encodeState,
	euAverage,
	euOverTime,
	flagWords,
	flows,
	formatMillions,
	formatTick,
	formatValue,
	guessCountry,
	inUnit,
	overTime,
	ranking,
	ribbon,
	stack,
	toCsv,
	unitFor,
	yearIndex,
	type ViewState
} from './view.ts';

const summary = summaryJson as unknown as Summary;
const country = (id: string) => summary.countries.find((c) => c.id === id)!;
const known = summary.countries.map((c) => c.id);

/** A one-year country with round numbers. */
function toy(over: Partial<Country['money']> = {}): Country {
	return {
		id: 'XX',
		name: 'Toyland',
		method: 'ESA2010',
		money: {
			revenue: [100],
			spending: [120],
			balance: [-20],
			revenueGroups: { incomeTax: [60], vat: [40] },
			functions: { GF07: [70], GF09: [50] },
			...over
		},
		denominators: {
			population: [1_000_000],
			households: [400_000],
			householdsEstimated: [],
			gdp: [500],
			priceLevel: [80],
			prices: [50],
			pricesBase: 2000
		},
		sources: {},
		flags: { 'functions.GF07': { '2000': 'p' }, population: { '2000': 'b' } },
		notes: []
	};
}
const toySummary: Summary = { ...summary, firstYear: 2000, lastYear: 2000, countries: [] };

describe('units', () => {
	const c = toy();
	it('turns million EUR into each unit', () => {
		expect(inUnit(c, 100, 'household', 0)).toBe(250);
		expect(inUnit(c, 100, 'person', 0)).toBe(100);
		expect(inUnit(c, 100, 'pps', 0)).toBe(125);
		expect(inUnit(c, 100, 'gdp', 0)).toBe(20);
	});
	it("puts money units in today's euros, leaving PPS and % of GDP alone", () => {
		// Prices doubled from year 0 to year 1: €100 of year 0 is €200 of year 1.
		const two = {
			...c,
			denominators: { ...c.denominators, population: [1e6, 1e6], prices: [50, 100] }
		};
		expect(inUnit(two, 100, 'person', 0, 1)).toBe(200);
		expect(inUnit(two, 100, 'person', 0, 0)).toBe(100);
		expect(inUnit(c, 100, 'gdp', 0, 0)).toBe(20);
		expect(inUnit(c, 100, 'pps', 0, 0)).toBe(125);
	});
	it('falls back to per person, then % of GDP, when the unit has no denominator', () => {
		const i = yearIndex(summary, 2024);
		expect(unitFor(country('PT'), 'household', i)).toBe('household');
		expect(unitFor(country('GE'), 'household', i)).toBe('person');
		const noPeople = {
			...toy(),
			denominators: { ...toy().denominators, households: [null], population: [null] }
		};
		expect(unitFor(noPeople, 'household', 0)).toBe('gdp');
	});
	it('gives no value without a denominator', () => {
		const g = country('GE');
		const i = yearIndex(summary, 2024);
		expect(inUnit(g, 1000, 'household', i)).toBeNull();
		expect(inUnit(g, 1000, 'person', i)).not.toBeNull();
	});
});

describe('flows', () => {
	it('balances a deficit with a borrowing node', () => {
		const f = flows(toySummary, toy(), 0)!;
		expect(f.sources.map((n) => n.id)).toEqual(['incomeTax', 'vat', 'borrowing']);
		expect(f.uses.map((n) => n.id)).toEqual(['GF07', 'GF09']);
		expect(f.total).toBe(120);
	});
	it('adds a surplus and an Other node for parts that fall short', () => {
		const f = flows(
			toySummary,
			toy({ spending: [90], balance: [10], functions: { GF07: [70] } }),
			0
		)!;
		expect(f.uses.map((n) => [n.id, n.value])).toEqual([
			['GF07', 70],
			['rest', 20],
			['surplus', 10]
		]);
	});
	it('draws a negative part on the other side instead of dropping it', () => {
		const f = flows(toySummary, toy({ functions: { GF07: [130], GF09: [-10] } }), 0)!;
		expect(f.sources.map((n) => [n.label, n.value])).toContainEqual([
			'Education (net receipts)',
			10
		]);
		expect(f.uses.map((n) => n.id)).toEqual(['GF07']);
		const sum = (ns: { value: number }[]) => ns.reduce((n, x) => n + x.value, 0);
		expect(sum(f.sources)).toBe(sum(f.uses));
	});
	it('shows one rest node when a side has no breakdown', () => {
		const f = flows(toySummary, toy({ functions: {} }), 0)!;
		expect(f.uses[0]).toMatchObject({ id: 'rest', label: 'Spending (no breakdown)', value: 120 });
	});
	it('meets in the middle for every country-year in the data', () => {
		for (const c of summary.countries) {
			for (let i = 0; i <= summary.lastYear - summary.firstYear; i++) {
				const f = flows(summary, c, i);
				if (!f) continue;
				const sum = (ns: { value: number }[]) => ns.reduce((n, x) => n + x.value, 0);
				// The sides meet within 0.5 %, plus however far the published parts overshoot their
				// own total (UA 2001-10: functions above total spending), which no node can absorb.
				const over = (parts: Partial<Record<string, (number | null)[]>>, total: number | null) =>
					Math.max(0, Object.values(parts).reduce((n, p) => n + (p?.[i] ?? 0), 0) - (total ?? 0));
				const slack =
					over(c.money.revenueGroups, c.money.revenue?.[i] ?? null) +
					over(c.money.functions, c.money.spending?.[i] ?? null);
				const off = Math.abs(sum(f.sources) - sum(f.uses));
				expect(off, `${c.id} ${summary.firstYear + i}`).toBeLessThanOrEqual(
					slack + f.total * 0.005
				);
			}
		}
	});
});

describe('layout', () => {
	it('stacks nodes in the height and keeps labels apart', () => {
		const nodes = [
			{ id: 'a', label: 'A', value: 98 },
			{ id: 'b', label: 'B', value: 1 },
			{ id: 'c', label: 'C', value: 1 }
		];
		const p = stack(nodes, 100, 200, 4, 14);
		expect(p.at(-1)!.y + p.at(-1)!.h).toBeCloseTo(200, 5);
		for (let k = 1; k < p.length; k++)
			expect(p[k].labelY - p[k - 1].labelY).toBeGreaterThanOrEqual(14);
		expect(p.at(-1)!.labelY).toBeLessThanOrEqual(200 - 7);
	});
	it('draws a closed ribbon', () => {
		expect(ribbon(0, 0, 10, 100, 50, 10)).toBe(
			'M0,0 C50,0 50,50 100,50 L100,60 C50,60 50,10 0,10 Z'
		);
	});
});

describe('comparisons', () => {
	const i = yearIndex(summary, 2023);
	it('ranks countries largest first and lists the missing', () => {
		const { rows, missing } = ranking(summary, 'spending', 'total', 'gdp', i);
		for (let k = 1; k < rows.length; k++)
			expect(rows[k - 1].value).toBeGreaterThanOrEqual(rows[k].value);
		expect(missing).not.toContain('Monaco');
		const byHousehold = ranking(summary, 'spending', 'total', 'household', i);
		expect(byHousehold.noUnit).toContain('Georgia');
		expect(byHousehold.missing).not.toContain('Georgia');
		expect(rows.find((r) => r.id === 'DE')!.value).toBeCloseTo(47.7, 0);
	});
	it('weighs the EU average by each member’s denominator', () => {
		const eu = euAverage(summary, 'spending', 'total', 'gdp', i)!;
		expect(eu.members).toBe(27);
		expect(eu.value).toBeGreaterThan(45);
		expect(eu.value).toBeLessThan(52);
	});
	it('puts the EU line in euros of the chosen country’s base year', () => {
		const rs = yearIndex(summary, country('RS').denominators.pricesBase!);
		const late = yearIndex(summary, summary.lastYear);
		const euRs = euOverTime(summary, 'spending', 'total', 'person', rs);
		const euLate = euOverTime(summary, 'spending', 'total', 'person', late);
		// Euros of an earlier year buy more, so the same spending is fewer of them.
		expect(euRs[rs - 5]!).toBeLessThan(euLate[rs - 5]!);
		expect(euRs[rs]).toBeCloseTo(euAverage(summary, 'spending', 'total', 'person', rs)!.value, 6);
	});
	it("gives series over every year, in today's euros", () => {
		const base = yearIndex(summary, country('PT').denominators.pricesBase!);
		const pt = overTime(summary, country('PT'), 'spending', 'total', 'person', base);
		const eu = euOverTime(summary, 'spending', 'total', 'person', base);
		expect(pt).toHaveLength(summary.lastYear - summary.firstYear + 1);
		expect(eu.filter((v) => v !== null).length).toBeGreaterThan(20);
		expect(pt[base]).toBeCloseTo(
			inUnit(country('PT'), country('PT').money.spending![base], 'person', base)!,
			6
		);
	});
});

describe('state', () => {
	const fallback: ViewState = {
		country: 'DE',
		year: 2024,
		unit: 'household',
		revenue: 'total',
		spending: 'total'
	};
	it('round-trips through the URL', () => {
		const v: ViewState = {
			country: 'PT',
			year: 2020,
			unit: 'pps',
			revenue: 'vat',
			spending: 'GF07'
		};
		expect(decodeState(summary, new URLSearchParams(encodeState(v)), fallback)).toEqual(v);
		expect(encodeState({ ...v, revenue: 'total', spending: 'total' })).toBe('?c=PT&y=2020&u=pps');
	});
	it('drops unknown values field by field', () => {
		const q = new URLSearchParams('c=ZZ&y=1800&u=parsec&r=nope&s=GF99');
		const v = decodeState(summary, q, fallback);
		expect(v).toEqual({ ...fallback, year: defaultYear(summary, country('DE')) });
	});
	it('never opens a country with no data', () => {
		const v = decodeState(summary, new URLSearchParams('c=MC'), fallback);
		expect(v.country).toBe('DE');
	});
	it('opens a country on its latest year with both breakdowns', () => {
		expect(defaultYear(summary, country('PT'))).toBe(2024);
		expect(defaultYear(summary, country('ME'))).toBe(2025);
		expect(defaultYear(summary, country('MC'))).toBeNull();
	});
	it('guesses the country from the browser languages', () => {
		expect(guessCountry(['pt-PT', 'en'], known, 'DE')).toBe('PT');
		expect(guessCountry(['en-GB'], known, 'DE')).toBe('UK');
		expect(guessCountry(['en-US', 'fr'], known, 'DE')).toBe('UK');
		expect(guessCountry(['el'], known, 'DE')).toBe('GR');
		expect(guessCountry(['ca'], known, 'DE')).toBe('ES');
		expect(guessCountry(['ja-JP'], known, 'DE')).toBe('DE');
	});
});

describe('text and files', () => {
	it('formats values to three significant figures', () => {
		expect(formatValue(25933, 'household')).toBe('€25,900');
		expect(formatValue(842, 'person')).toBe('€842');
		expect(formatValue(31404, 'pps')).toBe('PPS 31,400');
		expect(formatValue(43.21, 'gdp')).toBe('43%');
		expect(formatValue(4.36, 'gdp')).toBe('4.4%');
		expect(formatValue(-700, 'household')).toBe('−€700');
		expect(formatValue(null, 'gdp')).toBe('no data');
		expect(formatTick(50000, 'household')).toBe('€50k');
		expect(formatTick(-1500, 'pps')).toBe('−PPS 1.5k');
		expect(formatMillions(26700)).toBe('€26.7bn');
		expect(formatMillions(450)).toBe('€450m');
	});
	it('writes a CSV row per category', () => {
		const csv = toCsv(toySummary, toy(), 0, 'person');
		expect(csv.split('\n')[0]).toBe('country,year,side,category,million_eur,Per person,source');
		expect(csv).toContain('Toyland,2000,revenue,VAT,40,40,');
		expect(csv).toContain('Toyland,2000,balance,Balance,-20,-20,');
	});
	it('names the flags of a year for the shown blocks', () => {
		expect(flagWords(toy(), 2000, ['functions'])).toEqual(['provisional']);
		expect(flagWords(toy(), 2000, ['revenue'])).toEqual([]);
	});
});
