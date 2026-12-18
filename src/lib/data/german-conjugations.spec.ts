import { describe, it, expect } from 'vitest';
import { germanModule } from './german-conjugations';
import { buildPool, validateAnswer } from '#lib/verbs.js';

const map = germanModule.conjugationMap;
const entry = (verb: string, tense: string, p: number) =>
	map.get(`${verb}:${tense}:${germanModule.PERSON_LABELS[p]}`);
const form = (verb: string, tense: string, p: number) => entry(verb, tense, p)?.conjugation;
const accepts = (answer: string, verb: string, tense: string, p: number) =>
	validateAnswer(answer, verb, tense, germanModule.PERSON_LABELS[p], germanModule);

describe('German conjugation map', () => {
	it('creates 1800 entries (30 × 10 × 6)', () => {
		expect(map.size).toBe(1800);
		expect(germanModule.VERB_LIST).toHaveLength(30);
		expect(germanModule.TENSE_LIST).toHaveLength(10);
	});

	it('defaults to 25 verbs and 5 tenses', () => {
		expect(germanModule.DEFAULT_VERBS).toHaveLength(25);
		expect(germanModule.DEFAULT_TENSES).toHaveLength(5);
	});

	it('writes every form in lowercase German letters and spaces', () => {
		const bad = [...map.values()]
			.flatMap((e) => [e.conjugation, ...(e.alternatives ?? [])])
			.filter((f) => f !== '' && !/^[a-zäöüß]+( [a-zäöüß]+)*$/u.test(f));
		expect(bad).toEqual([]);
	});
});

// Spot checks against en.wiktionary.org's German conjugation tables
// (every irregular, one verb per strong pattern, the separable verbs).
const checks: [string, string, number, string][] = [
	// sein, haben, werden
	['sein', 'Präsens', 4, 'seid'],
	['sein', 'Präteritum', 4, 'wart'],
	['sein', 'Perfekt', 0, 'bin gewesen'],
	['sein', 'Konjunktiv I', 2, 'sei'],
	['sein', 'Konjunktiv I', 3, 'seien'],
	['sein', 'Konjunktiv II', 1, 'wärst'],
	['sein', 'Imperativ', 4, 'seid'],
	['sein', 'Imperativ', 5, 'seien'],
	['haben', 'Präsens', 1, 'hast'],
	['haben', 'Plusquamperfekt', 3, 'hatten gehabt'],
	['haben', 'Konjunktiv II', 2, 'hätte'],
	['werden', 'Präsens', 2, 'wird'],
	['werden', 'Präteritum', 0, 'wurde'],
	['werden', 'Perfekt', 2, 'ist geworden'],
	['werden', 'Futur I', 1, 'wirst werden'],
	// Modals and wissen
	['können', 'Präsens', 0, 'kann'],
	['können', 'Präsens', 4, 'könnt'],
	['können', 'Konjunktiv II', 0, 'könnte'],
	['müssen', 'Präteritum', 1, 'musstest'],
	['wollen', 'Präsens', 2, 'will'],
	['wollen', 'Konjunktiv II', 3, 'wollten'],
	['dürfen', 'Präsens', 1, 'darfst'],
	['mögen', 'Konjunktiv II', 0, 'möchte'],
	['mögen', 'Perfekt', 0, 'habe gemocht'],
	['wissen', 'Präsens', 0, 'weiß'],
	['wissen', 'Konjunktiv II', 3, 'wüssten'],
	['wissen', 'Konjunktiv I', 1, 'wissest'],
	// Weak verbs
	['machen', 'Präsens', 2, 'macht'],
	['machen', 'Präteritum', 4, 'machtet'],
	['machen', 'Futur II', 0, 'werde gemacht haben'],
	['machen', 'Konjunktiv II (würde)', 3, 'würden machen'],
	['machen', 'Imperativ', 1, 'mach'],
	['arbeiten', 'Präsens', 1, 'arbeitest'],
	['arbeiten', 'Präteritum', 0, 'arbeitete'],
	['arbeiten', 'Imperativ', 1, 'arbeite'],
	['studieren', 'Perfekt', 0, 'habe studiert'],
	// Strong verbs
	['gehen', 'Präteritum', 1, 'gingst'],
	['gehen', 'Perfekt', 3, 'sind gegangen'],
	['gehen', 'Futur II', 2, 'wird gegangen sein'],
	['gehen', 'Konjunktiv II', 0, 'ginge'],
	['kommen', 'Konjunktiv II', 2, 'käme'],
	['sehen', 'Präsens', 2, 'sieht'],
	['sehen', 'Imperativ', 1, 'sieh'],
	['geben', 'Präsens', 1, 'gibst'],
	['geben', 'Imperativ', 1, 'gib'],
	['geben', 'Konjunktiv II', 3, 'gäben'],
	['nehmen', 'Präsens', 2, 'nimmt'],
	['nehmen', 'Imperativ', 4, 'nehmt'],
	['essen', 'Präsens', 1, 'isst'],
	['essen', 'Präteritum', 1, 'aßest'],
	['essen', 'Konjunktiv II', 0, 'äße'],
	['essen', 'Imperativ', 1, 'iss'],
	['sprechen', 'Imperativ', 1, 'sprich'],
	['sprechen', 'Konjunktiv II', 0, 'spräche'],
	['lesen', 'Präsens', 2, 'liest'],
	['lesen', 'Imperativ', 1, 'lies'],
	['fahren', 'Präsens', 1, 'fährst'],
	['fahren', 'Präsens', 4, 'fahrt'],
	['fahren', 'Perfekt', 0, 'bin gefahren'],
	['fahren', 'Konjunktiv II', 0, 'führe'],
	['schlafen', 'Präsens', 2, 'schläft'],
	['finden', 'Präsens', 2, 'findet'],
	['finden', 'Präteritum', 1, 'fandest'],
	['finden', 'Präteritum', 4, 'fandet'],
	['bleiben', 'Perfekt', 0, 'bin geblieben'],
	// Mixed verbs
	['denken', 'Präteritum', 0, 'dachte'],
	['denken', 'Konjunktiv II', 0, 'dächte'],
	['bringen', 'Perfekt', 2, 'hat gebracht'],
	// Inseparable and separable prefixes
	['verstehen', 'Perfekt', 0, 'habe verstanden'],
	['verstehen', 'Konjunktiv II', 0, 'verstünde'],
	['aufstehen', 'Präsens', 0, 'stehe auf'],
	['aufstehen', 'Präteritum', 2, 'stand auf'],
	['aufstehen', 'Perfekt', 0, 'bin aufgestanden'],
	['aufstehen', 'Futur I', 0, 'werde aufstehen'],
	['aufstehen', 'Konjunktiv II', 0, 'stünde auf'],
	['aufstehen', 'Imperativ', 1, 'steh auf'],
	['aufstehen', 'Imperativ', 5, 'stehen auf'],
	['anrufen', 'Präsens', 1, 'rufst an'],
	['anrufen', 'Perfekt', 2, 'hat angerufen'],
	['anrufen', 'Konjunktiv II (würde)', 0, 'würde anrufen'],
	['anrufen', 'Konjunktiv I', 2, 'rufe an']
];

describe('German forms', () => {
	it.each(checks)('%s · %s · person %i is "%s"', (verb, tense, p, expected) => {
		expect(form(verb, tense, p)).toBe(expected);
	});
});

describe('German alternatives', () => {
	it.each([
		['du mache', 'machen', 'Imperativ', 1],
		['du steh auf', 'aufstehen', 'Imperativ', 1],
		['du stehe auf', 'aufstehen', 'Imperativ', 1],
		['ich stände auf', 'aufstehen', 'Konjunktiv II', 0],
		['du kämst', 'kommen', 'Konjunktiv II', 1],
		['du kämest', 'kommen', 'Konjunktiv II', 1],
		['ich habe gefahren', 'fahren', 'Perfekt', 0],
		['ich werde gefahren haben', 'fahren', 'Futur II', 0],
		['du aßt', 'essen', 'Präteritum', 1],
		['Sie wären', 'sein', 'Konjunktiv II', 5],
		['es ist', 'sein', 'Präsens', 2],
		['Sie gehen', 'gehen', 'Imperativ', 5]
	] as const)('accepts "%s"', (answer, verb, tense, p) => {
		expect(accepts(answer, verb, tense, p)).toBe(true);
	});

	it.each([
		['du fahrst', 'fahren', 'Präsens', 1],
		['ich weiss', 'wissen', 'Präsens', 0],
		['ich auf stehe', 'aufstehen', 'Präsens', 0],
		['ich aufstehe', 'aufstehen', 'Präsens', 0],
		['ich habe gegangen', 'gehen', 'Perfekt', 0],
		['ich habe aufgestanden', 'aufstehen', 'Perfekt', 0]
	] as const)('rejects "%s"', (answer, verb, tense, p) => {
		expect(accepts(answer, verb, tense, p)).toBe(false);
	});
});

describe('German imperative', () => {
	it('asks du, ihr and Sie, and nothing for modals or wissen', () => {
		const pool = buildPool(['machen', 'können', 'wissen'], ['Imperativ'], {}, germanModule);
		expect(pool.map((c) => `${c.verb}:${c.personIndex}`)).toEqual([
			'machen:1',
			'machen:4',
			'machen:5'
		]);
	});
});

describe('German English hints', () => {
	it.each([
		['machen', 'Präsens', 2, 'he/she/it makes'],
		['sein', 'Präteritum', 4, 'you all were'],
		['können', 'Präsens', 0, 'I am able to'],
		['dürfen', 'Perfekt', 2, 'he/she/it has been allowed to'],
		['gehen', 'Futur II', 3, 'we will have gone'],
		['gehen', 'Konjunktiv II (würde)', 0, 'I would go'],
		['sagen', 'Konjunktiv I', 2, '(reported) he/she/it says'],
		['aufstehen', 'Imperativ', 1, 'get up!'],
		['gehen', 'Imperativ', 5, '(formal) go!']
	] as const)('%s · %s · person %i reads "%s"', (verb, tense, p, expected) => {
		expect(entry(verb, tense, p)?.translation).toBe(expected);
	});
});
