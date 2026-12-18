import type { InfoTopic } from '#lib/ui/index.js';

/**
 * The page's ⓘ texts, one set per practised language: the whole page follows the
 * language you practise (tools#54), its ⓘs too. The exact rules are in
 * docs/verb-conjugator.md.
 */
export interface VerbHelp {
	/** Start of each ⓘ's accessible name, before its title ("About …"). */
	about: string;
	/** Beside the card's heading: what to type. */
	answer: InfoTopic;
	/** Beside History's coverage and accuracy line. */
	stats: InfoTopic;
}

export const ITALIAN = {
	about: 'Informazioni:',
	answer: {
		title: 'Come rispondere',
		text: [
			'Scrivi il pronome e poi la forma, per esempio «io sono».',
			'Per lui/lei basta uno dei due.',
			'Gli accenti della forma contano, le maiuscole no.'
		]
	},
	stats: {
		title: 'Copertura e precisione',
		text: [
			'Copertura: le forme scelte che hai indovinato almeno una volta.',
			'Precisione: la quota di risposte giuste.',
			'Una forma esce dal giro quando la sai, e ciò che sbagli torna più spesso.'
		]
	}
} satisfies VerbHelp;

export const SPANISH = {
	about: 'Información:',
	answer: {
		title: 'Cómo responder',
		text: [
			'Escribe el pronombre y luego la forma, por ejemplo «yo soy».',
			'Para él/ella basta con uno de los dos.',
			'Los acentos de la forma cuentan, las mayúsculas no.'
		]
	},
	stats: {
		title: 'Cobertura y precisión',
		text: [
			'Cobertura: las formas elegidas que has acertado al menos una vez.',
			'Precisión: la proporción de respuestas correctas.',
			'Una forma sale del juego cuando la sabes, y lo que fallas vuelve más a menudo.'
		]
	}
} satisfies VerbHelp;

export const PORTUGUESE = {
	about: 'Informação:',
	answer: {
		title: 'Como responder',
		text: [
			'Escreva o pronome e depois a forma, por exemplo «eu sou».',
			'Para ele/ela/você basta um deles.',
			'Os acentos da forma contam, as maiúsculas não.'
		]
	},
	stats: {
		title: 'Cobertura e precisão',
		text: [
			'Cobertura: as formas escolhidas que já acertou pelo menos uma vez.',
			'Precisão: a proporção de respostas certas.',
			'Uma forma sai do jogo quando a sabe, e o que erra volta mais vezes.'
		]
	}
} satisfies VerbHelp;

export const GREEK = {
	about: 'Πληροφορίες:',
	answer: {
		title: 'Πώς απαντάς',
		text: [
			'Γράψε την αντωνυμία και μετά τον τύπο, για παράδειγμα «εγώ είμαι».',
			'Για το αυτός/αυτή/αυτό αρκεί ένα από τα τρία.',
			'Ο τόνος του τύπου μετράει, τα κεφαλαία όχι.'
		]
	},
	stats: {
		title: 'Κάλυψη και ακρίβεια',
		text: [
			'Κάλυψη: οι τύποι που διάλεξες και έχεις βρει σωστά τουλάχιστον μία φορά.',
			'Ακρίβεια: το ποσοστό των σωστών απαντήσεων.',
			'Ένας τύπος βγαίνει από το παιχνίδι όταν τον ξέρεις, και ό,τι κάνεις λάθος επανέρχεται πιο συχνά.'
		]
	}
} satisfies VerbHelp;

export const GERMAN = {
	about: 'Info:',
	answer: {
		title: 'So antwortest du',
		text: [
			'Schreib das Pronomen und dann die Form, zum Beispiel „ich bin“.',
			'Bei er/sie/es reicht eines der drei; trennbare Verben schreibst du wie im Satz: „ich stehe auf“.',
			'Umlaute und ß zählen, Groß- und Kleinschreibung nicht.'
		]
	},
	stats: {
		title: 'Abdeckung und Genauigkeit',
		text: [
			'Abdeckung: die gewählten Formen, die du mindestens einmal richtig hattest.',
			'Genauigkeit: der Anteil richtiger Antworten.',
			'Eine Form fällt aus dem Spiel, sobald du sie kannst, und was du falsch machst, kommt öfter wieder.'
		]
	}
} satisfies VerbHelp;

/** The ⓘ texts by language id (`LanguageModule.id`). */
export const HELP: Record<string, VerbHelp> = {
	italian: ITALIAN,
	spanish: SPANISH,
	portuguese: PORTUGUESE,
	greek: GREEK,
	german: GERMAN
};
