# Government Finances: data and method

The method behind `/government-finances`: where general government money comes from and where it goes, for every European country with comparable data. Bead w-zduz; research in the workspace report "European government finances tool".

## Scope

- **Sector:** general government (ESA S13 / GFSM general government), consolidated: central, state, local and social security funds together. Never the central budget alone.
- **Countries:**
  - Eurostat (ESA 2010): EU-27, NO, IS, CH.
  - OECD (ESA 2010): UK, from SNA Table 12 (revenue by ESA transaction, total spending `OTE`, balance `B9`) and Table 11 (COFOG). Eurostat no longer publishes any UK government series.
  - IMF GFS (GFSM 2014): TR, GE, MD, UA, AL, BY, XK, SM, AD, RS, MK, BA (`GFS_SOO` revenue and expenditure, `GFS_COFOG` functions).
  - IMF World Economic Outlook totals (revenue `GGR`, spending `GGX`, balance `GGXCNL`): ME. WEO mixes actuals and projections; each country and indicator carries `LATEST_ACTUAL_ANNUAL_DATA` on its SDMX group, and later years are dropped (where it is missing, years up to two before the WEO update year are kept). The same cut applies to the WEO denominators. Revenue is kept only in years with spending.
  - National Finanzstatistik (ESA 2010, plan `etab`): LI, from the Amt für Statistik's eTab from 2011, with income tax on people, corporate tax and VAT from OECD Global Revenue Statistics (see Liechtenstein below).
  - MC and VA are listed with no comparable data (a source file with no series and a note).
- **Years:** 1995 to the latest published year. Published data only; no projections and no estimated values. Gaps stay `null` and the page says "no data".

## Pipeline

Same shape as `/company-trends`: generated source files, pure build rules in `src/lib`, and a spec that checks the output is in sync.

1. `scripts/government-finances/fetch.ts` calls the public APIs and writes one **source file per country**, `src/routes/government-finances/data/sources/countries/<ISO2>.json`. It keeps native codes and units, with each source's flags and the retrieval date. The queries (items, filters, URL builders) are defined once in `src/lib/government-finances/queries.ts`, which also builds `sources.json`; the national statistics offices' queries are `NATIONAL_QUERIES` there (one country each; PxWeb tables are POSTed a JSON-stat query), and their parsers (PxWeb JSON-stat, the ONS .xlsx read with `node:zlib`) are in `national.ts`, with a fixture spec. Values typed in from national PDFs are in `data/sources/manual.json` (value, unit, year and the documents read, per series); fetch merges them into the country source files under their own source keys. Each IMF WEO request asks every WEO indicator (`GGR`, `GGX`, `GGXCNL`, `LP`, `NGDP`, `NGDPD`, `PCPI`); each plan keeps the ones it uses. `--country PT` refreshes one country, and `--cache <dir>` reuses downloaded responses. Raw API responses go to the cache, which is not committed.
2. `src/lib/government-finances/build.ts` holds the mapping from ESA and GFSM codes to the page's categories, the checks, and the currency conversion. It is pure, with no I/O.
3. `scripts/government-finances/build.ts` reads the source files and writes `data/summary.json` and `data/detail/<ISO2>.json`.
4. `src/lib/government-finances/build.spec.ts` checks:
   - the output matches a fresh build of the sources;
   - revenue groups sum to total revenue, within 0.5 % (or a recorded exception);
   - functions sum to their own source's COFOG total (`gov_10a_exp` TOTAL, OECD Table 11 `_T`, IMF `TOTOUT` for every IMF country, eTab 501.031's total for LI, kept as `total` in the detail file), else to total spending;
   - no revenue group is shown in a year without total revenue, and no function in a year without total spending;
   - `prices` is 100 in `pricesBase`, the last year with prices;
   - sub-functions sum to their function, except IMF years where the published groups add up to less than the function while some groups are missing (IMF COFOG then publishes only some groups; a generated note names those years);
   - revenue − spending = balance;
   - in the detail files, revenue bases sum to total revenue, each base's items to the base, and each function's economic types to the function (the total's to the COFOG total); no part is shown in a year without its parent; the bases refine the revenue groups (see Revenue layers); no revenue base or item is negative except where the source is (DK 2014, other grants);
   - every series names a source in `sources.json`.
     Sum-check failures that are in the published data are listed with their reason in `SUM_CHECK_EXCEPTIONS` (`build.ts`: AL and BY functions against TOTOUT, SM 2003 economic affairs groups); the spec also fails on an exception that no longer matches a failure. Where the functions' COFOG total differs from total spending (TE, OTE, G2M) by more than 0.5 %, the build writes a note with those years instead of listing an exception. The checks allow the larger of 0.5 % and 0.05 million per summed part (publishers round each value to 0.1 million).
5. Each country's check against its national source is recorded in `data/sources/verification/<ISO2>.md`, and `VERIFICATION.md` indexes them.

### Source file (one per country)

```jsonc
{
	"country": "PT",
	"name": "Portugal",
	"method": "ESA2010", // or "GFSM2014"
	"retrieved": "2026-12-17",
	"currency": "EUR", // currency of the MIO_NAC series
	"series": [
		{
			"source": "eurostat:gov_10a_main", // key in sources.json
			"code": "D211REC", // native code: ESA, GFSM, COFOG (GF07, GF0701) or a denominator id
			"unit": "MIO_EUR", // MIO_EUR, MIO_NAC, MIO_USD, PERSON, THS_HH, INDEX, NAC_PER_EUR
			"values": { "1995": 4567.8, "1996": 4890.1 },
			"flags": { "2024": "p" } // Eurostat/OECD/IMF flags: b break, p provisional, e estimated, d definition differs
		}
	],
	"notes": ["Spending by function ends in 2012 (IMF GFS)."]
}
```

Source files and all generated output are compact JSON (one series per line) and `src/routes/government-finances/data/` is in `.prettierignore`: Prettier would put every year on its own line and push `summary.json` far past its budget. IMF COFOG is queried with the indicator left open (filtered by country, `S13` and `XDC`), because listing every COFOG code overflows the API's 260-character key segment.

IMF flags come from `NATURE_OF_DATA` (P provisional, E estimated), and a change of `BASES_OF_RECORDING_CASH_NON_CASH` (cash/accrual) between consecutive years is flagged `b`; the years recorded on a cash basis become a source-file note.

`data/sources/sources.json` maps each source key to `{ publisher, dataset, title, doi?, page, api, body?, country?, licence, credit }`. A national source has `country` and an `api` with no placeholders: the exact URL fetch requests, with `body`, the JSON it POSTs, for a PxWeb table (a GET of `api` gives the table's metadata); a typed-in source's `api` is its main document. The ONS source's `api` is the dataset page, whose single .xlsx link fetch then downloads. `api` is the exact query fetch sends for one country, with `{geo}` for the country's code at that publisher (Eurostat geo, else ISO alpha-3) and `{currency}` for its currency (`ert_bil_eur_a`), so every chart can link to the query that returns its numbers. Eurostat datasets are sent for all countries at once, with one `geo=` per country. The spec checks that `sources.json` is what `queries.ts` writes, that every template, filled in, equals each country's query (and each national source its query and body), and that every `manual.json` series names its documents and is in its country's source file.

### Output

`data/summary.json` is loaded with the page: about 283 KB raw and 94 KB gzipped (December 2026), target under 300 KB raw. Arrays are indexed by `year − firstYear`, and `null` means no data that year. A series with no data in any year is left out, so an absent key also means no data. Every value, population and households included, keeps 4 significant digits (rounding error at most 0.05 %, inside the 0.5 % sum checks).

```ts
type Summary = {
	generated: string;
	firstYear: number;
	lastYear: number;
	revenueGroups: { id: RevenueGroup; label: string }[];
	functions: { id: Cofog1; label: string }[]; // GF01..GF10
	subFunctions: { id: Cofog2; label: string }[]; // GF0101..GF1009, Eurostat labels
	methodNotes: string[]; // notes that apply to every country
	countries: Country[];
};
type Country = {
	id: string;
	name: string;
	method: 'ESA2010' | 'GFSM2014' | 'none';
	money: {
		// million EUR, current prices
		// every series is optional: absent means no data in any year
		revenue?: Series;
		spending?: Series;
		balance?: Series;
		revenueGroups: Partial<Record<RevenueGroup, Series>>;
		functions: Partial<Record<Cofog1, Series>>;
	};
	denominators: {
		population?: Series; // persons, 1 January (WEO: annual)
		households?: Series; // count
		householdsEstimated: number[]; // years where households are population / average household size
		gdp?: Series; // million EUR
		priceLevel?: Series; // price level index, EU27 = 100 (PPS = EUR / (priceLevel / 100))
		prices?: Series; // CPI / national currency per EUR, 100 in pricesBase; today's euros = value × 100 / prices[y]
		pricesBase?: number; // year where prices = 100: the country's last year with prices (UA, BY, SM, AD, MK, BA, LI 2024; RS 2022)
	};
	sources: Record<string, string[]>; // block (revenue, functions, households...) -> source keys
	flags: Record<string, Record<number, string>>; // "functions.GF07" -> { 2024: "p" }
	notes: string[]; // country notes: source notes, COUNTRY_NOTES, overrides, generated notes
};
type Series = (number | null)[];
```

`data/detail/<ISO2>.json` holds the COFOG sub-functions (`GF0101`…), loaded when a function is opened, and the Sankey's outer layers: `{ id, firstYear, total?, functions: Record<Cofog2, Series>, revenue?, types?, sources, flags }` (only sub-functions with data). `total` is the functions' own COFOG total as the source publishes it, in years with functions; it can differ from total spending. `revenue` holds the revenue bases and items (Revenue layers) and `types` the spending by function × economic type (Spending by type), both million EUR; a series that is null or 0 in every year is left out, and so is a block with no series. `sources` lists every source behind the file (sub-functions, revenue layers, types); the summary's `sources` blocks do not include `gov_10a_taxag` where only the layers use it. About 21-31 KB raw (8-13 KB gzipped) for ESA countries and the UK (SK 38 KB: its sub-function flags), 3-17 KB for IMF countries (December 2026).

Denominators are kept only between a country's first and last year with money data.

The page computes every unit from million EUR and the denominators: per household (the default), per person, PPS per person, % of GDP and "of every €100". Today's euros use `prices` (see below). Negative values are real (asset sales netted against a function, emission allowance sales, RS grants in 2013-14) and must be drawn, not dropped; a year can have totals and no functions.

## Categories

**Spending:** COFOG levels 1 and 2, unchanged.

**Revenue:** seven groups, plus borrowing as a derived node.

| Group                           | ESA 2010 (Eurostat)                                     | GFSM 2014 (IMF)       |
| ------------------------------- | ------------------------------------------------------- | --------------------- |
| Income tax on people            | D51A_C1REC (gov_10a_taxag D51A_C1 as fallback); UK D51M | G1111                 |
| Corporate tax                   | D51B_C2REC (gov_10a_taxag D51B_C2 as fallback); UK D51O | G1112                 |
| VAT                             | D211REC                                                 | G11411                |
| Other taxes                     | D2REC + D5REC + D91REC − the three above                | G11 − the three above |
| Social contributions            | D61REC                                                  | G12                   |
| Grants and transfers received   | D7REC + D92_D99REC (EU receipts inside)                 | G13 + G144            |
| Sales, fees and property income | P11_P12_P131 + D4REC + D39REC                           | G14 − G144            |
| Borrowing (derived)             | −B9 when B9 < 0                                         | −GNLB when negative   |

Codes are `gov_10a_main` items; TR = P11_P12_P131 + D2 + D39 + D4 + D5 + D61 + D7 + D9, which the spec's sum check confirms for every ESA country. The `gov_10a_taxag` fallback fills the income-tax split for AT, CH, ES, FI, IE, NO, PL and SI (the summary's `sources.revenueGroups` lists it only where it is used). A split (income, corporate, VAT) that a country does not publish stays `null` and its money stays in Other taxes, with a note. Where Eurostat leaves another group blank in a year with total revenue (DK 2024-25, property income), no group is shown for that year, so a partial breakdown is never read as complete.

ESA spending is `TE`; where `gov_10a_main` leaves the balance blank (DK 2024-25), the balance is the EDP notification's (`gov_10dd_edpt1` B9) and revenue is TE + B9, flagged `d`.

GFSM spending is `G2M` (expense + net investment in non-financial assets), else `G2` + `G31_A`, else `G2` alone (SM 2008-18) or COFOG `TOTOUT` (MD 2002), flagged `d`; the balance is `GNLB`, never computed from those last two. The IMF publishes no `G144` (transfers n.e.c.) for any country, so it is derived: G144 = G14 − G141 − G142 − G143 − G145 where G141 (property income) and G142 (sales) are published; fines (G143) and insurance (G145) stay in sales. Checked against ESA for PT, DE, SE and CH, transfers then agree within −8 to +16 %. Where G14 is missing it is G1 − G11 − G12 − G13. A split published as 0 while the other split holds the whole parent, either way round (SM 2006-19: G1112 = 0, G1111 = G111), is treated as not published; a split that is not published at all is `null`, not 0, and leaves the other split as it is.

GFSM totals run 1-3 % below ESA for the same country (sales 13-25 % lower; same balance), because GFSM leaves out some own-account and non-market output that ESA counts on both sides; tax groups agree within about 1 %. This is a method note on the page.

ME has totals only.

### Liechtenstein

LI comes from the Finanzstatistik of the Amt für Statistik (eTab, ESA 2010, general government S.13, million CHF, from 2011), **not consolidated** (owner, 2026-12-18): revenue and spending include the transfers between the Land, the municipalities and social insurance, so the functions add up to spending. LI therefore looks larger than on the consolidated definition the other countries use (by 10-22 %; 2023: 2,106.6 against 1,921.5 M CHF revenue); a generated country note lists the internal transfers per year (2011 271.5 … 2024 220.1 M CHF). The balance is the same either way.

| Page                                     | eTab 501.021 (`Art`) / OECD Global Revenue Statistics                                                                                                                                                                           |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Revenue, spending, balance               | Einnahmen, Ausgaben, Finanzierungssaldo                                                                                                                                                                                         |
| Income tax on people, corporate tax, VAT | OECD 1100, 1200, 5111                                                                                                                                                                                                           |
| Other taxes                              | Steuern − those three                                                                                                                                                                                                           |
| Social contributions                     | Sozialbeiträge                                                                                                                                                                                                                  |
| Sales, fees and property income          | Verkäufe + Sonstige laufende Einnahmen (holds the internal current transfers received, where the unconsolidated total counts them); where one is missing, revenue less the other groups, else the published part, with a note   |
| Grants and transfers received            | Vermögenstransfereinnahmen                                                                                                                                                                                                      |
| Functions                                | 501.031 by function (GF01, GF03-GF10; LI has no army, so no GF02); its total is the COFOG total                                                                                                                                 |
| Economic types                           | 501.032: Arbeitnehmerentgelt, Vorleistungen, Subventionen, Zinsen, Sozialleistungen, Sonstige laufende Ausgaben + Vermögenstransferausgaben (transfers), Investitionsausgaben                                                   |
| Revenue bases                            | taxes on income = Direkte Steuern, on goods and services = Indirekte Steuern, property and other taxes = Kapitalsteuern; contributions are other contributions; sales and fees take all of sales (property income is not split) |

The OECD splits fit inside the national bases in every year (income taxes below Direkte Steuern, VAT below Indirekte Steuern). The IMF WEO totals used before were the same unconsolidated figures (within 0.1-13 M CHF), and their revenue before 2011 was taxes only; both are gone.

IMF COFOG codes are mapped to the Eurostat form: `GF071` and `GF0140` (two-digit function, one-digit group, optional trailing 0 for collective services) become `GF0701` and `GF0104`; `GF0712` is the IMF's code for 07.1 and becomes `GF0701`; other level-3 lines only fill a missing group as their sum; `TOTOUT` (total outlays) is the IMF countries' COFOG total (`cofogTotal`): the functions' sum check runs against it, the gap note compares it with total spending, and it is the detail file's `total`; it is total spending only where the IMF publishes no expenditure (MD 2002). Sub-functions are dropped in years where their function is missing.

### Revenue layers

The Sankey's left side has three layers into total revenue: the three revenue types (taxes, social contributions, other revenue), nine bases, and eleven items under four of the bases (`REVENUE_TYPES`, `REVENUE_BASES`, `REVENUE_ITEMS` in `schema.ts`). The bases refine the summary's revenue groups, so the two always agree: taxes on income + on goods and services + property and other taxes = income tax + corporate tax + VAT + other taxes; the three contribution bases = social contributions; sales and fees + property income = sales, fees and property income; grants = grants and transfers received. Types are sums of their bases and are not stored.

| Base / item                        | ESA 2010 (Eurostat)                        | GFSM 2014 (IMF)                      | UK (OECD Table 12)                 |
| ---------------------------------- | ------------------------------------------ | ------------------------------------ | ---------------------------------- |
| **Taxes on income**                | D51REC (taxag D51)                         | G111                                 | D51                                |
| Income tax on people               | the summary's income tax                   | the summary's income tax (G1111)     | D51M                               |
| Corporate tax                      | the summary's corporate tax                | G1112                                | D51O                               |
| Other income taxes                 | the rest                                   | the rest (G1113)                     | the rest                           |
| **Taxes on goods and services**    | D21REC − D214C                             | G114 + G115                          | D21                                |
| VAT                                | D211REC                                    | G11411                               | D211                               |
| Excise and import duties           | D214A + D212                               | G1142 + G115                         | not split                          |
| Other taxes on goods and services  | the rest                                   | the rest                             | the rest                           |
| **Property and other taxes**       | the rest of taxes: D29 + D59 + D91 + D214C | the rest of G11: G112 + G113 + G116  | the rest of taxes: D29 + D59 + D91 |
| Property, wealth and capital taxes | D29A + D59A + D91REC + D214C               | G113                                 | not split                          |
| Payroll taxes                      | D29C                                       | G112                                 | not split                          |
| Other taxes                        | the rest                                   | the rest                             | not split                          |
| **Employers' contributions**       | D611REC + D612                             | G1212 + G1222 + G1223                | D611 + D612_D614                   |
| **Households' contributions**      | D613REC                                    | G1211 + G1213 + G1221                | D613                               |
| **Other contributions**            | the rest of D61REC                         | the rest of G12                      | the rest of D61                    |
| **Sales and fees**                 | P11_P12_P131 + D39REC                      | sales − G141                         | P11 + P12 + P131 + D39             |
| **Property income**                | D4REC                                      | G141                                 | D4                                 |
| **Grants and transfers**           | the summary's transfers                    | the summary's transfers (G13 + G144) | the summary's transfers            |
| From the EU                        | D7REC_S212 + D9REC_S212                    | not split                            | not split                          |
| Other grants and transfers         | the rest                                   |                                      |                                    |

Codes without a table are `gov_10a_taxag` items (D214A, D214C, D212, D29A, D29C, D59A, D612; D51, D21, D611 and D613 fill gaps in the main table).

- **D214C**, taxes on financial and capital transactions (property transfer taxes, stamp duties), is moved from goods and services to property taxes, where GFSM puts it (G1134), so the property items of ESA and IMF countries compare. GFSM puts recurrent property taxes of producers and households both in G113; ESA splits them between D29A and D59A, and the item adds them. Motor vehicle taxes are in goods and services for GFSM (G1145) and in other taxes for ESA (D29B, D59D): small, not moved.
- **Residual items** ("Other …") take the rest of their base, so the items always add up. A residual within the sum checks' tolerance (0.5 % of the base, or 0.05 million per part) is 0: rounding and small differences between Eurostat tables, not money. A base with no item published that year has no items; other income taxes exist only where both income-tax splits are published, and other taxes on goods and services only where VAT is, so a missing split is never shown as "other": where VAT is left out by an override (SM, BA) or unpublished (SI before 1999), taxes on goods and services have no items. Excise duties missing in a year (EE before 2007, the UK) leave them in other taxes on goods and services, with no excise item beside it; other missing ESA leaves are structural zeros (no payroll tax in DE, CZ, EE, MT, RO, SK; none of D29A in MT, D59A in BG, EE, MT, D214C in BG, EE).
- **A year has bases** only where total revenue, the tax groups, taxes on income and taxes on goods and services are all known; it then has every base whose group is known. So the bases start and end with the summary's revenue groups everywhere (DK ends in 2023, like its groups).
- **Social contributions** with no employer or household split, or the part neither covers, are other contributions: IMF years with no split (MK 2006-07) and the part the split leaves unallocated (MD, UA, AL, SM, RS, MK, BA), and in ESA the households' supplements less service charges (D614 − D61SC, up to 7 % in SE). Imputed contributions (D612, G1223) count as employers'.
- **Other revenue:** where the IMF breaks down no other revenue (MD 2002-03), sales and fees hold all of it except grants, as the summary's sales group does.
- **Gaps:** the UK has no excise, property or payroll split and no EU receipts; IMF countries have no EU receipts (no counterpart sector); XK has no social contributions. ME (totals only) has no revenue layers; LI has the bases and the income-tax and VAT items (see Liechtenstein).

### Spending by type

The Spending panel lists what the spending, or a picked function, pays for: seven economic types (`ECON_TYPES`). They are listed, not drawn in the Sankey, because every function shares them and their ribbons would cross. They come from the same table as the functions, at COFOG level 1 and in total (`types.total`):

| Type            | ESA 2010 (`gov_10a_exp`)          | UK (OECD Table 11)                                           |
| --------------- | --------------------------------- | ------------------------------------------------------------ |
| Staff pay       | D1                                | D1                                                           |
| Purchases       | P2_D29_D5_D8 (DK: P2 + D29_D5_D8) | OTE minus the other listed transactions (P2 + D29 + D5 + D8) |
| Subsidies       | D3                                | D3                                                           |
| Interest        | D4                                | D4                                                           |
| Social benefits | D62_D632                          | D62 + D632                                                   |
| Transfers       | D7 + D9                           | D7 + D9                                                      |
| Investment      | OP5ANP (P5 + NP, gross)           | P5 + NP                                                      |

TE = D1 + P2_D29_D5_D8 + D3 + D4 + D62_D632 + D7 + D9 + OP5ANP for every function and year (exact in Eurostat). A blank cell is a structural zero (interest outside general public services, benefits in defence) in a year where the function has any type. Table 11 lists no D29, D5 or D8 (other taxes on production, current taxes and the pension adjustment paid), which ESA's purchases include, so the UK's purchases are the function's OTE minus the listed transactions, from 1 % to 2 % above P2 in general public services, recreation and education; the types then add up exactly. Table 11 publishes D4, D7 and D9 under counterpart sector S13 and the rest under `_Z`, so the query leaves the counterpart open. Investment is negative where asset sales exceed purchases (housing in several countries, IT 2002 social protection, SK 2022-23 defence), and the types are shown as published. The IMF publishes no economic type by function, so IMF countries have no `types`; SK's start in 2010 and IS's in 1998. LI's come from eTab 501.032 (see Liechtenstein).

### Corrections, flags and notes

All in `src/lib/government-finances/build.ts`, from the December 2026 verification (`data/sources/VERIFICATION.md`):

- `OVERRIDES`: published values left out, each with its page note (XK functions 2019, a copy of 2017; UA functions 2011; TR sub-functions 2014; XK GF0107 2022; VAT for SM, which has no VAT, and BA, where the IMF series holds all indirect taxes; BA income tax 2005-08). Years are inclusive, and a `null` end means every later year. A left-out split's money stays in Other taxes (also in a year where Other taxes is otherwise `null`, so the groups keep their sum), and the generic "not published separately" note skips it. The build fails if an override matches no data.
- `BREAKS`: breaks the publishers do not flag (RS 2013 coverage, IT 1998 IRAP, NL 2006 health reform and others), each `{ country, year, keys, note }`: it adds a `b` flag to those keys and its note to the page. The build also flags `b` where population or the average household size moves more than 5 % in a year (`BREAK_LIMIT`).
- `COUNTRY_NOTES`: one-offs, definitions and context a citizen would otherwise misread; `METHOD_NOTES` (summary `methodNotes`) for every country: general government vs state budget, market-rate conversion, GFSM vs ESA, COFOG vs NATO defence, vintages, household breaks.
- Generated notes: coverage ("Published for fewer years than revenue and spending: spending by function for …; households for …; population for …", or "No spending by function is published"), years where the functions' COFOG total differs from total spending, IMF years with only some sub-functions, missing splits, estimated households, exchange-rate fallbacks. Sum-check exceptions also become page notes.

## Currency and denominators

- **Money:** million EUR at current prices, at each year's market rate. Eurostat GFS countries use Eurostat's MIO_EUR as published: ECU at market rates before 1999, and market rates for euro members before they adopted the euro, so those years differ from national euro figures (converted at the irrevocable rate) by up to 4-5 % for most members, 12 % for GR, 50 % for LT and SI. Ratios to GDP are unaffected. Otherwise national currency is converted with the annual average rate: Eurostat `ert_bil_eur_a`, with the IMF WEO implied rate where Eurostat has none (below). The rate series are kept in the source file.
- **Real terms (today's euros):** `prices[y]` = consumer price index ÷ national currency per EUR, rebased to 100 in `pricesBase`, the country's last year with prices (2025 for most; 2024 for UA, BY, SM, AD, MK, BA and LI; 2022 for RS), so today's euros (euros of `pricesBase`) = value × 100 / prices[y] = EUR[y] × (rate[y] / rate[base]) × (CPI[base] / CPI[y]). The amount is taken back to national currency at its year's rate, inflated with the country's own prices and converted at the base year's rate, so exchange-rate moves (TRY, CHF, ECU-era currencies) never count as real change. For Eurostat GFS countries the rate is the one behind MIO_EUR, `nama_10_gdp` CP_MNAC ÷ CP_MEUR (for euro members, euros at the irrevocable rate per ECU or euro before adoption, so their real terms follow the national euro series); for the others it is the conversion rate. Bulgaria's national currency is EUR since 1 January 2026, and Eurostat's BG national-currency series are euro-fixed.
- **Population, GDP, price levels, CPI:** Eurostat (`demo_pjan`, `nama_10_gdp`, `prc_ppp_ind`, `prc_hicp_aind`), or IMF WEO (`LP`, `NGDP` converted at `ert_bil_eur_a`, `PCPI`) for countries outside Eurostat GFS. Each series takes one source per country, never a year-by-year mix (bases differ): Eurostat unless WEO covers more of the years with money data, except where `DENOMINATOR_SOURCE` says otherwise: MD population from WEO (Eurostat counts long-term emigrants until 2013), MK population and GDP from WEO (Eurostat not back-revised for the 2021 census, and a newer GDP vintage than the IMF fiscal data), GE population from Eurostat (WEO switches to the 2024 census in 2024 only). HICP starts in 1996 (CH 2005) and the price level index ends in 2024: those years stay `null`, with no backcast. % of GDP uses the latest `nama_10_gdp`, which can be a newer vintage than the government table (NO, CH, IS 2024-25: up to 0.5 points). Population is 1 January for Eurostat and an annual figure for WEO; not harmonised.
- **Households:** Eurostat `lfst_hhnhtych` (EU-LFS counts, with their own breaks, mostly in 2021, flagged `b`). Where it's missing, population ÷ average household size (Eurostat `ilc_lvph01`, published to 0.1 and smoothed with a centred 3-year mean), scaled by the ratio count ÷ estimate in the nearest year that has both, so estimated and counted years join without a step; marked estimated on the page, with the household-size flags passed through. Where no count exists at all (CH, IS, AL, XK), the estimate is unscaled.
- **National households** (owner, 2026-12-17/18; `HOUSEHOLD_RULES` in `build.ts`): where Eurostat has no household count, the national statistics office's figures replace it, with the same rule (counted years take the count, the others population ÷ size scaled to the nearest count, marked estimated). Register counts are flagged `d` (definition differs from the survey counts).

  | Country | Counts                                                                                                                                                                        | Size, for the other years                                                                                                                                                                                                                                                                        |
  | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
  | UK      | ONS Families and households, sheet 5, all households, 2005-2025 (LFS, April-June); replaces Eurostat for the whole series; break 2011 (definition), 2020-21 reweighting noted | none needed                                                                                                                                                                                                                                                                                      |
  | GE      | 2014 census (1,109,130 private households)                                                                                                                                    | Integrated Household Survey, income per household ÷ income per person (Geostat `income.px`), 2006-2025, scaled by the census's own size (persons in private households ÷ households) over the survey's in 2014, because Eurostat's population before 2015 is on the pre-census basis; break 2014 |
  | MD      | none                                                                                                                                                                          | Household Budget Survey (statbank NIV030100: current table, 2019-2024 and the 2014-2018 usual-resident series chained, the 2006-2018 resident-population series for 2006-2013, break 2014), 3-year mean within each side of the break                                                            |
  | UA      | 2018-2022 (household living conditions survey, typed in)                                                                                                                      | survey sizes 1999-2022 (typed in, interpolated in missing years), 2001-2017 scaled to the 2018 count; nothing from 2023; break 2014 (Crimea, occupied territories)                                                                                                                               |
  | BY      | none                                                                                                                                                                          | UN DESA Database on Household Size and Composition: 2.67 (2005), 2.46 (2012), 2.34 (2019), interpolated and held flat outside (typed in)                                                                                                                                                         |
  | AD      | Estadística de llars (A013), 2021-2025, households on 31 December from the population estimate built on the parish registers (`d`)                                            | population ÷ the 2021 size                                                                                                                                                                                                                                                                       |
  | SM      | population register (Supplemento al Bollettino di Statistica), 2010, 2018, 2021, 2025 (`d`)                                                                                   | sizes of the counted years, interpolated, held at the nearest outside                                                                                                                                                                                                                            |
  | LI      | census 2010, 2015, 2020 (eTab 251.001d), then the household finance register 2021-2024 (eTab 411.222, `d`)                                                                    | as SM                                                                                                                                                                                                                                                                                            |

  This is the one exception to the one-source rule: a country's households can combine a count from one national source with a size from another (or several tables of one office, as MD), because no single national series covers the years. Per household is still unavailable for UA after 2022 (no counts or population) and MD in 2025 (the WEO population ends in 2024). National registers for DK, SE and NO are not used (Eurostat counts exist).

- **Exchange-rate gaps:** where Eurostat has no annual rate (BYN before 2016, for instance; IMF series for Belarus are in BYN throughout), the rate is the one implied by IMF WEO GDP in national currency (`NGDP`) and in USD (`NGDPD`), times Eurostat's USD per EUR. The page notes it.

## The page

The page logic is in `src/lib/government-finances/view.ts`, with its spec next to it; the charts are in `src/routes/government-finances/lib/`.

- **Opening view:** the reader's country, guessed from the browser's languages (`guessCountry`), else Germany. The year is the country's latest year with both revenue groups and spending functions (`defaultYear`). The state is kept in the URL (`?c=PT&y=2024&u=household&r=vat&s=GF07`).
- **Units** (`inUnit`): € per household (the default), € per person, PPS per person (€ ÷ price level index × 100) and % of GDP. A year with no denominator for the unit shows shares of €100 and offers per person.
- **Flows** (`buildModel` and `layout` in `src/lib/government-finances/sankey.ts`): six columns, three layers each side of the pooled budget. Revenue items → bases → types (plus borrowing) pool into the budget, which goes out to the functions (plus a surplus) → sub-functions, those under 2 % of spending grouped per function; a picked function shows all of its own. It is a tree (owner, 2026-12-18): every node has one parent, so no ribbons cross, and the economic types, which every function shares, are listed under Spending instead. Before the country's detail file loads, the revenue side shows the types and the summary's groups.
  - Every column adds up to its parent: zeros and negative parts are left out, items under 2 % of revenue are grouped into "Other …", a gap of 0.05 % or more gets an "Other" node, and a parent with one child, or whose parts exceed it, is not split. A function with net receipts is drawn on the revenue side. The budget is as tall as the taller of its two sides as drawn. `sankey.spec.ts` checks that every node passes on what it takes in, within its value.
  - A node picks a comparison category only where it is exactly that category: income tax on people, corporate tax, VAT, grants and social contributions (the type, not its bases), the summary's groups before the detail file loads, and the functions. Parts of a group (excise, property taxes, EU grants …) do not.
  - Colours mean a family: revenue blues (taxes, contributions, other), spending green, totals grey; borrowing and surplus are hatched. Orange marks only the picked category.
  - Labels: the budget's in its own top row; revenue types above their nodes; items, bases and functions to the left, over their own ribbons on a halo; sub-functions to the right. Each shows the amount and its share of revenue or spending, the share on its own line where the lane is too narrow. Nothing but the budget's label and the column heads sits above the columns' top. `sankey.spec.ts` checks that no two labels or heads overlap, and that no label rises above the top, in any country, year and spending view.
  - Below 600 px (owner, 2026-12-18) the Sankey becomes nested lists; tablets get the chart, its labels about 7-9 px.
- **Comparisons:**
  - The ranking compares one year across countries in that year's euros.
  - The line over the years uses today's euros (`prices`, see Currency) for € units; PPS and % of GDP are not adjusted.
  - The EU average weighs each EU-27 member by the unit's denominator: households, people or GDP (`euAverage`). It counts only members with data and says how many when fewer than 27.
- **Sources:** each chart's source line lists the datasets behind it, linked to their DOI or page and to the exact query for the country (`fillTemplate`).

## Licences

- **Eurostat:** reuse with credit, modifications stated.
- **OECD:** CC BY 4.0.
- **IMF:** free non-commercial redistribution with credit.
- **ONS:** Open Government Licence v3.0.
- **National statistics offices** (Geostat, NBS Moldova, Amt für Statistik Liechtenstein, State Statistics Service of Ukraine, Departament d'Estadística d'Andorra, Ufficio di Statistica San Marino) and **UN DESA:** reuse with the source named; each chart credits them.

The page is free and credits each source on every chart.
