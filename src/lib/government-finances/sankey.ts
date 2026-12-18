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
	REVENUE_GROUPS,
	REVENUE_ITEMS,
	REVENUE_TYPES,
	type Country,
	type Detail,
	type RevenueGroup,
	type RevenueType,
	type Summary
} from './schema.ts';
import { at, lower, type Category, type Side } from './view.ts';

/** What a node is, where its column can't tell: the budget, a gap node, a function, a type. */
type Kind = 'pool' | 'gap' | 'fn' | 'etype';

export interface SNode {
	id: string;
	label: string;
	/** Million EUR. */
	value: number;
	col: number;
	/** Gap nodes are borrowing, surplus and net receipts; spending functions include the rest. */
	kind?: Kind;
	family?: RevenueType;
	/** The node it flows into (revenue) or out of (spending), for grouping and ordering. */
	parent?: string;
	/** A residual or grouped node ("Other …"), drawn muted. */
	rest?: boolean;
	/** Drawn hatched: borrowing, surplus, interest. */
	hatch?: boolean;
	/** The category the comparison charts switch to when the node is picked. */
	pick?: { side: Side; id: string };
}

interface SLink {
	from: string;
	to: string;
	/** Million EUR. */
	value: number;
	family?: RevenueType;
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

interface Part {
	id: string;
	label: string;
	value: number;
	/** A residual or grouped part ("Other …"). */
	rest?: boolean;
	/** Its own parts, for the next layer out. */
	kids?: Part[];
}

/**
 * The children drawn under a parent: zeros dropped, small ones grouped (when `group`), a
 * residual "Other" for the gap, largest first with the residual last. A parent with one child
 * shows none, so the branch ends there.
 */
export function prune(parent: Part, parts: Part[], total: number, group: boolean): Part[] {
	const keep: Part[] = [];
	const small: Part[] = [];
	for (const p of parts) {
		if (p.value < ZERO * total) continue;
		(group && p.value < MIN_ITEM * total ? small : keep).push(p);
	}
	keep.sort((a, b) => b.value - a.value);
	if (small.length > 1) {
		keep.push({
			id: `${parent.id}-small`,
			label: `Other ${lower(parent.label)}`,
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
				label: `Other ${lower(parent.label)}`,
				value: gap,
				rest: true
			});
	}
	return keep.length > 1 ? keep : [];
}

/**
 * The revenue nodes that are exactly one summary revenue group, so picking one switches the
 * comparison charts to it. Parts of a group (excise, the contribution bases, EU grants …) are
 * not: the group is more than them. Before the detail file loads, the groups themselves are the
 * second column, each picking itself.
 */
const PICK: Partial<Record<string, RevenueGroup>> = {
	incomePeople: 'incomeTax',
	incomeCorporate: 'corporateTax',
	vat: 'vat',
	grants: 'transfers',
	contributions: 'socialContributions'
};
/** Summary groups drawn in the second column get their own ids (`transfers` is a type too). */
const groupId = (g: RevenueGroup) => `group-${g}`;
const GROUP_OF = new Map<string, RevenueGroup>(REVENUE_GROUPS.map((g) => [groupId(g.id), g.id]));
/** The revenue group the comparison charts switch to when a revenue node is picked. */
function pickOf(id: string): SNode['pick'] {
	const group = PICK[id] ?? GROUP_OF.get(id);
	return group ? { side: 'revenue', id: group } : undefined;
}
/** Economic types get their own ids too (`transfers` is a revenue group). */
const typeId = (t: string) => `type-${t}`;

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
	/** Adds a node and its ribbon to `parent`: into it on the revenue side, out of it after. */
	const add = (n: SNode, parent?: string) => {
		nodes.push(n);
		if (!parent) return;
		const ends = n.col < 4 ? { from: n.id, to: parent } : { from: parent, to: n.id };
		links.push({ ...ends, value: n.value, family: n.family, hatch: n.hatch });
	};

	// Functions with net receipts (negative) are drawn on the revenue side, never dropped.
	const fns = s.functions
		.map((f) => ({ ...f, value: at(c.money.functions[f.id], i) }))
		.filter((f): f is typeof f & { value: number } => f.value !== null);

	// ---- Revenue: types (col 3) ← bases (col 2) ← items (col 1)
	const rev = detail?.revenue;
	const base = (id: string) => at(rev?.[id as keyof typeof rev], i);
	const hasBases = !!rev && REVENUE_BASES.some((b) => base(b.id) !== null);
	const branches: (Part & { family: RevenueType })[] = REVENUE_TYPES.map((t) => {
		const kids: Part[] = hasBases
			? REVENUE_BASES.filter((b) => b.type === t.id).map((b) => ({
					id: b.id,
					label: b.label,
					value: base(b.id) ?? 0,
					kids: REVENUE_ITEMS.filter((it) => it.base === b.id).map((it) => ({
						id: it.id,
						label: it.label,
						value: base(it.id) ?? 0
					}))
				}))
			: REVENUE_GROUPS.filter((g) => g.type === t.id).map((g) => ({
					id: groupId(g.id),
					label: g.label,
					value: at(c.money.revenueGroups[g.id], i) ?? 0
				}));
		const value = kids.reduce((n, k) => n + Math.max(0, k.value), 0);
		return { id: t.id, label: t.label, value, family: t.id, kids };
	});
	const typed = branches.reduce((n, b) => n + b.value, 0);
	if (typed < revenue * (1 - ZERO)) {
		// Revenue with no (or a partial) breakdown: one muted node for what isn't split.
		branches.push({
			id: 'revenue-rest',
			label: typed === 0 ? 'Revenue (no breakdown)' : 'Other revenue',
			value: revenue - typed,
			rest: true,
			family: 'other'
		});
	}
	const largestFirst = <P extends Part>(ps: P[]) => ps.sort((a, b) => b.value - a.value);
	/**
	 * A revenue node and its parts, layer by layer outwards, each layer largest first (an
	 * "Other …" too); only items group small parts.
	 */
	const branch = (p: Part, col: number, family: RevenueType, parent?: string) => {
		const { id, label, value, rest } = p;
		add({ id, label, value, col, family, parent, rest, pick: pickOf(id) }, parent ?? 'pool');
		if (col > 1)
			for (const k of largestFirst(prune(p, p.kids ?? [], revenue, col === 2)))
				branch(k, col - 1, family, id);
	};
	// The gap nodes come after the types.
	for (const b of largestFirst(branches)) if (b.value >= ZERO * total) branch(b, 3, b.family);
	for (const f of fns.filter((f) => f.value < 0))
		add(
			{
				id: `${f.id}-net`,
				label: `${f.label} (net receipts)`,
				value: -f.value,
				col: 3,
				kind: 'gap',
				rest: true
			},
			'pool'
		);
	if (balance < 0)
		add(
			{ id: 'borrowing', label: 'Borrowing', value: -balance, col: 3, kind: 'gap', hatch: true },
			'pool'
		);

	// ---- Spending: functions (col 5) → economic types or sub-functions (col 6)
	const spent = fns.filter((f) => f.value > 0).sort((a, b) => b.value - a.value);
	// Spending already nets the net receipts, so the gap is against the functions' plain sum.
	const fnSum = fns.reduce((n, f) => n + f.value, 0);
	for (const f of spent)
		if (f.value >= ZERO * total)
			add(
				{
					id: f.id,
					label: f.label,
					value: f.value,
					col: 5,
					kind: 'fn',
					pick: { side: 'spending', id: f.id }
				},
				'pool'
			);
	const gap = spending - fnSum;
	if (spent.length === 0 || gap >= ZERO * total) {
		const none = spent.length === 0;
		add(
			{
				id: 'spending-rest',
				label: none ? 'Spending (no breakdown)' : 'Other spending',
				value: none ? spending : gap,
				col: 5,
				kind: 'fn',
				rest: true
			},
			'pool'
		);
	}
	if (balance > 0)
		add(
			{ id: 'surplus', label: 'Surplus', value: balance, col: 5, kind: 'gap', hatch: true },
			'pool'
		);

	let last: Model['last'] = 'none';
	const drawn = new Set(nodes.filter((n) => n.kind === 'fn' && !n.rest).map((n) => n.id));
	// All functions' sub-functions at once (no economic types published) group the small ones;
	// one picked function shows all of its own.
	const addSubs = (id: string, value: number, group = false) => {
		const parts = s.subFunctions
			.filter((sf) => sf.id.startsWith(id))
			.map((sf) => ({ id: sf.id, label: sf.label, value: at(detail?.functions[sf.id], i) ?? 0 }));
		const label = s.functions.find((f) => f.id === id)?.label ?? id;
		for (const sf of prune({ id, label, value }, parts, spending, group)) {
			add({ id: sf.id, label: sf.label, value: sf.value, col: 6, parent: id, rest: sf.rest }, id);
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
		// Each function's types are drawn inside it, or not at all. A negative type (net receipts
		// of a kind) can't be drawn, and leaving it out draws the others above the function: as in
		// prune, parts above the parent mean no split, so that function's branch ends there.
		const split = new Map<string, Map<string, number>>();
		for (const f of spent) {
			if (!drawn.has(f.id)) continue;
			const xs = ECON_TYPES.map((t) => [t.id, typeValue(f.id, t.id) ?? 0] as const);
			const over = xs.reduce((n, [, x]) => n + Math.max(0, x), 0) - f.value;
			if (xs.some(([, x]) => x <= -ZERO * total) || over >= ZERO * total) continue;
			split.set(f.id, new Map(xs.filter(([, x]) => x > 0)));
		}
		for (const t of ECON_TYPES) {
			const parts = [...split].flatMap(([f, xs]) => {
				const x = xs.get(t.id);
				return x ? [{ f, x }] : [];
			});
			const v = parts.reduce((n, p) => n + p.x, 0);
			if (v < ZERO * total) continue;
			const id = typeId(t.id);
			const hatch = t.id === 'interest';
			for (const p of parts) links.push({ from: p.f, to: id, value: p.x, cross: true, hatch });
			add({ id, label: t.label, value: v, col: 6, kind: 'etype', hatch });
			last = 'types';
		}
	} else if (detail) {
		for (const f of spent) if (drawn.has(f.id)) addSubs(f.id, f.value, true);
	}

	// The budget is as tall as the taller side as drawn, which differs from revenue and spending
	// where published parts exceed their total or are too small to draw.
	const side = (c: number) => nodes.reduce((n, x) => n + (x.col === c ? x.value : 0), 0);
	add({ id: 'pool', label: 'Budget', value: Math.max(side(3), side(5)), col: 4, kind: 'pool' });
	return { nodes, links, revenue, spending, balance, last };
}

// ---- Layout -------------------------------------------------------------------------------

export const W = 1120;
/** Left edge of each column's nodes. The gap before the functions holds their labels. */
const X: Record<number, number> = { 1: 172, 2: 336, 3: 462, 4: 560, 5: 808, 6: 950 };
const NODE = 16;
const POOL = 22;
/** Right edge of each column's nodes (the pool is wider, centred on its column). */
const RIGHT = (c: number) => (c === 4 ? X[4] + (POOL + NODE) / 2 : X[c] + NODE);
/** Space between a label and its node. */
const OFFSET = 6;
/**
 * Width a label may take: beside its node, the free space up to the next column (the chart's
 * edge outside), less the offset at both ends; above it, a fixed 200.
 */
const LANE: Record<number, number> = {
	// The outer columns run to the chart's edge: one offset, on the node side.
	1: X[1] - OFFSET,
	2: X[2] - RIGHT(1) - 2 * OFFSET,
	3: 200,
	4: 200,
	5: X[5] - RIGHT(4) - 2 * OFFSET,
	6: W - RIGHT(6) - OFFSET
};
/** The column heads' row (11 px caps on a 12 px baseline) and the space under it. */
const HEAD_ROW = 18;
const GAP = 8;
const GROUP_GAP = 12;
/** Height of the pool, in px: every chart is scaled so the budget fills it. */
const POOL_H = 560;
const INSET = 0.5;
const MIN_RIBBON = 0.6;

/** Name and value sizes in px, per tier. */
const FONT = {
	total: { name: 15, value: 22 },
	sub: { name: 13, value: 12.5 },
	leaf: { name: 12, value: 11.5 }
};
/** Line height, as a multiple of the font size. */
const LINE = 1.3;

/** Text width in px, a Noto/system sans estimate; label boxes and wrapping use it. */
const textWidth = (t: string, size: number, bold = false) => t.length * size * (bold ? 0.6 : 0.55);

function wrap(t: string, size: number, max: number, bold = true): string[] {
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

type Place = 'above' | 'top' | 'left' | 'right';
interface Label {
	place: Place;
	/** The name, wrapped to its lane. */
	name: string[];
	/** The value, with its share on the same line or the next. */
	values: string[];
	tier: 'total' | 'sub' | 'leaf';
	/** Font sizes in px, and the line height as a multiple of them. */
	nameSize: number;
	valueSize: number;
	line: number;
	/** Anchor point: x of the text, y of the first baseline. */
	x: number;
	y: number;
	width: number;
	height: number;
}

interface Placed extends SNode {
	x: number;
	y: number;
	w: number;
	h: number;
	label: string;
	text: Label;
}

interface Ribbon {
	d: string;
	link: SLink;
}

export interface Layout {
	nodes: Placed[];
	ribbons: Ribbon[];
	height: number;
	heads: { x: number; text: string }[];
	/** Where the columns start, under the budget's label and the heads. */
	top: number;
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
		const revenue = n.col < 4 || n.id === 'surplus';
		const p = (100 * n.value) / (revenue ? m.revenue : m.spending);
		return `${p < 10 ? p.toFixed(1) : Math.round(p)}% of ${revenue ? 'revenue' : 'spending'}`;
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
		const { name: nameSize, value: valueSize } = FONT[tier];
		const lane = LANE[n.col];
		const name = n.kind === 'pool' ? ['Budget'] : wrap(n.label, nameSize, lane);
		const value = format(n.value);
		// "€2,204 · 21% of revenue" on one line where it fits the lane, else on two.
		const one = n.kind === 'pool' ? [value] : [`${value} · ${share(n)}`];
		const values = textWidth(one[0], valueSize, tier !== 'leaf') <= lane ? one : [value, share(n)];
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
			text: {
				place,
				name,
				values,
				tier,
				nameSize,
				valueSize,
				line: LINE,
				x: 0,
				y: 0,
				width,
				height
			}
		};
	});

	const byId = new Map(placed.map((p) => [p.id, p]));
	// The columns start a head row below the budget's label, which tops the chart beside the heads.
	const top = byId.get('pool')!.text.height + HEAD_ROW;
	const box = (p: Placed, y: number): [number, number] => {
		if (p.text.place === 'above') return [y - p.text.height - 4, y + p.h];
		if (p.text.place === 'top') return [y, y + p.h];
		const slot = Math.max(p.h, p.text.height);
		const c = y + p.h / 2;
		return [c - slot / 2, c + slot / 2];
	};
	/**
	 * Top-down placement keeping boxes apart; `want` is a wished centre per node, `from` the
	 * highest the first box may start.
	 */
	const pack = (ps: Placed[], want?: number[], from = 0) => {
		const ys: number[] = [];
		let bottom: number | null = null;
		let parent: string | undefined;
		ps.forEach((p, idx) => {
			const [t, b] = box(p, 0);
			const gap = GAP + (bottom !== null && p.parent !== parent ? GROUP_GAP : 0);
			const lo = bottom === null ? from - t : bottom + gap - t;
			const y = want ? Math.max(lo, want[idx] - p.h / 2) : lo;
			ys.push(y);
			bottom = y + b;
			parent = p.parent;
		});
		return ys;
	};
	const extent = (ps: Placed[], ys: number[]): [number, number] => {
		const bs = ps.map((p, idx) => box(p, ys[idx]));
		return [Math.min(...bs.map((b) => b[0])), Math.max(...bs.map((b) => b[1]))];
	};

	// Columns in model order: revenue in tree order, largest first, with the gap nodes last;
	// spending largest first.
	const colNodes = (c: number) => placed.filter((p) => p.col === c);
	const columns = new Map([2, 3, 4, 5, 6].map((c) => [c, colNodes(c)]));
	const packed = new Map([...columns].map(([c, ps]) => [c, pack(ps)]));
	const extents = new Map(
		[...columns].filter(([, ps]) => ps.length).map(([c, ps]) => [c, extent(ps, packed.get(c)!)])
	);
	const hMax = Math.max(
		...[...columns].map(([c]) => (extents.has(c) ? extents.get(c)![1] - extents.get(c)![0] : 0))
	);
	const mid = top + hMax / 2;
	for (const [c, [lo, hi]] of extents) {
		const off = mid - (lo + hi) / 2;
		columns.get(c)!.forEach((p, idx) => (p.y = packed.get(c)![idx] + off));
	}
	// Column 1: each item group centred on its base's ribbon slots, then kept apart below the
	// columns' top; where that runs past their bottom, moved up, never above the top.
	const c1 = colNodes(1);
	if (c1.length) {
		const slot = new Map<string, number>();
		const want = c1.map((p) => {
			const y = slot.get(p.parent!) ?? byId.get(p.parent!)!.y;
			slot.set(p.parent!, y + p.h);
			return y + p.h / 2;
		});
		let ys = pack(c1, want, top);
		const [lo, hi] = extent(c1, ys);
		const up = Math.min(hi - (top + hMax), lo - top);
		if (up > 0)
			ys = pack(
				c1,
				ys.map((y, idx) => y - up + c1[idx].h / 2),
				top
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
			t.x = t.place === 'left' ? p.x - OFFSET : p.x + p.w + OFFSET;
			t.y = p.y + p.h / 2 - t.height / 2;
		}
	}

	// Ribbons: stacked at both ends by where the other end is.
	const start = new Map<SLink, number>();
	const end = new Map<SLink, number>();
	const outs = new Map<string, SLink[]>();
	const ins = new Map<string, SLink[]>();
	const push = (map: Map<string, SLink[]>, id: string, l: SLink) => {
		const ls = map.get(id);
		if (ls) ls.push(l);
		else map.set(id, [l]);
	};
	for (const l of m.links) {
		push(outs, l.from, l);
		push(ins, l.to, l);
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
	return { nodes: placed, ribbons, height: bottom + 12, heads, top };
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

/**
 * A column head's box as [x0, y0, x1, y1], for the overlap check: 11 px caps, 0.08 em apart
 * (Sankey.svelte), in the head row.
 */
export function headBox(h: Layout['heads'][number]): [number, number, number, number] {
	const width = h.text.length * 11 * (0.68 + 0.08);
	return [h.x - width / 2, 0, h.x + width / 2, HEAD_ROW];
}
