/**
 * Writes a GSUB table holding the rules: one chained-context lookup (type 6, format 3) under the
 * `calt` feature, with one subtable per context in rule order, so the first rule that fits wins.
 * Each matched position points to a nested single (1→1) or multiple (1→n) substitution, applied
 * right to left so a position that grows doesn't move the ones still to come. Every subtable sits
 * behind an extension subtable (type 7), whose 32-bit offsets keep large rule sets in reach.
 */
import type { Context } from './rules.js';

/** A table outgrew its 16-bit offsets, as broad character sets in a huge font can. */
export class GsubOverflow extends Error {
	constructor() {
		super('These rules are too large for one font table: use narrower character sets');
	}
}

class Writer {
	readonly bytes: number[] = [];
	get length() {
		return this.bytes.length;
	}
	u16(v: number) {
		if (v < 0 || v > 0xffff) throw new GsubOverflow();
		this.bytes.push((v >> 8) & 0xff, v & 0xff);
		return this;
	}
	u32(v: number) {
		this.bytes.push((v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff);
		return this;
	}
	tag(t: string) {
		for (const c of t) this.bytes.push(c.charCodeAt(0));
		return this;
	}
	append(other: number[]) {
		for (const b of other) this.bytes.push(b);
		return this;
	}
	/** Overwrites a 16-bit value at a position already written. */
	set16(at: number, v: number) {
		if (v > 0xffff) throw new GsubOverflow();
		this.bytes[at] = (v >> 8) & 0xff;
		this.bytes[at + 1] = v & 0xff;
	}
	set32(at: number, v: number) {
		this.bytes[at] = (v >>> 24) & 0xff;
		this.bytes[at + 1] = (v >>> 16) & 0xff;
		this.bytes[at + 2] = (v >>> 8) & 0xff;
		this.bytes[at + 3] = v & 0xff;
	}
}

/** A coverage table for sorted, unique glyph ids: a list or ranges, whichever is shorter. */
function coverage(glyphs: number[]): number[] {
	const ranges: [number, number][] = [];
	for (const g of glyphs) {
		const last = ranges[ranges.length - 1];
		if (last && g === last[1] + 1) last[1] = g;
		else ranges.push([g, g]);
	}
	const w = new Writer();
	if (4 + 6 * ranges.length < 4 + 2 * glyphs.length) {
		w.u16(2).u16(ranges.length);
		let index = 0;
		for (const [lo, hi] of ranges) {
			w.u16(lo).u16(hi).u16(index);
			index += hi - lo + 1;
		}
	} else {
		w.u16(1).u16(glyphs.length);
		for (const g of glyphs) w.u16(g);
	}
	return w.bytes;
}

/** Every glyph of `input` drawn as the same `output` glyph(s). */
function substitution(input: number[], output: number[]): { type: 1 | 2; bytes: number[] } {
	const cov = coverage(input);
	const w = new Writer();
	if (output.length === 1) {
		// SingleSubstFormat2: format, coverage offset, count, substitutes.
		w.u16(2)
			.u16(6 + 2 * input.length)
			.u16(input.length);
		for (let k = 0; k < input.length; k++) w.u16(output[0]);
		return { type: 1, bytes: w.append(cov).bytes };
	}
	// MultipleSubstFormat1, every coverage entry pointing at one shared Sequence table.
	const sequenceAt = 6 + 2 * input.length;
	const coverageAt = sequenceAt + 2 + 2 * output.length;
	w.u16(1).u16(coverageAt).u16(input.length);
	for (let k = 0; k < input.length; k++) w.u16(sequenceAt);
	w.u16(output.length);
	for (const g of output) w.u16(g);
	return { type: 2, bytes: w.append(cov).bytes };
}

interface Lookup {
	type: number;
	subtables: number[][];
}

/** ChainContextSubstFormat3 with its coverage tables after it, shared where equal. */
function chainContext(
	backtrack: number[][],
	input: number[][],
	lookahead: number[][],
	records: { sequenceIndex: number; lookup: number }[]
): number[] {
	const headerSize =
		10 + 2 * (backtrack.length + input.length + lookahead.length) + 4 * records.length;
	const tail = new Writer();
	// Equal sets are one array (glyphSet in buildGsub), so identity finds a coverage to share.
	const placed = new Map<number[], number>();
	const offsetOf = (glyphs: number[]) => {
		let at = placed.get(glyphs);
		if (at === undefined) {
			at = headerSize + tail.length;
			placed.set(glyphs, at);
			tail.append(coverage(glyphs));
		}
		if (at > 0xffff) throw new GsubOverflow();
		return at;
	};
	const w = new Writer();
	w.u16(3);
	// The backtrack is stored nearest character first.
	w.u16(backtrack.length);
	for (const s of [...backtrack].reverse()) w.u16(offsetOf(s));
	w.u16(input.length);
	for (const s of input) w.u16(offsetOf(s));
	w.u16(lookahead.length);
	for (const s of lookahead) w.u16(offsetOf(s));
	w.u16(records.length);
	for (const r of records) w.u16(r.sequenceIndex).u16(r.lookup);
	return w.append(tail.bytes).bytes;
}

const SCRIPTS = ['DFLT', 'cyrl', 'grek', 'latn'];

/**
 * The GSUB table for `contexts`, whose code points `glyphOf` maps to glyph ids. Positions that
 * draw nothing use `blank`.
 */
export function buildGsub(
	contexts: Context[],
	glyphOf: (c: number) => number,
	blank?: number
): Uint8Array {
	// Positions share code point arrays (see compileRules), so each is mapped to glyphs once.
	const glyphSets = new Map<number[], number[]>();
	const glyphSet = (codes: number[]) => {
		let glyphs = glyphSets.get(codes);
		if (!glyphs)
			glyphSets.set(codes, (glyphs = [...new Set(codes.map(glyphOf))].sort((a, b) => a - b)));
		return glyphs;
	};
	const lookups: Lookup[] = [{ type: 6, subtables: [] }];
	const nested = new Map<string, number>();
	const ids = new Map<number[], number>();
	const setId = (glyphs: number[]) => {
		let id = ids.get(glyphs);
		if (id === undefined) ids.set(glyphs, (id = ids.size));
		return id;
	};

	for (const c of contexts) {
		const input = c.input.map(glyphSet);
		const records: { sequenceIndex: number; lookup: number }[] = [];
		if (c.outputs) {
			for (let i = input.length - 1; i >= 0; i--) {
				let out = c.outputs[i].map(glyphOf);
				if (out.length === 0) {
					if (blank === undefined) throw new Error('A blank glyph is needed');
					out = [blank];
				}
				if (out.length === 1 && input[i].length === 1 && input[i][0] === out[0]) continue;
				const key = `${setId(input[i])}>${out.join(',')}`;
				let index = nested.get(key);
				if (index === undefined) {
					const sub = substitution(input[i], out);
					index = lookups.length;
					lookups.push({ type: sub.type, subtables: [sub.bytes] });
					nested.set(key, index);
				}
				records.push({ sequenceIndex: i, lookup: index });
			}
		}
		lookups[0].subtables.push(
			chainContext(c.backtrack.map(glyphSet), input, c.lookahead.map(glyphSet), records)
		);
	}

	const w = new Writer();
	// Header: version 1.0, then offsets to the script, feature and lookup lists.
	w.u16(1).u16(0).u16(10).u16(0).u16(0);

	// ScriptList: every script record shares one Script table with one default LangSys.
	const scriptList = w.length;
	w.u16(SCRIPTS.length);
	const scriptTable = 2 + 6 * SCRIPTS.length;
	for (const s of SCRIPTS) w.tag(s).u16(scriptTable);
	w.u16(4).u16(0); // Script: default LangSys at +4, no other languages.
	w.u16(0).u16(0xffff).u16(1).u16(0); // LangSys: feature 0 only.

	const featureList = w.length;
	w.set16(6, featureList);
	w.u16(1).tag('calt').u16(8);
	w.u16(0).u16(1).u16(0); // Feature: lookup 0.

	const lookupList = w.length;
	w.set16(8, lookupList);
	w.u16(lookups.length);
	const lookupOffsets = w.length;
	for (let k = 0; k < lookups.length; k++) w.u16(0);

	// Lookup tables, each followed by its extension subtables; the real subtables come last.
	const pending: { extensionAt: number; bytes: number[] }[] = [];
	lookups.forEach((lookup, k) => {
		const at = w.length;
		w.set16(lookupOffsets + 2 * k, at - lookupList);
		w.u16(7).u16(0).u16(lookup.subtables.length);
		const offsets = w.length;
		for (const _ of lookup.subtables) w.u16(0);
		for (const [j, bytes] of lookup.subtables.entries()) {
			w.set16(offsets + 2 * j, w.length - at);
			pending.push({ extensionAt: w.length, bytes });
			w.u16(1).u16(lookup.type).u32(0);
		}
	});
	for (const p of pending) {
		while (w.length % 2) w.bytes.push(0);
		w.set32(p.extensionAt + 4, w.length - p.extensionAt);
		w.append(p.bytes);
	}
	return new Uint8Array(w.bytes);
}
