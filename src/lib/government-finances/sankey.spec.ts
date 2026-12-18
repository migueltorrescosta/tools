import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import summaryJson from '../../routes/government-finances/data/summary.json';
import type { Country, Detail, Summary } from './schema.ts';
import { buildModel, labelBox, layout, prune, type Model } from './sankey.ts';

const summary = summaryJson as unknown as Summary;
const DETAIL = 'src/routes/government-finances/data/detail';
const details = new Map<string, Detail>(
	readdirSync(DETAIL).map((f) => {
		const d = JSON.parse(readFileSync(`${DETAIL}/${f}`, 'utf8')) as Detail;
		return [d.id, d];
	})
);
const fmt = (m: number) => `€${Math.round(m)}`;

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
			revenueGroups: { incomeTax: [60], vat: [30], socialContributions: [10] },
			functions: { GF07: [70], GF09: [50] },
			...over
		},
		denominators: { householdsEstimated: [] },
		sources: {},
		flags: {},
		notes: []
	};
}
const toySummary: Summary = { ...summary, firstYear: 2000, lastYear: 2000, countries: [] };
const toyDetail = (over: Partial<Detail> = {}): Detail => ({
	id: 'XX',
	firstYear: 2000,
	functions: { GF0701: [40], GF0702: [30] },
	revenue: {
		taxIncome: [60],
		incomePeople: [45],
		incomeCorporate: [15],
		taxGoods: [30],
		vat: [30],
		contribEmployers: [10]
	},
	types: {
		GF07: { staff: [50], purchases: [20] },
		GF09: { staff: [30], interest: [20] }
	},
	sources: [],
	flags: {},
	...over
});

const col = (m: Model, c: number) => m.nodes.filter((n) => n.col === c);
const sum = (ns: { value: number }[]) => ns.reduce((n, x) => n + x.value, 0);

describe('prune', () => {
	const parent = { id: 'p', label: 'Taxes', value: 100 };
	it('drops zeros and negatives, sorts, and closes the gap with Other', () => {
		const kids = prune(
			parent,
			[
				{ id: 'a', label: 'A', value: 30 },
				{ id: 'b', label: 'B', value: 60 },
				{ id: 'z', label: 'Z', value: 0 },
				{ id: 'n', label: 'N', value: -5 }
			],
			100,
			false
		);
		expect(kids.map((k) => [k.id, k.value])).toEqual([
			['b', 60],
			['a', 30],
			['p-rest', 10]
		]);
		expect(kids.at(-1)).toMatchObject({ label: 'Other taxes', rest: true });
	});
	it('groups small parts when asked, and ends a branch with one child', () => {
		const small = prune(
			parent,
			[
				{ id: 'a', label: 'A', value: 98 },
				{ id: 'b', label: 'B', value: 1 },
				{ id: 'c', label: 'C', value: 1 }
			],
			100,
			true
		);
		expect(small.map((k) => [k.id, k.value])).toEqual([
			['a', 98],
			['p-small', 2]
		]);
		expect(prune(parent, [{ id: 'a', label: 'A', value: 100 }], 100, false)).toEqual([]);
	});
});

describe('model', () => {
	it('shows types and the summary groups before the detail loads', () => {
		const m = buildModel(toySummary, toy(), 0, null, 'total')!;
		expect(col(m, 3).map((n) => n.id)).toEqual(['taxes', 'contributions', 'borrowing']);
		expect(col(m, 2).map((n) => n.id)).toEqual(['group-incomeTax', 'group-vat']);
		expect(col(m, 1)).toEqual([]);
		expect(m.last).toBe('none');
	});
	it('adds bases, items and economic types from the detail file', () => {
		const m = buildModel(toySummary, toy(), 0, toyDetail(), 'total')!;
		expect(col(m, 2).map((n) => n.id)).toEqual(['taxIncome', 'taxGoods']);
		expect(col(m, 1).map((n) => n.id)).toEqual(['incomePeople', 'incomeCorporate']);
		expect(col(m, 6).map((n) => [n.id, n.value])).toEqual([
			['type-staff', 80],
			['type-purchases', 20],
			['type-interest', 20]
		]);
		expect(col(m, 6).find((n) => n.id === 'type-interest')!.hatch).toBe(true);
		expect(m.last).toBe('types');
	});
	it('shows a picked function’s sub-functions in the last column', () => {
		const m = buildModel(toySummary, toy(), 0, toyDetail(), 'GF07')!;
		expect(col(m, 6).map((n) => n.id)).toEqual(['GF0701', 'GF0702']);
		expect(m.last).toBe('subs');
	});
	it('balances with borrowing or a surplus, and draws net receipts on the revenue side', () => {
		const surplus = buildModel(
			toySummary,
			toy({ spending: [90], functions: { GF07: [100], GF09: [-10] } }),
			0,
			null,
			'total'
		)!;
		expect(col(surplus, 5).map((n) => n.id)).toContain('surplus');
		expect(col(surplus, 3).map((n) => n.label)).toContain('Education (net receipts)');
		expect(sum(col(surplus, 3))).toBeCloseTo(sum(col(surplus, 5)), 6);
	});
	it('draws the spending the functions leave out, net receipts counted', () => {
		const m = buildModel(
			toySummary,
			toy({ spending: [100], balance: [0], functions: { GF07: [100], GF09: [-10] } }),
			0,
			null,
			'total'
		)!;
		expect(col(m, 5).map((n) => [n.id, n.value])).toEqual([
			['GF07', 100],
			['spending-rest', 10]
		]);
	});
	it('draws no type split for a function with a negative type', () => {
		const d = toyDetail({
			types: { GF07: { staff: [80], purchases: [-10] }, GF09: { staff: [30], interest: [20] } }
		});
		const m = buildModel(toySummary, toy(), 0, d, 'total')!;
		expect(m.links.filter((l) => l.from === 'GF07' && l.cross)).toEqual([]);
		expect(col(m, 6).map((n) => [n.id, n.value])).toEqual([
			['type-staff', 30],
			['type-interest', 20]
		]);
	});
	it('lets only nodes that are exactly one revenue group pick it', () => {
		const picks = (m: Model) =>
			Object.fromEntries(m.nodes.filter((n) => n.pick).map((n) => [n.id, n.pick!.id]));
		expect(picks(buildModel(toySummary, toy(), 0, toyDetail(), 'total')!)).toEqual({
			incomePeople: 'incomeTax',
			incomeCorporate: 'corporateTax',
			contributions: 'socialContributions',
			GF07: 'GF07',
			GF09: 'GF09'
		});
		expect(picks(buildModel(toySummary, toy(), 0, null, 'total')!)).toEqual({
			'group-incomeTax': 'incomeTax',
			'group-vat': 'vat',
			contributions: 'socialContributions',
			GF07: 'GF07',
			GF09: 'GF09'
		});
	});
	it('every column adds up to its parent, for every country-year', () => {
		const bad: string[] = [];
		for (const c of summary.countries) {
			for (let i = 0; i <= summary.lastYear - summary.firstYear; i++) {
				const m = buildModel(summary, c, i, details.get(c.id) ?? null, 'total');
				if (!m) continue;
				const where = `${c.id} ${summary.firstYear + i}`;
				// Revenue side and spending side meet in the budget, within the parts' own
				// overshoot of their total (published parts can exceed it; nothing absorbs that).
				const left = sum(col(m, 3));
				const right = sum(col(m, 5));
				const over =
					Math.max(0, left - m.revenue - Math.max(0, -m.balance)) +
					Math.max(0, right - m.spending - Math.max(0, m.balance));
				if (Math.abs(left - right) > over + 0.005 * Math.max(left, right) + 0.01)
					bad.push(`${where}: revenue side ${left} vs spending side ${right}`);
				const ids = new Set(m.nodes.map((n) => n.id));
				const kidsOf = new Map<string, Model['nodes']>();
				for (const n of m.nodes) {
					if (!n.parent) continue;
					const ks = kidsOf.get(n.parent);
					if (ks) ks.push(n);
					else kidsOf.set(n.parent, [n]);
				}
				// Parts under 0.05 % of the total are not drawn, so a parent may exceed its children
				// by that much.
				const slack = 0.0005 * Math.max(m.revenue, m.spending) + 0.5;
				for (const n of m.nodes) {
					const kids = n.col === 4 ? undefined : kidsOf.get(n.id);
					if (kids && Math.abs(sum(kids) - n.value) > slack)
						bad.push(`${where} ${n.id}: children ${sum(kids)} vs ${n.value}`);
				}
				for (const l of m.links)
					for (const end of [l.from, l.to])
						if (!ids.has(end)) bad.push(`${where}: link end ${end} has no node`);
			}
		}
		expect(bad).toEqual([]);
	});
});

/** Every country-year's model, in the total view and with a picked function where it differs. */
function* models(): Generator<{ where: string; m: Model }> {
	for (const c of summary.countries) {
		const d = details.get(c.id) ?? null;
		for (let i = 0; i <= summary.lastYear - summary.firstYear; i++) {
			const fnPick = summary.functions
				.map((f) => f.id)
				.find((f) => (c.money.functions[f]?.[i] ?? 0) > 0);
			// Without a detail file a picked function draws the same chart as the total.
			const views = d ? new Set(['total', fnPick ?? 'total']) : ['total'];
			for (const fn of views) {
				const m = buildModel(summary, c, i, d, fn as 'total');
				if (m) yield { where: `${c.id} ${summary.firstYear + i} ${fn}`, m };
			}
		}
	}
}

describe('every model', () => {
	it('conserves flow: each node passes on what it takes in, within its value', () => {
		const bad: string[] = [];
		for (const { where, m } of models()) {
			const tol = 0.0005 * Math.max(m.revenue, m.spending) + 0.01;
			const flow = new Map<string, { in: number; out: number }>();
			const of = (id: string) => flow.get(id) ?? flow.set(id, { in: 0, out: 0 }).get(id)!;
			for (const l of m.links) {
				of(l.from).out += l.value;
				of(l.to).in += l.value;
			}
			for (const n of m.nodes) {
				const f = of(n.id);
				if (n.kind === 'pool') {
					// The budget is the taller side. The sides differ by what is too small to draw
					// (under 0.05 % on each side), or where published parts exceed their total.
					const over =
						Math.max(0, f.in - m.revenue - Math.max(0, -m.balance)) +
						Math.max(0, f.out - m.spending - Math.max(0, m.balance));
					if (
						Math.abs(Math.max(f.in, f.out) - n.value) > 0.01 ||
						Math.abs(f.in - f.out) > 2 * tol + over
					)
						bad.push(`${where} pool: in ${f.in}, out ${f.out}, value ${n.value}`);
					continue;
				}
				// Edge columns, and nodes whose branch ends, have ribbons on one side only.
				if (f.in > 0 && f.out > 0 && Math.abs(f.in - f.out) > tol)
					bad.push(`${where} ${n.id}: in ${f.in} vs out ${f.out}`);
				if (Math.max(f.in, f.out) > n.value + tol)
					bad.push(`${where} ${n.id}: ribbons ${Math.max(f.in, f.out)} above ${n.value}`);
			}
		}
		expect(bad).toEqual([]);
	});

	it('has unique node ids, and no two nodes picking the same category', () => {
		const bad: string[] = [];
		// Summary groups beside economic types: a detail file with types but no revenue layers,
		// where the transfers group and the transfers type are both drawn.
		const both = buildModel(
			toySummary,
			toy({
				revenueGroups: {
					incomeTax: [55],
					vat: [30],
					socialContributions: [10],
					transfers: [3],
					sales: [2]
				}
			}),
			0,
			toyDetail({
				revenue: undefined,
				types: { GF07: { staff: [40], purchases: [20], transfers: [10] }, GF09: { staff: [50] } }
			}),
			'total'
		)!;
		expect(
			both.nodes.filter((n) => n.label.startsWith('Transfers') || n.label.startsWith('Grants'))
		).toHaveLength(2);
		for (const { where, m } of [{ where: 'toy', m: both }, ...models()]) {
			const ids = m.nodes.map((n) => n.id);
			const picks = m.nodes.flatMap((n) => (n.pick ? [`${n.pick.side}:${n.pick.id}`] : []));
			for (const [what, xs] of [
				['id', ids],
				['pick', picks]
			] as const)
				for (const x of new Set(xs.filter((x, k) => xs.indexOf(x) !== k)))
					bad.push(`${where}: ${what} ${x} twice`);
		}
		expect(bad).toEqual([]);
	});
});

describe('layout', () => {
	const overlaps = (a: number[], b: number[]) =>
		a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

	it(
		'never overlaps two labels, for every country-year and both spending views',
		{ timeout: 60_000 },
		() => {
			const bad: string[] = [];
			for (const c of summary.countries) {
				const d = details.get(c.id) ?? null;
				for (let i = 0; i <= summary.lastYear - summary.firstYear; i++) {
					const fnPick = summary.functions
						.map((f) => f.id)
						.find((f) => (c.money.functions[f]?.[i] ?? 0) > 0);
					// Without a detail file a picked function draws the same chart as the total.
					const views = d ? new Set(['total', fnPick ?? 'total']) : ['total'];
					for (const fn of views) {
						const m = buildModel(summary, c, i, d, fn as 'total');
						if (!m) continue;
						const boxes = layout(m, fmt).nodes.map((p) => ({ id: p.id, b: labelBox(p) }));
						for (let a = 0; a < boxes.length; a++)
							for (let b = a + 1; b < boxes.length; b++)
								if (overlaps(boxes[a].b, boxes[b].b))
									bad.push(
										`${c.id} ${summary.firstYear + i} ${fn}: ${boxes[a].id} × ${boxes[b].id}`
									);
					}
				}
			}
			expect(bad).toEqual([]);
		}
	);

	it('draws a closed ribbon for each visible link', () => {
		const L = layout(buildModel(toySummary, toy(), 0, toyDetail(), 'total')!, fmt);
		expect(L.ribbons.length).toBeGreaterThan(5);
		for (const r of L.ribbons) expect(r.d).toMatch(/^M[\d.,-]+C.*Z$/);
	});
});
