# Government Finances: data and method

The method behind `/government-finances`: where general government money comes from and where it goes, for every European country with comparable data. Bead w-zduz; research in the workspace report "European government finances tool".

## Scope

- **Sector:** general government (ESA S13 / GFSM general government), consolidated: central, state, local and social security funds together. Never the central budget alone.
- **Countries:**
  - Eurostat (ESA 2010): EU-27, NO, IS, CH.
  - OECD (ESA 2010): UK, from SNA Table 12 (revenue by ESA transaction, total spending `OTE`, balance `B9`) and Table 11 (COFOG). Eurostat no longer publishes any UK government series.
  - IMF GFS (GFSM 2014): TR, GE, MD, UA, AL, BY, XK, SM, AD, RS, MK, BA (`GFS_SOO` revenue and expenditure, `GFS_COFOG` functions).
  - IMF World Economic Outlook totals (revenue `GGR`, spending `GGX`, balance `GGXCNL`): ME, and LI with taxes by type from OECD Global Revenue Statistics. WEO mixes actuals and projections; each country and indicator carries `LATEST_ACTUAL_ANNUAL_DATA` on its SDMX group, and later years are dropped (where it is missing, years up to two before the WEO update year are kept). The same cut applies to the WEO denominators. Revenue is kept only in years with spending: LI's WEO revenue before 2011 is taxes only. No country shows revenue groups in a year without total revenue, so LI's OECD taxes start in 2011 too. LI's WEO figures are not consolidated (a country note says so).
  - MC and VA are listed with no comparable data (a source file with no series and a note).
- **Years:** 1995 to the latest published year. Published data only; no projections and no estimated values. Gaps stay `null` and the page says "no data".

## Pipeline

Same shape as `/company-trends`: generated source files, pure build rules in `src/lib`, and a spec that checks the output is in sync.

1. `scripts/government-finances/fetch.ts` calls the public APIs and writes one **source file per country**, `src/routes/government-finances/data/sources/countries/<ISO2>.json`. It keeps native codes and units, with each source's flags and the retrieval date. The queries (items, filters, URL builders) are defined once in `src/lib/government-finances/queries.ts`, which also builds `sources.json`. Each IMF WEO request asks every WEO indicator (`GGR`, `GGX`, `GGXCNL`, `LP`, `NGDP`, `NGDPD`, `PCPI`); each plan keeps the ones it uses. `--country PT` refreshes one country, and `--cache <dir>` reuses downloaded responses. Raw API responses go to the cache, which is not committed.
2. `src/lib/government-finances/build.ts` holds the mapping from ESA and GFSM codes to the page's categories, the checks, and the currency conversion. It is pure, with no I/O.
3. `scripts/government-finances/build.ts` reads the source files and writes `data/summary.json` and `data/detail/<ISO2>.json`.
4. `src/lib/government-finances/build.spec.ts` checks:
   - the output matches a fresh build of the sources;
   - revenue groups sum to total revenue, within 0.5 % (or a recorded exception);
   - functions sum to their own source's COFOG total (`gov_10a_exp` TOTAL, OECD Table 11 `_T`, IMF `TOTOUT` for every IMF country, kept as `total` in the detail file), else to total spending;
   - no revenue group is shown in a year without total revenue, and no function in a year without total spending;
   - `prices` is 100 in `pricesBase`, the last year with prices;
   - sub-functions sum to their function, except IMF years where the published groups add up to less than the function while some groups are missing (IMF COFOG then publishes only some groups; a generated note names those years);
   - revenue − spending = balance;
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

`data/sources/sources.json` maps each source key to `{ publisher, dataset, title, doi?, page, api, licence, credit }`. `api` is the exact query fetch sends for one country, with `{geo}` for the country's code at that publisher (Eurostat geo, else ISO alpha-3) and `{currency}` for its currency (`ert_bil_eur_a`), so every chart can link to the query that returns its numbers. Eurostat datasets are sent for all countries at once, with one `geo=` per country. The spec checks that `sources.json` is what `queries.ts` writes and that every template, filled in, equals each country's query.

### Output

`data/summary.json` is loaded with the page: about 276 KB raw and 92 KB gzipped (December 2026), target under 300 KB raw. Arrays are indexed by `year − firstYear`, and `null` means no data that year. A series with no data in any year is left out, so an absent key also means no data. Every value, population and households included, keeps 4 significant digits (rounding error at most 0.05 %, inside the 0.5 % sum checks).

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

`data/detail/<ISO2>.json` holds the COFOG sub-functions (`GF0101`…), loaded when a function is opened: `{ id, firstYear, total?, functions: Record<Cofog2, Series>, sources, flags }` (only sub-functions with data). `total` is the functions' own COFOG total as the source publishes it, in years with functions; it can differ from total spending.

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

LI has taxes by OECD code (1100, 1200, 5111, 2000, the rest); its non-tax revenue (WEO revenue − OECD `TOTALTAX`) has no breakdown and is counted in sales, the same rule as IMF countries whose other revenue is not broken down. ME has totals only.

IMF COFOG codes are mapped to the Eurostat form: `GF071` and `GF0140` (two-digit function, one-digit group, optional trailing 0 for collective services) become `GF0701` and `GF0104`; `GF0712` is the IMF's code for 07.1 and becomes `GF0701`; other level-3 lines only fill a missing group as their sum; `TOTOUT` (total outlays) is the IMF countries' COFOG total (`cofogTotal`): the functions' sum check runs against it, the gap note compares it with total spending, and it is the detail file's `total`; it is total spending only where the IMF publishes no expenditure (MD 2002). Sub-functions are dropped in years where their function is missing.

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
- **Households:** Eurostat `lfst_hhnhtych` (EU-LFS counts, with their own breaks, mostly in 2021, flagged `b`). Where it's missing, population ÷ average household size (Eurostat `ilc_lvph01`, published to 0.1 and smoothed with a centred 3-year mean), scaled by the ratio count ÷ estimate in the nearest year that has both, so estimated and counted years join without a step; marked estimated on the page, with the household-size flags passed through. Where no count exists at all (CH, IS, AL, XK), the estimate is unscaled. The UN household size file could not be downloaded from fugaku (HTTP 403), so GE, MD, UA, BY, AD, SM and LI have no households; per household is unavailable there. National household registers (DK, SE, NO, UK after 2019) are not used.
- **Exchange-rate gaps:** where Eurostat has no annual rate (BYN before 2016, for instance; IMF series for Belarus are in BYN throughout), the rate is the one implied by IMF WEO GDP in national currency (`NGDP`) and in USD (`NGDPD`), times Eurostat's USD per EUR. The page notes it.

## The page

The page logic is in `src/lib/government-finances/view.ts`, with its spec next to it; the charts are in `src/routes/government-finances/lib/`.

- **Opening view:** the reader's country, guessed from the browser's languages (`guessCountry`), else Germany. The year is the country's latest year with both revenue groups and spending functions (`defaultYear`). The state is kept in the URL (`?c=PT&y=2024&u=household&r=vat&s=GF07`).
- **Units** (`inUnit`): € per household (the default), € per person, PPS per person (€ ÷ price level index × 100) and % of GDP. A year with no denominator for the unit shows shares of €100 and offers per person.
- **Flows** (`flows`): revenue groups, plus borrowing in a deficit, pool into one node and go out to the functions, plus a surplus. Where the parts fall short of their total by more than 0.5 %, an "Other" node closes the gap. Below 600 px the Sankey becomes two ranked lists.
- **Comparisons:**
  - The ranking compares one year across countries in that year's euros.
  - The line over the years uses today's euros (`prices`, see Currency) for € units; PPS and % of GDP are not adjusted.
  - The EU average weighs each EU-27 member by the unit's denominator: households, people or GDP (`euAverage`). It counts only members with data and says how many when fewer than 27.
- **Sources:** each chart's source line lists the datasets behind it, linked to their DOI or page and to the exact query for the country (`fillTemplate`).

## Licences

- **Eurostat:** reuse with credit, modifications stated.
- **OECD:** CC BY 4.0.
- **IMF:** free non-commercial redistribution with credit.

The page is free and credits each source on every chart.
