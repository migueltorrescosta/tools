import { describe, expect, it } from 'vitest';
import { infoProblems, type InfoTopic } from './info.js';

/** Every tool's ⓘ texts: each route keeps them in `lib/help.ts` as named `InfoTopic`s. */
const modules = import.meta.glob<Record<string, unknown>>('/src/routes/**/help.ts', {
	eager: true
});

const isTopic = (x: unknown): x is InfoTopic =>
	typeof x === 'object' && x !== null && 'title' in x && 'text' in x;

const topics = Object.entries(modules).flatMap(([file, mod]) =>
	Object.entries(mod).flatMap(([name, value]) =>
		isTopic(value)
			? [[`${file} ${name}`, value] as const]
			: typeof value === 'object' && value !== null
				? Object.entries(value)
						.filter(([, v]) => isTopic(v))
						.map(([k, v]) => [`${file} ${name}.${k}`, v as InfoTopic] as const)
				: []
	)
);

describe('ⓘ help texts', () => {
	it.each(topics.length ? topics : [['none yet', { title: 'x', text: ['x'] }] as const])(
		'%s keeps to the limits',
		(_, topic) => {
			expect(infoProblems(topic)).toEqual([]);
		}
	);
});

describe('infoProblems', () => {
	it('flags long titles, too many sentences and long sentences', () => {
		const long = Array(21).fill('word').join(' ') + '.';
		expect(infoProblems({ title: 'One two three four five', text: ['A. B. C. D.', long] })).toEqual(
			expect.arrayContaining(['title over 4 words', '5 sentences', `long sentence: "${long}"`])
		);
	});
});
