import type { Counts } from '#lib/test-results/bayes.js';

/** The four outcomes, in the order the picture groups them, with their colours and plain names. */
export const OUTCOMES = [
	{ key: 'tp', label: 'Has it, tests positive', short: 'found', colour: 'var(--data-4)' },
	{ key: 'fn', label: 'Has it, tests negative', short: 'missed', colour: 'var(--data-9)' },
	{ key: 'fp', label: 'Healthy, tests positive', short: 'false alarm', colour: 'var(--data-1)' },
	{ key: 'tn', label: 'Healthy, tests negative', short: 'cleared', colour: 'var(--data-8)' }
] as const satisfies readonly {
	key: keyof Omit<Counts, 'n'>;
	label: string;
	short: string;
	colour: string;
}[];
