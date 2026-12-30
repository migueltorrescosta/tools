# Near Everything

`/near-everything` shades the parts of a city within walking distance of every kind of place the visitor picks, and stripes those where exactly one is missing. Nothing about places or streets is bundled: the visitor's browser asks QLever (`src/lib/qlever.ts`) for both and measures the walks itself, in a web worker (`src/lib/near-everything/area.worker.ts`). The background map is OpenFreeMap's, drawn by MapLibre.

## The questions

`AreaSearch` (`search.svelte.ts`) asks one at a time: the streets, then one question per kind. An answer is kept for the session, so a kind or an area that comes back is not asked for again. The one exception: the worker keeps the streets of about two large areas (1.5 million pieces), and loads those of an older area again when a new kind is added there.

- **Streets** (`streetsQuery`). It names the kinds of way to skip. Naming those to keep, in a `VALUES` list, made the server sort every street of the planet: 7 to 23 s, against 1 to 4 s.
- **Places** (`placesQuery`). One question per kind, 0.1 to 0.7 s. A `VALUES` list of tags made it 2 to 4 s, so each tag is its own `UNION` branch.
- **Cities** (`citiesQuery`). Cities and towns whose local or English name starts with the text, accents and hyphens aside, by population. 0.3 to 2 s, sometimes 7 s for the first question in a while. Their state and country are a second question (0.2 to 1 s), so until it is in, or when it fails, the country comes from the shapes of What Restaurants Serve (`countries.ts`, 33 KB compressed, loaded with the first letters typed). They are coarse, about 20 km, so near a border or a small country they name none. On 2026-12-29 they named 87% of 15,231 mapped cities, 18 of them wrongly, mostly on small islands; the server's answer replaces theirs. Coordinates show only when nothing names the country.
- **Typed tags** go into the query, so `readTag` lets through only keys that fit an IRI, and `literal` escapes the value. `key=*` is refused, as it can mean millions of places.

## The distances (`network.ts`, `distance.ts`)

- The searched area is split into squares of 25 m. Each is judged from its middle: the stretch to the street, the walk along streets, and the stretch from the street to the place. Walks are kept up to 2 km, the sliders' maximum, so a slider only shades again.
- Streets and places are loaded 2 km past the area on every side: no walk of 2 km leaves that. The results cover the area alone.
- A spot joins the nearest street and any other at most 12.5 m further. With the nearest alone, 7% of Lisbon's squares were over 150 m worse than a neighbour, mostly beside dead ends and walls; with the others it is 5%.
- A spot over 75 m from any street is not judged. Neither are streets in pieces under 5 km that join nothing else, such as the paths of a closed estate.
- **Closed to walkers:** `foot=` decides first, then `access=`; `no`, `private`, `use_sidepath`, `permit` and the like close a way. Motorways are out, and so are trunk roads and bus lanes without `foot=` or a mapped pavement. Indoor corridors are walked through, but no spot or place opens onto one.
- **Large places** are entered wherever a street comes within 30 m of their edge, checked every 20 m. Inside them the distance is 0. Gates and fences are not looked at, so a fenced park can seem nearer than it is.
- Places with `access=private` or `no` are left out, for typed tags too.
- Hills, steps, crossings and waiting do not count. Squares are walked along their outline.

Compared on 2026-12-29 with the public OSRM foot router, which uses the same map but its own code, on 45 walks of 200 m to 2 km: half were within 3% in Lisbon and London and 4% in Aveiro, all within 15%. They include walks over the Thames (391 m in a straight line: 495 m here, 503 m there) and over the railway at Alcântara (388 m: 894 m and 901 m).

## The area limit (`LIMIT` in `view.ts`)

150 km², or 50 km² on a phone or a touch screen, before the 2 km around it, and no side over 30 km: a thin strip is small but can reach round the planet. Measured on 2026-12-29 with the production build at 1280×720, default kinds, from picking the city to the last shade; the range is over two to six runs, as the server's own time varies and other work shared the machine. Memory is the peak of the page's process, about 280 MB of it the map:

| City          | Area    | Streets, compressed | Time         | Memory |
| ------------- | ------- | ------------------- | ------------ | ------ |
| Aveiro        | 30 km²  | 0.4 MB              | 1.3 to 3.4 s | 300 MB |
| Lisbon        | 143 km² | 3.3 MB              | 3 to 6 s     | 460 MB |
| London        | 143 km² | 9.3 MB              | 7 to 16 s    | 630 MB |
| Paris         | 143 km² | 11.3 MB             | 12 to 16 s   | 670 MB |
| Lisbon, phone | 48 km²  | 2.1 MB              | 4 to 8 s     | 380 MB |
| London, phone | 48 km²  | 4.9 MB              | 4 to 11 s    | 450 MB |

The phone rows are Chromium's emulation of a Pixel 7 on a laptop. With a quarter of one laptop core, the computing alone took 10 s for London's phone area and 1.4 s for each kind.

## The answer

- The headline is a size: the squares with every kind in reach, in km². It counts only squares near a street, and the line after it says how many km² those are in the searched area. The searched area has the map's shape, so the same city gives other sizes in other windows.
- Under 5% of that, the line names the one kind whose removal would add most, and the size without it.
- While a kind is not loaded, neither the headline nor a spot says "everything": both name what is counted and what is not.
- A walk over the longest one is rounded up, so 503 m never reads as 500 m.

## The kinds box

`searchKinds` matches names, other words for them and tags, in singular or plural. Slips are forgiven only when nothing fits as typed: one in a word of five or six letters, two in a longer one, and in a word of four only two letters swapped, or "lake" would offer a bakery. Picked kinds stay in the list, greyed.

## The layout

From 64rem wide, one box fills the window: the settings in one row, the answer in one line, and the map with the height that is left. Data and method, with the references, follow below. A picked kind has its name over its distance in the height of a control, so six long names stay readable at 1280 px, the longest cut by a few letters in a wide system font; six is the most at once. On a phone the picked spot's answer lies on the map's lower edge, and the map moves when it would hide the spot.

## The map

- The dark style writes names at 1.5 to 2.9:1. The page gives them its own light text and a dark edge.
- `ShadeLayer` draws the shading in the map's own canvas, under the streets and names. Stripes, not only a lighter tint, mark the squares where one thing is missing.
- MapLibre and its worker load with the page's map component and nowhere else. Both workers have their own policy in `_headers`.
- OpenFreeMap promises no uptime. When its style or tiles do not come, the shading stays, over the main roads of the streets already loaded. Without WebGL there is no map, and the shares still show.

## Tests

`e2e/recorded.json` holds answers of the live server about the middle of Aveiro (© OpenStreetMap contributors, ODbL), with coordinates cut to six decimals. No test may reach QLever or OpenFreeMap.
