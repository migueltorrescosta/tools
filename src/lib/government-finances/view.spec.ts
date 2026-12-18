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
	formatMillions,
	formatTick,
	formatValue,
	guessCountry,
	inUnit,
	overTime,
	ranking,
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
		expect(unitFor(country('GE'), 'household', i)).toBe('household');
		expect(unitFor(country('XK'), 'household', i)).toBe('person');
		const noPeople = {
			...toy(),
			denominators: { ...toy().denominators, households: [null], population: [null] }
		};
		expect(unitFor(noPeople, 'household', 0)).toBe('gdp');
	});
	it('gives no value without a denominator', () => {
		const g = country('XK');
		const i = yearIndex(summary, 2024);
		expect(inUnit(g, 1000, 'household', i)).toBeNull();
		expect(inUnit(g, 1000, 'person', i)).not.toBeNull();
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
		expect(byHousehold.noUnit).toContain('Kosovo');
		expect(byHousehold.missing).not.toContain('Kosovo');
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
	it('names the flags of a year for the shown blocks', () => {
		expect(flagWords(toy(), 2000, ['functions'])).toEqual(['provisional']);
		expect(flagWords(toy(), 2000, ['revenue'])).toEqual([]);
	});
});
