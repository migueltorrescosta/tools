/** The words: spelling variants of `cuisine` values, their labels, and each country's own cuisine. */

/** Spellings and translations of one value, each merged into the first. */
const VARIANTS: string[][] = [
	['noodle', 'noodles'],
	['burger', 'burgers', 'hamburger', 'hamburgers'],
	['hot_dog', 'hotdog', 'hot_dogs', 'hotdogs'],
	['hotpot', 'hot_pot', '火鍋', '火锅'],
	['dumplings', 'dumpling'],
	['pancake', 'pancakes'],
	['waffle', 'waffles'],
	['crepe', 'crepes', 'crêpe', 'crêpes', 'crêperie', 'creperie'],
	['tacos', 'taco'],
	['burrito', 'burritos'],
	['snack', 'snacks'],
	['salad', 'salads'],
	['wrap', 'wraps'],
	['cookie', 'cookies'],
	['smoothie', 'smoothies'],
	['bowl', 'bowls'],
	['sandwich', 'sandwiches'],
	['donut', 'donuts', 'doughnut', 'doughnuts'],
	['ceviche', 'cevicheria', 'cevichería'],
	['pie', 'pies'],
	['fries', 'french_fries'],
	['friture', 'friterie', 'frituur'],
	['barbecue', 'bbq', 'barbeque'],
	['doner', 'döner', 'doner_kebab', 'döner_kebab', 'donair'],
	['kebab', 'kebap', 'kebabs', 'kabab'],
	['fish_and_chips', 'fish_&_chips'],
	['langos', 'lángos'],
	['açaí', 'açai', 'acai'],
	['health_food', 'healthy', 'healthy_food'],
	['biryani', 'biriyani', 'briyani'],
	['dim_sum', 'dimsum'],
	['pizza', 'pizzas', 'pizzeria'],
	['coffee_shop', 'coffeeshop'],
	['arab', 'arabic'],
	['persian', 'iranian'],
	['nepalese', 'nepali'],
	['filipino', 'philippine', 'pilipino'],
	['cambodian', 'khmer'],
	['burmese', 'myanmar'],
	['argentinian', 'argentine', 'argentinean'],
	['korean', 'korean_food', '한식'],
	['american', 'usa'],
	['portuguese', 'portuguesa'],
	['ramen', 'ラーメン'],
	['yakiniku', '焼肉'],
	['okonomiyaki', 'お好み焼き'],
	['soba', 'そば', '蕎麦'],
	['udon', 'うどん'],
	['tonkatsu', 'とんかつ'],
	['takoyaki', 'たこ焼き'],
	['yakitori', '焼き鳥'],
	['curry', 'カレー'],
	['unagi', 'うなぎ'],
	['sichuan', '川菜', 'szechuan'],
	['gimbap', 'kimbap']
];
const CANONICAL = new Map(VARIANTS.flatMap(([main, ...rest]) => rest.map((v) => [v, main])));

/** The distinct cuisines in one raw value: `Pizza;noodles` gives `pizza` and `noodle`. */
export function splitCuisines(raw: string): string[] {
	const values = raw
		.split(';')
		.map((v) =>
			v
				.trim()
				.toLowerCase()
				.replace(/[\s_-]+/g, '_')
		)
		.filter(Boolean);
	return [...new Set(values.map((v) => CANONICAL.get(v) ?? v))];
}

const LABELS = new Map(
	Object.entries({
		friture: 'Fries shop (friture)',
		heuriger: 'Wine tavern (Heuriger)',
		buschenschank: 'Farm tavern (Buschenschank)',
		italian_pizza: 'Italian-style pizza',
		tex_mex: 'Tex-Mex',
		beef_bowl: 'Beef bowl (gyudon)',
		chifa: 'Chifa (Peruvian-Chinese)',
		steak_house: 'Steakhouse',
		bar_and_grill: 'Bar and grill',
		new_american: 'New American',
		latin_american: 'Latin American',
		middle_eastern: 'Middle Eastern',
		south_indian: 'South Indian',
		north_indian: 'North Indian',
		sri_lankan: 'Sri Lankan',
		hong_kong: 'Hong Kong',
		puerto_rican: 'Puerto Rican',
		costa_rican: 'Costa Rican',
		south_african: 'South African'
	})
);

/** The label without its gloss in brackets, for headlines and the plot. */
export const shortLabel = (id: string): string => cuisineLabel(id).replace(/ \(.*\)$/, '');

export function cuisineLabel(id: string): string {
	const text = LABELS.get(id) ?? id.replace(/_/g, ' ');
	return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Say "the owner cooks from here" without naming a cuisine: shown on their own line, not ranked. */
export const UNNAMED: ReadonlySet<string> = new Set(['regional', 'local']);

/**
 * Each country's own cuisine as OpenStreetMap names it, checked by hand against the values used
 * there on 2026-12-27. Two values count as one where both name the same cooking. The cooking of
 * one region (Bavarian, South Indian) is not listed, so it can still set its country apart. The
 * Gulf states and Jordan are mostly tagged `arab`.
 */
// prettier-ignore
const HOME: Record<string, string> = {
	AE: 'emirati arab', AF: 'afghan', AL: 'albanian', AM: 'armenian', AO: 'angolan',
	AR: 'argentinian', AT: 'austrian', AU: 'australian', AZ: 'azerbaijani azeri', BA: 'bosnian',
	BD: 'bangladeshi bengali', BE: 'belgian', BG: 'bulgarian', BH: 'bahraini arab', BN: 'bruneian',
	BO: 'bolivian', BR: 'brazilian', BY: 'belarusian', BZ: 'belizean', CA: 'canadian', CH: 'swiss',
	CI: 'ivorian', CL: 'chilean', CM: 'cameroonian', CN: 'chinese', CO: 'colombian',
	CR: 'costa_rican', CU: 'cuban', CY: 'cypriot', CZ: 'czech', DE: 'german', DK: 'danish',
	DO: 'dominican', DZ: 'algerian', EC: 'ecuadorian', EE: 'estonian', EG: 'egyptian',
	ES: 'spanish', ET: 'ethiopian', FI: 'finnish', FR: 'french', GB: 'british english',
	GE: 'georgian', GH: 'ghanaian', GR: 'greek', GT: 'guatemalan', HK: 'chinese cantonese hong_kong',
	HN: 'honduran', HR: 'croatian', HU: 'hungarian', ID: 'indonesian', IE: 'irish', IL: 'israeli',
	IN: 'indian', IQ: 'iraqi', IR: 'persian', IS: 'icelandic', IT: 'italian', JM: 'jamaican',
	JO: 'jordanian arab', JP: 'japanese', KE: 'kenyan', KG: 'kyrgyz', KH: 'cambodian',
	KP: 'korean', KR: 'korean', KW: 'kuwaiti arab', KZ: 'kazakh', LA: 'lao laotian',
	LB: 'lebanese', LK: 'sri_lankan', LT: 'lithuanian', LU: 'luxembourgish', LV: 'latvian',
	LY: 'libyan', MA: 'moroccan', MD: 'moldovan', ME: 'montenegrin', MG: 'malagasy',
	MK: 'macedonian', MM: 'burmese', MN: 'mongolian', MO: 'chinese cantonese macanese',
	MT: 'maltese', MU: 'mauritian', MX: 'mexican', MY: 'malaysian malay', MZ: 'mozambican',
	NA: 'namibian', NG: 'nigerian', NI: 'nicaraguan', NL: 'dutch', NO: 'norwegian', NP: 'nepalese',
	NZ: 'new_zealand', OM: 'omani arab', PA: 'panamanian', PE: 'peruvian', PH: 'filipino',
	PK: 'pakistani', PL: 'polish', PT: 'portuguese', PY: 'paraguayan', QA: 'qatari arab',
	RO: 'romanian', RS: 'serbian', RU: 'russian', SA: 'saudi arab', SE: 'swedish',
	SG: 'singaporean', SI: 'slovenian', SK: 'slovak', SN: 'senegalese', SV: 'salvadoran',
	SY: 'syrian', TH: 'thai', TN: 'tunisian', TR: 'turkish', TT: 'trinidadian', TW: 'taiwanese',
	TZ: 'tanzanian swahili', UA: 'ukrainian', UG: 'ugandan', US: 'american', UY: 'uruguayan',
	UZ: 'uzbek', VE: 'venezuelan', VN: 'vietnamese', XK: 'kosovar albanian', ZA: 'south_african',
	ZW: 'zimbabwean'
};

/** The country's own cuisine values; empty for a country not on the list. */
export const homeCuisines = (cc: string): string[] => HOME[cc]?.split(' ') ?? [];

const NAMES: Record<string, string> = {
	HK: 'Hong Kong',
	MO: 'Macau',
	MM: 'Myanmar',
	PS: 'Palestine',
	TR: 'Turkey',
	CI: 'Ivory Coast'
};
const REGION = new Intl.DisplayNames('en', { type: 'region' });
/** The country's English name. */
export const countryName = (cc: string): string => NAMES[cc] ?? REGION.of(cc) ?? cc;

const WITH_THE = new Set(['AE', 'BS', 'DO', 'GB', 'KM', 'MH', 'MV', 'NL', 'PH', 'SB', 'SC', 'US']);
/** The name inside a sentence: "the Netherlands". */
export const inSentence = (cc: string): string =>
	`${WITH_THE.has(cc) ? 'the ' : ''}${countryName(cc)}`;
