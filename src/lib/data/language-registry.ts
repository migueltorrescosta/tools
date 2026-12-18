// ─── Types ───────────────────────────────────────────────────────────────────

export interface ConjugationEntry {
	verb: string;
	tense: string;
	person: string;
	/** Canonical form; '' marks a defective slot that is never asked. */
	conjugation: string;
	/** Other forms accepted as correct (e.g. Italian "fai" for "fa'"). */
	alternatives?: string[];
	translation: string;
}

export type ConjugationMap = Map<string, ConjugationEntry>;

/**
 * Every piece of interface text, in the practised language: the page's
 * chrome follows the language being practised (owner decision, tools#54).
 */
export interface UILabels {
	/** BCP 47 code for the `lang` attribute, e.g. "it" */
	locale: string;
	language: string;
	coverage: string;
	accuracy: string;
	conjugation: string;
	history: string;
	verb: string;
	tense: string;
	/** Accessible name of the answer box; the person label follows it */
	answer: string;
	/** Screen-reader text for the blank on the card */
	toAnswer: string;
	/** Hint beside the card's verb and tense heading */
	typeMissing: string;
	/** The button that checks the typed answer */
	check: string;
	correct: string;
	wrong: string;
	notQuite: string;
	yourAnswer: string;
	noAttempts: string;
	selectToBegin: string;
	noForms: string;
	complete: string;
	restart: string;
	/** Label of the closed practice settings line, e.g. "Practice" */
	practice: string;
	/** "25 verbs", with the right plural */
	verbCount: (n: number) => string;
	/** "5 tenses", with the right plural */
	tenseCount: (n: number) => string;
}

export interface LanguageModule {
	/** Unique ID for localStorage keys, e.g. "italian" */
	id: string;
	/** Display flag emoji, e.g. "🇮🇹" */
	flag: string;
	/** English name, e.g. "Italian" */
	name: string;
	/** Native language name for button: "Italiano", "Español" */
	displayName: string;

	/** All available verbs */
	VERB_LIST: readonly string[];
	/** All available tenses */
	TENSE_LIST: readonly string[];
	/** Person labels (6 items) */
	PERSON_LABELS: readonly string[];

	/** The conjugation lookup map */
	conjugationMap: ConjugationMap;

	/** Default selected verbs */
	DEFAULT_VERBS: string[];
	/** Default selected tenses */
	DEFAULT_TENSES: string[];

	/** UI labels translated */
	ui: UILabels;

	/**
	 * Language-specific conjugation extraction from user input.
	 * E.g. for "lui/lei" accept "lui", "lei", "lui lei" or "lui/lei" prefix.
	 * Returns the normalised remainder, '' for a bare pronoun, or null when
	 * the input does not start with an accepted pronoun.
	 */
	extractConjugation(input: string, expectedPersonLabel: string): string | null;
}

// ─── Registry ────────────────────────────────────────────────────────────────

import { italianModule } from './italian-conjugations';
import { spanishModule } from './spanish-conjugations';
import { portugueseModule } from './portuguese-conjugations';
import { greekModule } from './greek-conjugations';
import { germanModule } from './german-conjugations';

export { italianModule, spanishModule, portugueseModule, greekModule, germanModule };

export const LANGUAGE_REGISTRY: LanguageModule[] = [
	italianModule,
	spanishModule,
	portugueseModule,
	greekModule,
	germanModule
];

export function getLanguage(id: string): LanguageModule | undefined {
	return LANGUAGE_REGISTRY.find((l) => l.id === id);
}
