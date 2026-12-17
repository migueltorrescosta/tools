# Albania (AL): verification

Checked 2026-12-17 against the files built for w-zduz.1 (`sources/countries/AL.json`, the AL entry in `summary.json`, `detail/AL.json`) and the raw IMF responses in the fetch cache. Plan: IMF GFS (GFSM 2014), general government (S13), national currency (ALL), converted to EUR with Eurostat `ert_bil_eur_a`.

## Sources checked

- Ministry of Finance and Economy, "Treguesit fiskal sipas buxhetit të konsoliduar", January–December 2025. It includes a table of 12-month totals for 2015–2025 (consolidated budget, cash basis, million ALL):
  https://financa.gov.al/wp-content/uploads/2026/03/Treguesit-analitik-fiskal-DHJETOR-2025.pdf
- Ministry of Finance, Fiscal Risk Statement 2024 (revenue, expenditure and balance as % of GDP for 2020–2024; ALL/EUR rate):
  https://financa.gov.al/wp-content/uploads/2025/12/Fiscal-Risk-Statement-2024.pdf
- Ministry of Finance, "Ekonomia në fokus", December 2006 (2006 outturn: revenue 226,283, expenditure 254,762, deficit 28,476 million ALL):
  https://arkiva.financa.gov.al/wp-content/uploads/2017/12/ekonomia_ne_fokus_dhjetor_2006.pdf
- INSTAT, Population and Housing Census 2023, main results (2,402,113 residents; 755,950 households, average size 3.2):
  https://www.instat.gov.al/en/themes/censuses/census-of-population-and-housing/publications/2023/main-results-of-the-population-and-housing-census-2023/
- Raw IMF GFS_SOO and GFS_COFOG responses (cache files `6eaed200…json` and `e22964a2…json`), used for the `BASES_OF_RECORDING_CASH_NON_CASH` attribute of each observation.

There is no Eurostat government finance series for AL (`gov_10a_main` covers only the EU and EFTA), so the comparison is with the Ministry and with Ministry % of GDP figures.

## Compared figures (million ALL)

| Year | Item | Built (IMF GFS) | MoF consolidated budget | Diff | Built % GDP | MoF % GDP |
|---|---|---:|---:|---:|---:|---:|
| 2025 | Revenue | 754,239 | 754,608 | −0.05 % | 28.5 | – |
| 2025 | Spending | 801,026 | 801,694 | −0.08 % | 30.2 | – |
| 2025 | Balance | −46,787 | −47,086 | 299 | −1.8 | – |
| 2024 | Revenue | 710,130 | 710,328 | −0.03 % | 28.2 | 28.1 |
| 2024 | Spending | 728,087 | 728,572 | −0.07 % | 28.9 | 28.8 |
| 2024 | Balance | −17,957 | −18,244 | 287 | −0.7 | −0.7 |
| 2016 | Revenue | 389,534 | 407,021 | **−4.3 %** | – | – |
| 2016 | Balance | −35,953 | −26,676 | **−9,277** | – | – |
| 2015 | Revenue | 379,381 | 379,206 | +0.05 % | 26.2 | – |
| 2015 | Spending | 425,082 | 431,408 | −1.5 % | 29.3 | – |
| 2015 | Balance | −45,701 | −52,202 | 6,501 | −3.2 | – |
| 2006 | Revenue | 228,972 | 226,283 | +1.2 % | 25.3 | – |
| 2006 | Spending | 258,667 | 254,762 | +1.5 % | 28.6 | – |
| 2006 | Balance | −29,695 | −28,476 | −1,219 | −3.3 | – |

The earliest year with data (2005: revenue 203,445, spending 232,061, balance −28,616) has no directly published national figure that I could find. The 2006 bulletin says spending grew 9.64 % in 2006, which implies about 232,400 for 2005, in line with the built figure.

Other years, 2015–2025: revenue matches the Ministry within 0.2 % in every year except 2016. Spending is 0.07–1.9 % below the Ministry in every year.

The differences are mostly definitional:
- The Ministry reports cash outturns. IMF records spending on an accrual basis from 2011, so the 2014–2018 payment of earlier arrears falls in other years, which explains IMF spending being 1.2–1.9 % lower in 2015–2018.
- The 2006 gap (+1.2 to +1.5 %) is likely a later IMF revision or wider coverage.
- The 2016 revenue gap is not definitional (issue 1).

## Plausibility

- **Revenue groups, 2024 (share of revenue):**
  - VAT 30.1 % (8.5 % of GDP). VAT `G11411` equals the Ministry's VAT figure exactly (213,999).
  - Social contributions 22.4 %, other taxes 21.9 % (excises, national and local taxes, customs).
  - Corporate tax 8.9 %, sales 7.8 %, income tax on people 7.7 %, transfers (grants) 1.2 %.
  - This is plausible for Albania, which relies on VAT and excises and has low personal income tax.
  - IMF splits income taxes differently from the Ministry's labels. In 2024 IMF gives 54,439 for individuals and 63,199 for corporations, while the Ministry gives 66,143 for personal income tax and 56,995 for profit tax. The two totals are close (117.6 bn against 123.1 bn), so this is a classification difference: withholding taxes are attributed differently.
  - `G1113` (income taxes not allocable to people or companies) is 5.6–8.5 bn in 2011–2015 and zero elsewhere. It goes to other taxes, so the income-tax groups have a small break in 2011 and 2016.
- **Sales spike in 2024:** 55.4 bn, against 31.1 bn in 2023 and 38.3 bn in 2025. It is real. The Ministry shows two one-off items in 2024 non-tax revenue: the ISSH financial result (7,916) and expropriation revenue (8,000).
- **Transfers spike in 2023:** grants of 23.1 bn. This is real (the Ministry shows 22,166).
- **COFOG L1, 2024 (share of spending):**
  - Social protection 31.2 %. Old age `GF1020` is 188.6 bn (7.5 % of GDP), which matches the Ministry's social-insurance spending of 188,626, so the system is clearly pension-heavy.
  - General public services 18.9 %, including interest of 54.7 bn (2.2 % of GDP). This matches the Ministry's 54,459.
  - Economic affairs 12.0 %, education 10.1 %, health 9.6 %, public order 6.6 %, housing 6.1 %, defence 2.9 %.
  - The functions sum to total spending.
- **Defence:** `GF02` is 0.85 % of GDP in 2024 and 1.0 % in 2025. NATO reports about 2 % of GDP for Albania. The NATO definition includes military pensions, some infrastructure and spending outside the defence ministry, so the gap is definitional, but citizens may notice it. See issue 5.
- **Economic affairs, 2008:** 653 MEUR, against 419 in 2007. This is real: it is the peak of the Durrës–Kukës motorway construction.
- **2009 balance:** −80.0 bn (7 % of GDP). This is consistent with the 2009 fiscal expansion.

## Gaps, flags, breaks, currency, denominators

- **2009 has no COFOG.** IMF publishes the year with status NA for every function, so L1 and L2 are null in 2009 while revenue and spending exist. The pipeline report says "L1 and L2 2005–2025", but L1 actually covers 2005–2008 and 2010–2025. L2 for most groups starts in 2011. Before 2011 only some groups have L2 (covered by the L2 exception for 2005–10).
- **Recording basis breaks:** these are not recorded anywhere in the built files (issue 2).
  - GFS_SOO revenue (`G1`) is cash basis 2005–2024 and accrual from 2025.
  - Spending, balance and COFOG are cash basis 2005–2010 and accrual from 2011.
- **Flags:** only Eurostat GDP 2025 is marked `p`. IMF sets no flags.
- **Currency:** ALL throughout, with no redenomination. The Eurostat rates for 2023 (108.8) and 2024 (100.71) match the Ministry's ALL/EUR rates (108.8 and 100.7). The lek appreciation in 2022–2025 (119 to 98 per EUR) inflates the EUR amounts by about 20 % against ALL in those years. This is real, and a reader should keep it in mind.
- **GDP:** Eurostat `nama_10_gdp` gives 24,995 MEUR for 2024. × 100.71 this is 2,517 bn ALL, which equals WEO NGDP. The magnitude is plausible.
- **Population:** `demo_pjan` falls from 3.02 M (2005) to 2.39 M (2024). This is consistent with the 2023 census (2.40 M). There is a −9 % step between 1999 and 2000 (the series before the 2001 census), which falls before the first year with money data.
- **Households:** all years are estimated as population ÷ EU-SILC household size (`ilc_lvph01`). The size is 3.7 in every year from 2017 to 2023, then 3.2 in 2024 and 3.1 in 2025, so the estimate jumps 13.7 % from 2023 (657,398) to 2024 (747,169). The 2023 census counts 755,950 households (average 3.2), so the 2017–2023 estimates are about 13 % too low and amounts per household about 15 % too high (issue 3). The note "estimated in some years" should say "in all years" for AL.
- **Prices:** the price index is WEO `PCPI`, which ends in 2024, so 2025 money cannot be shown in today's prices. The price level (`prc_ppp_ind`) also ends in 2024.

## Verdict

From 2017 the totals match the Ministry of Finance consolidated budget within 0.2 % for revenue and 0.1–1.8 % for spending. The spending gaps are definitional (IMF accrual against Ministry cash). The 2024 % of GDP figures match the Ministry to 0.1 point. Shares are plausible. There are several issues:

- one source error: IMF's 2016 revenue is 4.3 % below the Ministry, all of it in income taxes;
- recording-basis breaks that are not noted;
- the 2009 COFOG gap;
- a households break caused by the EU-SILC reweighting after the census.

## Issues

1. **Medium, source error, 2016:** IMF GFS revenue for 2016 is 389,534, against 407,021 from the Ministry (−17.5 bn, −4.3 %). The whole shortfall is in taxes on income: `G111` is 43,385, against Ministry personal income tax plus profit tax of 60,563. `G1112` alone falls to 14,894, from 27,018 in 2015 and 35,297 in 2017. Every other year from 2015 to 2025 agrees within 0.2 %. As a result, 2016 shows a deficit of 2.4 % of GDP instead of the Ministry's 1.8 %, and corporate tax has a false dip. Fix: add a page note for AL 2016 (IMF income-tax data incomplete; the Ministry reports revenue of 407.0 bn ALL), or set the AL 2016 income-tax groups to null so that only the total is shown.
2. **Medium, pipeline:** the IMF basis of recording (`BASES_OF_RECORDING_CASH_NON_CASH`) is not read, and AL mixes bases. Revenue is cash basis 2005–2024 and accrual in 2025. Spending, balance and COFOG are cash basis 2005–2010 and accrual from 2011. The built AL has no note or break flag for this. Fix: carry the attribute into the source file, and add a note or break flag in the years where it changes (AL 2011 for spending and COFOG, 2025 for revenue). Check the other IMF countries for the same pattern.
3. **Medium, gap:** the households estimate uses an EU-SILC size that stays flat at 3.7 for 2017–2023 and drops to 3.2 in 2024. The result is a 13.7 % jump in households in 2024, and 2023 households about 13 % below the 2023 census count of 755,950. Fix: for AL, benchmark to the census, either by interpolating the size between the 2011 census and the 2023 census (3.2), or by using census households for 2023. Otherwise add a page note about the 2024 SILC break.
4. **Low, gap:** COFOG is missing for 2009 (IMF status NA), and the coverage line "L1 and L2 2005–2025" is wrong. L1 covers 2005–2008 and 2010–2025, and full L2 starts in 2011. The page must handle a year that has totals but no functions. Fix: correct the coverage in the report or docs, and add an AL note for 2009.
5. **Low, other:** COFOG defence is 0.85 % of GDP in 2024, while NATO reports about 2 % of GDP. The difference is definitional (NATO counts military pensions and defence spending outside COFOG 02). Fix: consider a general page note that COFOG defence is narrower than NATO defence expenditure.
6. **Low, other:** the price index (WEO PCPI) ends in 2024, so 2025 cannot be shown in today's prices. The AL household note says "some years" when every year is estimated. The income-tax split differs from the Ministry's labels (classification only; the totals agree). Fix: extend the price index with Eurostat HICP 2025 (chained) or a WEO projection, and reword the note.
