# BE (Belgium): verification

Checked 2026-12-17 against the data built on 2026-12-17 (`sources/countries/BE.json`, the BE entry in `summary.json`, `detail/BE.json`). Plan: eurostat (ESA 2010).

## Sources checked

- National Accounts Institute (NAI/ICN), compiled by the National Bank of Belgium: "General government accounts 2025", data as at 6 October 2026, Table 1. <https://www.nbb.be/doc/dq/e/dq3/histo/nedb2610.pdf>
- NBB.Stat SDMX, dataflow `BE2,DF_NFGOV_DISS,1.0` (non-financial accounts of general government, S1300, € million and % of GDP), 1995-2025. <https://nsidisseminate-stat.nbb.be/rest/data/BE2,DF_NFGOV_DISS,1.0/all?startPeriod=1995&endPeriod=2025>
- Eurostat `gov_10a_main`, unit `PC_GDP`, S13, TE/TR/B9 (updated 2026-10-21). <https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?format=JSON&geo=BE&sector=S13&unit=PC_GDP&na_item=TE&na_item=TR&na_item=B9>

## Totals compared (€ million; % of GDP in brackets)

| Year | Item | Page (summary.json) | Page ÷ page GDP | NAI / NBB.Stat | Eurostat PC_GDP | Agrees? |
|---|---|---|---|---|---|---|
| 2025 (p) | Revenue | 315,400 | 49.2 | 315,403 (49.2) | 49.2 | yes |
| 2025 (p) | Spending | 348,830 | 54.4 | 348,826 (54.4) | 54.4 | yes |
| 2025 (p) | Balance | -33,423 | -5.2 | -33,423 (-5.2) | -5.2 | yes |
| 2024 | Revenue | 308,090 | 49.7 | 308,088 (49.7) | 49.7 | yes |
| 2024 | Spending | 335,330 | 54.1 | 335,330 (54.1) | 54.1 | yes |
| 2024 | Balance | -27,241 | -4.4 | -27,241 (-4.4) | -4.4 | yes |
| 2015 | Revenue | 213,610 | 51.4 | 213,609.7 | 51.4 | yes |
| 2015 | Spending | 223,900 | 53.9 | 223,895.8 | 53.9 | yes |
| 2015 | Balance | -10,286 | -2.5 | -10,286.1 (-2.5) | -2.5 | yes |
| 1995 | Revenue | 106,020 | 48.1 | 101,322.1 | 48.1 | ratio yes, € level no (+4.6 %) |
| 1995 | Spending | 115,950 | 52.6 | 110,811.6 | 52.6 | ratio yes, € level no (+4.6 %) |
| 1995 | Balance | -9,929.7 | -4.5 | -9,489.5 (-4.5) | -4.5 | ratio yes, € level no (+4.6 %) |

GDP on the page matches the NAI figures (2024: 619,368; 2025: 640,853). From 1999 on, the page, Eurostat and the NAI are the same numbers: the NAI compiles the ESA accounts and transmits them to Eurostat, so there is no national-vs-international difference in the totals.

Before 1999 the page uses Eurostat `MIO_EUR`, which is ECU at market rates. The NAI and Eurostat's own `MIO_NAC` give Belgian francs converted at the fixed rate (40.3399 BEF per euro). The two differ by +4.6 % (1995), +2.7 % (1996), -0.5 % (1997) and -0.7 % (1998). Ratios to GDP are unaffected because GDP uses the same unit. Euro amounts, per-person figures and inflation-adjusted trends are affected: in ECU, spending falls 1.4 % from 1996 to 1997, while in fixed-rate euros it rises 1.7 %. See issue 1.

## Breakdown definitions vs national tables

These differ by definition, not by error:

- **Income tax on people:** NBB "direct taxes on households" (DTX_I) is 75,782 in 2024; the page shows 73,712 (ESA D51A+C1).
- **Corporate tax:** NBB DTX_C is 27,602; the page shows 27,027 (D51B+C2). The NBB items have a wider scope; each is within 3 %.
- **Social contributions:** NBB "actual social contributions" (SCA) is 80,658 in 2024; the page shows 94,416 (D61REC). The page's figure also includes imputed contributions (D612), mainly for civil-service pensions.

## Plausibility

- **Revenue groups, 2024 (% of revenue):**

  | Income tax | Corporate tax | VAT | Other taxes | Social contributions | Transfers | Sales |
  |---|---|---|---|---|---|---|
  | 23.9 | 8.8 | 12.3 | 14.2 | 30.6 | 1.6 | 8.6 |

  The groups sum to total revenue in every year. This is a typical Belgian profile: high labour taxes and social contributions, and VAT around 6 % of GDP. Corporate tax peaks in 2024 and falls in 2025, which matches the NAI commentary ("dropped by 0.3 pp after an exceptionally high level in 2024").
- **COFOG L1, 2024 (% of spending):**

  | Social protection | Health | General public services | Economic affairs | Education | Public order | Defence | Other |
  |---|---|---|---|---|---|---|---|
  | 37.7 | 14.8 | 13.2 | 11.9 | 11.7 | 3.2 | 2.4 | 5.1 |

  Old age (GF1002) is 62,984, or 10.2 % of GDP: pensions-heavy, as expected. Defence is 1.3 % of GDP and rises sharply in 2022-24. Public debt transactions (GF0107) are 14,476, close to the NAI interest figure of 13,603.
- **Sum checks:**
  - L1 functions sum to TE within 0.01 % (2024: `gov_10a_exp` TOTAL is 335,287.9 against TE 335,329.6).
  - L2 sub-functions exist from 2001; L1 exists from 1995.
- **Defence sub-functions:** GF0205 is about €400 m in 2001-2003 and €1 m from 2004. This is a reclassification at source, not a pipeline fault.

## Gaps, flags, denominators

- **Flags:** `b` in 2009 (Eurostat break in `gov_10a_main`); `p` for 2025 totals and 2024 functions. Functions end in 2024, totals in 2025.
- **Currency:** euro from 1999; see the pre-1999 note above. No redenomination.
- **Population:** `demo_pjan`, 10.13 m (1995) to 11.88 m (2025), with census breaks flagged in 2011-12. Plausible.
- **GDP:** `nama_10_gdp`, 619 bn in 2024. Matches the NAI.
- **Households:**
  - 2006-2025 are real (LFS `lfst_hhnhtych`), with an average size of 2.27-2.40. Plausible: SILC gives 2.3, and Statbel reports about 2.3.
  - 2003-2005 are estimated as population ÷ SILC household size. That size is published rounded to one decimal (2.3), so the estimate jumps 2.3 % from 2005 (4.54 m) to 2006 (4.44 m). The real 2006 size is 2.37. The estimate is flagged on the page. Minor.
  - LFS breaks are flagged in 2017 and 2021.
- **Price level and HICP:** the HICP (`prc_hicp_aind`) starts in 1996, so 1995 has no deflator. This is generic to the Eurostat source, not specific to BE.

## Verdict

From 1999 on, the totals, breakdowns and denominators agree with the national compiler (NAI/NBB) and with Eurostat's % of GDP to the published rounding. One issue: 1995-1998 euro amounts are ECU at market rates instead of fixed-rate euros, 4.6 % too high in 1995 compared with the national figures. There is also a small step in the household estimate.

## Issues

1. **Medium (units):** 1995-1998 money is ECU at market rates (`MIO_EUR`). For a euro-area member it should be euro-fixed (`MIO_NAC`), which the NAI publishes and the source file already holds for `gov_10a_exp`. Fix: for euro-area members, use `MIO_NAC` for all ESA money series and GDP (fetch `gov_10a_main`, `gov_10a_taxag` and `nama_10_gdp` in `MIO_NAC`/`CP_MNAC` too). Applies to all euro countries before their entry year.
2. **Low (other):** the 2003-2005 household estimate uses a household size rounded to one decimal, which makes a 2.3 % step down in 2006. Fix: scale the estimate to the first LFS year, for example by using the ratio of LFS-implied to SILC size in 2006, or accept and note it.
