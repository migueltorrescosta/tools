// Parsers for the national sources behind /government-finances (scripts/government-finances/
// fetch.ts): PxWeb JSON-stat answers (Geostat, the Moldovan statbank, Liechtenstein's eTab), the
// ONS families and households workbook (an .xlsx, read with node:zlib), and the shape of
// manual.json, the checked-in values typed in from national PDFs. Not imported by the page.
import { inflateRawSync } from 'node:zlib';

// ---- PxWeb JSON-stat ------------------------------------------------------------------------

/** A JSON-stat cube: Eurostat's (version 2.0), or PxWeb's `dataset` with `id` and `size` moved up. */
export interface JsonStatCube {
	id: string[];
	size: number[];
	dimension: Record<string, unknown>;
	value: (number | null)[] | Record<string, number | null>;
}

/**
 * The non-null cells of a JSON-stat cube: their index `k` and each dimension's category code, or
 * its label with `labels`.
 */
export function jsonStatCells(d: JsonStatCube, labels = false) {
	const names = d.id.map((dim) => {
		const cat = (
			d.dimension[dim] as {
				category: { index?: Record<string, number> | string[]; label?: Record<string, string> };
			}
		).category;
		// The index is an object (code -> position) or an array of codes in order; a dimension with
		// one category may leave it out (its code is then the label's only key).
		const index = cat.index ?? Object.keys(cat.label ?? {});
		const codes: string[] = [];
		if (Array.isArray(index)) codes.push(...index);
		else for (const [code, i] of Object.entries(index)) codes[i] = code;
		return codes.map((code) => (labels ? (cat.label?.[code] ?? code) : code));
	});
	const cells: { k: string; dims: Record<string, string>; value: number }[] = [];
	for (const [k, value] of Object.entries(d.value)) {
		if (value === null || value === undefined) continue;
		let rest = Number(k);
		const dims: Record<string, string> = {};
		for (let j = d.id.length - 1; j >= 0; j--) {
			dims[d.id[j]] = names[j][rest % d.size[j]];
			rest = Math.floor(rest / d.size[j]);
		}
		cells.push({ k, dims, value });
	}
	return cells;
}

/** A PxWeb cell: each dimension's category label, by dimension id. */
export interface PxRow {
	dims: Record<string, string>;
	value: number;
}

/** The cells of a PxWeb JSON-stat (v1) answer, with each dimension's category label. */
export function parseJsonStat(text: string): PxRow[] {
	const d = (
		JSON.parse(text.replace(/^\uFEFF/, '')) as { dataset: Omit<JsonStatCube, 'id' | 'size'> }
	).dataset;
	const { id, size } = d.dimension as { id: string[]; size: number[] };
	return jsonStatCells({ ...d, id, size }, true).map(({ dims, value }) => ({ dims, value }));
}

/** The year in a PxWeb time label: "2024", or a reference date "31.12.2020". */
export const yearOf = (label: string): string => {
	const m = label.match(/(\d{4})\s*$/);
	if (!m) throw new Error(`no year in "${label}"`);
	return m[1];
};

// ---- Liechtenstein Finanzstatistik (eTab 501.021, 501.031, 501.032) ----------------------------

/** "  - Steuern", " ... Direkte Steuern" -> "Steuern", "Direkte Steuern". */
export const etabItem = (label: string) => label.replace(/^[\s.-]+/, '').trim();

/** " 1 Allgemeine öffentliche Verwaltung" -> GF01, "Ausgaben" (the total) -> TOTAL. */
export function etabFunction(label: string): string {
	const m = label.trim().match(/^(\d{1,2})\s/);
	if (m) return `GF${m[1].padStart(2, '0')}`;
	if (label.trim() === 'Ausgaben') return 'TOTAL';
	throw new Error(`unknown eTab function "${label}"`);
}

// ---- xlsx (a zip of XML) --------------------------------------------------------------------

/** The files in a zip archive, by name (stored or deflated entries; enough for an .xlsx). */
function unzip(buf: Buffer): Map<string, Buffer> {
	// End of central directory: the last "PK\5\6".
	let eocd = buf.length - 22;
	while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
	if (eocd < 0) throw new Error('not a zip archive');
	const count = buf.readUInt16LE(eocd + 10);
	let p = buf.readUInt32LE(eocd + 16);
	const out = new Map<string, Buffer>();
	for (let n = 0; n < count; n++) {
		if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('bad zip central directory');
		const method = buf.readUInt16LE(p + 10);
		const compressed = buf.readUInt32LE(p + 20);
		const nameLen = buf.readUInt16LE(p + 28);
		const extraLen = buf.readUInt16LE(p + 30);
		const commentLen = buf.readUInt16LE(p + 32);
		const local = buf.readUInt32LE(p + 42);
		const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
		const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
		const data = buf.subarray(start, start + compressed);
		if (method === 0) out.set(name, data);
		else if (method === 8) out.set(name, inflateRawSync(data));
		else throw new Error(`zip method ${method} not supported (${name})`);
		p += 46 + nameLen + extraLen + commentLen;
	}
	return out;
}

const unescapeXml = (s: string) =>
	s
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&apos;/g, "'")
		.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
		.replace(/&amp;/g, '&');

/** The text of an <si> or inline string: its <t> runs joined. */
const textOf = (xml: string) =>
	[...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unescapeXml(m[1])).join('');

/** "AB12" -> column index 27 (0-based). */
export const columnIndex = (ref: string) =>
	[...(ref.match(/^[A-Z]+/)?.[0] ?? '')].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;

/** A worksheet's cells as rows (1-based row number -> column index -> text or number). */
function parseSheet(xml: string, shared: string[]): Map<number, (string | number)[]> {
	const rows = new Map<number, (string | number)[]>();
	for (const c of xml.matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
		const attrs = Object.fromEntries(
			[...c[1].matchAll(/(\w+)="([^"]*)"/g)].map((m) => [m[1], m[2]])
		);
		const v = c[2]?.match(/<v>([\s\S]*?)<\/v>/)?.[1];
		if (v === undefined || !attrs.r) continue;
		const value = attrs.t === 's' ? shared[Number(v)] : Number(v);
		const row = Number(attrs.r.replace(/^[A-Z]+/, ''));
		if (!rows.has(row)) rows.set(row, []);
		(rows.get(row) as (string | number)[])[columnIndex(attrs.r)] = value;
	}
	return rows;
}

/** The rows of the worksheet named `sheet` in an .xlsx. */
export function readXlsxSheet(buf: Buffer, sheet: string) {
	const files = unzip(buf);
	const text = (name: string) => files.get(name)?.toString('utf8') ?? '';
	const shared = [...text('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) =>
		textOf(m[1])
	);
	const sheetTag = [...text('xl/workbook.xml').matchAll(/<sheet\s([^>]*?)\/>/g)].find(
		(m) => unescapeXml(m[1].match(/name="([^"]*)"/)?.[1] ?? '') === sheet
	);
	const rid = sheetTag?.[1].match(/r:id="([^"]*)"/)?.[1];
	if (!rid) throw new Error(`no sheet "${sheet}"`);
	const rel = [...text('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\s([^>]*?)\/>/g)].find(
		(m) => m[1].includes(`Id="${rid}"`)
	);
	const target = rel?.[1].match(/Target="([^"]*)"/)?.[1];
	if (!target) throw new Error(`no target for sheet "${sheet}"`);
	const path = target.startsWith('/') ? target.slice(1) : `xl/${target}`;
	return parseSheet(text(path), shared);
}

/**
 * ONS "Families and households", sheet 5 (households by size, UK): the "All households" row
 * under the "<year> Estimate" headers, thousands of households (April-June).
 */
export function onsHouseholds(rows: Map<number, (string | number)[]>): Record<string, number> {
	let header: (string | number)[] | undefined;
	for (const [, cells] of [...rows].sort((a, b) => a[0] - b[0])) {
		if (!header && cells.some((c) => typeof c === 'string' && /^\d{4} Estimate$/.test(c))) {
			header = cells;
			continue;
		}
		if (header && typeof cells[0] === 'string' && cells[0].trim() === 'All households') {
			const out: Record<string, number> = {};
			header.forEach((h, i) => {
				const m = typeof h === 'string' && h.match(/^(\d{4}) Estimate$/);
				if (m && typeof cells[i] === 'number') out[m[1]] = cells[i] as number;
			});
			return out;
		}
	}
	throw new Error('ONS sheet 5: no "All households" row under the "<year> Estimate" headers');
}

/** The single .xlsx link on an ONS dataset page, absolute. */
export function onsXlsxLink(html: string): string {
	const links = [...new Set([...html.matchAll(/href="([^"]*\.xlsx)"/g)].map((m) => m[1]))];
	if (links.length !== 1) throw new Error(`expected one .xlsx link, found ${links.length}`);
	return new URL(unescapeXml(links[0]), 'https://www.ons.gov.uk').toString();
}

// ---- manual.json ----------------------------------------------------------------------------

/** A series typed in from a national publication, with the documents it was read from. */
export interface ManualSeries {
	country: string;
	/** Key in sources.json. */
	source: string;
	code: string;
	unit: string;
	values: Record<string, number>;
	/** The documents the values were read from (PDF or web page). */
	urls: string[];
	note?: string;
}
