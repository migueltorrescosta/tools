import type { LanguageModule, ConjugationMap } from './language-registry';
import { extractAfterPerson } from '../verbs';

// ─── Greek Data (Standard Modern Greek, monotonic) ────────────────────────────
//
// Forms checked against the conjugation tables on en.wiktionary.org (Greek).
// A cell is written "canonical|alternative|…": the card shows the first form,
// and the others (common spoken variants such as -ουνε, -ανε) also count.
// '' marks a slot that does not exist and is never asked.

const ALL_PERSONS = [
	'εγώ',
	'εσύ',
	'αυτός/αυτή/αυτό',
	'εμείς',
	'εσείς',
	'αυτοί/αυτές/αυτά'
] as const;

const ALL_TENSES = [
	'ενεστώτας',
	'παρατατικός',
	'αόριστος',
	'εξακολουθητικός μέλλοντας',
	'στιγμιαίος μέλλοντας',
	'παρακείμενος',
	'υπερσυντέλικος',
	'συντελεσμένος μέλλοντας',
	'υποτακτική ενεστώτα',
	'υποτακτική αορίστου',
	'εξακολουθητική προστακτική',
	'στιγμιαία προστακτική',
	'μετοχή'
] as const;

type Tense = (typeof ALL_TENSES)[number];

/** Six cells, one per person in ALL_PERSONS order. */
type Forms = readonly [string, string, string, string, string, string];

interface EnVerbInfo {
	base: string;
	third: string;
	past: string;
	pp: string;
	ing: string;
	/** Stative verb: no "-ing" continuous in the hints ("I knew", not "I was knowing"). */
	stative?: boolean;
}

interface VerbSpec {
	pres: Forms;
	impf: Forms;
	/** Perfective forms; null for verbs with no perfective aspect (είμαι, έχω, ξέρω). */
	aor: Forms | null;
	/** Dependent (aorist subjunctive) forms, used after θα and να. */
	dep: Forms | null;
	/** The "απαρέμφατο" used in the perfect tenses (έχω γράψει). */
	inf: string | null;
	/** Imperatives, [εσύ, εσείς]; null when the verb has none in that aspect. */
	impCont: readonly [string, string] | null;
	impPerf: readonly [string, string] | null;
	/** Active participle in -οντας/-ώντας; null for verbs without one (deponents). */
	part: string | null;
	en: EnVerbInfo;
}

// ─── Ending helpers ───────────────────────────────────────────────────────────

/** Class A present or dependent: γράφ → γράφω, γράφεις, … γράφουν|γράφουνε. */
function a(stem: string): Forms {
	return [
		stem + 'ω',
		stem + 'εις',
		stem + 'ει',
		stem + 'ουμε',
		stem + 'ετε',
		`${stem}ουν|${stem}ουνε`
	];
}

/**
 * Past in -α (imperfect or aorist), stressed on the antepenult: the augmented
 * stem for the singular and 3pl (έγραψ), the plain one for 1pl/2pl (γράψ).
 */
function past(aug: string, plain: string): Forms {
	return [aug + 'α', aug + 'ες', aug + 'ε', plain + 'αμε', plain + 'ατε', `${aug}αν|${plain}ανε`];
}

/** Imperfect of contracted verbs: μιλ → μιλούσα, … μιλούσαν|μιλούσανε. */
function impfB(stem: string): Forms {
	return [
		stem + 'ούσα',
		stem + 'ούσες',
		stem + 'ούσε',
		stem + 'ούσαμε',
		stem + 'ούσατε',
		`${stem}ούσαν|${stem}ούσανε`
	];
}

/** Class B1 present (-άω/-ώ); `lemma1sg` puts the verb's own 1sg first. */
function b1(stem: string, lemmaInAo: boolean): Forms {
	const first = lemmaInAo ? `${stem}άω|${stem}ώ` : `${stem}ώ|${stem}άω`;
	const third = lemmaInAo ? `${stem}άει|${stem}ά` : `${stem}ά|${stem}άει`;
	const plural = lemmaInAo
		? `${stem}άνε|${stem}ούν|${stem}ούνε`
		: `${stem}ούν|${stem}ούνε|${stem}άνε`;
	return [first, stem + 'άς', third, `${stem}άμε|${stem}ούμε`, stem + 'άτε', plural];
}

/** Class B2 present: μπορ → μπορώ, μπορείς, … μπορούν|μπορούνε. */
function b2(stem: string): Forms {
	return [
		stem + 'ώ',
		stem + 'είς',
		stem + 'εί',
		stem + 'ούμε',
		stem + 'είτε',
		`${stem}ούν|${stem}ούνε`
	];
}

/** Dependent with stressed endings: δ → δω, δεις, δει, δούμε, δείτε, δουν|δούνε. */
function depStressed(stem: string): Forms {
	return [
		stem + 'ω',
		stem + 'εις',
		stem + 'ει',
		stem + 'ούμε',
		stem + 'είτε',
		`${stem}ουν|${stem}ούνε`
	];
}

/** Deponent present in -ομαι: έρχ/ερχ → έρχομαι, … ερχόμαστε, … έρχονται. */
function depPres(stressed: string, plain: string): Forms {
	return [
		stressed + 'ομαι',
		stressed + 'εσαι',
		stressed + 'εται',
		plain + 'όμαστε',
		stressed + 'εστε',
		stressed + 'ονται'
	];
}

/** Deponent imperfect in -όμουν: ερχ/έρχ → ερχόμουν, … έρχονταν. */
function depImpf(plain: string, stressed: string): Forms {
	return [
		`${plain}όμουν|${plain}όμουνα`,
		`${plain}όσουν|${plain}όσουνα`,
		`${plain}όταν|${plain}ότανε`,
		plain + 'όμασταν',
		plain + 'όσασταν',
		`${stressed}ονταν|${plain}όντουσαν`
	];
}

/** Passive aorist in -ηκα: θυμήθ/θυμηθ → θυμήθηκα, … θυμηθήκαμε, … */
function aorPass(stressed: string, plain: string): Forms {
	return [
		stressed + 'ηκα',
		stressed + 'ηκες',
		stressed + 'ηκε',
		plain + 'ήκαμε',
		plain + 'ήκατε',
		`${stressed}ηκαν|${plain}ήκανε`
	];
}

// ─── Verbs ────────────────────────────────────────────────────────────────────

const VERBS = {
	είμαι: {
		pres: ['είμαι', 'είσαι', 'είναι', 'είμαστε', 'είστε|είσαστε', 'είναι'],
		impf: [
			'ήμουν|ήμουνα',
			'ήσουν|ήσουνα',
			'ήταν|ήτανε',
			'ήμασταν|ήμαστε',
			'ήσασταν|ήσαστε',
			'ήταν|ήτανε'
		],
		aor: null,
		dep: null,
		inf: null,
		impCont: null,
		impPerf: null,
		part: 'όντας',
		en: { base: 'be', third: 'is', past: 'was', pp: 'been', ing: 'being', stative: true }
	},
	έχω: {
		pres: a('έχ'),
		impf: ['είχα', 'είχες', 'είχε', 'είχαμε', 'είχατε', 'είχαν|είχανε'],
		aor: null,
		dep: null,
		inf: null,
		impCont: ['έχε', 'έχετε'],
		impPerf: null,
		part: 'έχοντας',
		en: { base: 'have', third: 'has', past: 'had', pp: 'had', ing: 'having', stative: true }
	},
	κάνω: {
		pres: a('κάν'),
		impf: past('έκαν', 'κάν'),
		aor: past('έκαν', 'κάν'),
		dep: a('κάν'),
		inf: 'κάνει',
		impCont: ['κάνε', 'κάνετε'],
		impPerf: ['κάνε', 'κάντε'],
		part: 'κάνοντας',
		en: { base: 'do', third: 'does', past: 'did', pp: 'done', ing: 'doing' }
	},
	λέω: {
		pres: ['λέω', 'λες', 'λέει', 'λέμε', 'λέτε', 'λένε|λεν'],
		impf: past('έλεγ', 'λέγ'),
		aor: past('είπ', 'είπ'),
		dep: depStressed('π'),
		inf: 'πει',
		impCont: ['λέγε', 'λέγετε'],
		impPerf: ['πες', 'πείτε|πέστε'],
		part: 'λέγοντας',
		en: { base: 'say', third: 'says', past: 'said', pp: 'said', ing: 'saying' }
	},
	πάω: {
		pres: ['πάω', 'πας', 'πάει', 'πάμε', 'πάτε', 'πάνε'],
		impf: past('πήγαιν', 'πηγαίν'),
		aor: past('πήγ', 'πήγ'),
		dep: ['πάω', 'πας', 'πάει', 'πάμε', 'πάτε', 'πάνε'],
		inf: 'πάει',
		impCont: ['πήγαινε', 'πηγαίνετε'],
		impPerf: null,
		part: 'πηγαίνοντας',
		en: { base: 'go', third: 'goes', past: 'went', pp: 'gone', ing: 'going' }
	},
	έρχομαι: {
		pres: depPres('έρχ', 'ερχ'),
		impf: depImpf('ερχ', 'έρχ'),
		aor: past('ήρθ', 'ήρθ'),
		dep: a('έρθ'),
		inf: 'έρθει',
		impCont: null,
		impPerf: ['έλα', 'ελάτε'],
		part: null,
		en: { base: 'come', third: 'comes', past: 'came', pp: 'come', ing: 'coming' }
	},
	βλέπω: {
		pres: a('βλέπ'),
		impf: past('έβλεπ', 'βλέπ'),
		aor: past('είδ', 'είδ'),
		dep: depStressed('δ'),
		inf: 'δει',
		impCont: ['βλέπε', 'βλέπετε'],
		impPerf: ['δες', 'δείτε'],
		part: 'βλέποντας',
		en: { base: 'see', third: 'sees', past: 'saw', pp: 'seen', ing: 'seeing' }
	},
	τρώω: {
		pres: ['τρώω', 'τρως', 'τρώει', 'τρώμε', 'τρώτε', 'τρώνε'],
		impf: past('έτρωγ', 'τρώγ'),
		aor: past('έφαγ', 'φάγ'),
		dep: ['φάω', 'φας', 'φάει', 'φάμε', 'φάτε', 'φάνε'],
		inf: 'φάει',
		impCont: ['τρώγε', 'τρώτε'],
		impPerf: ['φάε', 'φάτε'],
		part: 'τρώγοντας',
		en: { base: 'eat', third: 'eats', past: 'ate', pp: 'eaten', ing: 'eating' }
	},
	ακούω: {
		pres: ['ακούω', 'ακούς', 'ακούει', 'ακούμε', 'ακούτε', 'ακούν|ακούνε'],
		impf: past('άκουγ', 'ακούγ'),
		aor: past('άκουσ', 'ακούσ'),
		dep: a('ακούσ'),
		inf: 'ακούσει',
		impCont: ['άκου', 'ακούτε'],
		impPerf: ['άκουσε', 'ακούστε'],
		part: 'ακούγοντας',
		en: { base: 'hear', third: 'hears', past: 'heard', pp: 'heard', ing: 'hearing' }
	},
	δίνω: {
		pres: a('δίν'),
		impf: past('έδιν', 'δίν'),
		aor: past('έδωσ', 'δώσ'),
		dep: a('δώσ'),
		inf: 'δώσει',
		impCont: ['δίνε', 'δίνετε'],
		impPerf: ['δώσε', 'δώστε'],
		part: 'δίνοντας',
		en: { base: 'give', third: 'gives', past: 'gave', pp: 'given', ing: 'giving' }
	},
	παίρνω: {
		pres: a('παίρν'),
		impf: past('έπαιρν', 'παίρν'),
		aor: past('πήρ', 'πήρ'),
		dep: a('πάρ'),
		inf: 'πάρει',
		impCont: ['παίρνε', 'παίρνετε'],
		impPerf: ['πάρε', 'πάρτε'],
		part: 'παίρνοντας',
		en: { base: 'take', third: 'takes', past: 'took', pp: 'taken', ing: 'taking' }
	},
	βρίσκω: {
		pres: a('βρίσκ'),
		impf: past('έβρισκ', 'βρίσκ'),
		aor: past('βρήκ', 'βρήκ'),
		dep: depStressed('βρ'),
		inf: 'βρει',
		impCont: ['βρίσκε', 'βρίσκετε'],
		impPerf: ['βρες', 'βρείτε'],
		part: 'βρίσκοντας',
		en: { base: 'find', third: 'finds', past: 'found', pp: 'found', ing: 'finding' }
	},
	ξέρω: {
		pres: a('ξέρ'),
		impf: past('ήξερ', 'ξέρ'),
		aor: null,
		dep: null,
		inf: null,
		impCont: null,
		impPerf: null,
		part: 'ξέροντας',
		en: { base: 'know', third: 'knows', past: 'knew', pp: 'known', ing: 'knowing', stative: true }
	},
	θέλω: {
		pres: a('θέλ'),
		impf: past('ήθελ', 'θέλ'),
		aor: past('θέλησ', 'θελήσ'),
		dep: a('θελήσ'),
		inf: 'θελήσει',
		impCont: null,
		impPerf: null,
		part: 'θέλοντας',
		en: {
			base: 'want',
			third: 'wants',
			past: 'wanted',
			pp: 'wanted',
			ing: 'wanting',
			stative: true
		}
	},
	μπορώ: {
		pres: b2('μπορ'),
		impf: impfB('μπορ'),
		aor: past('μπόρεσ', 'μπορέσ'),
		dep: a('μπορέσ'),
		inf: 'μπορέσει',
		impCont: null,
		impPerf: null,
		part: 'μπορώντας',
		en: {
			base: 'can',
			third: 'can',
			past: 'could',
			pp: 'been able',
			ing: 'being able',
			stative: true
		}
	},
	γράφω: {
		pres: a('γράφ'),
		impf: past('έγραφ', 'γράφ'),
		aor: past('έγραψ', 'γράψ'),
		dep: a('γράψ'),
		inf: 'γράψει',
		impCont: ['γράφε', 'γράφετε'],
		impPerf: ['γράψε', 'γράψτε'],
		part: 'γράφοντας',
		en: { base: 'write', third: 'writes', past: 'wrote', pp: 'written', ing: 'writing' }
	},
	διαβάζω: {
		pres: a('διαβάζ'),
		impf: past('διάβαζ', 'διαβάζ'),
		aor: past('διάβασ', 'διαβάσ'),
		dep: a('διαβάσ'),
		inf: 'διαβάσει',
		impCont: ['διάβαζε', 'διαβάζετε'],
		impPerf: ['διάβασε', 'διαβάστε'],
		part: 'διαβάζοντας',
		en: { base: 'read', third: 'reads', past: 'read', pp: 'read', ing: 'reading' }
	},
	δουλεύω: {
		pres: a('δουλεύ'),
		impf: past('δούλευ', 'δουλεύ'),
		aor: past('δούλεψ', 'δουλέψ'),
		dep: a('δουλέψ'),
		inf: 'δουλέψει',
		impCont: ['δούλευε', 'δουλεύετε'],
		impPerf: ['δούλεψε', 'δουλέψτε'],
		part: 'δουλεύοντας',
		en: { base: 'work', third: 'works', past: 'worked', pp: 'worked', ing: 'working' }
	},
	μιλάω: {
		pres: b1('μιλ', true),
		impf: impfB('μιλ'),
		aor: past('μίλησ', 'μιλήσ'),
		dep: a('μιλήσ'),
		inf: 'μιλήσει',
		impCont: ['μίλα', 'μιλάτε'],
		impPerf: ['μίλησε', 'μιλήστε'],
		part: 'μιλώντας',
		en: { base: 'speak', third: 'speaks', past: 'spoke', pp: 'spoken', ing: 'speaking' }
	},
	αγαπώ: {
		pres: b1('αγαπ', false),
		impf: impfB('αγαπ'),
		aor: past('αγάπησ', 'αγαπήσ'),
		dep: a('αγαπήσ'),
		inf: 'αγαπήσει',
		impCont: ['αγάπα', 'αγαπάτε'],
		impPerf: ['αγάπησε', 'αγαπήστε'],
		part: 'αγαπώντας',
		en: { base: 'love', third: 'loves', past: 'loved', pp: 'loved', ing: 'loving' }
	},
	ζω: {
		pres: ['ζω', 'ζεις', 'ζει', 'ζούμε', 'ζείτε', 'ζουν|ζούνε'],
		impf: impfB('ζ'),
		aor: past('έζησ', 'ζήσ'),
		dep: a('ζήσ'),
		inf: 'ζήσει',
		impCont: null,
		impPerf: ['ζήσε', 'ζήστε'],
		part: 'ζώντας',
		en: { base: 'live', third: 'lives', past: 'lived', pp: 'lived', ing: 'living' }
	},
	τηλεφωνώ: {
		pres: b2('τηλεφων'),
		impf: impfB('τηλεφων'),
		aor: past('τηλεφώνησ', 'τηλεφωνήσ'),
		dep: a('τηλεφωνήσ'),
		inf: 'τηλεφωνήσει',
		impCont: null,
		impPerf: ['τηλεφώνησε', 'τηλεφωνήστε'],
		part: 'τηλεφωνώντας',
		en: { base: 'call', third: 'calls', past: 'called', pp: 'called', ing: 'calling' }
	},
	πίνω: {
		pres: a('πίν'),
		impf: past('έπιν', 'πίν'),
		aor: past('ήπι', 'ήπι'),
		dep: depStressed('πι'),
		inf: 'πιει',
		impCont: ['πίνε', 'πίνετε'],
		impPerf: ['πιες', 'πιείτε'],
		part: 'πίνοντας',
		en: { base: 'drink', third: 'drinks', past: 'drank', pp: 'drunk', ing: 'drinking' }
	},
	φεύγω: {
		pres: a('φεύγ'),
		impf: past('έφευγ', 'φεύγ'),
		aor: past('έφυγ', 'φύγ'),
		dep: a('φύγ'),
		inf: 'φύγει',
		impCont: ['φεύγε', 'φεύγετε'],
		impPerf: ['φύγε', 'φύγετε'],
		part: 'φεύγοντας',
		en: { base: 'leave', third: 'leaves', past: 'left', pp: 'left', ing: 'leaving' }
	},
	μένω: {
		pres: a('μέν'),
		impf: past('έμεν', 'μέν'),
		aor: past('έμειν', 'μείν'),
		dep: a('μείν'),
		inf: 'μείνει',
		impCont: ['μένε', 'μένετε'],
		impPerf: ['μείνε', 'μείνετε'],
		part: 'μένοντας',
		en: { base: 'stay', third: 'stays', past: 'stayed', pp: 'stayed', ing: 'staying' }
	},
	βάζω: {
		pres: a('βάζ'),
		impf: past('έβαζ', 'βάζ'),
		aor: past('έβαλ', 'βάλ'),
		dep: a('βάλ'),
		inf: 'βάλει',
		impCont: ['βάζε', 'βάζετε'],
		impPerf: ['βάλε', 'βάλτε'],
		part: 'βάζοντας',
		en: { base: 'put', third: 'puts', past: 'put', pp: 'put', ing: 'putting' }
	},
	βγαίνω: {
		pres: a('βγαίν'),
		impf: past('έβγαιν', 'βγαίν'),
		aor: past('βγήκ', 'βγήκ'),
		dep: depStressed('βγ'),
		inf: 'βγει',
		impCont: ['βγαίνε', 'βγαίνετε'],
		impPerf: ['βγες', 'βγείτε'],
		part: 'βγαίνοντας',
		en: { base: 'go out', third: 'goes out', past: 'went out', pp: 'gone out', ing: 'going out' }
	},
	κάθομαι: {
		pres: depPres('κάθ', 'καθ'),
		impf: depImpf('καθ', 'κάθ'),
		aor: past('κάθισ', 'καθίσ'),
		dep: a('καθίσ'),
		inf: 'καθίσει',
		impCont: null,
		impPerf: ['κάθισε', 'καθίστε'],
		part: null,
		en: { base: 'sit', third: 'sits', past: 'sat', pp: 'sat', ing: 'sitting' }
	},
	θυμάμαι: {
		pres: ['θυμάμαι', 'θυμάσαι', 'θυμάται', 'θυμόμαστε', 'θυμάστε', 'θυμούνται'],
		impf: [
			'θυμόμουν|θυμόμουνα',
			'θυμόσουν|θυμόσουνα',
			'θυμόταν|θυμότανε',
			'θυμόμασταν',
			'θυμόσασταν',
			'θυμούνταν|θυμόντουσαν'
		],
		aor: aorPass('θυμήθ', 'θυμηθ'),
		dep: ['θυμηθώ', 'θυμηθείς', 'θυμηθεί', 'θυμηθούμε', 'θυμηθείτε', 'θυμηθούν|θυμηθούνε'],
		inf: 'θυμηθεί',
		impCont: null,
		impPerf: ['θυμήσου', 'θυμηθείτε'],
		part: null,
		en: {
			base: 'remember',
			third: 'remembers',
			past: 'remembered',
			pp: 'remembered',
			ing: 'remembering'
		}
	},
	γίνομαι: {
		pres: depPres('γίν', 'γιν'),
		impf: depImpf('γιν', 'γίν'),
		aor: past('έγιν', 'γίν'),
		dep: a('γίν'),
		inf: 'γίνει',
		impCont: null,
		impPerf: ['γίνε', 'γίνετε'],
		part: null,
		en: { base: 'become', third: 'becomes', past: 'became', pp: 'become', ing: 'becoming' }
	}
} satisfies Record<string, VerbSpec>;

type Verb = keyof typeof VERBS;

const ALL_VERBS = Object.keys(VERBS) as Verb[];

// ─── Cells ────────────────────────────────────────────────────────────────────

/** Apply `f` to every variant of every cell. */
function eachVariant(forms: Forms, f: (variant: string) => string): Forms {
	return forms.map((cell) => cell.split('|').map(f).join('|')) as unknown as Forms;
}

/** Put a particle before every variant of a cell: θα + γράφω|γράφουνε. */
function withParticle(particle: string, forms: Forms | null): Forms | null {
	return forms && eachVariant(forms, (v) => `${particle} ${v}`);
}

/** Perfect tenses: every variant of the auxiliary + the απαρέμφατο (έχω γράψει). */
function perfect(aux: Forms, inf: string | null): Forms | null {
	return inf ? eachVariant(aux, (v) => `${v} ${inf}`) : null;
}

/** Imperatives exist only for εσύ and εσείς. */
function imperative(forms: readonly [string, string] | null): Forms | null {
	return forms ? ['', forms[0], '', '', forms[1], ''] : null;
}

function cellsFor(verb: Verb, tense: Tense): Forms | null {
	const v: VerbSpec = VERBS[verb];
	const have = VERBS.έχω;
	switch (tense) {
		case 'ενεστώτας':
			return v.pres;
		case 'παρατατικός':
			return v.impf;
		case 'αόριστος':
			return v.aor;
		case 'εξακολουθητικός μέλλοντας':
			return withParticle('θα', v.pres);
		case 'στιγμιαίος μέλλοντας':
			return withParticle('θα', v.dep);
		case 'παρακείμενος':
			return perfect(have.pres, v.inf);
		case 'υπερσυντέλικος':
			return perfect(have.impf, v.inf);
		case 'συντελεσμένος μέλλοντας':
			return withParticle('θα', perfect(have.pres, v.inf));
		case 'υποτακτική ενεστώτα':
			return withParticle('να', v.pres);
		case 'υποτακτική αορίστου':
			return withParticle('να', v.dep);
		case 'εξακολουθητική προστακτική':
			return imperative(v.impCont);
		case 'στιγμιαία προστακτική':
			return imperative(v.impPerf);
		case 'μετοχή':
			return v.part ? [v.part, v.part, v.part, v.part, v.part, v.part] : null;
	}
}

// ─── English hints ────────────────────────────────────────────────────────────

const EN_PRONOUN = ['I', 'you', 'he/she/it', 'we', 'you all', 'they'] as const;
const EN_BE_PRESENT = ['am', 'are', 'is', 'are', 'are', 'are'] as const;
const EN_BE_PAST = ['was', 'were', 'was', 'were', 'were', 'were'] as const;

function enTranslate(verb: Verb, tense: Tense, p: number): string {
	const info: EnVerbInfo = VERBS[verb].en;
	const pro = EN_PRONOUN[p];
	// "will can" is not English
	const bare = verb === 'μπορώ' ? 'be able to' : info.base;
	const third = p === 2;
	switch (tense) {
		case 'ενεστώτας':
			if (verb === 'είμαι') return `${pro} ${EN_BE_PRESENT[p]}`;
			return `${pro} ${third ? info.third : info.base}`;
		case 'παρατατικός':
			if (verb === 'είμαι') return `${pro} ${EN_BE_PAST[p]}`;
			if (info.stative) return `${pro} ${info.past}`;
			return `${pro} ${EN_BE_PAST[p]} ${info.ing}`;
		case 'αόριστος':
			return `${pro} ${info.past}`;
		case 'εξακολουθητικός μέλλοντας':
			if (info.stative) return `${pro} will ${bare}`;
			return `${pro} will be ${info.ing}`;
		case 'στιγμιαίος μέλλοντας':
			return `${pro} will ${bare}`;
		case 'παρακείμενος':
			return `${pro} ${third ? 'has' : 'have'} ${info.pp}`;
		case 'υπερσυντέλικος':
			return `${pro} had ${info.pp}`;
		case 'συντελεσμένος μέλλοντας':
			return `${pro} will have ${info.pp}`;
		case 'υποτακτική ενεστώτα':
			return `(that) ${pro} ${info.base} (ongoing)`;
		case 'υποτακτική αορίστου':
			return `(that) ${pro} ${info.base} (once)`;
		case 'εξακολουθητική προστακτική':
			if (p === 1) return `keep ${info.ing}!`;
			if (p === 4) return `(you all) keep ${info.ing}!`;
			return `(${pro}) —`;
		case 'στιγμιαία προστακτική':
			if (p === 1) return `${info.base}!`;
			if (p === 4) return `(you all) ${info.base}!`;
			return `(${pro}) —`;
		case 'μετοχή':
			return info.ing;
	}
}

// ─── Build conjugation map ───────────────────────────────────────────────────

export function buildConjugationMap(): ConjugationMap {
	const map: ConjugationMap = new Map();
	for (const verb of ALL_VERBS) {
		for (const tense of ALL_TENSES) {
			const cells = cellsFor(verb, tense);
			ALL_PERSONS.forEach((person, p) => {
				const [conjugation, ...alternatives] = (cells?.[p] ?? '').split('|');
				map.set(`${verb}:${tense}:${person}`, {
					verb,
					tense,
					person,
					conjugation,
					...(alternatives.length > 0 && { alternatives }),
					translation: enTranslate(verb, tense, p)
				});
			});
		}
	}
	return map;
}

export const conjugationMap: ConjugationMap = buildConjugationMap();

// ─── Default selections ──────────────────────────────────────────────────────

const LESS_COMMON: Verb[] = ['τηλεφωνώ', 'βγαίνω', 'κάθομαι', 'θυμάμαι', 'γίνομαι'];

const DEFAULT_VERBS_EL: string[] = ALL_VERBS.filter((v) => !LESS_COMMON.includes(v));

const DEFAULT_TENSES_EL: string[] = [
	'ενεστώτας',
	'παρατατικός',
	'αόριστος',
	'στιγμιαίος μέλλοντας',
	'υποτακτική αορίστου'
];

// ─── Greek LanguageModule ────────────────────────────────────────────────────

export const greekModule: LanguageModule = {
	id: 'greek',
	flag: '🇬🇷',
	name: 'Greek',
	displayName: 'Ελληνικά',
	VERB_LIST: ALL_VERBS,
	TENSE_LIST: ALL_TENSES,
	PERSON_LABELS: ALL_PERSONS,
	conjugationMap,
	DEFAULT_VERBS: DEFAULT_VERBS_EL,
	DEFAULT_TENSES: DEFAULT_TENSES_EL,
	ui: {
		locale: 'el',
		language: 'Γλώσσα',
		coverage: 'Κάλυψη',
		accuracy: 'Ακρίβεια',
		conjugation: 'Κλίση',
		history: 'Ιστορικό',
		verb: 'Ρήματα',
		tense: 'Χρόνοι',
		answer: 'Απάντηση',
		toAnswer: 'προς απάντηση',
		typeMissing: 'Γράψε αντωνυμία και τύπο',
		check: 'Έλεγχος',
		correct: 'Σωστό',
		wrong: 'Λάθος',
		notQuite: 'Όχι ακριβώς',
		yourAnswer: 'η απάντησή σου',
		noAttempts: 'Καμία προσπάθεια ακόμα.',
		selectToBegin: 'Διάλεξε τουλάχιστον ένα ρήμα και έναν χρόνο για να ξεκινήσεις.',
		noForms:
			'Αυτοί οι χρόνοι δεν έχουν τύπους για τα ρήματα που διάλεξες. Διάλεξε άλλο ρήμα ή χρόνο.',
		complete: 'Μπράβο, τελείωσες. Ξανά από την αρχή;',
		restart: 'Από την αρχή',
		practice: 'Εξάσκηση',
		verbCount: (n) => `${n} ${n === 1 ? 'ρήμα' : 'ρήματα'}`,
		tenseCount: (n) => `${n} ${n === 1 ? 'χρόνος' : 'χρόνοι'}`
	},
	// "αυτός/αυτή/αυτό" accepts any one pronoun; pronoun accents are optional
	extractConjugation: extractAfterPerson
};
