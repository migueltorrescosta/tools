/**
 * The regular expressions a font can hold. A font's substitution rules match a fixed number of
 * characters, each from a set, so a pattern is expanded into every fixed-length sequence it can
 * match: alternation, `?` and `{n,m}` become several sequences, while `+`, `*` and `{n,}` are
 * refused. `\b` is allowed at either end of a sequence.
 */

export class PatternError extends Error {}

/** Code point ranges, inclusive. */
export type Ranges = [number, number][];

export interface CharSet {
	negated: boolean;
	ranges: Ranges;
}

/** One position of an expanded pattern: a character from a set, or a word boundary. */
export type Token = { kind: 'set'; set: CharSet } | { kind: 'boundary' };

/** How many sequences one pattern may expand to, and how long each may be. */
export const MAX_VARIANTS = 256;
export const MAX_LENGTH = 100;

const MAX_CODE_POINT = 0x10ffff;

export const DIGIT: Ranges = [[0x30, 0x39]];
/** Word characters as JavaScript's `\w` and `\b` see them (without the u flag). */
export const WORD: Ranges = [
	[0x30, 0x39],
	[0x41, 0x5a],
	[0x5f, 0x5f],
	[0x61, 0x7a]
];
const SPACE: Ranges = [
	[0x09, 0x0d],
	[0x20, 0x20],
	[0xa0, 0xa0],
	[0x1680, 0x1680],
	[0x2000, 0x200a],
	[0x2028, 0x2029],
	[0x202f, 0x202f],
	[0x205f, 0x205f],
	[0x3000, 0x3000],
	[0xfeff, 0xfeff]
];
const LINE_BREAKS: Ranges = [
	[0x0a, 0x0a],
	[0x0d, 0x0d],
	[0x2028, 0x2029]
];

function complement(ranges: Ranges): Ranges {
	const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
	const out: Ranges = [];
	let next = 0;
	for (const [lo, hi] of sorted) {
		if (lo > next) out.push([next, lo - 1]);
		next = Math.max(next, hi + 1);
	}
	if (next <= MAX_CODE_POINT) out.push([next, MAX_CODE_POINT]);
	return out;
}

export function inRanges(ranges: Ranges, c: number): boolean {
	return ranges.some(([lo, hi]) => c >= lo && c <= hi);
}

export function inSet(set: CharSet, c: number): boolean {
	return inRanges(set.ranges, c) !== set.negated;
}

const single = (c: number): CharSet => ({ negated: false, ranges: [[c, c]] });

type Node =
	| { type: 'set'; set: CharSet }
	| { type: 'boundary' }
	| { type: 'group'; branches: Node[][] }
	| { type: 'repeat'; node: Node; min: number; max: number };

const CLASS_ESCAPES: Record<string, () => Ranges> = {
	d: () => DIGIT,
	D: () => complement(DIGIT),
	w: () => WORD,
	W: () => complement(WORD),
	s: () => SPACE,
	S: () => complement(SPACE)
};

const CONTROL_ESCAPES: Record<string, number> = { n: 10, r: 13, t: 9, f: 12, v: 11, '0': 0 };

class Parser {
	private i = 0;
	private readonly chars: string[];

	constructor(source: string) {
		this.chars = [...source];
	}

	private peek(): string | undefined {
		return this.chars[this.i];
	}

	private fail(message: string): never {
		throw new PatternError(message);
	}

	parse(): Node[][] {
		const branches = this.alternatives();
		if (this.i < this.chars.length) this.fail('Unmatched )');
		return branches;
	}

	private alternatives(): Node[][] {
		const branches = [this.sequence()];
		while (this.peek() === '|') {
			this.i++;
			branches.push(this.sequence());
		}
		return branches;
	}

	private sequence(): Node[] {
		const nodes: Node[] = [];
		for (let c = this.peek(); c !== undefined && c !== '|' && c !== ')'; c = this.peek()) {
			nodes.push(this.quantified(this.atom()));
		}
		return nodes;
	}

	private quantified(node: Node): Node {
		const c = this.peek();
		if (c === '+' || c === '*')
			this.fail(
				`${c} repeats without limit, but a font matches a fixed length: use a range such as {1,8}`
			);
		let min: number, max: number;
		if (c === '?') {
			this.i++;
			[min, max] = [0, 1];
		} else if (c === '{') {
			const rest = this.chars.slice(this.i).join('');
			const m = /^\{(\d+)(,(\d*))?\}/.exec(rest);
			if (!m) this.fail('Write a repeat as {n} or {n,m}');
			this.i += [...m[0]].length;
			min = Number(m[1]);
			if (m[2] && m[3] === '')
				this.fail('{n,} repeats without limit, but a font matches a fixed length: give a maximum');
			max = m[3] ? Number(m[3]) : min;
			if (max < min) this.fail(`In {${min},${max}} the maximum is below the minimum`);
		} else return node;
		if (this.peek() === '?') this.fail('Lazy repeats (??, {n,m}?) are not supported');
		if (this.peek() === '+' || this.peek() === '*' || this.peek() === '{')
			this.fail('A repeat cannot repeat');
		if (node.type === 'boundary') this.fail('\\b cannot repeat');
		if (max > MAX_LENGTH) this.fail(`Repeats go up to ${MAX_LENGTH}`);
		return { type: 'repeat', node, min, max };
	}

	private atom(): Node {
		const c = this.chars[this.i++];
		switch (c) {
			case '(': {
				if (this.peek() === '?') {
					if (this.chars[this.i + 1] !== ':')
						this.fail('Lookarounds and named groups are not supported');
					this.i += 2;
				}
				const branches = this.alternatives();
				if (this.peek() !== ')') this.fail('Missing )');
				this.i++;
				return { type: 'group', branches };
			}
			case '[':
				return { type: 'set', set: this.charClass() };
			case '.':
				return { type: 'set', set: { negated: true, ranges: LINE_BREAKS } };
			case '^':
			case '$':
				return this.fail(
					`${c} is not supported: a font sees runs of text, not the start or end of a line`
				);
			case '+':
			case '*':
			case '?':
			case '{':
				return this.fail(`Nothing before ${c} to repeat`);
			case '\\':
				return this.escape();
			default:
				return { type: 'set', set: single(c.codePointAt(0)!) };
		}
	}

	private escape(): Node {
		const c = this.chars[this.i++];
		if (c === undefined) this.fail('The pattern ends with a lone \\');
		if (c === 'b') return { type: 'boundary' };
		if (c === 'B') this.fail('\\B is not supported');
		if (CLASS_ESCAPES[c])
			return { type: 'set', set: { negated: false, ranges: CLASS_ESCAPES[c]() } };
		return { type: 'set', set: single(this.escapedChar(c)) };
	}

	/** The character an escape stands for, after its backslash and first letter were read. */
	private escapedChar(c: string): number {
		if (c in CONTROL_ESCAPES) return CONTROL_ESCAPES[c];
		const rest = this.chars.slice(this.i).join('');
		if (c === 'x') {
			const m = /^[0-9a-fA-F]{2}/.exec(rest);
			if (!m) this.fail('Write \\x with two hex digits, as \\x41');
			this.i += 2;
			return parseInt(m[0], 16);
		}
		if (c === 'u') {
			const m = /^(?:([0-9a-fA-F]{4})|\{([0-9a-fA-F]{1,6})\})/.exec(rest);
			if (!m) this.fail('Write \\u with four hex digits, as \\u00e9, or as \\u{1F600}');
			this.i += m[0].length;
			const code = parseInt(m[1] ?? m[2], 16);
			if (code > MAX_CODE_POINT) this.fail(`\\u{${m[2]}} is beyond Unicode`);
			return code;
		}
		if (/[a-zA-Z0-9]/.test(c)) this.fail(`\\${c} is not supported`);
		return c.codePointAt(0)!;
	}

	private charClass(): CharSet {
		const negated = this.peek() === '^';
		if (negated) this.i++;
		const ranges: Ranges = [];
		let first = true;
		for (;;) {
			const c = this.chars[this.i++];
			if (c === undefined) this.fail('Missing ]');
			if (c === ']' && !first) break;
			first = false;
			let lo: number;
			if (c === '\\') {
				const e = this.chars[this.i++];
				if (e === undefined) this.fail('Missing ]');
				if (CLASS_ESCAPES[e]) {
					ranges.push(...CLASS_ESCAPES[e]());
					continue;
				}
				lo = e === 'b' ? 8 : this.escapedChar(e);
			} else lo = c.codePointAt(0)!;
			if (this.peek() === '-' && this.chars[this.i + 1] !== ']' && this.chars[this.i + 1]) {
				this.i++;
				let h = this.chars[this.i++];
				let hi: number;
				if (h === '\\') {
					h = this.chars[this.i++];
					if (CLASS_ESCAPES[h]) this.fail('A range cannot end in a class such as \\d');
					hi = this.escapedChar(h);
				} else hi = h.codePointAt(0)!;
				if (hi < lo) this.fail(`The range ${String.fromCodePoint(lo)}-${h} is backwards`);
				ranges.push([lo, hi]);
			} else ranges.push([lo, lo]);
		}
		return { negated, ranges };
	}
}

function tooMany(): never {
	throw new PatternError(
		`This pattern expands to more than ${MAX_VARIANTS} fixed-length variants: simplify it`
	);
}

function expandNodes(nodes: Node[]): Token[][] {
	let acc: Token[][] = [[]];
	for (const node of nodes) {
		const options = expandNode(node);
		const next: Token[][] = [];
		for (const prefix of acc) {
			for (const option of options) {
				const seq = [...prefix, ...option];
				if (seq.length > MAX_LENGTH + 2)
					throw new PatternError(`A match can be at most ${MAX_LENGTH} characters long`);
				next.push(seq);
				if (next.length > MAX_VARIANTS) tooMany();
			}
		}
		acc = next;
	}
	return acc;
}

function expandBranches(branches: Node[][]): Token[][] {
	const out = branches.flatMap(expandNodes);
	if (out.length > MAX_VARIANTS) tooMany();
	return out;
}

function expandNode(node: Node): Token[][] {
	switch (node.type) {
		case 'set':
			return [[{ kind: 'set', set: node.set }]];
		case 'boundary':
			return [[{ kind: 'boundary' }]];
		case 'group':
			return expandBranches(node.branches);
		case 'repeat': {
			// Longest first, as a greedy regex would try them.
			const out: Token[][] = [];
			for (let k = node.max; k >= node.min; k--) {
				out.push(...expandNodes(Array<Node>(k).fill(node.node)));
				if (out.length > MAX_VARIANTS) tooMany();
			}
			return out;
		}
	}
}

/** A position-by-position sequence of character sets, with word boundaries at its ends. */
export interface Variant {
	sets: CharSet[];
	boundaryBefore: boolean;
	boundaryAfter: boolean;
}

function toVariant(tokens: Token[]): Variant {
	let start = 0;
	let end = tokens.length;
	let boundaryBefore = false;
	let boundaryAfter = false;
	while (start < end && tokens[start].kind === 'boundary') {
		boundaryBefore = true;
		start++;
	}
	while (end > start && tokens[end - 1].kind === 'boundary') {
		boundaryAfter = true;
		end--;
	}
	const sets: CharSet[] = [];
	for (const t of tokens.slice(start, end)) {
		if (t.kind === 'boundary')
			throw new PatternError('\\b is supported only at the start or end of a match');
		sets.push(t.set);
	}
	return { sets, boundaryBefore, boundaryAfter };
}

/** Every fixed-length sequence the pattern matches, in the order a regex would try them. */
export function expandPattern(source: string): Variant[] {
	if (source === '') throw new PatternError('Enter a pattern');
	let variants: Variant[];
	try {
		variants = expandBranches(new Parser(source).parse()).map(toVariant);
	} catch (e) {
		if (e instanceof PatternError) throw e;
		throw new PatternError('This pattern could not be read');
	}
	const nonEmpty = variants.filter((v) => v.sets.length > 0);
	if (nonEmpty.length === 0) throw new PatternError('This pattern matches only empty text');
	return nonEmpty;
}

/** The one sequence a literal rule matches. */
export function literalVariant(text: string): Variant {
	if (text === '') throw new PatternError('Enter the text to match');
	return {
		sets: [...text].map((c) => single(c.codePointAt(0)!)),
		boundaryBefore: false,
		boundaryAfter: false
	};
}
