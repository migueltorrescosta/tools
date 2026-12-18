// The layered Sankey of /government-finances: which nodes and ribbons a country-year has, and
// where they go. Pure: no DOM. Six columns, three layers each side of the pooled budget:
//
//   revenue items → revenue bases → revenue types (+ borrowing) → budget → functions (+ surplus)
//   → economic types (or a function's sub-functions)
//
// Every column sums to its parent; an unpublished split ends the branch early. The design and
// its reasons are in docs/government-finances.md ("The page").
import {
	ECON_TYPES,
	REVENUE_BASES,
	REVENUE_ITEMS,
	REVENUE_TYPES,
	type Country,
	type Detail,
	type RevenueGroup,
	type Series,
	type Summary
} from './schema.ts';
import type { Category, Side } from './view.ts';

export type Kind = 'rtype' | 'rbase' | 'ritem' | 'pool' | 'fn' | 'etype' | 'sub' | 'gap';
export type Family = 'taxes' | 'contributions' | 'other';

export interface SNode {
	id: string;
	label: string;
	/** Million EUR. */
	value: number;
	col: number;
	kind: Kind;
	family?: Family;
	/** The node it flows into (revenue) or out of (spending), for grouping and ordering. */
	parent?: string;
	/** A residual or grouped node ("Other …"), drawn muted. */
	rest?: boolean;
	/** Drawn hatched: borrowing, surplus, interest. */
	hatch?: boolean;
	/** The category the comparison charts switch to when the node is picked. */
	pick?: { side: Side; id: string };
}

export interface SLink {
	from: string;
	to: string;
	/** Million EUR. */
	value: number;
	family?: Family;
	/** Ribbons into economic types cross-cut the functions: drawn lighter. */
	cross?: boolean;
	hatch?: boolean;
}

export interface Model {
	nodes: SNode[];
	links: SLink[];
	revenue: number;
	spending: number;
	balance: number;
	/** What the last column shows. */
	last: 'types' | 'subs' | 'none';
}

/** Items under 2 % of revenue merge into their base's "Other …" when there are two or more. */
const MIN_ITEM = 0.02;
/** Parts under 0.05 % of the total are rounding residuals or absent taxes: not drawn. */
const ZERO = 0.0005;

const at = (s: Series | undefined, i: number) => s?.[i] ?? null;

interface Part {
	id: string;
	label: string;
	value: number;
}

/**
 * The children drawn under a parent: zeros dropped, small ones grouped (when `group`), a
 * residual "Other" for the gap, largest first with the residual last. A parent with one child
 * shows none, so the branch ends there.
 */
export function prune(
	parent: Part,
	parts: Part[],
	total: number,
	group: boolean
): (Part & { rest?: boolean })[] {
	const keep: (Part & { rest?: boolean })[] = [];
	const small: Part[] = [];
	for (const p of parts) {
		if (Math.abs(p.value) < ZERO * total || p.value < 0) continue;
		(group && p.value < MIN_ITEM * total ? small : keep).push(p);
	}
	keep.sort((a, b) => b.value - a.value);
	if (small.length > 1) {
		keep.push({
			id: `${parent.id}-small`,
			label: `Other ${lowerFirst(parent.label)}`,
			value: small.reduce((n, p) => n + p.value, 0),
			rest: true
		});
	} else keep.push(...small);
	const gap = parent.value - keep.reduce((n, p) => n + p.value, 0);
	// Parts above the parent (negative parts left out) can't be drawn inside it: no split.
	if (gap <= -ZERO * total) return [];
	if (gap >= ZERO * total) {
		const other = keep.find((p) => p.rest);
		if (other) other.value += gap;
		else
			keep.push({
				id: `${parent.id}-rest`,
				label: `Other ${lowerFirst(parent.label)}`,
				value: gap,
				rest: true
			});
	}
	return keep.length > 1 ? keep : [];
}

const lowerFirst = (t: string) => (/^[A-Z]{2}/.test(t) ? t : t[0].toLowerCase() + t.slice(1));

/** Which summary revenue group a revenue base or item stands for, when it is one group. */
const GROUP_OF: Record<string, RevenueGroup> = {
	incomePeople: 'incomeTax',
	incomeCorporate: 'corporateTax',
	vat: 'vat',
	incomeOther: 'otherTaxes',
	excise: 'otherTaxes',
	goodsOther: 'otherTaxes',
	property: 'otherTaxes',
	payroll: 'otherTaxes',
	taxOther: 'otherTaxes',
	taxProperty: 'otherTaxes',
	contribEmployers: 'socialContributions',
	contribHouseholds: 'socialContributions',
	contribOther: 'socialContributions',
	contributions: 'socialContributions',
	salesFees: 'sales',
	propertyIncome: 'sales',
	grants: 'transfers',
	fromEU: 'transfers',
	grantsOther: 'transfers'
};

/** The summary's seven groups by revenue type, for the view before the detail file loads. */
const TYPE_OF_GROUP: Record<RevenueGroup, Family> = {
	incomeTax: 'taxes',
	corporateTax: 'taxes',
	vat: 'taxes',
	otherTaxes: 'taxes',
	socialContributions: 'contributions',
	transfers: 'other',
	sales: 'other'
};

/**
 * The year's nodes and ribbons. `detail` adds the outer layers; without it (still loading, or
 * none published) the revenue side shows types and the summary's groups. `fn` is the picked
 * spending function: the last column then shows its sub-functions.
 */
export function buildModel(
	s: Summary,
	c: Country,
	i: number,
	detail: Detail | null,
	fn: Category
): Model | null {
	const revenue = at(c.money.revenue, i);
	const spending = at(c.money.spending, i);
	if (revenue === null || spending === null) return null;
	const balance = revenue - spending;
	const nodes: SNode[] = [];
	const links: SLink[] = [];
	const total = Math.max(revenue, spending);

	// Functions with net receipts (negative) are drawn on the revenue side, never dropped.
	const fns = s.functions
		.map((f) => ({ ...f, value: at(c.money.functions[f.id], i) }))
		.filter((f): f is typeof f & { value: number } => f.value !== null);

	// ---- Revenue: types (col 3) ← bases (col 2) ← items (col 1)
	const rev = detail?.revenue;
	const base = (id: string) => at(rev?.[id as keyof typeof rev], i);
	const hasBases = !!rev && REVENUE_BASES.some((b) => base(b.id) !== null);
	type Branch = { part: Part; family: Family; kids: (Part & { kids?: Part[] })[] };
	const branches: Branch[] = REVENUE_TYPES.map((t) => {
		let kids: (Part & { kids?: Part[] })[];
		if (hasBases) {
			kids = REVENUE_BASES.filter((b) => b.type === t.id).map((b) => ({
				id: b.id,
				label: b.label,
				value: base(b.id) ?? 0,
				kids: REVENUE_ITEMS.filter((it) => it.base === b.id).map((it) => ({
					id: it.id,
					label: it.label,
					value: base(it.id) ?? 0
				}))
			}));
		} else {
			kids = s.revenueGroups
				.filter((g) => TYPE_OF_GROUP[g.id] === t.id)
				.map((g) => ({ id: g.id, label: g.label, value: at(c.money.revenueGroups[g.id], i) ?? 0 }));
		}
		return {
			part: { id: t.id, label: t.label, value: kids.reduce((n, k) => n + Math.max(0, k.value), 0) },
			family: t.id,
			kids
		};
	});
	const typed = branches.reduce((n, b) => n + b.part.value, 0);
	if (typed < revenue * (1 - ZERO)) {
		// Revenue with no (or a partial) breakdown: one muted node for what isn't split.
		branches.push({
			part: {
				id: 'revenue-rest',
				label: typed === 0 ? 'Revenue (no breakdown)' : 'Other revenue',
				value: revenue - typed
			},
			family: 'other',
			kids: []
		});
	}
	for (const b of branches) {
		if (b.part.value < ZERO * total) continue;
		const rest = b.part.id === 'revenue-rest';
		nodes.push({
			...b.part,
			col: 3,
			kind: 'rtype',
			family: b.family,
			rest,
			pick: GROUP_OF[b.part.id] ? { side: 'revenue', id: GROUP_OF[b.part.id] } : undefined
		});
		links.push({ from: b.part.id, to: 'pool', value: b.part.value, family: b.family });
		for (const k of prune(b.part, b.kids, revenue, false)) {
			const groupPick =
				GROUP_OF[k.id] ?? (s.revenueGroups.some((g) => g.id === k.id) ? k.id : undefined);
			nodes.push({
				id: k.id,
				label: k.label,
				value: k.value,
				col: 2,
				kind: 'rbase',
				family: b.family,
				parent: b.part.id,
				rest: k.rest,
				pick: groupPick ? { side: 'revenue', id: groupPick } : undefined
			});
			links.push({ from: k.id, to: b.part.id, value: k.value, family: b.family });
			const src = b.kids.find((x) => x.id === k.id);
			for (const it of prune(k, src?.kids ?? [], revenue, true)) {
				nodes.push({
					id: it.id,
					label: it.label,
					value: it.value,
					col: 1,
					kind: 'ritem',
					family: b.family,
					parent: k.id,
					rest: it.rest,
					pick: GROUP_OF[it.id] ? { side: 'revenue', id: GROUP_OF[it.id] } : undefined
				});
				links.push({ from: it.id, to: k.id, value: it.value, family: b.family });
			}
		}
	}
	for (const f of fns.filter((f) => f.value < 0)) {
		nodes.push({
			id: `${f.id}-net`,
			label: `${f.label} (net receipts)`,
			value: -f.value,
			col: 3,
			kind: 'gap',
			rest: true
		});
		links.push({ from: `${f.id}-net`, to: 'pool', value: -f.value });
	}
	if (balance < 0) {
		nodes.push({
			id: 'borrowing',
			label: 'Borrowing',
			value: -balance,
			col: 3,
			kind: 'gap',
			hatch: true
		});
		links.push({ from: 'borrowing', to: 'pool', value: -balance, hatch: true });
	}

	// ---- Spending: functions (col 5) → economic types or sub-functions (col 6)
	const spent = fns.filter((f) => f.value > 0).sort((a, b) => b.value - a.value);
	const fnSum =
		spent.reduce((n, f) => n + f.value, 0) +
		fns.filter((f) => f.value < 0).reduce((n, f) => n - f.value, 0);
	for (const f of spent) {
		if (f.value < ZERO * total) continue;
		nodes.push({
			id: f.id,
			label: f.label,
			value: f.value,
			col: 5,
			kind: 'fn',
			pick: { side: 'spending', id: f.id }
		});
		links.push({ from: 'pool', to: f.id, value: f.value });
	}
	const gap = spending - fnSum;
	if (spent.length === 0 || gap >= ZERO * total) {
		const none = spent.length === 0;
		nodes.push({
			id: 'spending-rest',
			label: none ? 'Spending (no breakdown)' : 'Other spending',
			value: none ? spending : gap,
			col: 5,
			kind: 'fn',
			rest: true
		});
		links.push({ from: 'pool', to: 'spending-rest', value: none ? spending : gap });
	}
	if (balance > 0) {
		nodes.push({
			id: 'surplus',
			label: 'Surplus',
			value: balance,
			col: 5,
			kind: 'gap',
			hatch: true
		});
		links.push({ from: 'pool', to: 'surplus', value: balance, hatch: true });
	}

	let last: Model['last'] = 'none';
	const drawn = new Set(nodes.filter((n) => n.kind === 'fn' && !n.rest).map((n) => n.id));
	// All functions' sub-functions at once (no economic types published) group the small ones;
	// one picked function shows all of its own.
	const subsOf = (id: string, value: number, group: boolean) =>
		prune(
			{ id, label: s.functions.find((f) => f.id === id)?.label ?? id, value },
			s.subFunctions
				.filter((sf) => sf.id.startsWith(id))
				.map((sf) => ({ id: sf.id, label: sf.label, value: at(detail?.functions[sf.id], i) ?? 0 })),
			spending,
			group
		);
	const addSubs = (id: string, value: number, group = false) => {
		for (const sf of subsOf(id, value, group)) {
			nodes.push({
				id: sf.id,
				label: sf.label,
				value: sf.value,
				col: 6,
				kind: 'sub',
				parent: id,
				rest: sf.rest
			});
			links.push({ from: id, to: sf.id, value: sf.value });
			last = 'subs';
		}
	};
	const types = detail?.types;
	const typeValue = (f: string, t: string) =>
		at(types?.[f as keyof typeof types]?.[t as keyof (typeof types)[keyof typeof types]], i);
	const hasTypes =
		!!types && [...drawn].some((f) => ECON_TYPES.some((t) => (typeValue(f, t.id) ?? 0) > 0));

	if (fn !== 'total' && drawn.has(fn) && detail) {
		addSubs(fn, spent.find((f) => f.id === fn)!.value);
	} else if (hasTypes) {
		last = 'types';
		for (const t of ECON_TYPES) {
			const parts = [...drawn]
				.map((f) => ({ f, x: typeValue(f, t.id) ?? 0 }))
				.filter((p) => p.x > 0);
			const v = parts.reduce((n, p) => n + p.x, 0);
			if (v < ZERO * total) continue;
			for (const p of parts)
				links.push({ from: p.f, to: t.id, value: p.x, cross: true, hatch: t.id === 'interest' });
			nodes.push({
				id: t.id,
				label: t.label,
				value: v,
				col: 6,
				kind: 'etype',
				hatch: t.id === 'interest'
			});
		}
	} else if (detail) {
		for (const f of spent) if (drawn.has(f.id)) addSubs(f.id, f.value, true);
	}

	nodes.push({
		id: 'pool',
		label: 'Budget',
		value: Math.max(revenue + Math.max(0, -balance), spending + Math.max(0, balance)),
		col: 4,
		kind: 'pool'
	});
	return { nodes, links, revenue, spending, balance, last };
}

// ---- Layout -------------------------------------------------------------------------------

export const W = 1120;
/** Left edge of each column's nodes. The gap before the functions holds their labels. */
export const X: Record<number, number> = { 1: 172, 2: 336, 3: 462, 4: 560, 5: 808, 6: 950 };
export const NODE = 16;
export const POOL = 22;
/** Room at the top for the column heads and the budget's label. */
const TOP = 66;
const GAP = 8;
const GROUP_GAP = 12;
/** Height of the pool, in px: every chart is scaled so the budget fills it. */
const POOL_H = 560;
const INSET = 0.5;
const MIN_RIBBON = 0.6;

export const FONT = {
	totalName: 15,
	totalValue: 22,
	subName: 13,
	subValue: 12.5,
	leafName: 12,
	leafValue: 11.5,
	head: 11
};
const LINE = 1.3;

/** Text width in px, a Noto/system sans estimate; the spec's overlap check uses the same. */
export const textWidth = (t: string, size: number, bold = false) =>
	t.length * size * (bold ? 0.6 : 0.55);

export function wrap(t: string, size: number, max: number, bold = true): string[] {
	const out: string[] = [];
	let cur = '';
	for (const w of t.split(' ')) {
		const next = cur ? `${cur} ${w}` : w;
		if (cur && textWidth(next, size, bold) > max) {
			out.push(cur);
			cur = w;
		} else cur = next;
	}
	out.push(cur);
	return out;
}

export type Place = 'above' | 'top' | 'left' | 'right';
export interface Label {
	place: Place;
	/** The name, wrapped to its lane. */
	name: string[];
	/** The value, with its share on the same line or the next. */
	values: string[];
	share: string;
	tier: 'total' | 'sub' | 'leaf';
	/** Anchor point: x of the text, y of the first baseline. */
	x: number;
	y: number;
	width: number;
	height: number;
}

export interface Placed extends SNode {
	x: number;
	y: number;
	w: number;
	h: number;
	label: string;
	text: Label;
}

export interface Ribbon {
	d: string;
	link: SLink;
}

export interface Layout {
	nodes: Placed[];
	ribbons: Ribbon[];
	height: number;
	heads: { x: number; text: string }[];
}

const HEADS: Record<number, string> = {
	1: 'Revenue items',
	2: 'By base',
	3: 'By type',
	5: 'By function'
};

/** Places the model's nodes, labels and ribbons; `format` turns million EUR into the label value. */
export function layout(m: Model, format: (millions: number) => string): Layout {
	const k = POOL_H / Math.max(1, m.nodes.find((n) => n.kind === 'pool')!.value);
	const share = (n: SNode) => {
		if (n.kind === 'pool') return '';
		const of = n.col < 4 || n.id === 'surplus' ? m.revenue : m.spending;
		const p = (100 * n.value) / of;
		return `${p < 10 ? p.toFixed(1) : Math.round(p)}% of ${n.col < 4 || n.id === 'surplus' ? 'revenue' : 'spending'}`;
	};

	// Label text and size per node.
	const placed: Placed[] = m.nodes.map((n) => {
		const h = Math.max(1, n.value * k);
		const tier: Label['tier'] =
			n.kind === 'pool' ? 'total' : n.col === 1 || n.col === 6 ? 'leaf' : 'sub';
		// Above the node for the revenue types; beside it everywhere else: outward at the edges, and
		// for the bases and functions in the free space to their left, over their own ribbons.
		const place: Place =
			n.col === 6 ? 'right' : n.kind === 'pool' ? 'top' : n.col === 3 ? 'above' : 'left';
		const nameSize =
			tier === 'total' ? FONT.totalName : tier === 'sub' ? FONT.subName : FONT.leafName;
		const valueSize =
			tier === 'total' ? FONT.totalValue : tier === 'sub' ? FONT.subValue : FONT.leafValue;
		const lane =
			n.col === 1
				? X[1] - 10
				: n.col === 6
					? W - X[6] - NODE - 8
					: n.col === 2
						? X[2] - X[1] - NODE - 14
						: n.col === 5
							? X[5] - X[4] - POOL - 24
							: 200;
		const name = n.kind === 'pool' ? ['Budget'] : wrap(n.label, nameSize, lane);
		const value = format(n.value);
		const sh = share(n);
		// "€2,204 · 21% of revenue" on one line where it fits the lane, else on two.
		const one = n.kind === 'pool' ? [value] : [`${value} · ${sh}`];
		const values = textWidth(one[0], valueSize, tier !== 'leaf') <= lane ? one : [value, sh];
		const width = Math.max(
			...name.map((l) => textWidth(l, nameSize, true)),
			...values.map((l) => textWidth(l, valueSize, tier !== 'leaf'))
		);
		const height = (name.length * nameSize + values.length * valueSize) * LINE;
		return {
			...n,
			x: n.kind === 'pool' ? X[4] - (POOL - NODE) / 2 : X[n.col],
			y: 0,
			w: n.kind === 'pool' ? POOL : NODE,
			h,
			text: { place, name, values, share: sh, tier, x: 0, y: 0, width, height }
		};
	});

	const byId = new Map(placed.map((p) => [p.id, p]));
	const box = (p: Placed, y: number): [number, number] => {
		if (p.text.place === 'above') return [y - p.text.height - 4, y + p.h];
		if (p.text.place === 'top') return [y, y + p.h];
		const slot = Math.max(p.h, p.text.height);
		const c = y + p.h / 2;
		return [c - slot / 2, c + slot / 2];
	};
	/** Top-down placement keeping boxes apart; `want` is a wished centre per node. */
	const pack = (ps: Placed[], want?: number[]) => {
		const ys: number[] = [];
		let bottom: number | null = null;
		let parent: string | undefined;
		ps.forEach((p, idx) => {
			const [t, b] = box(p, 0);
			const gap = GAP + (bottom !== null && p.parent !== parent ? GROUP_GAP : 0);
			const lo = bottom === null ? -t : bottom + gap - t;
			const y = want ? Math.max(lo, want[idx] - p.h / 2) : lo;
			ys.push(y);
			bottom = y + b;
			parent = p.parent;
		});
		return ys;
	};
	const extent = (ps: Placed[], ys: number[]) => {
		const bs = ps.map((p, idx) => box(p, ys[idx]));
		return [Math.min(...bs.map((b) => b[0])), Math.max(...bs.map((b) => b[1]))];
	};

	// Column order: revenue in tree order with the gap nodes last; spending largest first.
	const colNodes = (c: number) => {
		const ps = placed.filter((p) => p.col === c);
		if (c <= 3) {
			const order = (p: Placed): number[] => {
				const parent = p.parent ? byId.get(p.parent) : undefined;
				return [...(parent ? order(parent) : []), p.kind === 'gap' ? 1e9 : -p.value];
			};
			const key = new Map(ps.map((p) => [p.id, order(p)]));
			return ps.sort((a, b) => {
				const ka = key.get(a.id)!;
				const kb = key.get(b.id)!;
				for (let j = 0; j < Math.min(ka.length, kb.length); j++)
					if (ka[j] !== kb[j]) return ka[j] - kb[j];
				return ka.length - kb.length;
			});
		}
		return ps;
	};

	const columns = new Map([2, 3, 4, 5, 6].map((c) => [c, colNodes(c)]));
	const packed = new Map([...columns].map(([c, ps]) => [c, pack(ps)]));
	const heights = [...columns].map(([c, ps]) =>
		ps.length ? extent(ps, packed.get(c)!)[1] - extent(ps, packed.get(c)!)[0] : 0
	);
	const hMax = Math.max(...heights);
	const mid = TOP + hMax / 2;
	for (const [c, ps] of columns) {
		if (!ps.length) continue;
		const [lo, hi] = extent(ps, packed.get(c)!);
		const off = mid - (lo + hi) / 2;
		ps.forEach((p, idx) => (p.y = packed.get(c)![idx] + off));
	}
	// Column 1: each item group centred on its base's ribbon slots, then kept apart.
	const c1 = colNodes(1);
	if (c1.length) {
		const want = c1.map((p) => {
			const sibs = c1.filter((x) => x.parent === p.parent);
			const parent = byId.get(p.parent!)!;
			let acc = parent.y;
			for (const s of sibs) {
				if (s === p) return acc + p.h / 2;
				acc += s.h;
			}
			return acc;
		});
		let ys = pack(c1, want);
		const [, hi] = extent(c1, ys);
		const floor = TOP + hMax;
		if (hi > floor)
			ys = pack(
				c1,
				ys.map((y, idx) => y - (hi - floor) + c1[idx].h / 2)
			);
		c1.forEach((p, idx) => (p.y = ys[idx]));
	}

	// Label anchors.
	for (const p of placed) {
		const t = p.text;
		if (t.place === 'above' || t.place === 'top') {
			t.x = p.x + p.w / 2;
			// The budget's label has the chart's top row to itself, above every column.
			t.y = t.place === 'top' ? 0 : p.y - t.height - 4;
		} else {
			t.x = t.place === 'left' ? p.x - 6 : p.x + p.w + 6;
			t.y = p.y + p.h / 2 - t.height / 2;
		}
	}

	// Ribbons: stacked at both ends by where the other end is.
	const start = new Map<SLink, number>();
	const end = new Map<SLink, number>();
	const outs = new Map<string, SLink[]>();
	const ins = new Map<string, SLink[]>();
	for (const l of m.links) {
		outs.set(l.from, [...(outs.get(l.from) ?? []), l]);
		ins.set(l.to, [...(ins.get(l.to) ?? []), l]);
	}
	const stackAt = (
		p: Placed,
		ls: SLink[],
		other: (l: SLink) => string,
		into: Map<SLink, number>
	) => {
		let y = p.y;
		for (const l of ls.sort(
			(a, b) => (byId.get(other(a))?.y ?? 0) - (byId.get(other(b))?.y ?? 0)
		)) {
			into.set(l, y);
			y += l.value * k;
		}
	};
	for (const p of placed) {
		stackAt(p, outs.get(p.id) ?? [], (l) => l.to, start);
		stackAt(p, ins.get(p.id) ?? [], (l) => l.from, end);
	}
	const r = (n: number) => Math.round(n * 10) / 10;
	const ribbons: Ribbon[] = [];
	for (const l of m.links) {
		const a = byId.get(l.from);
		const b = byId.get(l.to);
		if (!a || !b) continue;
		const h = l.value * k;
		if (h < MIN_RIBBON) continue;
		const h0 = Math.max(h - 2 * INSET, 0.5);
		const y0 = start.get(l)! + (h - h0) / 2;
		const y1 = end.get(l)! + (h - h0) / 2;
		const x0 = a.x + a.w;
		const x1 = b.x;
		const xm = (x0 + x1) / 2;
		ribbons.push({
			link: l,
			d: `M${r(x0)},${r(y0)}C${r(xm)},${r(y0)} ${r(xm)},${r(y1)} ${r(x1)},${r(y1)}L${r(x1)},${r(y1 + h0)}C${r(xm)},${r(y1 + h0)} ${r(xm)},${r(y0 + h0)} ${r(x0)},${r(y0 + h0)}Z`
		});
	}

	const bottom = Math.max(...placed.map((p) => Math.max(p.y + p.h, p.text.y + p.text.height)));
	const heads = Object.entries(HEADS)
		.filter(([c]) => columns.get(Number(c))?.length || (Number(c) === 1 && c1.length))
		.map(([c, text]) => ({ x: X[Number(c)] + NODE / 2, text }));
	if (m.last !== 'none')
		heads.push({
			x: X[6] + NODE / 2,
			text: m.last === 'types' ? 'By economic type' : 'By sub-function'
		});
	return { nodes: placed, ribbons, height: bottom + 12, heads };
}

/** Label boxes as [x0, y0, x1, y1], for the overlap check. */
export function labelBox(p: Placed): [number, number, number, number] {
	const t = p.text;
	const x0 =
		t.place === 'above' || t.place === 'top'
			? t.x - t.width / 2
			: t.place === 'left'
				? t.x - t.width
				: t.x;
	return [x0, t.y, x0 + t.width, t.y + t.height];
}
