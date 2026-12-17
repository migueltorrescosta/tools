# Vatican City (VA): verification

Checked 2026-12-17 against the files built for w-zduz.1 (`sources/countries/VA.json`, the VA entry in `summary.json`, `detail/VA.json`). Plan: `none` (schema.ts: `plan: 'none'`, `eurostat: null`, `iso3: 'VAT'`, currency EUR).

## What the build holds

- `sources/countries/VA.json`: `method: "none"`, `series: []`, one note: "No comparable government finance statistics: the country does not report to Eurostat, the IMF or the OECD."
- `summary.json`: every money series (revenue, spending, balance, the 7 revenue groups, COFOG GF01–GF10), every denominator (population, households, GDP, price level, HICP) is null for all 31 years (1995–2025); `householdsEstimated` all false; `sources` and `flags` empty; the same note.
- `detail/VA.json`: `functions: {}`, `sources: []`, `flags: {}`.
- No raw responses for VA are in the fetch cache, as expected for `plan: none`.

The three files agree with each other and with the plan (docs/government-finances.md: "MC and VA are listed with no comparable data").

## Sources checked

- Eurostat: the Holy See / Vatican City State is not an EU, EEA or EFTA member and is not a reporting country in `gov_10a_main`. No `VA` geo code in the GFS datasets.
- IMF: the Holy See is not an IMF member, so it is absent from GFS (GFS_SOO, GFS_COFOG) and from the WEO database.
- OECD: not a member; not covered by Revenue Statistics or the SNA tables.
- Holy See / Vatican publications (national documents, note only, not data):
  - Holy See consolidated financial statements, Segreteria per l'Economia, 2024 results (surplus about EUR 1.6 million): https://press.vatican.va/content/dam/salastampa/it/bollettino/documentazione-linkata/CS_%20Segreteria%20per%20l%27Economia.pdf
  - APSA annual report 2025: https://press.vatican.va/content/dam/salastampa/it/fuori-bollettino/pdf/Bilancio%20A.P.S.A%202025.pdf ; APSA 2022: https://www.vaticannews.va/content/dam/vaticannews/cem/documenti/APSA-Relazione-Bilancio-2022.pdf
  - Governatorato (Vatican City State) consuntivo, published with the Holy See accounts in the press bulletin only for some years, e.g. 2010 (https://press.vatican.va/content/salastampa/it/bollettino/pubblico/2011/07/02/0417.pdf), 2012 (https://press.vatican.va/content/salastampa/it/bollettino/pubblico/2013/07/04/0445.pdf), 2013 (https://press.vatican.va/content/salastampa/it/bollettino/pubblico/2014/07/08/0507.pdf). No recent series found.

## Compared figures

None: no series is built and no comparable ESA/GFS general government series exists to compare against.

| Year | Item | Built | National (ESA/GFS) | Eurostat % GDP |
|---|---|---|---|---|
| any | Revenue / spending / balance | null | none published | none |

## Is there a comparable series?

No. The published documents are accounting statements of Holy See entities (the Curia's consolidated statements, APSA, intermittently the Governatorato), on a commercial accounting basis, not general government GFS/ESA. They mix the Holy See's worldwide activity (dicasteries, nunciatures, media, investment income) with the city-state's, are not split by COFOG function or ESA revenue type, are not published every year, and have no GDP or official population/household series to normalise against. Keeping VA with no data and a note is correct. The page could add, as a note only, that the Holy See publishes annual consolidated financial statements that are not government finance statistics.

## Plausibility, gaps, currency, denominators

- Revenue groups and COFOG shares: not applicable (no data).
- Currency: EUR (Vatican uses the euro under its monetary agreement with the EU); no conversion is needed or done.
- Population, GDP, households: all null. Consistent: no money series means no per-person or per-household figure is shown, so the null denominators cause no wrong output.

## Verdict

No data, correctly. The build matches the plan; no issues.
