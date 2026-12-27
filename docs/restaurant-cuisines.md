# What Restaurants Serve

`/restaurant-cuisines` shows which cuisines restaurants and fast-food places serve in each country, and which set a country apart. The food data is never bundled: the visitor's browser asks QLever (`src/lib/qlever.ts`) and keeps the folded answer in localStorage for a week (`store.ts`). A saved answer is still shown when a refresh fails.

## The query

One query (`src/lib/restaurant-cuisines/query.ts`) returns places and branded places per country and raw `cuisine` value; its rows without a cuisine give the untagged places. On 2026-12-27 it took 7 to 8 s of the server's 30 s per minute, for 104,000 rows and 1.1 MB compressed.

- **No `HAVING`.** Values such as `pizza;kebab;salad` are split in the browser. Dropping rows under 5 places before the split lost 9% of all tagged places, and on average half of a cuisine's count in a country.
- **China and India** have no country outline in QLever, so their provinces and states (`ISO3166-2`) stand in. Tibet, Gujarat and Arunachal Pradesh have no outline either and are missing. Hong Kong and Macau are asked for by name.
- **Territories** (Puerto Rico, Réunion, Aruba, Åland and others) lie inside their country's outline and count there. Places in Crimea lie in both the Russian and the Ukrainian outline and count in both.
- **429:** the page waits for `Retry-After`. The server does not expose that header to other sites, so in practice it waits 60 s, the length of the budget's window. It asks again twice by itself.

## The numbers (`data.ts`)

- Shares are of the places tagged with a cuisine. "Independent only" leaves branded places (`brand:wikidata`) out of the count and of the tagged places, and applies the 300-place limit to what is left.
- A country needs 300 tagged places to be shown.
- Distinctive: `(n + 20a) / (T + 20) / (a + 0.002)`, with `n` places of `T` tagged and `a` the average share over the shown countries, each weighing the same. A cuisine needs 10 places and 0.5% of the tagged places. `regional` and `local` are left out.
- Home cuisines and spelling variants are listed by hand in `vocabulary.ts`. Raise the version in `store.ts` after changing them: saved answers are already folded.

## The map

`outlines.json` is built from Natural Earth 10m (public domain) by `scripts/restaurant-cuisines/outlines.mjs`, whose header has the exact files. It uses the "ISO" border view, so shapes and counts share ISO alpha-2 codes; Kosovo comes from Natural Earth's default view as `XK`. Natural Earth leaves `ISO_A2` of France and others at -99 or a longer code, so the script reads `ISO_A2_EH`.

## Tests

`src/routes/restaurant-cuisines/e2e/recorded.json` is cut from a live answer (© OpenStreetMap contributors, ODbL). No test may reach the live server.
