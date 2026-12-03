// Rank Vote - read a file of votes into a Profile.
//
// The file can be:
// - BLT (OpenSTV, OpaVote, Scottish council data): "choices seats", ballot
//   lines "weight c1 c2=c3 ... 0", a 0 line, then quoted names and title.
// - PrefLib (.soc .soi .toc .toi .cat, and the older numbered layout):
//   "count: 1,2,{3,4}" lines under "# ALTERNATIVE NAME i: name" headers.
// - Preference lines: ABIF ("27: A>B=C", "=A:[Full name]", "A/5" ratings),
//   the Condorcet Election Format ("#/Candidates: A ; B", "A > B * 42") and
//   plain "A > B > C" lines with an optional count before or after.
// - A table (CSV, TSV or semicolons), one row per voter or with a
//   count column. Each column is read as one of:
//     count   how many voters cast the row
//     rank    a preference position ("1st choice", "Rank 2"); cells name choices
//     mark    a choice; cells are its rank number, score or approval tick
//     list    one cell holds several choices ("A > B", "A;B", "A, B")
//     ignore  timestamps, names, emails, ids
//
// parseVoteFile guesses everything and returns what it guessed in `options`,
// so the page can show the guesses and parse again with the user's fixes.

import {
	MAX_FILE_CHOICES,
	mergeBallots,
	rankingFromScores,
	type Ballot,
	type BallotKind,
	type Profile
} from './ballots.js';
import { detectDelimiter, parseCsv, type Delimiter } from '../symbolic-regression/csv.js';

export type FileFormat = 'table' | 'blt' | 'preflib' | 'lines';
export type ColumnRole = 'ignore' | 'count' | 'rank' | 'mark' | 'list';
/** What numbers or words in mark columns mean. */
export type MarkMeaning = 'rank' | 'score' | 'approval';
/** What a blank on a score ballot means. */
export type BlankScores = 'zero' | 'skip';
/** What several choices in one cell mean. */
export type ListMeaning = 'ranking' | 'approval';

export const FORMAT_NAMES: Record<FileFormat, string> = {
	table: 'Table (CSV or TSV)',
	blt: 'BLT ballot file',
	preflib: 'PrefLib',
	lines: 'Preference lines (ABIF, Condorcet format)'
};

export interface ParseOptions {
	format?: FileFormat;
	delimiter?: Delimiter;
	header?: boolean;
	roles?: ColumnRole[];
	marks?: MarkMeaning;
	lists?: ListMeaning;
	/** Score ballots: a blank counts as 0 (standard Score and STAR rules) or is skipped. */
	blanks?: BlankScores;
}

export interface TableColumn {
	header: string;
	/** A few distinct cell values, for the menu. */
	sample: string[];
}

export interface Skipped {
	line: number;
	text: string;
	reason: string;
}

export interface ParsedFile {
	profile: Profile | null;
	/** Why no votes could be read. */
	error?: string;
	/** Every guess, filled in, so the page can show and change it. */
	options: Required<ParseOptions>;
	/** Table only. */
	columns: TableColumn[];
	skipped: Skipped[];
	notes: string[];
	/** Every ballot as the file has it (`from`) and as it was read, before merging. */
	read: Ballot[];
}

// --- Words ---

const OVERVOTE = /^(over ?vote|ov)$/i;
const BLANK = /^(under ?vote|uv|skipped|skip|blank|none|no selection|n\/?a|-|—|–|\.|null|nan)$/i;
const YES = /^(x|✓|✔|☑|✅|yes|y|true|t|1|approve|approved|selected|checked|ok|\+)$/i;
const NO = /^(no|n|false|f|0|☐|✗|✘)$/i;
const ORDINALS = [
	'first',
	'second',
	'third',
	'fourth',
	'fifth',
	'sixth',
	'seventh',
	'eighth',
	'ninth',
	'tenth',
	'eleventh',
	'twelfth'
];
// Majority judgment grades, lowest first
const GRADES: RegExp[] = [
	/^(to reject|reject|terrible|very bad|very poor)$/i,
	/^(poor|bad|insufficient|inadequate)$/i,
	/^(fair|passable|acceptable|ok|okay|average)$/i,
	/^(good|fairly good)$/i,
	/^(very good)$/i,
	/^(excellent|outstanding|great)$/i
];
const COUNT_HEADER =
	/^(count|counts|votes|vote count|n|number|num|weight|frequency|freq|tally|total|voters|ballots|#|no\.? of votes)$/i;
const META_HEADER =
	/^(time ?stamp|date|.*\bdate\b.*|e-?mail.*|name|full name|voter.*|id|ballot ?id|record ?id|response ?id|respondent.*|submitted.*|ip address|precinct.*|tabulator.*|batch.*|ballot ?style|style|county|ward|start time|completion time|last modified.*|user.*|row ?number|row|(vote|ballot) ?(id|#|no\.?|number)?)$/i;
const RANK_HEADER = new RegExp(
	[
		'^(\\d+)\\s*(st|nd|rd|th)?\\s*(choice|pref(erence)?|rank(ing)?|place|vote)\\b',
		'\\b(choice|pref(erence)?|rank(ing)?|place|vote|option)\\s*[_#.-]?\\s*(\\d+)\\s*$',
		`^(${ORDINALS.join('|')})\\s*(choice|pref(erence)?|rank|place|vote)\\b`
	].join('|'),
	'i'
);

const isNumber = (s: string) => /^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/.test(s.trim());
const toNumber = (s: string) => Number(s.trim().replace(',', '.'));

/** "1", "1st", "First", "1st choice", "Rank 2", "2nd place": the rank number, or null. */
export function ordinalValue(s: string): number | null {
	const t = s.trim().toLowerCase();
	const m = t.match(/^(?:rank|choice|preference|place|#)?\s*(\d+)\s*(st|nd|rd|th)?\b/);
	if (m) return Number(m[1]);
	const w = ORDINALS.findIndex((o) => t.startsWith(o));
	return w >= 0 ? w + 1 : null;
}

const gradeValue = (s: string) => {
	const g = GRADES.findIndex((re) => re.test(s.trim()));
	return g >= 0 ? g : null;
};

/** Position a rank column stands for, from its header ("2nd choice" → 2), or null. */
function rankPosition(header: string): number | null {
	const m = header.trim().match(RANK_HEADER);
	if (!m) return null;
	const digits = m.slice(1).find((g) => g && /^\d+$/.test(g));
	if (digits) return Number(digits);
	const w = ORDINALS.findIndex((o) => header.trim().toLowerCase().startsWith(o));
	return w >= 0 ? w + 1 : null;
}

/** "Rank the options [Pizza]" (Google Forms grid) → "Pizza". */
function choiceFromHeader(header: string): string {
	const m = header.match(/\[([^\]]+)\]\s*$/);
	return (m ? m[1] : header).trim();
}

// --- Choices, matched without regard to case or spacing ---

class Choices {
	names: string[] = [];
	private byKey = new Map<string, number>();
	private fixed = false;
	static key = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();
	private exact = new Map<string, number>();
	add(name: string): number {
		const hit = this.exact.get(name);
		if (hit !== undefined) return hit;
		const index = this.lookup(name);
		if (index >= 0) this.exact.set(name, index);
		return index;
	}
	private lookup(name: string): number {
		const k = Choices.key(name);
		const seen = this.byKey.get(k);
		if (seen !== undefined) return seen;
		if (this.fixed) return -1;
		this.byKey.set(k, this.names.length);
		this.names.push(name.trim().replace(/\s+/g, ' '));
		return this.names.length - 1;
	}
	alias(alias: string, index: number) {
		this.byKey.set(Choices.key(alias), index);
	}
	freeze() {
		this.fixed = true;
	}
}

// --- Entry point ---

export function parseVoteFile(raw: string, options: ParseOptions = {}): ParsedFile {
	const text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
	const format = options.format ?? detectFormat(text);
	const base = {
		options: {
			format,
			delimiter: options.delimiter ?? ',',
			header: options.header ?? true,
			roles: options.roles ?? [],
			marks: options.marks ?? 'rank',
			lists: options.lists ?? 'ranking',
			blanks: options.blanks ?? 'zero'
		},
		columns: [],
		skipped: [],
		notes: [],
		read: []
	};
	let out: ParsedFile;
	try {
		if (format === 'blt') out = { ...base, ...parseBlt(text) };
		else if (format === 'preflib') out = { ...base, ...parsePrefLib(text) };
		else if (format === 'lines') out = { ...base, ...parseLines(text) };
		else out = parseTable(text, options, base.options);
	} catch (e) {
		return { ...base, profile: null, error: e instanceof Error ? e.message : String(e) };
	}
	return finish(out);
}

function finish(out: ParsedFile): ParsedFile {
	const p = out.profile;
	if (!p) return out;
	if (p.choices.length > MAX_FILE_CHOICES)
		return {
			...out,
			profile: null,
			error: `Too many options (${p.choices.length}); the most is ${MAX_FILE_CHOICES}.`
		};
	if (p.choices.length < 2)
		return { ...out, profile: null, error: 'Found fewer than two options.' };
	if (p.kind === 'score' && out.options.blanks === 'zero')
		for (const b of p.ballots)
			if (b.scores?.includes(null)) {
				b.scores = b.scores.map((s) => s ?? 0);
				b.ranking = rankingFromScores(b.scores);
			}
	const ballots = mergeBallots(p.ballots);
	if (!ballots.length) return { ...out, profile: null, error: 'Found no votes.' };
	return { ...out, read: p.ballots, profile: { ...p, ballots } };
}

export function detectFormat(text: string): FileFormat {
	const lines = text.split('\n').map((l) => l.trim());
	const data = lines.filter((l) => l && !l.startsWith('#'));
	if (/^\d+\s+\d+$/.test(data[0] ?? '') && lines.some((l) => l === '0') && /"[^"]*"/.test(text))
		return 'blt';
	if (/^#\s*(DATA TYPE|NUMBER ALTERNATIVES|ALTERNATIVE NAME 1)\s*:/im.test(text)) return 'preflib';
	if (isOldPrefLib(lines)) return 'preflib';
	if (/^#\/\s*candidates\s*:/im.test(text)) return 'lines';
	const prefLine = (l: string) =>
		/^\d+(\.\d+)?\s*:\s*\S/.test(l) ||
		/^=[^:]+:\s*\[/.test(l) ||
		(l.includes('>') && !/[\t;|]/.test(l));
	const prefs = data.filter((l) => !l.startsWith('{') && prefLine(l)).length;
	if (data.length && prefs / data.length >= 0.6) return 'lines';
	return 'table';
}

// --- BLT ---

function parseBlt(text: string): Pick<ParsedFile, 'profile' | 'skipped' | 'notes'> {
	const lines = text.split('\n').map((l) => l.replace(/#.*$/, '').trim());
	let i = 0;
	const next = () => {
		while (i < lines.length && !lines[i]) i++;
		return i < lines.length ? lines[i++] : null;
	};
	const head = next()?.split(/\s+/).map(Number) ?? [];
	const [n, seats] = head;
	if (!(n >= 2))
		throw new Error('The first line of a BLT file should give the number of options and seats.');
	const withdrawn = new Set<number>();
	const rows: { weight: number; prefs: number[][]; line: number; text: string }[] = [];
	const skipped: Skipped[] = [];
	for (let line = next(); line !== null && line !== '0'; line = next()) {
		const lineNo = i;
		const tokens = line.replace(/^\([^)]*\)\s*/, '').split(/\s+/);
		if (tokens.every((t) => /^-\d+$/.test(t))) {
			for (const t of tokens) withdrawn.add(-Number(t) - 1);
			continue;
		}
		if (tokens[tokens.length - 1] !== '0' || !isNumber(tokens[0])) {
			skipped.push({ line: lineNo, text: line, reason: 'not a ballot line' });
			continue;
		}
		const prefs = tokens
			.slice(1, -1)
			.filter((t) => t !== '-')
			.map((t) => t.split('=').map((c) => Number(c) - 1));
		if (prefs.flat().some((c) => !Number.isInteger(c) || c < 0 || c >= n)) {
			skipped.push({ line: lineNo, text: line, reason: 'option number out of range' });
			continue;
		}
		rows.push({ weight: toNumber(tokens[0]), prefs, line: lineNo, text: line });
	}
	const rest = lines.slice(i).join('\n');
	const quoted = [...rest.matchAll(/"([^"]*)"/g)].map((m) => m[1]);
	const names = [...Array(n).keys()].map((c) => quoted[c]?.trim() || `Option ${c + 1}`);
	// Withdrawn choices leave the count; renumber the rest
	const keepIdx = [...Array(n).keys()].filter((c) => !withdrawn.has(c));
	const newIdx = new Map(keepIdx.map((c, k) => [c, k]));
	const ballots: Ballot[] = rows.map((r) => ({
		count: r.weight,
		from: { line: r.line, text: r.text },
		ranking: r.prefs
			.map((g) => g.flatMap((c) => (newIdx.has(c) ? [newIdx.get(c)!] : [])))
			.filter((g) => g.length)
	}));
	const notes: string[] = [];
	if (quoted[n]) notes.push(`Title: ${quoted[n]}`);
	if (withdrawn.size)
		notes.push(`Withdrawn and left out: ${[...withdrawn].map((c) => names[c]).join(', ')}`);
	const profile: Profile = { choices: keepIdx.map((c) => names[c]), kind: 'ranking', ballots };
	if (seats > 1) profile.seats = seats;
	return { profile, skipped, notes };
}

// --- PrefLib ---

/** Split "1,{2,3},4" at commas outside braces. */
function splitTop(s: string): string[] {
	const parts: string[] = [];
	let depth = 0;
	let cur = '';
	for (const ch of s) {
		if (ch === '{') depth++;
		if (ch === '}') depth--;
		if (ch === ',' && depth === 0) {
			parts.push(cur);
			cur = '';
		} else cur += ch;
	}
	parts.push(cur);
	return parts.map((p) => p.trim());
}

const groupOf = (s: string) =>
	s
		.replace(/^\{|\}$/g, '')
		.split(',')
		.map((t) => t.trim())
		.filter(Boolean)
		.map((t) => Number(t) - 1);

function isOldPrefLib(lines: string[]): boolean {
	const n = Number(lines[0]);
	if (!Number.isInteger(n) || n < 2 || lines.length < n + 3) return false;
	for (let k = 1; k <= n; k++) if (!lines[k].startsWith(`${k},`)) return false;
	return /^\d+\s*,\s*\d+\s*,\s*\d+$/.test(lines[n + 1]);
}

function parsePrefLib(text: string): Pick<ParsedFile, 'profile' | 'skipped' | 'notes'> {
	const lines = text.split('\n');
	const names: string[] = [];
	const skipped: Skipped[] = [];
	const notes: string[] = [];
	let dataType = '';
	let categories = 0;
	let start = 0;
	let sep = ':';
	if (isOldPrefLib(lines.map((l) => l.trim()))) {
		const n = Number(lines[0]);
		for (let k = 1; k <= n; k++) names.push(lines[k].slice(lines[k].indexOf(',') + 1).trim());
		start = n + 2;
		sep = ',';
	} else {
		for (const l of lines) {
			const m = l.match(/^#\s*([A-Z ]+?)\s*(\d+)?\s*:\s*(.*)$/);
			if (!m) continue;
			const [, key, num, value] = m;
			if (key === 'ALTERNATIVE NAME' && num) names[Number(num) - 1] = value.trim();
			if (key === 'NUMBER ALTERNATIVES')
				for (let k = 0; k < Number(value); k++) names[k] ??= `Option ${k + 1}`;
			if (key === 'DATA TYPE') dataType = value.trim().toLowerCase();
			if (key === 'NUMBER CATEGORIES') categories = Number(value);
			if (key === 'TITLE' && value.trim()) notes.push(`Title: ${value.trim()}`);
		}
	}
	for (let k = 0; k < names.length; k++) names[k] ??= `Option ${k + 1}`;
	const n = names.length;
	const ballots: Ballot[] = [];
	lines.forEach((l, idx) => {
		const line = l.trim();
		if (idx < start || !line || line.startsWith('#')) return;
		const at = line.indexOf(sep);
		const count = toNumber(line.slice(0, at));
		const body = line.slice(at + 1);
		const groups = splitTop(body).map(groupOf);
		if (
			at < 0 ||
			!(count > 0) ||
			groups.flat().some((c) => !Number.isInteger(c) || c < 0 || c >= n)
		) {
			skipped.push({ line: idx + 1, text: line, reason: 'not a PrefLib data line' });
			return;
		}
		// Categorical files: one group per category, best first; the last group of
		// a two-category file is the rejected one
		const ranking =
			dataType === 'cat' && categories === 2 ? [groups[0]] : groups.filter((g) => g.length);
		ballots.push({ count, ranking, from: { line: idx + 1, text: line } });
	});
	const kind: BallotKind = dataType === 'cat' && categories === 2 ? 'approval' : 'ranking';
	return { profile: { choices: names, kind, ballots }, skipped, notes };
}

// --- Preference lines: ABIF, Condorcet Election Format, "A > B > C" ---

function parseLines(text: string): Pick<ParsedFile, 'profile' | 'skipped' | 'notes'> {
	const choices = new Choices();
	const skipped: Skipped[] = [];
	const notes: string[] = [];
	const rows: {
		count: number;
		groups: { name: string; rating: number | null }[][];
		line: number;
		text: string;
	}[] = [];
	let seats: number | undefined;
	let declared = false;
	text.split('\n').forEach((raw, idx) => {
		const lineNo = idx + 1;
		let line = raw.trim();
		const directive = line.match(/^#\/\s*([^:]+):\s*(.*)$/);
		if (directive) {
			const [, key, value] = directive;
			if (/^candidates$/i.test(key.trim())) {
				for (const c of value.split(';')) if (c.trim()) choices.add(c.trim());
				declared = true;
			} else if (/^number of seats$/i.test(key.trim())) seats = Number(value) || undefined;
			else if (/^implicit ranking$/i.test(key.trim()) && /false/i.test(value))
				notes.push(
					'Implicit Ranking is false in the file; unranked options still count as ranked last here.'
				);
			return;
		}
		line = line.replace(/\s#.*$/, '').trim();
		if (!line || line.startsWith('#') || line.startsWith('{')) return;
		const cand = line.match(/^=\s*([^:]+?)\s*:\s*\[(.*)\]\s*$/);
		if (cand) {
			// ABIF candidate line: the token stands for the full name
			const index = choices.add(cand[2]);
			choices.alias(cand[1], index);
			return;
		}
		if (line.includes('||')) line = line.slice(line.lastIndexOf('||') + 2).trim();
		let count = 1;
		const lead = line.match(/^(\d+(?:\.\d+)?)\s*[:*×x]\s*/i);
		if (lead) {
			count = Number(lead[1]);
			line = line.slice(lead[0].length);
		}
		const trail = line.match(/\s*(?:\*|:|×|\bx)\s*(\d+(?:\.\d+)?)\s*$/i);
		if (trail) {
			count *= Number(trail[1]);
			line = line.slice(0, trail.index);
		}
		const weight = line.match(/\s*\^\s*(\d+(?:\.\d+)?)\s*$/);
		if (weight) {
			count *= Number(weight[1]);
			line = line.slice(0, weight.index);
		}
		if (/^\/EMPTY_RANKING\/$/i.test(line.trim())) return;
		const groups = line
			.split('>')
			.map((g) =>
				g
					.split(/[=,]/)
					.map((t) => t.trim())
					.filter(Boolean)
					.map((t) => {
						const r = t.match(/^(.*?)\s*\/\s*([+-]?\d+(?:\.\d+)?)$/);
						const name = (r ? r[1] : t).replace(/^\[(.*)\]$/, '$1').replace(/^"(.*)"$/, '$1');
						return { name, rating: r ? Number(r[2]) : null };
					})
			)
			.filter((g) => g.length);
		if (!groups.length) {
			skipped.push({ line: lineNo, text: raw.trim(), reason: 'no options on the line' });
			return;
		}
		rows.push({ count, groups, line: lineNo, text: raw.trim() });
	});
	if (declared) choices.freeze();
	const rated = rows.some((r) => r.groups.flat().some((t) => t.rating !== null));
	const ballots: Ballot[] = [];
	for (const r of rows) {
		const idx = r.groups.map((g) => g.map((t) => choices.add(t.name)));
		const unknown = r.groups.flat().filter((_, k) => idx.flat()[k] < 0);
		if (unknown.length) {
			skipped.push({ line: r.line, text: r.text, reason: `unknown option ${unknown[0].name}` });
			continue;
		}
		ballots.push({ count: r.count, ranking: idx, from: { line: r.line, text: r.text } });
	}
	const n = choices.names.length;
	if (rated)
		rows.forEach((r, k) => {
			const scores: (number | null)[] = new Array(n).fill(null);
			r.groups.flat().forEach((t) => (scores[choices.add(t.name)] = t.rating));
			if (ballots[k]) {
				ballots[k].scores = scores;
				ballots[k].ranking = rankingFromScores(scores);
			}
		});
	const single = rows.every((r) => r.groups.length === 1 && r.groups[0].length === 1);
	const kind: BallotKind = rated ? 'score' : single ? 'choice' : 'ranking';
	const profile: Profile = { choices: choices.names, kind, ballots };
	if (seats && seats > 1) profile.seats = seats;
	return { profile, skipped, notes };
}

// --- Tables ---

function detectHeader(rows: string[][]): boolean {
	if (rows.length < 2) return false;
	const [first, ...body] = rows;
	if (first.some((h) => COUNT_HEADER.test(h) || META_HEADER.test(h) || RANK_HEADER.test(h)))
		return true;
	return first.some((h, c) => {
		const col = body.map((r) => r[c] ?? '').filter(Boolean);
		if (!h || !col.length) return false;
		// A word over a column of numbers, or a cell that never recurs below it
		if (!isNumber(h) && col.every(isNumber)) return true;
		return !isNumber(h) && col.length >= 3 && !col.includes(h) && new Set(col).size < col.length;
	});
}

const markLike = (v: string) =>
	YES.test(v) ||
	NO.test(v) ||
	BLANK.test(v) ||
	isNumber(v) ||
	ordinalValue(v) !== null ||
	gradeValue(v) !== null;

function guessRole(
	header: string,
	values: string[],
	hasHeader: boolean,
	rowCount: number
): ColumnRole {
	const filled = values.filter(Boolean);
	if (!filled.length) return 'ignore';
	// Row numbers 1, 2, 3, ...
	if (
		rowCount >= 5 &&
		filled.length === values.length &&
		filled.every((v, i) => isNumber(v) && toNumber(v) === i + 1)
	)
		return 'ignore';
	if (
		hasHeader &&
		COUNT_HEADER.test(header) &&
		filled.every((v) => isNumber(v) && toNumber(v) >= 0)
	)
		return 'count';
	if (hasHeader && META_HEADER.test(header)) return 'ignore';
	if (hasHeader && rankPosition(header) !== null && !filled.every(markLike)) return 'rank';
	if (filled.every(markLike)) return 'mark';
	const multi = filled.filter((v) => />|;|,\s/.test(v)).length;
	if (multi / filled.length >= 0.3) return 'list';
	// Every cell different over many rows: voter names or ids
	if (rowCount >= 8 && new Set(filled).size === filled.length) return 'ignore';
	return 'rank';
}

/** Split a list cell into groups of names, best first. */
function listGroups(cell: string, meaning: ListMeaning): string[][] {
	if (cell.includes('>'))
		return cell.split('>').map((g) =>
			g
				.split('=')
				.map((t) => t.trim())
				.filter(Boolean)
		);
	const items = cell
		.split(/[;,]/)
		.map((t) => t.trim())
		.filter(Boolean);
	return meaning === 'approval' ? [items] : items.map((t) => [t]);
}

function guessMarks(rows: string[][], cols: number[]): MarkMeaning {
	const cells = rows.flatMap((r) => cols.map((c) => r[c] ?? '')).filter((v) => v && !BLANK.test(v));
	if (!cells.length) return 'approval';
	if (cells.every((v) => YES.test(v) || NO.test(v))) return 'approval';
	if (cells.some((v) => gradeValue(v) !== null)) return 'score';
	if (cells.some((v) => !isNumber(v) && ordinalValue(v) !== null)) return 'rank';
	if (!cells.every(isNumber)) return 'approval';
	// Rank numbers: each row's marks are whole numbers from 1 with no gaps beyond its ties
	const fits = rows.filter((r) => {
		const marks = cols
			.map((c) => r[c] ?? '')
			.filter((v) => v && isNumber(v))
			.map(toNumber);
		if (!marks.length) return true;
		if (!marks.every((m) => Number.isInteger(m) && m >= 1 && m <= cols.length)) return false;
		return Math.min(...marks) === 1;
	});
	return fits.length >= 0.95 * rows.length ? 'rank' : 'score';
}

// The menu re-reads the same file on every change: keep the last split
let lastSplit: { text: string; delimiter: Delimiter; rows: string[][] } | null = null;
function splitCached(text: string, delimiter: Delimiter): string[][] {
	if (lastSplit?.text !== text || lastSplit.delimiter !== delimiter) {
		const { header, rows } = parseCsv(text, delimiter);
		const all = [header, ...rows].map((r) => r.map((f) => f.trim())).filter((r) => r.some(Boolean));
		lastSplit = { text, delimiter, rows: all };
	}
	return lastSplit.rows;
}

function parseTable(
	text: string,
	options: ParseOptions,
	resolved: Required<ParseOptions>
): ParsedFile {
	const delimiter = options.delimiter ?? detectDelimiter(text);
	const rows = splitCached(text, delimiter);
	const width = rows.reduce((w, r) => Math.max(w, r.length), 0);
	const header = options.header ?? detectHeader(rows);
	const headers = header ? rows[0] : [];
	const body = header ? rows.slice(1) : rows;
	const firstLine = header ? 2 : 1;
	const headerOf = (c: number) => headers[c]?.trim() || `Column ${c + 1}`;
	const values = (c: number) => body.map((r) => r[c] ?? '');
	const roles: ColumnRole[] = [...Array(width).keys()].map(
		(c) => options.roles?.[c] ?? guessRole(headerOf(c), values(c), header, body.length)
	);
	// One count column at most
	const countCol = roles.indexOf('count');
	roles.forEach((r, c) => {
		if (r === 'count' && c !== countCol) roles[c] = 'ignore';
	});
	const listCols = roles.flatMap((r, c) => (r === 'list' ? [c] : []));
	const rankCols = roles
		.flatMap((r, c) => (r === 'rank' ? [c] : []))
		.sort((a, b) => (rankPosition(headerOf(a)) ?? a) - (rankPosition(headerOf(b)) ?? b) || a - b);
	const markCols = roles.flatMap((r, c) => (r === 'mark' ? [c] : []));
	const marks = options.marks ?? guessMarks(body, markCols);
	const lists = options.lists ?? guessLists(body, listCols, headers);
	const columns: TableColumn[] = [...Array(width).keys()].map((c) => ({
		header: headerOf(c),
		sample: [...new Set(values(c).filter(Boolean))].slice(0, 4)
	}));
	const out: ParsedFile = {
		profile: null,
		options: { ...resolved, format: 'table', delimiter, header, roles, marks, lists },
		columns,
		skipped: [],
		notes: [],
		read: []
	};

	// Ballots come from list columns, else rank columns, else mark columns
	const source = listCols.length
		? 'list'
		: rankCols.length
			? 'rank'
			: markCols.length
				? 'mark'
				: null;
	if (!source) return { ...out, error: 'No column holds votes. Pick a role for the vote columns.' };
	const unused = [
		...(source !== 'list' ? [] : rankCols.concat(markCols)),
		...(source === 'rank' ? markCols : [])
	];
	if (unused.length)
		out.notes.push(
			`Not counted: ${unused.map((c) => headerOf(c)).join(', ')} (votes come from one kind of column).`
		);

	const choices = new Choices();
	if (source === 'mark') {
		for (const c of markCols) choices.add(choiceFromHeader(headerOf(c)));
		choices.freeze();
	}
	let overvotes = 0;
	const ballots: Ballot[] = [];
	body.forEach((r, k) => {
		const lineNo = firstLine + k;
		const from = { line: lineNo, text: r.join(', ') };
		let count = 1;
		if (countCol >= 0) {
			const v = r[countCol] ?? '';
			if (!isNumber(v)) {
				out.skipped.push({ line: lineNo, text: r.join(' | '), reason: 'count is not a number' });
				return;
			}
			count = toNumber(v);
		}
		if (source === 'list') {
			const groups = listCols.flatMap((c) => listGroups(r[c] ?? '', lists));
			ballots.push({
				count,
				from,
				ranking: dedupe(
					groups.map((g) => g.filter((t) => !BLANK.test(t)).map((t) => choices.add(t)))
				)
			});
		} else if (source === 'rank') {
			const ranking: number[][] = [];
			for (const c of rankCols) {
				const cell = r[c] ?? '';
				if (OVERVOTE.test(cell)) {
					overvotes += count;
					continue;
				}
				if (!cell || BLANK.test(cell)) continue;
				ranking.push(cell.split(/\s*=\s*/).map((t) => choices.add(t)));
			}
			ballots.push({ count, from, ranking: dedupe(ranking) });
		} else {
			const cells = markCols.map((c) => r[c] ?? '');
			const ballot = markBallot(cells, marks);
			if (!ballot) {
				out.skipped.push({ line: lineNo, text: r.join(' | '), reason: 'marks not understood' });
				return;
			}
			ballots.push({ count, from, ...ballot });
		}
	});
	if (overvotes)
		out.notes.push(
			`${overvotes === 1 ? '1 ballot has' : `${overvotes} ballots have`} an overvote: that rank is skipped and later preferences still count.`
		);
	const kind: BallotKind =
		source === 'list'
			? lists === 'approval'
				? 'approval'
				: 'ranking'
			: source === 'rank'
				? rankCols.length === 1
					? 'choice'
					: 'ranking'
				: marks === 'rank'
					? 'ranking'
					: marks;
	out.profile = { choices: choices.names, kind, ballots };
	return out;
}

/** Keep each choice's first appearance only, dropping groups left empty. */
function dedupe(groups: number[][]): number[][] {
	const seen = new Set<number>();
	const out: number[][] = [];
	for (const g of groups) {
		const fresh = [...new Set(g)].filter((c) => c >= 0 && !seen.has(c));
		for (const c of fresh) seen.add(c);
		if (fresh.length) out.push(fresh);
	}
	return out;
}

function guessLists(rows: string[][], cols: number[], headers: string[]): ListMeaning {
	const cells = rows.flatMap((r) => cols.map((c) => r[c] ?? '')).filter(Boolean);
	if (cells.some((v) => v.includes('>'))) return 'ranking';
	if (cols.some((c) => /rank|order|prefer/i.test(headers[c] ?? ''))) return 'ranking';
	// A list that always names every choice is an order, not a selection
	const sizes = cells.map((v) => v.split(/[;,]/).filter((t) => t.trim()).length);
	const all = new Set(
		cells.flatMap((v) =>
			v
				.split(/[;,]/)
				.map((t) => t.trim().toLowerCase())
				.filter(Boolean)
		)
	);
	return sizes.length && sizes.every((s) => s === all.size) && all.size > 1
		? 'ranking'
		: 'approval';
}

function markBallot(cells: string[], marks: MarkMeaning): Omit<Ballot, 'count'> | null {
	const n = cells.length;
	if (marks === 'approval') {
		const approved = cells.flatMap((v, c) =>
			v && !BLANK.test(v) && !NO.test(v) && !(isNumber(v) && toNumber(v) <= 0) ? [c] : []
		);
		return { ranking: approved.length ? [approved] : [] };
	}
	if (marks === 'rank') {
		const rank = cells.map((v) => (v && !BLANK.test(v) ? ordinalValue(v) : null));
		if (cells.some((v, c) => v && !BLANK.test(v) && rank[c] === null)) return null;
		const distinct = [...new Set(rank.filter((x): x is number => x !== null))].sort(
			(a, b) => a - b
		);
		return { ranking: distinct.map((v) => [...Array(n).keys()].filter((c) => rank[c] === v)) };
	}
	const scores = cells.map((v) =>
		!v || BLANK.test(v) ? null : isNumber(v) ? toNumber(v) : gradeValue(v)
	);
	if (cells.some((v, c) => v && !BLANK.test(v) && scores[c] === null)) return null;
	return { scores, ranking: rankingFromScores(scores) };
}
