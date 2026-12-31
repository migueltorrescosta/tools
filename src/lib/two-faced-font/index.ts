import { buildGsub } from './gsub.js';
import { compileRules, type Compiled, type Rule } from './rules.js';
import { addEmptyGlyph, parseSfnt, readCmap, writeSfnt, type Sfnt } from './sfnt.js';

export { FontError } from './sfnt.js';
export { simulate, type Rule, type RuleErrors } from './rules.js';

/** A font read once, ready to patch with any rules. */
export interface PreparedFont {
	sfnt: Sfnt;
	cmap: Map<number, number>;
	/** The code points it can draw, sorted. */
	chars: number[];
	/** For each code point that shares its glyph with others, all of them (see compileRules). */
	sharers: Map<number, number[]>;
	/** True when the font has its own GSUB rules (ligatures, alternates), which patching drops. */
	hasGsub: boolean;
}

/** Reads a font, throwing a `FontError` that says why it can't be patched. */
export function prepareFont(bytes: ArrayBuffer | Uint8Array): PreparedFont {
	const sfnt = parseSfnt(bytes);
	const cmap = readCmap(sfnt);
	const byGlyph = new Map<number, number[]>();
	for (const [c, g] of cmap) byGlyph.set(g, [...(byGlyph.get(g) ?? []), c]);
	const sharers = new Map<number, number[]>();
	for (const codes of byGlyph.values())
		if (codes.length > 1) for (const c of codes) sharers.set(c, codes);
	return {
		sfnt,
		cmap,
		chars: [...cmap.keys()].sort((a, b) => a - b),
		sharers,
		hasGsub: sfnt.tables.has('GSUB')
	};
}

export interface Patched extends Compiled {
	/** The patched font, or null when a rule has an error. */
	font: Uint8Array<ArrayBuffer> | null;
}

/** The font with the rules baked in as its only GSUB table. */
export function patchFont(base: PreparedFont | ArrayBuffer | Uint8Array, rules: Rule[]): Patched {
	const { sfnt, cmap, chars, sharers } = 'sfnt' in base ? base : prepareFont(base);
	const compiled = compileRules(rules, chars, sharers);
	if (compiled.errors.some((e) => e !== null)) return { ...compiled, font: null };
	// Patching replaces tables in the map, so the prepared font keeps its own.
	const font: Sfnt = { tables: new Map(sfnt.tables) };
	const blank = compiled.needsBlank ? addEmptyGlyph(font) : undefined;
	font.tables.set(
		'GSUB',
		buildGsub(compiled.contexts, (c) => cmap.get(c)!, blank)
	);
	return { ...compiled, font: writeSfnt(font) };
}
