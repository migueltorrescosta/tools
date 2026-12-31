/**
 * A small reader and writer for static TrueType fonts (.ttf): enough to read the character map,
 * append one empty glyph, swap in a new GSUB table and write the font back with valid checksums.
 * Every other table is copied byte for byte.
 */

export class FontError extends Error {}

/** A parsed font: its tables by tag, as raw bytes. */
export interface Sfnt {
	tables: Map<string, Uint8Array>;
}

/** Tables that index glyphs in ways this writer doesn't update, and that fonts work without. */
const DROPPED_ON_NEW_GLYPH = ['hdmx', 'LTSH', 'VDMX'];

function tag(view: DataView, at: number): string {
	return String.fromCharCode(
		view.getUint8(at),
		view.getUint8(at + 1),
		view.getUint8(at + 2),
		view.getUint8(at + 3)
	);
}

function viewOf(bytes: Uint8Array): DataView {
	return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

/** Reads a TrueType font, refusing the kinds this tool can't patch with a message saying why. */
export function parseSfnt(input: ArrayBuffer | Uint8Array): Sfnt {
	const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
	if (bytes.byteLength < 12) throw new FontError('This file is too short to be a font');
	const view = viewOf(bytes);
	const version = tag(view, 0);
	if (version === 'OTTO')
		throw new FontError('This is a CFF (PostScript) font: load a TrueType .ttf instead');
	if (version === 'wOFF' || version === 'wOF2')
		throw new FontError('This is a WOFF web font: load the .ttf it was made from');
	if (version === 'ttcf')
		throw new FontError('This is a font collection: load a single .ttf from it');
	if (view.getUint32(0) !== 0x00010000 && version !== 'true')
		throw new FontError('This file is not a TrueType font');

	const numTables = view.getUint16(4);
	const tables = new Map<string, Uint8Array>();
	for (let i = 0; i < numTables; i++) {
		const at = 12 + 16 * i;
		if (at + 16 > bytes.byteLength) throw new FontError('This font is truncated');
		const offset = view.getUint32(at + 8);
		const length = view.getUint32(at + 12);
		if (offset + length > bytes.byteLength) throw new FontError('This font is truncated');
		// Views, not copies: every change replaces a table rather than writing into one.
		tables.set(tag(view, at), bytes.subarray(offset, offset + length));
	}
	for (const required of ['cmap', 'glyf', 'head', 'hhea', 'hmtx', 'loca', 'maxp']) {
		if (!tables.has(required)) throw new FontError(`This font has no ${required} table`);
	}
	if (tables.has('gvar') || tables.has('fvar'))
		throw new FontError('Variable fonts are not supported: load a static instance');
	return { tables };
}

function table(font: Sfnt, name: string): Uint8Array {
	const t = font.tables.get(name);
	if (!t) throw new FontError(`This font has no ${name} table`);
	return t;
}

export function glyphCount(font: Sfnt): number {
	return viewOf(table(font, 'maxp')).getUint16(4);
}

/** The font's Unicode character map: code point to glyph id. Prefers a full-Unicode subtable. */
export function readCmap(font: Sfnt): Map<number, number> {
	const cmap = table(font, 'cmap');
	const view = viewOf(cmap);
	const count = view.getUint16(2);
	let best: { offset: number; rank: number } | undefined;
	for (let i = 0; i < count; i++) {
		const platform = view.getUint16(4 + 8 * i);
		const encoding = view.getUint16(6 + 8 * i);
		const offset = view.getUint32(8 + 8 * i);
		const format = view.getUint16(offset);
		const unicode = platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10));
		if (!unicode || (format !== 4 && format !== 12)) continue;
		const rank = format === 12 ? 2 : 1;
		if (!best || rank > best.rank) best = { offset, rank };
	}
	if (!best) throw new FontError('This font has no Unicode character map');

	const map = new Map<number, number>();
	const at = best.offset;
	if (view.getUint16(at) === 12) {
		const groups = view.getUint32(at + 12);
		for (let g = 0; g < groups; g++) {
			const start = view.getUint32(at + 16 + 12 * g);
			const end = view.getUint32(at + 20 + 12 * g);
			const glyph = view.getUint32(at + 24 + 12 * g);
			// Code points mapped to glyph 0 (.notdef) are not in the font, as in format 4.
			for (let c = start; c <= Math.min(end, 0x10ffff); c++) {
				if (glyph + c - start !== 0) map.set(c, glyph + c - start);
			}
		}
		return map;
	}
	const segments = view.getUint16(at + 6) / 2;
	const ends = at + 14;
	const starts = ends + 2 * segments + 2;
	const deltas = starts + 2 * segments;
	const rangeOffsets = deltas + 2 * segments;
	for (let s = 0; s < segments; s++) {
		const end = view.getUint16(ends + 2 * s);
		const start = view.getUint16(starts + 2 * s);
		const delta = view.getUint16(deltas + 2 * s);
		const rangeOffset = view.getUint16(rangeOffsets + 2 * s);
		for (let c = start; c <= end && c !== 0xffff; c++) {
			let glyph: number;
			if (rangeOffset === 0) glyph = (c + delta) & 0xffff;
			else {
				const g = view.getUint16(rangeOffsets + 2 * s + rangeOffset + 2 * (c - start));
				glyph = g === 0 ? 0 : (g + delta) & 0xffff;
			}
			if (glyph !== 0) map.set(c, glyph);
		}
	}
	return map;
}

/** Rewrites a metrics table (hmtx or vmtx) with a full (advance, side bearing) pair per glyph. */
function expandMetrics(metrics: Uint8Array, longCount: number, glyphs: number): Uint8Array {
	const view = viewOf(metrics);
	const out = new Uint8Array(4 * (glyphs + 1));
	const outView = viewOf(out);
	let advance = 0;
	for (let g = 0; g < glyphs; g++) {
		let bearing: number;
		if (g < longCount) {
			advance = view.getUint16(4 * g);
			bearing = view.getInt16(4 * g + 2);
		} else {
			const at = 4 * longCount + 2 * (g - longCount);
			bearing = at + 2 <= metrics.byteLength ? view.getInt16(at) : 0;
		}
		outView.setUint16(4 * g, advance);
		outView.setInt16(4 * g + 2, bearing);
	}
	// The new glyph: zero advance, zero side bearing (already zero).
	return out;
}

function withUint16(bytes: Uint8Array, at: number, value: number): Uint8Array {
	const copy = bytes.slice();
	viewOf(copy).setUint16(at, value);
	return copy;
}

/** Appends a glyph with no outline and no advance, and returns its id. */
export function addEmptyGlyph(font: Sfnt): number {
	const glyphs = glyphCount(font);
	if (glyphs >= 0xffff) throw new FontError('This font has no room for another glyph');
	const t = font.tables;

	t.set('maxp', withUint16(table(font, 'maxp'), 4, glyphs + 1));

	// loca gains one entry equal to the last: a zero-length glyph.
	const longLoca = viewOf(table(font, 'head')).getInt16(50) === 1;
	const loca = table(font, 'loca');
	const width = longLoca ? 4 : 2;
	const newLoca = new Uint8Array((glyphs + 2) * width);
	newLoca.set(loca.subarray(0, (glyphs + 1) * width));
	newLoca.set(loca.subarray(glyphs * width, (glyphs + 1) * width), (glyphs + 1) * width);
	t.set('loca', newLoca);

	const hhea = table(font, 'hhea');
	t.set('hmtx', expandMetrics(table(font, 'hmtx'), viewOf(hhea).getUint16(34), glyphs));
	t.set('hhea', withUint16(hhea, 34, glyphs + 1));
	const vhea = t.get('vhea');
	const vmtx = t.get('vmtx');
	if (vhea && vmtx) {
		t.set('vmtx', expandMetrics(vmtx, viewOf(vhea).getUint16(34), glyphs));
		t.set('vhea', withUint16(vhea, 34, glyphs + 1));
	}

	const post = t.get('post');
	if (post) t.set('post', postWithGlyph(post, glyphs));

	for (const name of DROPPED_ON_NEW_GLYPH) t.delete(name);
	return glyphs;
}

const BLANK_NAME = 'twofaced.blank';

/** Adds a name for the new glyph to a version 2 post table; other versions become 3 (no names). */
function postWithGlyph(post: Uint8Array, glyphs: number): Uint8Array {
	const view = viewOf(post);
	if (view.getUint32(0) !== 0x00020000 || view.getUint16(32) !== glyphs) {
		const v3 = post.slice(0, 32);
		viewOf(v3).setUint32(0, 0x00030000);
		return v3;
	}
	const head = 34 + 2 * glyphs;
	const names = post.subarray(head);
	// The new name goes after every stored string, so its index counts them all, used or not.
	let custom = 0;
	for (let at = 0; at < names.byteLength; at += 1 + names[at]) custom++;
	const out = new Uint8Array(head + 2 + names.byteLength + 1 + BLANK_NAME.length);
	out.set(post.subarray(0, head));
	const outView = viewOf(out);
	outView.setUint16(32, glyphs + 1);
	outView.setUint16(head, 258 + custom);
	out.set(names, head + 2);
	let at = head + 2 + names.byteLength;
	out[at++] = BLANK_NAME.length;
	for (const ch of BLANK_NAME) out[at++] = ch.charCodeAt(0);
	return out;
}

function checksum(bytes: Uint8Array): number {
	const padded = new Uint8Array((bytes.byteLength + 3) & ~3);
	padded.set(bytes);
	const view = viewOf(padded);
	let sum = 0;
	for (let i = 0; i < padded.byteLength; i += 4) sum = (sum + view.getUint32(i)) >>> 0;
	return sum;
}

/** Writes the font with its tables in tag order, padded and checksummed. */
export function writeSfnt(font: Sfnt): Uint8Array<ArrayBuffer> {
	font.tables.delete('DSIG'); // A signature no longer matches once anything changed.
	const head = table(font, 'head').slice();
	viewOf(head).setUint32(8, 0);
	font.tables.set('head', head);

	const tags = [...font.tables.keys()].sort();
	const n = tags.length;
	let pow = 1;
	while (pow * 2 <= n) pow *= 2;
	let size = 12 + 16 * n;
	const offsets: number[] = [];
	for (const t of tags) {
		offsets.push(size);
		size += (font.tables.get(t)!.byteLength + 3) & ~3;
	}
	const out = new Uint8Array(size);
	const view = viewOf(out);
	view.setUint32(0, 0x00010000);
	view.setUint16(4, n);
	view.setUint16(6, pow * 16);
	view.setUint16(8, Math.log2(pow));
	view.setUint16(10, n * 16 - pow * 16);
	tags.forEach((t, i) => {
		const bytes = font.tables.get(t)!;
		const at = 12 + 16 * i;
		for (let k = 0; k < 4; k++) view.setUint8(at + k, t.charCodeAt(k));
		view.setUint32(at + 4, checksum(bytes));
		view.setUint32(at + 8, offsets[i]);
		view.setUint32(at + 12, bytes.byteLength);
		out.set(bytes, offsets[i]);
	});
	const headAt = offsets[tags.indexOf('head')];
	view.setUint32(headAt + 8, (0xb1b0afba - checksum(out)) >>> 0);
	return out;
}
