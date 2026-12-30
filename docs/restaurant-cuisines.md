# What Restaurants Serve

`/restaurant-cuisines` shows which cuisines restaurants and fast-food places serve in each country, and which set a country apart. The food data is never bundled: the visitor's browser asks QLever (`src/lib/qlever.ts`) and keeps the folded answer in localStorage for a week (`store.ts`). A saved answer is still shown when a refresh fails.

## The query

One query (`src/lib/restaurant-cuisines/query.ts`) returns places and branded places per country and raw `cuisine` value; its rows without a cuisine give the untagged places. On 2026-12-27 it took 7 to 8 s of the server's 30 s per minute, for 104,000 rows and 1.1 MB compressed.

- **No `HAVING`.** Values such as `pizza;kebab;salad` are split in the browser. Dropping rows under 5 places before the split lost 9% of all tagged places, and on average half of a cuisine's count in a country.
- **China, India and Palestine** have no country outline in QLever, so their provinces, states and governorates (`ISO3166-2`) stand in. Tibet, Gujarat and Arunachal Pradesh have no outline either and are missing. Hong Kong, Macau and Western Sahara are not mapped as countries and are asked for by name. On 2026-12-27 Palestine had 268 tagged places of 1,177 and Western Sahara 34 of 81, so both are grey.
- **Territories** (Puerto Rico, Réunion, Aruba, Åland and others) lie inside their country's outline and count there. Places in Crimea lie in both the Russian and the Ukrainian outline and count in both; those in Western Sahara also count in Morocco.
- **429** has two meanings, told apart by the answer's text. `Operation timed out` is the server's own timeout: the page says so and does not ask again. A spent budget says `Please retry in 30s`: the page waits that long (60 s when no time is named) and asks again, twice at most. That text names the visitor's IP address, so the page never shows it.

## The numbers (`data.ts`)

- Shares are of the places tagged with a cuisine. "Independent only" leaves branded places (`brand:wikidata`) out of the count and of the tagged places, and applies the 300-place limit to what is left.
- A country needs 300 tagged places to be shown.
- Distinctive: `(n + 20a) / (T + 20) / (a + 0.002)`, with `n` places of `T` tagged and `a` the average share over the shown countries, each weighing the same. A cuisine needs 10 places and 0.5% of the tagged places.
- `regional` and `local` name no cuisine, so both lists leave them out. The bar "Regional or local" gives the share of places with either tag, those that also name a cuisine included; a place with both tags counts once.
- Home cuisines and spelling variants are listed by hand in `vocabulary.ts`. Raise the version in `store.ts` after changing them: saved answers are already folded.

## The layout

From 64rem wide the first box fills the window under the top bar: one row of settings, the map across the full width, then one row with the commonest cuisines, the plot and the highest shares. The map takes the height the rest leaves: 1846×513 px in a 1920×950 window, where the charts have ten rows, 1206×355 px at 1280×720. Every country fits both without scrolling (an e2e test holds this); shorter, narrower or zoomed windows scroll. "Data and method", with the references, is a second box below.

- **Home cuisine** is in the bars and the plot by default; the switch leaves it out (`home=out` in the link). Its share stays in words above the bars. It never counts as standing out, and the headline says so.
- **Regional or local** is a grey bar among the commonest cuisines. It names no cuisine, so it cannot be picked and has no dot.
- **The map opens** (`openingCuisine`) on the first of the country's two headline cuisines that at least ten countries serve at 0.5% or more, else on pizza. Of the 117 countries shown on 2026-12-27, 76 open on their first, 25 on their second and 16 on pizza. A cuisine in the link wins.
- **The plot** (`scatter.ts`, `CuisineScatter.svelte`) has the 12 cuisines that stand out most, the 8 commonest and the picked one, each with 10 places or more. Both scales are logarithmic, so the height above the dashed line is a multiple of the average; a faint line marks ten times. The picked cuisine and the two in the headline always have their label, a little away from their dot if need be. The others are labelled where there is room and where the words do not read as another dot's (77% of all dots at 1280×720, 94% at 1920×950), and the words on the lines come last. The line above the plot names the dot that is pointed at. For the keyboard the dots are one radio group.
- **Waiting** (`src/lib/ui/Waiting.svelte`): the page stands in its final places with a pale map, so nothing moves when the data arrives. After 15 seconds a line says it is still going. A later message takes the place of the map's headline, over the sea.

## The map

Countries without enough data are hatched, so they cannot be taken for a shade. `outlines.json` is built from Natural Earth 10m (public domain) by `scripts/restaurant-cuisines/outlines.mjs`, whose header has the exact files. It uses the "ISO" border view, so shapes and counts share ISO alpha-2 codes; Kosovo comes from Natural Earth's default view as `XK`. Natural Earth leaves `ISO_A2` of France and others at -99 or a longer code, so the script reads `ISO_A2_EH`.

Longitude and latitude are drawn as they are (plate carrée), cut at 72.5° N and 54.5° S and stretched to fill the box. A world map in true shape is 2.7 times as wide as high; the boxes are 3.4 to 3.6 times as wide. So everything is 1.2 to 1.3 times too wide, and, as in any such projection, countries far from the equator look wider and larger still. An equal-area map in the same box would flatten countries by a fifth at 50° N and more than a third at 60° N, and Equal Earth leaves a third of the width empty.

## Tests

`src/routes/restaurant-cuisines/e2e/recorded.json` is cut from a live answer (© OpenStreetMap contributors, ODbL). No test may reach the live server.
