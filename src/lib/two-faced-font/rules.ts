/**
 * Turns the tool's rules into chained-context substitutions: each says which characters come
 * before (backtrack), which it matches (input), which come after (lookahead), and what each
 * matched character is drawn as. Worked in code points; `gsub.ts` maps them to glyphs.
 */
import {
	expandPattern,
	inRanges,
	inSet,
	literalVariant,
	PatternError,
	WORD,
	type CharSet,
	type Variant
} from './pattern.js';

export type RuleKind = 'literal' | 'pattern';

export interface Rule {
	kind: RuleKind;
	match: string;
	to: string;
}

/**
 * One substitution. `outputs[i]` is what input position i is drawn as (an empty list draws
 * nothing); `outputs` is null for a blocker, which matches where a `\b` fails and changes
 * nothing, so the rule after it can't match there.
 */
export interface Context {
	rule: number;
	backtrack: number[][];
	input: number[][];
	lookahead: number[][];
	outputs: number[][] | null;
}

export interface RuleErrors {
	match?: string;
	to?: string;
}

export interface Compiled {
	contexts: Context[];
	/** Per rule: what is wrong with its fields, or null when it compiled (or is still empty). */
	errors: (RuleErrors | null)[];
	/** True when some position draws nothing, so the font needs an empty glyph. */
	needsBlank: boolean;
}

/** Above this, the font's lookup tables would outgrow their 16-bit offsets. */
const MAX_CONTEXTS = 2000;

const quote = (c: number) => `‘${String.fromCodePoint(c)}’`;

function listMissing(codes: number[]): string {
	const unique = [...new Set(codes)];
	const shown = unique.slice(0, 5).map(quote).join(', ');
	return unique.length > 5 ? `${shown} and ${unique.length - 5} more` : shown;
}

/**
 * Splits `to` across `n` matched positions: each gets an equal share, the first ones one
 * character more when it doesn't divide; with fewer characters than positions the last ones get
 * none and draw nothing.
 */
export function distribute(to: number[], n: number): number[][] {
	const base = Math.floor(to.length / n);
	const extra = to.length % n;
	const out: number[][] = [];
	let at = 0;
	for (let i = 0; i < n; i++) {
		const take = base + (i < extra ? 1 : 0);
		out.push(to.slice(at, at + take));
		at += take;
	}
	return out;
}

/**
 * Compiles the rules against a font's characters (`universe`: code points it can draw, sorted).
 * The font matches glyphs, so a set also takes every code point that shares a glyph with one of
 * its members (`sharers`): a no-break space drawn with the space glyph matches where a space does.
 */
export function compileRules(
	rules: Rule[],
	universe: number[],
	sharers: Map<number, number[]> = new Map()
): Compiled {
	const has = new Set(universe);
	// A repeat hands the same set to every position it expands to, so each set is resolved once
	// and its positions share the array.
	// Small sets equal in content (each "d" of a literal) share one array too, so the font
	// shares their coverage and lookups.
	const resolved = new Map<CharSet, number[]>();
	const interned = new Map<string, number[]>();
	const resolve = (set: CharSet) => {
		let codes = resolved.get(set);
		if (!codes) {
			codes = universe.filter((c) => inSet(set, c));
			if (sharers.size && codes.some((c) => sharers.has(c))) {
				const wide = new Set(codes);
				for (const c of codes) for (const d of sharers.get(c) ?? []) wide.add(d);
				codes = [...wide].sort((a, b) => a - b);
			}
			if (codes.length <= 64) {
				const key = codes.join(',');
				codes = interned.get(key) ?? codes;
				interned.set(key, codes);
			}
			resolved.set(set, codes);
		}
		return codes;
	};
	const word = universe.filter((c) => inRanges(WORD, c));

	const contexts: Context[] = [];
	let needsBlank = false;
	const errors = rules.map((rule, index): RuleErrors | null => {
		if (rule.match === '') return null;
		const errs: RuleErrors = {};
		const to = [...rule.to].map((c) => c.codePointAt(0)!);
		const missingTo = to.filter((c) => !has.has(c));
		if (missingTo.length) errs.to = `Not in this font: ${listMissing(missingTo)}`;

		let variants: Variant[] = [];
		try {
			variants = rule.kind === 'literal' ? [literalVariant(rule.match)] : expandPattern(rule.match);
		} catch (e) {
			errs.match = e instanceof PatternError ? e.message : String(e);
		}
		const mine: Context[] = [];
		for (const v of variants) {
			const input: number[][] = [];
			for (const [i, set] of v.sets.entries()) {
				const codes = resolve(set);
				if (codes.length === 0) {
					errs.match =
						rule.kind === 'literal'
							? `Not in this font: ${listMissing(
									[...rule.match].map((c) => c.codePointAt(0)!).filter((c) => !has.has(c))
								)}`
							: `No character in this font fits position ${i + 1}`;
					break;
				}
				input.push(codes);
			}
			if (errs.match) break;
			const first = input[0];
			const last = input[input.length - 1];
			if (
				(v.boundaryBefore && first.some((c) => !inRanges(WORD, c))) ||
				(v.boundaryAfter && last.some((c) => !inRanges(WORD, c)))
			) {
				errs.match = '\\b must sit next to letters, digits or _ (A–Z, a–z, 0–9, _)';
				break;
			}
			const rest = input.slice(1);
			if (v.boundaryBefore)
				mine.push({
					rule: index,
					backtrack: [word],
					input: [first],
					lookahead: rest,
					outputs: null
				});
			if (v.boundaryAfter)
				mine.push({
					rule: index,
					backtrack: [],
					input: [first],
					lookahead: [...rest, word],
					outputs: null
				});
			const outputs = distribute(to, input.length);
			mine.push({ rule: index, backtrack: [], input, lookahead: [], outputs });
		}
		if (errs.match || errs.to) return errs;
		for (const c of mine) if (c.outputs?.some((o) => o.length === 0)) needsBlank = true;
		contexts.push(...mine);
		return null;
	});
	if (contexts.length > MAX_CONTEXTS) {
		const last = errors.findLastIndex((e, i) => e === null && rules[i].match !== '');
		errors[last] = {
			match: `Together the rules expand to ${contexts.length} variants; a font holds at most ${MAX_CONTEXTS}`
		};
		return { contexts: [], errors, needsBlank: false };
	}
	return { contexts, errors, needsBlank };
}

export interface Segment {
	/** Index into the text's code points. */
	start: number;
	end: number;
	/** The rule that replaced this stretch, or null for text drawn as itself. */
	rule: number | null;
	/** What the stretch is drawn as. */
	shown: string;
}

const BLANK = -1;

/** Each position's characters as a Set, built once per array, as the text is re-read per key. */
const sets = new WeakMap<number[], Set<number>>();
function lookupSet(codes: number[]): Set<number> {
	let set = sets.get(codes);
	if (!set) sets.set(codes, (set = new Set(codes)));
	return set;
}

/**
 * What a shaping engine does with the font's rules: at each character it tries the
 * substitutions in order and applies the first that fits, then moves past what it matched.
 * Like HarfBuzz, it reads the backtrack from text already drawn and the lookahead from text
 * still to come.
 */
export function simulate(text: string, contexts: Context[]): Segment[] {
	const codes = [...text].map((c) => c.codePointAt(0)!);
	const drawn: number[] = [];
	const segments: Segment[] = [];
	let plainFrom = 0;
	const fits = (sets: number[][], at: number, from: number[], step: 1 | -1) =>
		sets.every((set, k) => {
			const c = from[at + step * k];
			return c !== undefined && c !== BLANK && lookupSet(set).has(c);
		});

	const flushPlain = (to: number) => {
		if (to > plainFrom)
			segments.push({
				start: plainFrom,
				end: to,
				rule: null,
				shown: String.fromCodePoint(...codes.slice(plainFrom, to))
			});
	};

	let i = 0;
	while (i < codes.length) {
		const hit = contexts.find(
			(c) =>
				fits(c.input, i, codes, 1) &&
				fits(c.lookahead, i + c.input.length, codes, 1) &&
				fits(c.backtrack, drawn.length - 1, drawn, -1)
		);
		// No match, or a blocker: the character is drawn as itself.
		if (!hit?.outputs) {
			drawn.push(codes[i++]);
			continue;
		}
		const n = hit.input.length;
		flushPlain(i);
		const out = hit.outputs.flat();
		for (const o of hit.outputs) drawn.push(...(o.length ? o : [BLANK]));
		segments.push({ start: i, end: i + n, rule: hit.rule, shown: String.fromCodePoint(...out) });
		i += n;
		plainFrom = i;
	}
	flushPlain(codes.length);
	return segments;
}
