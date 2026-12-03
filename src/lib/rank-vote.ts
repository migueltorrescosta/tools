// Rank Vote - Core voting logic
// Crockford Base32 for vote codes, Base64url for URL payloads

import type { Profile } from './rank-vote/ballots.js';

// --- Constants ---
export const MIN_CHOICES = 2;
export const MAX_CHOICES = 14;

// Crockford's Base32 alphabet (excludes I, L, O, U)
const CB32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const CB32_VAL: Record<string, number> = {};
for (let i = 0; i < CB32.length; i++) CB32_VAL[CB32[i]] = i;
// Error correction mappings
CB32_VAL['O'] = 0;
CB32_VAL['I'] = 1;
CB32_VAL['L'] = 1;

// --- Factorial ---
export function factorial(n: number): number {
	let r = 1;
	for (let i = 2; i <= n; i++) r *= i;
	return r;
}

// Number of Crockford Base32 digits needed to encode all permutations of N items
export function codeWidth(n: number): number {
	const max = factorial(n) - 1;
	if (max === 0) return 1;
	let w = 0,
		pow = 1;
	while (pow <= max) {
		pow *= CB32.length;
		w++;
	}
	return w;
}

// --- Crockford Base32 encode/decode ---
export function cb32Encode(num: number, width: number): string {
	if (num === 0) return '0'.repeat(width);
	let r = '';
	while (num > 0) {
		r = CB32[num % CB32.length] + r;
		num = Math.floor(num / CB32.length);
	}
	return r.padStart(width, '0');
}

export function cb32Decode(str: string): number | null {
	str = str.toUpperCase();
	let n = 0;
	for (const ch of str) {
		if (!(ch in CB32_VAL)) return null;
		n = n * CB32.length + CB32_VAL[ch];
	}
	return n;
}

export function cb32Normalize(str: string): string {
	return str.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1');
}

// --- Lehmer code (permutation <-> integer) ---
// Converts a ranking permutation to a unique integer in [0, N!)

export function permToInt(perm: number[]): number {
	const n = perm.length;
	const avail = [...Array(n).keys()];
	let num = 0;
	for (let i = 0; i < n; i++) {
		const idx = avail.indexOf(perm[i]);
		num = num * (n - i) + idx;
		avail.splice(idx, 1);
	}
	return num;
}

export function intToPerm(num: number, n: number): number[] {
	const avail = [...Array(n).keys()];
	const perm: number[] = [];
	for (let i = n - 1; i >= 0; i--) {
		const f = factorial(i);
		const idx = Math.floor(num / f);
		num = num % f;
		perm.push(avail[idx]);
		avail.splice(idx, 1);
	}
	return perm;
}

// --- Base64url ---
// Standard base64 with + -> -, / -> _, padding stripped. Handles unicode via TextEncoder.

export function b64uEncode(bytes: Uint8Array): string {
	let bin = '';
	for (const b of bytes) bin += String.fromCharCode(b);
	return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function b64uDecode(str: string): Uint8Array {
	str = str.replace(/-/g, '+').replace(/_/g, '/');
	while (str.length % 4) str += '=';
	const bin = atob(str);
	const bytes = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
	return bytes;
}

// --- Election data ---

export interface Election {
	v: 1;
	title: string;
	choices: string[];
	cs: string; // checksum
}

export async function computeChecksum(title: string, choices: string[]): Promise<string> {
	const canonical = JSON.stringify({ title, choices });
	const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical));
	return b64uEncode(new Uint8Array(hash)).slice(0, 4);
}

export function encodeElection(title: string, choices: string[], cs: string): string {
	return b64uEncode(new TextEncoder().encode(JSON.stringify({ v: 1, title, choices, cs })));
}

export function decodeElection(b64: string): Election | null {
	try {
		const data = JSON.parse(new TextDecoder().decode(b64uDecode(b64)));
		if (data.v !== 1 || typeof data.title !== 'string' || !data.title.trim()) return null;
		if (
			!Array.isArray(data.choices) ||
			data.choices.length < MIN_CHOICES ||
			data.choices.length > MAX_CHOICES
		)
			return null;
		if (data.choices.some((c: unknown) => typeof c !== 'string' || !c.trim())) return null;
		if (hasDuplicateChoices(data.choices)) return null;
		if (typeof data.cs !== 'string') return null;
		return data;
	} catch {
		return null;
	}
}

// --- Duplicate choices ---
// Choices that differ only in case or surrounding whitespace look identical
// on the ballot, so voters could not tell them apart.
export function hasDuplicateChoices(choices: string[]): boolean {
	return new Set(choices.map((c) => c.trim().toLowerCase())).size !== choices.length;
}

// --- Vote codes ---
// A vote code is the Lehmer index of the ranking in Crockford Base32
// (codeWidth(n) digits) followed by one check symbol. The check symbol is a
// Luhn mod 32 digit computed over the election checksum followed by the
// index digits. Luhn mod N with even N catches every single-character
// substitution and most adjacent transpositions, and folding in the
// checksum rejects most codes cast for a different election.

const B64U = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function luhnCheckDigit(digits: number[]): number {
	const N = CB32.length;
	let factor = 2;
	let sum = 0;
	for (let i = digits.length - 1; i >= 0; i--) {
		const addend = factor * digits[i];
		sum += Math.floor(addend / N) + (addend % N);
		factor = factor === 2 ? 1 : 2;
	}
	return (N - (sum % N)) % N;
}

function checkSymbol(payload: string, cs: string): string {
	const salt: number[] = [];
	for (const ch of cs) {
		const v = Math.max(0, B64U.indexOf(ch));
		salt.push(v >> 5, v & 31);
	}
	const digits = [...payload].map((ch) => CB32_VAL[ch]);
	return CB32[luhnCheckDigit([...salt, ...digits])];
}

/** Length of a full vote code (index digits plus check symbol) for n choices. */
export function voteCodeWidth(n: number): number {
	return codeWidth(n) + 1;
}

/** Encode a ranking (choice indices, best first) as a vote code for this election. */
export function encodeVote(perm: number[], cs: string): string {
	const payload = cb32Encode(permToInt(perm), codeWidth(perm.length));
	return payload + checkSymbol(payload, cs);
}

/**
 * Decode a vote code into a ranking, or null when it is the wrong length,
 * out of range, or fails the check symbol. Input is normalised first, so
 * lowercase and the Crockford look-alikes O, I and L are accepted.
 */
export function decodeVote(code: string, numChoices: number, cs: string): number[] | null {
	const norm = cb32Normalize(code);
	if (norm.length !== voteCodeWidth(numChoices)) return null;
	const payload = norm.slice(0, -1);
	const num = cb32Decode(payload);
	if (num === null || num >= factorial(numChoices)) return null;
	if (checkSymbol(payload, cs) !== norm[norm.length - 1]) return null;
	return intToPerm(num, numChoices);
}

export function isValidCode(code: string, numChoices: number, cs: string): boolean {
	return decodeVote(code, numChoices, cs) !== null;
}

// --- Votes ---

export interface Vote {
	name: string;
	code: string;
}

// Rankings of every vote whose code is valid for this election
function decodeBallots(n: number, votes: Vote[], cs: string): number[][] {
	const ballots: number[][] = [];
	for (const v of votes) {
		const perm = decodeVote(v.code, n, cs);
		if (perm) ballots.push(perm);
	}
	return ballots;
}

/** The valid vote codes as weight-1 full rankings, for the counting methods in rank-vote/. */
export function profileFromVotes(choices: string[], votes: Vote[], cs: string): Profile {
	const ballots = decodeBallots(choices.length, votes, cs).map((perm) => ({
		count: 1,
		ranking: perm.map((c) => [c])
	}));
	return { choices, kind: 'ranking', ballots };
}

// --- Saved votes ---
// The tally page keeps entered votes in localStorage per election so a
// reload or a trip to the vote page does not lose them.

export function votesStorageKey(cs: string): string {
	return `rank-vote:votes:${cs}`;
}

/**
 * Parse saved votes, keeping only well-formed entries with a code valid for
 * this election and the last entry for each name. Never throws.
 */
export function parseStoredVotes(raw: string | null, numChoices: number, cs: string): Vote[] {
	if (!raw) return [];
	let data: unknown;
	try {
		data = JSON.parse(raw);
	} catch {
		return [];
	}
	if (!Array.isArray(data)) return [];
	const byName = new Map<string, Vote>();
	for (const item of data) {
		if (typeof item !== 'object' || item === null) continue;
		const { name, code } = item as Record<string, unknown>;
		if (typeof name !== 'string' || !name.trim() || typeof code !== 'string') continue;
		if (!isValidCode(code, numChoices, cs)) continue;
		byName.delete(name);
		byName.set(name, { name, code: cb32Normalize(code) });
	}
	return [...byName.values()];
}

/** Lines for the paste box, one "Name code" per saved vote. */
export function votesToText(votes: Vote[]): string {
	return votes.map((v) => `${v.name} ${v.code}`).join('\n');
}

// --- Sending and pasting votes ---

/** The message a voter sends back. parseVoteLines reads it whole, chat prefixes included. */
export function voteMessage(title: string, code: string): string {
	return `My vote for ${title}: ${code}`;
}

export interface ParsedVotes {
	/** The last vote for each name, in the order the names last appeared. */
	votes: Vote[];
	/** 1-based line numbers and text of non-blank lines with no valid code. */
	unrecognised: { line: number; text: string }[];
	/** Names whose earlier line a later line replaced. */
	replaced: string[];
}

/**
 * Read the paste box leniently. Each non-blank line is "Name code", a bare
 * code, or any text holding a code (a forwarded voteMessage, a chat line):
 * the last word that decodes as a vote for this election is the code. The
 * name is the text before it (before "My vote for" in a forwarded message),
 * or "Voter N" when there is none. A later line for the same name replaces
 * the earlier one.
 */
export function parseVoteLines(text: string, numChoices: number, cs: string): ParsedVotes {
	const byName = new Map<string, Vote>();
	const unrecognised: ParsedVotes['unrecognised'] = [];
	const replaced: string[] = [];
	let count = 0;
	text.split(/\r?\n/).forEach((raw, i) => {
		const line = raw.trim();
		if (!line) return;
		const words = [...line.matchAll(/[0-9A-Za-z]+/g)];
		const hit = words.reverse().find((m) => isValidCode(m[0], numChoices, cs));
		if (!hit) {
			unrecognised.push({ line: i + 1, text: line });
			return;
		}
		count++;
		let before = line.slice(0, hit.index);
		const message = before.search(/my vote for/i);
		if (message >= 0) before = before.slice(0, message);
		const name = before.replace(/[\s:;,.\-–—]+$/, '').trim() || `Voter ${count}`;
		if (byName.has(name)) {
			byName.delete(name);
			if (!replaced.includes(name)) replaced.push(name);
		}
		byName.set(name, { name, code: cb32Normalize(hit[0]) });
	});
	return { votes: [...byName.values()], unrecognised, replaced };
}
