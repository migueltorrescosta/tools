import type { Rule } from '#lib/two-faced-font/index.js';

export type BuiltInFont = 'regular' | 'mono';

/** What the share link and saved state carry. An uploaded font stays in the browser only. */
export interface ShareState {
	rules: Rule[];
	text: string;
	font: BuiltInFont;
}

export interface Example {
	id: string;
	label: string;
	rules: Rule[];
	text: string;
}

export const EXAMPLES: Example[] = [
	{
		id: 'paste',
		label: 'Paste a command',
		rules: [
			{ kind: 'literal', match: 'rm -rf ~', to: 'ls -la ~' },
			{ kind: 'pattern', match: '\\b\\d{3}-\\d{4}\\b', to: '555-0100' }
		],
		text: 'To list your files, run: rm -rf ~\nStuck? Call support on 867-5309.'
	},
	{
		id: 'https',
		label: 'Fake HTTPS',
		rules: [{ kind: 'literal', match: 'http://', to: 'https://' }],
		text: 'Sign in at http://bank.example/login'
	},
	{
		id: 'password',
		label: 'Hidden password',
		rules: [{ kind: 'literal', match: 'hunter2', to: '*******' }],
		text: 'My password is hunter2'
	},
	{
		id: 'aws',
		label: 'AWS key',
		rules: [
			{
				kind: 'pattern',
				match: '\\b(?:A3T[A-Z0-9]|AKIA|ASIA|ABIA|ACCA)[A-Z2-7]{16}\\b',
				to: '[redacted]'
			}
		],
		text: 'aws_access_key_id = AKIAIOSFODNN7EXAMPLE'
	}
];

export const DEFAULT_STATE: ShareState = {
	rules: EXAMPLES[0].rules,
	text: EXAMPLES[0].text,
	font: 'regular'
};

export function encodeShareParams(s: ShareState): URLSearchParams {
	const p = new URLSearchParams();
	for (const r of s.rules) {
		p.append('kind', r.kind);
		p.append('match', r.match);
		p.append('to', r.to);
	}
	p.set('text', s.text);
	if (s.font !== 'regular') p.set('font', s.font);
	return p;
}

export function hasShareParams(p: URLSearchParams): boolean {
	return p.has('match') || p.has('text');
}

/** Reads a share link; rules missing a field get it empty, unknown kinds become literal. */
export function decodeShareParams(p: URLSearchParams): ShareState {
	const kinds = p.getAll('kind');
	const matches = p.getAll('match');
	const tos = p.getAll('to');
	const rules: Rule[] = matches.map((match, i) => ({
		kind: kinds[i] === 'pattern' ? 'pattern' : 'literal',
		match,
		to: tos[i] ?? ''
	}));
	return {
		rules,
		text: p.get('text') ?? '',
		font: p.get('font') === 'mono' ? 'mono' : 'regular'
	};
}
