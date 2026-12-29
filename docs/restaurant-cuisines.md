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
- `regional` and `local` name no cuisine, so both lists leave them out. The line "Tagged regional or local" gives the share of places with either tag, those that also name a cuisine included; a place with both tags counts once.
- Home cuisines and spelling variants are listed by hand in `vocabulary.ts`. Raise the version in `store.ts` after changing them: saved answers are already folded.

## The layout

From 64rem wide, two boxes fill the window under the top bar: the country's lists on the left, the map with its ten highest shares on the right. The map takes the height the rest leaves, and a message about the data sits above it. Both lists share one scale. At 1280×720 and 1920×950 every country fits without scrolling (an e2e test holds this); narrower, shorter or zoomed windows scroll. Rows are 24px high, and 30px from 896px of window height, where the roomier lists of every country fit.

## The map

`outlines.json` is built from Natural Earth 10m (public domain) by `scripts/restaurant-cuisines/outlines.mjs`, whose header has the exact files. It uses the "ISO" border view, so shapes and counts share ISO alpha-2 codes; Kosovo comes from Natural Earth's default view as `XK`. Natural Earth leaves `ISO_A2` of France and others at -99 or a longer code, so the script reads `ISO_A2_EH`.

## Tests

`src/routes/restaurant-cuisines/e2e/recorded.json` is cut from a live answer (© OpenStreetMap contributors, ODbL). No test may reach the live server.
