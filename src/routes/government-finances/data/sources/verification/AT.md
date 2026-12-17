# Austria (AT): verification

Checked 2026-12-17 against the files built for w-zduz.1 (`sources/countries/AT.json`, the AT entry in `summary.json`, `detail/AT.json`). Plan: Eurostat (ESA 2010), general government (S13), consolidated.

## Sources checked

- Eurostat `gov_10a_main`, unit `PC_GDP` (TR, TE, B9), last updated 2026-10-21:
  https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=AT&sector=S13&unit=PC_GDP&na_item=TR&na_item=TE&na_item=B9
- Statistik Austria, "Einnahmen und Ausgaben des Staates" (ESVG 2010, konsolidiert), page and annual table created 2026-09-30:
  - https://www.statistik.at/statistiken/volkswirtschaft-und-oeffentliche-finanzen/oeffentliche-finanzen/oeffentliche-finanzen/einnahmen-und-ausgaben-des-staates
  - https://www.statistik.at/fileadmin/pages/230/Struktur_der_Einnahmen_und_Ausgaben_des_Staates_konsolidiert_Jahresdaten_20260930.ods
- Statistik Austria, "Öffentliches Defizit ab 1995" (EDP notification, September 2026):
  - https://www.statistik.at/statistiken/volkswirtschaft-und-oeffentliche-finanzen/oeffentliche-finanzen/maastricht-indikatoren/oeffentliches-defizit/oeffentlicher-ueberschuss
  - https://www.statistik.at/fileadmin/pages/235/Oeffentliches_Defizit_ab1995.ods

## Compared figures (million EUR, % of GDP)

| Year | Item | Built (summary) | Statistik Austria | Diff | Built % GDP | Eurostat % GDP |
|---|---|---:|---:|---:|---:|---:|
| 2025 | Revenue | 261,305 | 261,305 | 0 | 50.4 | 50.4 |
| 2025 | Spending | 282,677 | 282,677 | 0 | 54.6 | 54.6 |
| 2025 | Balance | −21,372 | −21,372 | 0 | −4.1 | −4.1 |
| 2024 | Revenue | 250,239 | 250,239 | 0 | 50.1 | 50.1 |
| 2024 | Spending | 273,191 | 273,191 | 0 | 54.6 | 54.6 |
| 2024 | Balance | −22,953 | −22,953 | 0 | −4.6 | −4.6 |
| 2015 | Revenue | 173,569 | 173,569 | 0 | 50.7 | 50.7 |
| 2015 | Spending | 175,201 | 175,201 | 0 | 51.2 | 51.2 |
| 2015 | Balance | −1,631.5 | −1,631.4 | 0 | −0.5 | −0.5 |
| 1995 | Revenue | 91,559 | 87,714 | **+4.4 %** | 49.9 | 49.9 |
| 1995 | Spending | 102,892 | 98,570 | **+4.4 %** | 56.0 | 56.0 |
| 1995 | Balance | −11,332 | −10,856 | **+4.4 %** | −6.2 | −6.2 |

Deficit 1996–1998, built vs national: −8,504.5 vs −8,303.1 (+2.4 %), −4,901.6 vs −4,924.3 (−0.5 %), −5,340.9 vs −5,377.5 (−0.7 %). From 1999 the two agree to the rounding.

The national and Eurostat figures are the same ESA 2010 numbers (Statistik Austria compiles the EDP notification), so there is no definitional national-vs-international difference. The 1995–1998 gap comes from the unit, not from the definitions (issue 1).

## Plausibility

- **Revenue groups, 2024 (share of revenue):** social contributions 31.6 %, income tax on people 19.6 %, VAT 15.7 % (7.9 % of GDP), other taxes 13.3 %, sales 11.6 %, corporate tax 6.1 %, transfers 2.1 %. The groups sum to total revenue. All plausible for Austria: social-insurance financing is large and VAT is at the EU norm. The income-tax split comes from `gov_10a_taxag` (`D51A_C1`/`D51B_C2`), because `gov_10a_main` has no D51A/D51B rows for AT. The 2016 fall in income tax (36.7 bn to 32.9 bn) matches the 2015/16 tax reform.
- **COFOG L1, 2024 (share of spending):** social protection 41.2 % (old age `GF1002` alone is 70.7 bn, 26 % of spending, as expected for a pensions-heavy system), health 17.1 %, general public services 10.9 %, economic affairs 12.8 %, education 9.6 %, defence 1.2 % (about 0.7 % of GDP, typical for neutral Austria). Economic affairs rises to 17.7 % in 2020 (COVID-19 support such as the short-time work scheme and the fixed-cost subsidy), then stays high through 2023 (energy support). All plausible.
- **L1 vs total:** in 2024 the L1 functions sum to 272,672 against TE of 273,191 (0.19 %, within tolerance; `gov_10a_exp` TOTAL is 272,668, from an earlier revision). COFOG 2025 is not yet published (null), as expected.
- **Break in 1997:** sales (P11+P12+P131) fall from 8.3 bn to 5.7 bn, environment (GF05) from 2.37 bn to 0.74 bn and housing (GF06) from 2.66 bn to 1.28 bn. This is a real break: municipal enterprises (waste, water, housing) were moved out of general government in 1997. Eurostat sets no flag for it.

## Gaps, flags, currency, denominators

- **Currency:** the euro since 1999 (ATS 13.7603 per EUR). No redenomination inside the series. See issue 1 for 1995–1998.
- **Flags:** none on the money series. Households carry the 2021 LFS break flag (`b`), which is passed through.
- **Households:** counted (`lfst_hhnhtych`) from 2006, estimated 2003–2005 as population ÷ EU-SILC household size. The sizes are published to one decimal (2.4, 2.4, 2.3), so the estimate jumps by 5 % in 2005 (3.39 M to 3.57 M), then falls to the counted 3.51 M in 2006. The counted average size in 2024 is 9.16 M ÷ 4.19 M = 2.19, which is plausible. 1995–2002 have no households, so the default unit has no value in those years.
- **Population:** 7.94 M (1995) to 9.20 M (2025), as expected. **GDP:** 500 bn EUR in 2024, as expected.
- **HICP** starts in 1996 (`prc_hicp_aind`), so 1995 cannot be shown in today's euros. **Price level** (`prc_ppp_ind`) ends in 2024, so 2025 has no PPS.

## Verdict

From 1999 the totals match Statistik Austria and Eurostat exactly. Revenue groups and COFOG shares are plausible. There is one issue that spans the pipeline: the 1995–1998 amounts are in ECU-based MIO_EUR rather than in the euro-fixed national series, which puts them 4.4 % above the national figures in 1995. There are minor notes on the 1997 break, the estimated households and the 1995 HICP gap.

## Issues

1. **Medium, pipeline:** euro-area amounts before euro adoption use Eurostat MIO_EUR, which is ECU at market rates, instead of MIO_NAC (euro-fixed: the former currency converted at the irrevocable rate). For AT 1995 this overstates revenue, spending and balance by 4.4 % against Statistik Austria (2.4 % in 1996, −0.5 % to −0.7 % in 1997–98). % of GDP is not affected, because `nama_10_gdp` CP_MEUR is also in ECU. Per person and per household amounts in today's euros are affected. The same applies to every euro member before its adoption year, and more for countries whose currency moved against the ECU (for example IT, ES, PT, GR, FI). Fix: for euro-area members, take `gov_10a_main`/`gov_10a_exp`/`gov_10a_taxag` in MIO_NAC and GDP in CP_MNAC. These equal EUR from adoption onwards. Keep MIO_EUR for non-euro countries.
2. **Low, source break:** 1997 break in sales, GF05 and GF06 (municipal enterprises reclassified out of S13). Eurostat sets no flag for it. Consider a page note for AT 1997.
3. **Low, gap:** the 2003–2005 households estimate uses a household size rounded to 0.1, which makes a 5 % jump in 2005 and a reversal in 2006. This is acceptable for an estimate that is already flagged.
4. **Low, gap:** HICP for AT starts in 1996, so 1995 has no today's-euros value. Statistik Austria's VPI covers 1995 if needed, though the plan's one-source rule argues against mixing.
