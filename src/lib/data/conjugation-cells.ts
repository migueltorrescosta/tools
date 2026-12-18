import type { ConjugationMap } from './language-registry';

// Shared by the languages whose tables are generated from six-cell lists
// (Greek, German). A cell is "canonical|alternative|…"; '' marks a slot that
// is never asked.

/** Six cells, one per person. */
export type Forms = readonly [string, string, string, string, string, string];

/** Apply `f` to every variant of every non-empty cell. */
export function eachVariant(forms: Forms, f: (variant: string) => string): Forms {
	return forms.map((cell) =>
		cell === '' ? '' : cell.split('|').map(f).join('|')
	) as unknown as Forms;
}

/** Every variant followed by `rest`: "habe|bin" + "gefahren" → "habe gefahren|bin gefahren". */
export function append(forms: Forms, rest: string): Forms {
	return eachVariant(forms, (v) => `${v} ${rest}`);
}

/** Imperatives asked only of the 2nd persons (εσύ/εσείς, du/ihr). */
export function imperative(forms: readonly [string, string] | null): Forms | null {
	return forms ? ['', forms[0], '', '', forms[1], ''] : null;
}

export const EN_PRONOUN = ['I', 'you', 'he/she/it', 'we', 'you all', 'they'] as const;
export const EN_BE_PRESENT = ['am', 'are', 'is', 'are', 'are', 'are'] as const;
export const EN_BE_PAST = ['was', 'were', 'was', 'were', 'were', 'were'] as const;

/** One entry per verb × tense × person, splitting each cell into canonical and alternatives. */
export function buildCellMap<V extends string, T extends string>(
	verbs: readonly V[],
	tenses: readonly T[],
	persons: readonly string[],
	cellsFor: (verb: V, tense: T) => Forms | null,
	translate: (verb: V, tense: T, p: number) => string
): ConjugationMap {
	const map: ConjugationMap = new Map();
	for (const verb of verbs) {
		for (const tense of tenses) {
			const cells = cellsFor(verb, tense);
			persons.forEach((person, p) => {
				const [conjugation, ...alternatives] = (cells?.[p] ?? '').split('|');
				map.set(`${verb}:${tense}:${person}`, {
					verb,
					tense,
					person,
					conjugation,
					...(alternatives.length > 0 && { alternatives }),
					translation: translate(verb, tense, p)
				});
			});
		}
	}
	return map;
}
