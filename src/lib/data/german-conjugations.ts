import type { LanguageModule, ConjugationMap } from './language-registry';
import { extractAfterPerson } from '../verbs';
import {
	type Forms,
	append,
	buildCellMap,
	EN_PRONOUN,
	EN_BE_PRESENT,
	EN_BE_PAST
} from './conjugation-cells';

// ─── German Data (Standard German) ───────────────────────────────────────────
//
// Forms checked against the conjugation tables on en.wiktionary.org (German).
// A cell is written "canonical|alternative|…": the card shows the first form,
// and the others (the imperative's optional -e, short Konjunktiv II forms such
// as "kämst") also count. '' marks a slot that is never asked.

const ALL_PERSONS = ['ich', 'du', 'er/sie/es', 'wir', 'ihr', 'sie/Sie'] as const;

const ALL_TENSES = [
	'Präsens',
	'Präteritum',
	'Perfekt',
	'Plusquamperfekt',
	'Futur I',
	'Futur II',
	'Konjunktiv I',
	'Konjunktiv II',
	'Konjunktiv II (würde)',
	'Imperativ'
] as const;

type Tense = (typeof ALL_TENSES)[number];

type Aux = 'haben' | 'sein';

interface EnVerbInfo {
	base: string;
	third: string;
	past: string;
	pp: string;
	/** Hint built on "to be" ("I am allowed to"), for modals with no English verb. */
	beAdj?: string;
}

interface VerbSpec {
	/** Infinitive without a separable particle (stehen for aufstehen). */
	inf: string;
	/** Separable particle, written after every simple form ("stehe auf"). */
	particle?: string;
	pres: Forms;
	past: Forms;
	/** Konjunktiv II from the past stem (wäre, ginge); weak verbs repeat the past. */
	k2: Forms;
	/** Past participle, particle included (aufgestanden). */
	pp: string;
	/** Perfect auxiliary; a second one, if listed, is accepted too. */
	aux: readonly Aux[];
	/** Imperative [du, ihr]; null for verbs that have none in use (modals, wissen). The
	 * Sie form is the infinitive (seien for sein), typed pronoun first: "Sie gehen". */
	imp: readonly [string, string] | null;
	en: EnVerbInfo;
}

// ─── Form helpers ─────────────────────────────────────────────────────────────

/** Six cells from "a, b, c, d, e, f". */
function six(list: string): Forms {
	const cells = list.split(', ');
	if (cells.length !== 6) throw new Error(`Expected 6 cells: ${list}`);
	return cells as unknown as Forms;
}

/** Regular present: mach → mache, machst, macht, machen, macht, machen; du/er may change. */
function pres(stem: string, du = stem + 'st', er = stem + 't'): Forms {
	return [stem + 'e', du, er, stem + 'en', stem + 't', stem + 'en'];
}

/** Forms in -e (weak past, Konjunktiv I and II): machte → machte, machtest, … machten. */
function e(form: string): Forms {
	return [form, form + 'st', form, form + 'n', form + 't', form + 'n'];
}

/** Strong past: ging → ging, gingst, ging, gingen, gingt, gingen (fandest, lasest). */
function strongPast(s: string): Forms {
	const [du, ihr] = /[dt]$/.test(s)
		? [`${s}est|${s}st`, s + 'et']
		: /(s|ß)$/.test(s)
			? [`${s}est|${s}t`, s + 't']
			: [s + 'st', s + 't'];
	return [s, du, s, s + 'en', ihr, s + 'en'];
}

/** Strong Konjunktiv II: ginge → ginge, gingest|gingst, … ginget|gingt, gingen. */
function strongK2(form: string): Forms {
	const s = form.slice(0, -1);
	if (/(s|ß|d|t)$/.test(s)) return e(form);
	return [form, `${form}st|${s}st`, form, form + 'n', `${form}t|${s}t`, form + 'n'];
}

/** Join two cell lists alternative by alternative: "stünde|stände" + "stündest|ständest". */
function either(a: Forms, b: Forms): Forms {
	return a.map((cell, p) => `${cell}|${b[p]}`) as unknown as Forms;
}

// ─── Verbs ────────────────────────────────────────────────────────────────────

const HABEN_PRES = pres('hab', 'hast', 'hat');
const HABEN_PAST = e('hatte');
const SEIN_PRES = six('bin, bist, ist, sind, seid, sind');
const SEIN_PAST = six('war, warst, war, waren, wart, waren');
const WERDEN_PRES = six('werde, wirst, wird, werden, werdet, werden');
const WUERDE = e('würde');

const VERBS = {
	sein: {
		inf: 'sein',
		pres: SEIN_PRES,
		past: SEIN_PAST,
		k2: six('wäre, wärst|wärest, wäre, wären, wärt|wäret, wären'),
		pp: 'gewesen',
		aux: ['sein'],
		imp: ['sei', 'seid'],
		en: { base: 'be', third: 'is', past: 'was', pp: 'been' }
	},
	haben: {
		inf: 'haben',
		pres: HABEN_PRES,
		past: HABEN_PAST,
		k2: e('hätte'),
		pp: 'gehabt',
		aux: ['haben'],
		imp: ['hab|habe', 'habt'],
		en: { base: 'have', third: 'has', past: 'had', pp: 'had' }
	},
	werden: {
		inf: 'werden',
		pres: WERDEN_PRES,
		past: e('wurde'),
		k2: WUERDE,
		pp: 'geworden',
		aux: ['sein'],
		imp: ['werde|werd', 'werdet'],
		en: { base: 'become', third: 'becomes', past: 'became', pp: 'become' }
	},
	können: {
		inf: 'können',
		pres: six('kann, kannst, kann, können, könnt, können'),
		past: e('konnte'),
		k2: e('könnte'),
		pp: 'gekonnt',
		aux: ['haben'],
		imp: null,
		en: { base: 'can', third: 'can', past: 'could', pp: 'could', beAdj: 'able to' }
	},
	müssen: {
		inf: 'müssen',
		pres: six('muss, musst, muss, müssen, müsst, müssen'),
		past: e('musste'),
		k2: e('müsste'),
		pp: 'gemusst',
		aux: ['haben'],
		imp: null,
		en: { base: 'have to', third: 'has to', past: 'had to', pp: 'had to' }
	},
	wollen: {
		inf: 'wollen',
		pres: six('will, willst, will, wollen, wollt, wollen'),
		past: e('wollte'),
		k2: e('wollte'),
		pp: 'gewollt',
		aux: ['haben'],
		imp: null,
		en: { base: 'want', third: 'wants', past: 'wanted', pp: 'wanted' }
	},
	dürfen: {
		inf: 'dürfen',
		pres: six('darf, darfst, darf, dürfen, dürft, dürfen'),
		past: e('durfte'),
		k2: e('dürfte'),
		pp: 'gedurft',
		aux: ['haben'],
		imp: null,
		en: { base: 'may', third: 'may', past: 'might', pp: 'might', beAdj: 'allowed to' }
	},
	mögen: {
		inf: 'mögen',
		pres: six('mag, magst, mag, mögen, mögt, mögen'),
		past: e('mochte'),
		k2: e('möchte'),
		pp: 'gemocht',
		aux: ['haben'],
		imp: null,
		en: { base: 'like', third: 'likes', past: 'liked', pp: 'liked' }
	},
	wissen: {
		inf: 'wissen',
		pres: six('weiß, weißt, weiß, wissen, wisst, wissen'),
		past: e('wusste'),
		k2: e('wüsste'),
		pp: 'gewusst',
		aux: ['haben'],
		imp: null,
		en: { base: 'know', third: 'knows', past: 'knew', pp: 'known' }
	},
	machen: {
		inf: 'machen',
		pres: pres('mach'),
		past: e('machte'),
		k2: e('machte'),
		pp: 'gemacht',
		aux: ['haben'],
		imp: ['mach|mache', 'macht'],
		en: { base: 'make', third: 'makes', past: 'made', pp: 'made' }
	},
	sagen: {
		inf: 'sagen',
		pres: pres('sag'),
		past: e('sagte'),
		k2: e('sagte'),
		pp: 'gesagt',
		aux: ['haben'],
		imp: ['sag|sage', 'sagt'],
		en: { base: 'say', third: 'says', past: 'said', pp: 'said' }
	},
	arbeiten: {
		inf: 'arbeiten',
		pres: six('arbeite, arbeitest, arbeitet, arbeiten, arbeitet, arbeiten'),
		past: e('arbeitete'),
		k2: e('arbeitete'),
		pp: 'gearbeitet',
		aux: ['haben'],
		imp: ['arbeite', 'arbeitet'],
		en: { base: 'work', third: 'works', past: 'worked', pp: 'worked' }
	},
	studieren: {
		inf: 'studieren',
		pres: pres('studier'),
		past: e('studierte'),
		k2: e('studierte'),
		pp: 'studiert',
		aux: ['haben'],
		imp: ['studier|studiere', 'studiert'],
		en: { base: 'study', third: 'studies', past: 'studied', pp: 'studied' }
	},
	gehen: {
		inf: 'gehen',
		pres: pres('geh'),
		past: strongPast('ging'),
		k2: strongK2('ginge'),
		pp: 'gegangen',
		aux: ['sein'],
		imp: ['geh|gehe', 'geht'],
		en: { base: 'go', third: 'goes', past: 'went', pp: 'gone' }
	},
	kommen: {
		inf: 'kommen',
		pres: pres('komm'),
		past: strongPast('kam'),
		k2: strongK2('käme'),
		pp: 'gekommen',
		aux: ['sein'],
		imp: ['komm|komme', 'kommt'],
		en: { base: 'come', third: 'comes', past: 'came', pp: 'come' }
	},
	sehen: {
		inf: 'sehen',
		pres: pres('seh', 'siehst', 'sieht'),
		past: strongPast('sah'),
		k2: strongK2('sähe'),
		pp: 'gesehen',
		aux: ['haben'],
		imp: ['sieh|siehe', 'seht'],
		en: { base: 'see', third: 'sees', past: 'saw', pp: 'seen' }
	},
	geben: {
		inf: 'geben',
		pres: pres('geb', 'gibst', 'gibt'),
		past: strongPast('gab'),
		k2: strongK2('gäbe'),
		pp: 'gegeben',
		aux: ['haben'],
		imp: ['gib', 'gebt'],
		en: { base: 'give', third: 'gives', past: 'gave', pp: 'given' }
	},
	nehmen: {
		inf: 'nehmen',
		pres: pres('nehm', 'nimmst', 'nimmt'),
		past: strongPast('nahm'),
		k2: strongK2('nähme'),
		pp: 'genommen',
		aux: ['haben'],
		imp: ['nimm', 'nehmt'],
		en: { base: 'take', third: 'takes', past: 'took', pp: 'taken' }
	},
	essen: {
		inf: 'essen',
		pres: pres('ess', 'isst', 'isst'),
		past: strongPast('aß'),
		k2: strongK2('äße'),
		pp: 'gegessen',
		aux: ['haben'],
		imp: ['iss', 'esst'],
		en: { base: 'eat', third: 'eats', past: 'ate', pp: 'eaten' }
	},
	sprechen: {
		inf: 'sprechen',
		pres: pres('sprech', 'sprichst', 'spricht'),
		past: strongPast('sprach'),
		k2: strongK2('spräche'),
		pp: 'gesprochen',
		aux: ['haben'],
		imp: ['sprich', 'sprecht'],
		en: { base: 'speak', third: 'speaks', past: 'spoke', pp: 'spoken' }
	},
	lesen: {
		inf: 'lesen',
		pres: pres('les', 'liest', 'liest'),
		past: strongPast('las'),
		k2: strongK2('läse'),
		pp: 'gelesen',
		aux: ['haben'],
		imp: ['lies', 'lest'],
		en: { base: 'read', third: 'reads', past: 'read', pp: 'read' }
	},
	fahren: {
		inf: 'fahren',
		pres: pres('fahr', 'fährst', 'fährt'),
		past: strongPast('fuhr'),
		k2: strongK2('führe'),
		pp: 'gefahren',
		// "ich bin gefahren" (travel); "ich habe das Auto gefahren" (drive something)
		aux: ['sein', 'haben'],
		imp: ['fahr|fahre', 'fahrt'],
		en: { base: 'drive', third: 'drives', past: 'drove', pp: 'driven' }
	},
	schlafen: {
		inf: 'schlafen',
		pres: pres('schlaf', 'schläfst', 'schläft'),
		past: strongPast('schlief'),
		k2: strongK2('schliefe'),
		pp: 'geschlafen',
		aux: ['haben'],
		imp: ['schlaf|schlafe', 'schlaft'],
		en: { base: 'sleep', third: 'sleeps', past: 'slept', pp: 'slept' }
	},
	finden: {
		inf: 'finden',
		pres: six('finde, findest, findet, finden, findet, finden'),
		past: strongPast('fand'),
		k2: strongK2('fände'),
		pp: 'gefunden',
		aux: ['haben'],
		imp: ['finde|find', 'findet'],
		en: { base: 'find', third: 'finds', past: 'found', pp: 'found' }
	},
	bleiben: {
		inf: 'bleiben',
		pres: pres('bleib'),
		past: strongPast('blieb'),
		k2: strongK2('bliebe'),
		pp: 'geblieben',
		aux: ['sein'],
		imp: ['bleib|bleibe', 'bleibt'],
		en: { base: 'stay', third: 'stays', past: 'stayed', pp: 'stayed' }
	},
	denken: {
		inf: 'denken',
		pres: pres('denk'),
		past: e('dachte'),
		k2: e('dächte'),
		pp: 'gedacht',
		aux: ['haben'],
		imp: ['denk|denke', 'denkt'],
		en: { base: 'think', third: 'thinks', past: 'thought', pp: 'thought' }
	},
	bringen: {
		inf: 'bringen',
		pres: pres('bring'),
		past: e('brachte'),
		k2: e('brächte'),
		pp: 'gebracht',
		aux: ['haben'],
		imp: ['bring|bringe', 'bringt'],
		en: { base: 'bring', third: 'brings', past: 'brought', pp: 'brought' }
	},
	verstehen: {
		inf: 'verstehen',
		pres: pres('versteh'),
		past: strongPast('verstand'),
		k2: either(e('verstünde'), e('verstände')),
		pp: 'verstanden',
		aux: ['haben'],
		imp: ['versteh|verstehe', 'versteht'],
		en: { base: 'understand', third: 'understands', past: 'understood', pp: 'understood' }
	},
	aufstehen: {
		inf: 'stehen',
		particle: 'auf',
		pres: pres('steh'),
		past: strongPast('stand'),
		k2: either(e('stünde'), e('stände')),
		pp: 'aufgestanden',
		aux: ['sein'],
		imp: ['steh|stehe', 'steht'],
		en: { base: 'get up', third: 'gets up', past: 'got up', pp: 'got up' }
	},
	anrufen: {
		inf: 'rufen',
		particle: 'an',
		pres: pres('ruf'),
		past: strongPast('rief'),
		k2: strongK2('riefe'),
		pp: 'angerufen',
		aux: ['haben'],
		imp: ['ruf|rufe', 'ruft'],
		en: { base: 'call', third: 'calls', past: 'called', pp: 'called' }
	}
} satisfies Record<string, VerbSpec>;

type Verb = keyof typeof VERBS;

const ALL_VERBS = Object.keys(VERBS) as Verb[];

// ─── Tense builders ───────────────────────────────────────────────────────────

const AUX = {
	haben: { pres: HABEN_PRES, past: HABEN_PAST },
	sein: { pres: SEIN_PRES, past: SEIN_PAST }
} as const;

/** Each variant of the auxiliary (canonical first) followed by `rest`: "bin|habe gefahren". */
function compound(aux: VerbSpec['aux'], tense: 'pres' | 'past', rest: string): Forms {
	return append(aux.map((a) => AUX[a][tense]).reduce(either), rest);
}

/** Put the separable particle after each variant: "stehe|steh" → "stehe auf|steh auf". */
function separable(cells: Forms | null, particle: string | undefined): Forms | null {
	return cells && particle ? append(cells, particle) : cells;
}

function infinitive(v: VerbSpec): string {
	return (v.particle ?? '') + v.inf;
}

/** Konjunktiv I from the infinitive stem: machen → mache, machest, …; sein is irregular. */
function konjunktivI(v: VerbSpec): Forms {
	if (v.inf === 'sein') return six('sei, seist|seiest, sei, seien, seiet, seien');
	return e(v.inf.slice(0, -1));
}

function cellsFor(verb: Verb, tense: Tense): Forms | null {
	const v: VerbSpec = VERBS[verb];
	switch (tense) {
		case 'Präsens':
			return separable(v.pres, v.particle);
		case 'Präteritum':
			return separable(v.past, v.particle);
		case 'Perfekt':
			return compound(v.aux, 'pres', v.pp);
		case 'Plusquamperfekt':
			return compound(v.aux, 'past', v.pp);
		case 'Futur I':
			return append(WERDEN_PRES, infinitive(v));
		case 'Futur II':
			return v.aux.map((a) => append(WERDEN_PRES, `${v.pp} ${a}`)).reduce(either);
		case 'Konjunktiv I':
			return separable(konjunktivI(v), v.particle);
		case 'Konjunktiv II':
			return separable(v.k2, v.particle);
		case 'Konjunktiv II (würde)':
			return append(WUERDE, infinitive(v));
		case 'Imperativ':
			if (!v.imp) return null;
			return separable(
				['', v.imp[0], '', '', v.imp[1], v.inf === 'sein' ? 'seien' : v.inf],
				v.particle
			);
	}
}

// ─── English hints ────────────────────────────────────────────────────────────

function enTranslate(verb: Verb, tense: Tense, p: number): string {
	const info: EnVerbInfo = VERBS[verb].en;
	const pro = EN_PRONOUN[p];
	const beAdj = info.beAdj;
	const base = beAdj ? `be ${beAdj}` : info.base;
	const pp = beAdj ? `been ${beAdj}` : info.pp;
	// "to be" itself, or a modal hinted through it ("am allowed to")
	const be = verb === 'sein' ? '' : beAdj && ` ${beAdj}`;
	const present = be !== undefined ? EN_BE_PRESENT[p] + be : p === 2 ? info.third : info.base;
	const past = be !== undefined ? EN_BE_PAST[p] + be : info.past;
	switch (tense) {
		case 'Präsens':
			return `${pro} ${present}`;
		case 'Präteritum':
			return `${pro} ${past}`;
		case 'Perfekt':
			return `${pro} ${p === 2 ? 'has' : 'have'} ${pp}`;
		case 'Plusquamperfekt':
			return `${pro} had ${pp}`;
		case 'Futur I':
			return `${pro} will ${base}`;
		case 'Futur II':
			return `${pro} will have ${pp}`;
		case 'Konjunktiv I':
			return `(reported) ${pro} ${present}`;
		case 'Konjunktiv II':
		case 'Konjunktiv II (würde)':
			return `${pro} would ${base}`;
		case 'Imperativ':
			if (p === 1) return `${base}!`;
			if (p === 4) return `(you all) ${base}!`;
			if (p === 5) return `(formal) ${base}!`;
			return `(${pro}) —`;
	}
}

// ─── Build conjugation map ───────────────────────────────────────────────────

export const conjugationMap: ConjugationMap = buildCellMap(
	ALL_VERBS,
	ALL_TENSES,
	ALL_PERSONS,
	cellsFor,
	enTranslate
);

// ─── Default selections ──────────────────────────────────────────────────────

const LESS_COMMON: Verb[] = ['dürfen', 'mögen', 'studieren', 'schlafen', 'anrufen'];

const DEFAULT_VERBS_DE: string[] = ALL_VERBS.filter((v) => !LESS_COMMON.includes(v));

const DEFAULT_TENSES_DE: string[] = [
	'Präsens',
	'Präteritum',
	'Perfekt',
	'Konjunktiv II',
	'Imperativ'
];

// ─── German LanguageModule ───────────────────────────────────────────────────

export const germanModule: LanguageModule = {
	id: 'german',
	flag: '🇩🇪',
	name: 'German',
	displayName: 'Deutsch',
	VERB_LIST: ALL_VERBS,
	TENSE_LIST: ALL_TENSES,
	PERSON_LABELS: ALL_PERSONS,
	conjugationMap,
	DEFAULT_VERBS: DEFAULT_VERBS_DE,
	DEFAULT_TENSES: DEFAULT_TENSES_DE,
	ui: {
		locale: 'de',
		language: 'Sprache',
		coverage: 'Abdeckung',
		accuracy: 'Genauigkeit',
		conjugation: 'Konjugation',
		history: 'Verlauf',
		verb: 'Verben',
		tense: 'Zeitformen',
		answer: 'Antwort',
		toAnswer: 'zu beantworten',
		typeMissing: 'Schreib Pronomen und Form',
		check: 'Prüfen',
		correct: 'Richtig',
		wrong: 'Falsch',
		notQuite: 'Nicht ganz',
		yourAnswer: 'deine Antwort',
		noAttempts: 'Noch keine Versuche.',
		selectToBegin: 'Wähle mindestens ein Verb und eine Zeitform, um anzufangen.',
		noForms:
			'Diese Zeitformen haben für die gewählten Verben keine Formen. Wähle ein anderes Verb oder eine andere Zeitform.',
		complete: 'Geschafft! Noch einmal von vorn?',
		restart: 'Von vorn',
		practice: 'Üben',
		verbCount: (n) => `${n} ${n === 1 ? 'Verb' : 'Verben'}`,
		tenseCount: (n) => `${n} ${n === 1 ? 'Zeitform' : 'Zeitformen'}`
	},
	// "er/sie/es" accepts any one pronoun; case is ignored, so "sie" covers "Sie"
	extractConjugation: extractAfterPerson
};
