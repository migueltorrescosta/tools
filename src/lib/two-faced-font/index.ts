import { buildGsub } from './gsub.js';
import { compileRules, type Compiled, type Rule } from './rules.js';
import { addEmptyGlyph, parseSfnt, readCmap, writeSfnt } from './sfnt.js';

export { FontError } from './sfnt.js';
export { simulate, type Rule, type RuleKind, type RuleErrors, type Segment } from './rules.js';

export interface FontInfo {
	/** The characters the font can draw. */
	chars: Set<number>;
	/** True when the font has its own GSUB rules (ligatures, alternates), which patching drops. */
	hasGsub: boolean;
}

/** Reads a font, throwing a `FontError` that says why it can't be patched. */
export function inspectFont(bytes: ArrayBuffer | Uint8Array): FontInfo {
	const font = parseSfnt(bytes);
	return { chars: new Set(readCmap(font).keys()), hasGsub: font.tables.has('GSUB') };
}

export interface Patched extends Compiled {
	/** The patched font, or null when a rule has an error. */
	font: Uint8Array<ArrayBuffer> | null;
}

/** The font with the rules baked in as its only GSUB table. */
export function patchFont(bytes: ArrayBuffer | Uint8Array, rules: Rule[]): Patched {
	const font = parseSfnt(bytes);
	const cmap = readCmap(font);
	const compiled = compileRules(rules, cmap.keys());
	if (compiled.errors.some((e) => e !== null)) return { ...compiled, font: null };
	const blank = compiled.needsBlank ? addEmptyGlyph(font) : undefined;
	font.tables.set(
		'GSUB',
		buildGsub(compiled.contexts, (c) => cmap.get(c)!, blank)
	);
	return { ...compiled, font: writeSfnt(font) };
}
