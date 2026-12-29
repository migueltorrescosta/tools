import { fold } from './cities.js';
import { readTag, writeTag, type Tag } from './query.js';

/** A kind of place: any of its tags makes a place one. */
export interface Kind {
	/** An id from the list below, or `key=value` for a typed tag. */
	id: string;
	name: string;
	tags: Tag[];
}

/** id | name | tags | other words people use. Vocabulary only: the places come from the server. */
const LIST = `
supermarket|Supermarket|shop=supermarket|grocery groceries food shop store
convenience|Convenience store|shop=convenience|corner shop minimarket mini market kiosk bodega
bakery|Bakery|shop=bakery|bread baker patisserie
pastry|Pastry shop|shop=pastry shop=confectionery|cakes sweets confectionery patisserie
butcher|Butcher|shop=butcher|meat
fishmonger|Fishmonger|shop=seafood|fish shop seafood
greengrocer|Greengrocer|shop=greengrocer|fruit vegetables veg
market|Market|amenity=marketplace|farmers market marketplace food market
organic|Organic shop|organic=only shop=health_food|health food bio
deli|Delicatessen|shop=deli shop=cheese|cheese deli
wine-shop|Wine shop|shop=wine shop=alcohol|liquor off licence bottle shop alcohol
mall|Shopping centre|shop=mall shop=department_store|mall department store
clothes|Clothes shop|shop=clothes|fashion clothing boutique
shoes|Shoe shop|shop=shoes|footwear
bookshop|Bookshop|shop=books|bookstore books
stationery|Stationery shop|shop=stationery|paper pens copy print
electronics|Electronics shop|shop=electronics shop=computer|computer
phone-shop|Phone shop|shop=mobile_phone|mobile cell
hardware|Hardware store|shop=hardware shop=doityourself|diy tools home improvement
furniture|Furniture shop|shop=furniture|homeware
florist|Florist|shop=florist|flowers
garden-centre|Garden centre|shop=garden_centre|plants nursery
pet-shop|Pet shop|shop=pet|pets animals
toy-shop|Toy shop|shop=toys|toys
second-hand|Second-hand shop|shop=second_hand shop=charity|charity thrift vintage used
bike-shop|Bicycle shop|shop=bicycle|bike repair cycle
newsagent|Newsagent|shop=newsagent shop=kiosk|kiosk newspaper tobacco
optician|Optician|shop=optician|glasses eyes
hairdresser|Hairdresser|shop=hairdresser|barber salon haircut
beauty|Beauty salon|shop=beauty|nails spa cosmetics
laundry|Laundry|shop=laundry shop=dry_cleaning|launderette laundromat dry cleaner washing
tailor|Tailor|shop=tailor craft=tailor|sewing alterations
cafe|Café|amenity=cafe|coffee shop tea
restaurant|Restaurant|amenity=restaurant|dinner lunch food eat
fast-food|Fast food|amenity=fast_food|takeaway takeout burger kebab
bar|Bar|amenity=bar|drinks cocktails
pub|Pub|amenity=pub|beer tavern
nightclub|Nightclub|amenity=nightclub|disco club dancing
ice-cream|Ice cream|amenity=ice_cream shop=ice_cream|gelato
vegan|Vegan food|diet:vegan=yes diet:vegan=only|plant based
vegetarian|Vegetarian food|diet:vegetarian=yes diet:vegetarian=only|veggie meat free
pharmacy|Pharmacy|amenity=pharmacy|chemist drugstore apothecary medicine
doctor|Doctor|amenity=doctors healthcare=doctor|gp general practitioner surgery physician
clinic|Clinic|amenity=clinic healthcare=clinic|health centre medical
hospital|Hospital|amenity=hospital|emergency a&e er
dentist|Dentist|amenity=dentist healthcare=dentist|teeth dental
vet|Vet|amenity=veterinary|veterinary animal doctor pets
physio|Physiotherapist|healthcare=physiotherapist|physical therapy
nursing-home|Nursing home|amenity=nursing_home social_facility=nursing_home|care home elderly
metro|Metro station|station=subway railway=subway_entrance|tube underground subway station u-bahn
train|Train station|railway=station railway=halt|railway rail station
tram|Tram stop|railway=tram_stop|streetcar light rail station
bus-stop|Bus stop|highway=bus_stop|bus public transport
bus-station|Bus station|amenity=bus_station|coach terminal
ferry|Ferry terminal|amenity=ferry_terminal|boat pier
taxi|Taxi rank|amenity=taxi|cab
bike-share|Bike sharing|amenity=bicycle_rental|bicycle rental hire cycle
bike-parking|Bicycle parking|amenity=bicycle_parking|bike rack cycle stand
car-share|Car sharing|amenity=car_sharing|car club
parking|Car park|amenity=parking|parking lot garage
charging|Charging station|amenity=charging_station|electric car ev charger
fuel|Petrol station|amenity=fuel|gas station filling fuel
park|Park|leisure=park|green space
garden|Garden|leisure=garden|green botanical
playground|Playground|leisure=playground|kids children swings
dog-park|Dog park|leisure=dog_park|dogs
nature|Nature reserve|leisure=nature_reserve|wildlife protected
forest|Forest|landuse=forest natural=wood|woods trees wood
beach|Beach|natural=beach|sea sand seaside
viewpoint|Viewpoint|tourism=viewpoint|view lookout miradouro
picnic|Picnic site|tourism=picnic_site leisure=picnic_table|picnic table bbq
gym|Gym|leisure=fitness_centre|fitness workout
outdoor-gym|Outdoor gym|leisure=fitness_station|fitness calisthenics workout
sports-centre|Sports centre|leisure=sports_centre|leisure centre sport
swimming|Swimming pool|sport=swimming|swim baths lido
pitch|Sports pitch|leisure=pitch|football field court soccer
tennis|Tennis court|sport=tennis|padel
basketball|Basketball court|sport=basketball|hoops
climbing|Climbing|sport=climbing|bouldering wall
yoga|Yoga studio|sport=yoga|pilates
running-track|Running track|leisure=track|athletics run
stadium|Stadium|leisure=stadium|arena
library|Library|amenity=library|books reading
school|School|amenity=school|primary secondary education
kindergarten|Kindergarten|amenity=kindergarten|nursery preschool pre-school daycare
childcare|Childcare|amenity=childcare|creche nursery daycare
university|University|amenity=university amenity=college|college campus education
language-school|Language school|amenity=language_school|classes courses
music-school|Music school|amenity=music_school|lessons
coworking|Coworking space|amenity=coworking_space office=coworking|office desk shared
cinema|Cinema|amenity=cinema|movies film movie theater
theatre|Theatre|amenity=theatre|theater stage opera play
museum|Museum|tourism=museum|exhibition
gallery|Art gallery|tourism=gallery shop=art|arts
music-venue|Music venue|amenity=music_venue|concert live gigs
community-centre|Community centre|amenity=community_centre|social club
arts-centre|Arts centre|amenity=arts_centre|culture cultural
bank|Bank|amenity=bank|money branch
atm|Cash machine|amenity=atm atm=yes|atm cashpoint money
post-office|Post office|amenity=post_office|mail parcels letters
post-box|Post box|amenity=post_box|mailbox letters mail
parcel-locker|Parcel locker|amenity=parcel_locker|packages delivery
police|Police station|amenity=police|safety
fire-station|Fire station|amenity=fire_station|firefighters
town-hall|Town hall|amenity=townhall|council city hall
place-of-worship|Place of worship|amenity=place_of_worship|church mosque synagogue temple
church|Church|religion=christian|chapel cathedral christian
mosque|Mosque|religion=muslim|islam muslim prayer
synagogue|Synagogue|religion=jewish|jewish
hindu-temple|Hindu temple|religion=hindu|mandir hindu
buddhist-temple|Buddhist temple|religion=buddhist|buddhist
toilets|Public toilets|amenity=toilets|wc restroom bathroom loo
drinking-water|Drinking water|amenity=drinking_water|fountain tap
bench|Bench|amenity=bench|seat sit
recycling|Recycling|amenity=recycling|bottle bank bins glass waste
hotel|Hotel|tourism=hotel|accommodation sleep
hostel|Hostel|tourism=hostel tourism=guest_house|guest house bed and breakfast
attraction|Attraction|tourism=attraction|sights sightseeing landmark
artwork|Artwork|tourism=artwork|sculpture statue mural
`;

interface Entry extends Kind {
	words: string[];
	/** The folded name and other words, whole. */
	phrases: string[];
}

const toTag = (text: string): Tag => {
	const cut = text.indexOf('=');
	return { key: text.slice(0, cut), value: text.slice(cut + 1) };
};

const ENTRIES: Entry[] = LIST.trim()
	.split('\n')
	.map((line) => {
		const [id, name, tags, also] = line.split('|');
		return {
			id,
			name,
			tags: tags.split(' ').map(toTag),
			phrases: [fold(name), ...tags.split(' ')],
			words: fold(`${name} ${also} ${tags.replace(/[=:_]/g, ' ')}`)
				.split(/[\s-]+/)
				.flatMap((word) => [...new Set([word, singular(word)])])
		};
	});

const toKind = ({ id, name, tags }: Entry): Kind => ({ id, name, tags });

export const KINDS: readonly Kind[] = ENTRIES.map(toKind);
const BY_ID = new Map(KINDS.map((k) => [k.id, k]));

/** The kind of an id from a link: one of the list, or a typed tag. Undefined when it is neither. */
export function kindOf(id: string): Kind | undefined {
	const listed = BY_ID.get(id);
	if (listed) return listed;
	const typed = readTag(id);
	if (!typed || 'problem' in typed) return undefined;
	const name = writeTag(typed.tag);
	return { id: name, name, tags: [typed.tag] };
}

/** Edits between two words, a swap of neighbours counting as one; more than `most` is most + 1. */
export function edits(a: string, b: string, most: number): number {
	if (Math.abs(a.length - b.length) > most) return most + 1;
	let older: number[] = [];
	let old = Array.from({ length: b.length + 1 }, (_, j) => j);
	for (let i = 1; i <= a.length; i++) {
		const row = [i];
		for (let j = 1; j <= b.length; j++) {
			row[j] = Math.min(
				old[j] + 1,
				row[j - 1] + 1,
				old[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
				i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]
					? older[j - 2] + 1
					: Infinity
			);
		}
		if (Math.min(...row) > most) return most + 1;
		[older, old] = [old, row];
	}
	return old[b.length];
}

/** "bakeries" → "bakery", "churches" → "church", "parks" → "park". */
export function singular(word: string): string {
	if (word.length < 4) return word;
	if (word.endsWith('ies')) return word.slice(0, -3) + 'y';
	if (/(ch|sh|x|ss|us)es$/.test(word)) return word.slice(0, -2);
	return /[^su]s$/.test(word) ? word.slice(0, -1) : word;
}

/** Slips forgiven by length. In four letters only a swap: one other letter makes another word. */
function isSlip(typed: string, word: string): number | undefined {
	if (typed.length < 4) return undefined;
	const slips = typed.length < 7 ? 1 : 2;
	if (typed.length === 4 && [...typed].sort().join('') !== [...word].sort().join(''))
		return undefined;
	// Against the whole word, or as much of it as was typed so far.
	const wrong = Math.min(
		edits(typed, word, slips),
		edits(typed, word.slice(0, typed.length), slips)
	);
	return wrong <= slips ? wrong : undefined;
}

/** How badly a typed word fits one of an entry's words: 0 is exact, undefined no match. */
function fit(typed: string, words: readonly string[], forgiving: boolean): number | undefined {
	let best: number | undefined;
	for (const word of words) {
		let score: number | undefined;
		if (word === typed) score = 0;
		else if (word.startsWith(typed)) score = 1;
		else if (typed.length > 2 && word.includes(typed)) score = 3;
		else if (forgiving) {
			const wrong = isSlip(typed, word);
			if (wrong !== undefined) score = 3 + 2 * wrong;
		}
		if (score !== undefined && (best === undefined || score < best)) best = score;
	}
	return best;
}

/** The listed kinds that fit what was typed, best first; all of them when nothing was. */
export function searchKinds(text: string): Kind[] {
	const typed = fold(text);
	if (!typed) return [...ENTRIES].sort((a, b) => a.name.localeCompare(b.name, 'en')).map(toKind);
	const words = typed.split(/[\s=:_-]+/).filter(Boolean);
	// Slips only when nothing fits as typed: they would mix strangers into a good list.
	const found = rank(typed, words, false);
	return (found.length ? found : rank(typed, words, true)).map(toKind);
}

function rank(typed: string, words: readonly string[], forgiving: boolean): Entry[] {
	const scored: { entry: Entry; score: number }[] = [];
	for (const entry of ENTRIES) {
		let score = 0;
		for (const word of words) {
			const as = [word, singular(word)].flatMap((w) => fit(w, entry.words, forgiving) ?? []);
			score += Math.min(...as);
		}
		if (score === Infinity) continue;
		// The name itself comes before other words for it.
		const one = singular(typed);
		if (entry.phrases.includes(typed) || entry.phrases.includes(one)) score -= 3;
		else if (entry.phrases[0].startsWith(one)) score -= 2;
		else if (words.every((w) => entry.phrases[0].includes(singular(w)))) score -= 1;
		else if (forgiving && edits(one, entry.phrases[0], 2) <= 2) score -= 1;
		scored.push({ entry, score });
	}
	return scored.sort((a, b) => a.score - b.score).map((s) => s.entry);
}
