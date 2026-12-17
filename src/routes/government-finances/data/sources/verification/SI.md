# Slovenia (SI): verification

Checked 2026-12-17 against the files built for w-zduz.1 (`sources/countries/SI.json`, the SI entry in `summary.json`, `detail/SI.json`). Plan: Eurostat (ESA 2010), general government (S13), consolidated.

## Sources checked

- Eurostat `gov_10a_main`, units `PC_GDP`, `MIO_NAC` and `MIO_EUR` (TR, TE, B9), last updated 2026-10-21:
  https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=SI&sector=S13&unit=PC_GDP&na_item=TR&na_item=TE&na_item=B9
- Statistical Office of the Republic of Slovenia (SURS), SiStat table 0314905S "Surplus (+) / deficit (-) and debt of general government, Slovenia, annually" (ESA 2010, EDP notification), updated 2026-09-25:
  - https://pxweb.stat.si/SiStatData/pxweb/en/Data/-/0314905S.px
  - API: https://pxweb.stat.si/SiStatData/api/v1/en/Data/0314905S.px
- SURS table 0314910S (main aggregates of general government) and H247S (expenditure by function), listed to confirm the series exist; not compared line by line.

## Compared figures (million EUR, % of GDP)

SURS publishes the years before 2007 in euro-fixed terms (tolars converted at the irrevocable rate, 239.640 SIT per EUR), which equals Eurostat `MIO_NAC`. The build uses Eurostat `MIO_EUR`, which for those years is tolars converted to ECU/EUR at the market rate of each year.

| Year | Item | Built (summary) | SURS | Diff | Built % GDP | Eurostat % GDP | SURS % GDP |
|---|---|---:|---:|---:|---:|---:|---:|
| 2025 | Revenue | 32,971 | 32,970.7 | 0 | 46.3 | 46.3 | 46.3 |
| 2025 | Spending | 34,783 | 34,782.7 | 0 | 48.9 | 48.9 | 48.9 |
| 2025 | Balance | −1,812 | −1,812.0 | 0 | −2.5 | −2.5 | −2.5 |
| 2024 | Revenue | 30,744 | 30,744.1 | 0 | 45.6 | 45.6 | 45.6 |
| 2024 | Spending | 31,316 | 31,316.1 | 0 | 46.4 | 46.4 | 46.4 |
| 2024 | Balance | −571.9 | −571.9 | 0 | −0.8 | −0.8 | −0.8 |
| 2015 | Revenue | 17,960 | 17,960.0 | 0 | 46.7 | 46.7 | 46.7 |
| 2015 | Spending | 19,052 | 19,052.4 | 0 | 49.5 | 49.5 | 49.5 |
| 2015 | Balance | −1,092.3 | −1,092.3 | 0 | −2.8 | −2.8 | −2.8 |
| 1995 | Revenue | 7,329.8 | 4,737.3 | **+54.7 %** | 44.8 | 44.8 | 44.8 |
| 1995 | Spending | 8,660.1 | 5,597.1 | **+54.7 %** | 53.0 | 53.0 | 53.0 |
| 1995 | Balance | −1,330.3 | −859.8 | **+54.7 %** | −8.1 | −8.1 | −8.1 |

Ratio of built (`MIO_EUR`) to SURS / `MIO_NAC` revenue: 1995 1.547, 1996 1.395, 1997 1.324, 1998 1.289, 1999 1.232, 2000 1.160, 2001 1.099, 2002 1.061, 2003 1.025, 2004 1.002, 2005–2006 1.000, from 2007 (euro adoption) identical.

SURS compiles the EDP notification that Eurostat publishes, so the national and Eurostat figures are the same ESA 2010 numbers; there is no definitional national-vs-international difference. The pre-2004 gap is a unit choice in the pipeline (issue 1). % of GDP is unaffected because `nama_10_gdp` `CP_MEUR` uses the same market-rate conversion.

## Plausibility

- **Revenue groups, 2024 (share of revenue):** social contributions 37.7 %, VAT 17.4 % (7.9 % of GDP), other taxes 12.2 %, income tax on people 11.7 %, sales 10.5 %, corporate tax 5.8 %, transfers 4.6 %. The groups sum to total revenue (30,744.2 vs 30,744.1). Plausible for Slovenia: a social-insurance-financed system with high contributions and a comparatively small personal income tax. Corporate tax rises in 2024 (rate raised from 19 % to 22 %). The income-tax split comes from `gov_10a_taxag` (`D51A_C1` / `D51B_C2`).
- **VAT 1995–1998 null:** correct. Slovenia introduced VAT on 1 July 1999 (replacing the sales tax), so 1999 is a half year (987.7) and other taxes fall from 3,248 (1998) to 1,652 (2000). The page note "Where VAT is not published separately, it is counted in Other taxes" is true but does not tell citizens that VAT did not exist yet (issue 3).
- **COFOG L1, 2024 (share of spending):** social protection 36.7 % (old age `GF1002` 6.9 bn, 22 % of spending: pensions-heavy, as expected), health 17.3 %, economic affairs 12.3 %, education 11.8 %, general public services 9.9 %, public order 3.3 %, recreation 3.2 %, defence 3.0 % (1.4 % of GDP, in line with Slovenia's NATO reporting), environment 1.5 %, housing 0.9 %. All plausible.
- **Spikes that are real:** economic affairs is 21 % of spending in 2013 (4.37 bn; bank recapitalisation, deficit −14.6 % of GDP) and 16 % in 2020, 14 % in 2021 (COVID-19 support), then energy support in 2022–2023.
- **L1 vs total:** in 2024 the L1 functions sum to 31,334 against TE of 31,316 (0.06 %, within tolerance). COFOG 2025 is not yet published (null), as expected.
- **1995 break in COFOG:** general public services fall from 1,835 (1995) to 945 (1996), with `GF0101` (executive and legislative organs, financial and fiscal affairs) at 1,154 in 1995 and 281 in 1996; economic affairs also drops (1,011 to 758). Total spending barely changes in national currency (5,597 to 5,474), and the 1995 deficit is −8.1 % of GDP against −1.1 % in 1996, so 1995 carries one-off transfers (mid-1990s bank rehabilitation and related capital transfers) booked under GF01. This is in Eurostat's data as published, with no flag (issue 4).

## Gaps, flags, currency, denominators

- **Currency:** tolar (SIT) until 2006, euro from 1 January 2007 (239.640 SIT per EUR). No redenomination inside the series. See issue 1 for 1995–2006.
- **Source file bloat:** `SI.json` (like every Eurostat country) carries the full `gov_10a_exp` set twice, in `MIO_EUR` and `MIO_NAC`. The build reads only `MIO_EUR`. The `MIO_NAC` copy is exactly the series the fix for issue 1 needs.
- **Flags:** none on money series. Population carries the 2008 break (`b`, move to the register-based census) and households the 2021 LFS break (`b`): households fall from 914,100 (2020) to 835,400 (2021), −8.6 %. Both are passed through.
- **Households:** counted (`lfst_hhnhtych`) from 2006, estimated 2005 as population ÷ EU-SILC size (2.8), giving 713,425; the counted 2006 value is 754,000 (+5.7 %). Average size 2.66 in 2006 and 2.46 in 2024, plausible for Slovenia (EU-SILC 2.4). No households 1995–2004.
- **Population:** 1.99 M (1995) to 2.13 M (2025). **GDP:** 67.5 bn EUR in 2024, 71.2 bn in 2025, as expected.
- **HICP** starts in 1996, so 1995 has no today's-euros value. **Price level** ends in 2024.

## Verdict

From 2005 the totals match SURS and Eurostat exactly, and % of GDP matches in every year checked. Revenue groups and COFOG shares are plausible. One pipeline issue is serious for Slovenia: amounts before euro adoption use market-rate `MIO_EUR`, which overstates 1995 amounts by 55 % against the national euro-fixed series (still +23 % in 1999, +6 % in 2002). Per-person and per-household amounts in today's euros are distorted for 1995–2003 because the tolar depreciated with Slovenia's high inflation, which the HICP deflator then counts a second time.

## Issues

1. **High, pipeline (units):** pre-euro amounts use Eurostat `MIO_EUR` (market-rate ECU/EUR) instead of `MIO_NAC` (euro-fixed). For SI, built revenue, spending and balance are 54.7 % above SURS in 1995, 39.5 % in 1996, 23.2 % in 1999, 6.1 % in 2002, 2.5 % in 2003, and match from 2004. % of GDP is unaffected. Real (today's euros) per person/per household values in 1995–2003 are overstated by the same factors, because HICP deflation is applied on top of a conversion that already absorbed tolar depreciation. Fix: for euro-area members take `gov_10a_main`, `gov_10a_exp`, `gov_10a_taxag` in `MIO_NAC` and GDP in `CP_MNAC` (equal to EUR from the adoption year). Same issue as AT, larger for SI.
2. **Low, other:** every Eurostat source file stores the `gov_10a_exp` series in both `MIO_EUR` and `MIO_NAC`; the build reads only one. Either switch to `MIO_NAC` (issue 1) and drop `MIO_EUR`, or drop the unused copy, which shrinks the 2.9 MB of source files.
3. **Low, mapping/note:** VAT is null 1995–1998 because Slovenia had no VAT before 1 July 1999 (1999 is a half year). The generic note "Where VAT is not published separately" reads as missing data. Suggest a country note: "VAT introduced 1 July 1999; before that, sales tax is in Other taxes."
4. **Low, source break:** 1995 COFOG shows general public services (GF0101) at about 4x the 1996 level, matching the 1995 deficit of −8.1 % of GDP (one-off transfers). Real, but unflagged; consider a note for SI 1995.
5. **Low, gap:** households: 2005 is estimated with a household size rounded to 0.1 (5.7 % step into 2006); 2021 LFS break (−8.6 %) is flagged. HICP missing for 1995.
