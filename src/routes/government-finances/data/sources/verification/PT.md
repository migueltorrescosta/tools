# Portugal (PT): verification

Checked on 2026-12-17 against the files built for w-zduz.1: `sources/countries/PT.json`, the PT entry in `summary.json` and `detail/PT.json`. Plan: Eurostat (ESA 2010), general government (S13), consolidated.

## Sources checked

- Eurostat `gov_10a_main` in `PC_GDP` and `MIO_NAC` (TR, TE, B9), last updated 2026-10-21:
  - https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=PT&sector=S13&unit=PC_GDP&na_item=TR&na_item=TE&na_item=B9
  - https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=PT&sector=S13&unit=MIO_NAC&na_item=TR&na_item=TE&na_item=B9
- Eurostat `nama_10_gdp` in `CP_MNAC`: https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nama_10_gdp?geo=PT&unit=CP_MNAC&na_item=B1GQ
- INE, "Procedimento dos Défices Excessivos – 2.ª notificação 2026" (23 September 2026). It gives the 2025 balance as 2,045.4 M EUR (0.7 % of GDP), revenue as 132.7 bn and spending as 130.6 bn, with 2024 at 0.7 % of GDP. https://www.ine.pt/xportal/xmain?xpid=INE&xpgid=ine_destaques&DESTAQUESdest_boui=771939929&DESTAQUESmodo=2
  - Its XLSX and PDF annexes could not be downloaded (the connection to ine.pt was refused or timed out), so the values come from the press-release page.
- PORDATA, from INE national accounts (ESA 2010):
  - General government revenue, last updated 2026-09-23: https://www.pordata.pt/en/portugal/general+government+revenue+total++current+and+capital-2795
  - General government expenditure, total and by function, last updated 2026-03-30: https://www.pordata.pt/en/portugal/general+government+expenditure+total+and+by+functions-3699
- INE population estimates for 2025, published June 2026 (11,424,031 residents on 31 December 2025, with 2021–2024 revised using AIMA administrative data). Reported by the press, for example https://eco.sapo.pt/2026/06/22/popula (title: "População residente em Portugal atinge 11,4 milhões").

## Compared figures (million EUR, % of GDP)

| Year | Item | Built (summary) | National (INE / PORDATA) | Diff | Built % GDP | Eurostat % GDP |
|---|---|---:|---:|---:|---:|---:|
| 2025 | Revenue | 132,690 | 132,693.8 | 0 | 43.0 | 43.0 |
| 2025 | Spending | 130,650 | 130,648.4 (≈130.6 bn in INE) | 0 | 42.3 | 42.3 |
| 2025 | Balance | 2,045.4 | 2,045.4 | 0 | 0.7 | 0.7 |
| 2024 | Revenue | 124,830 | 124,834.0 | 0 | 42.9 | 42.9 |
| 2024 | Spending | 122,730 | 122,726.7 (TE); COFOG total 122,805.3 | 0 | 42.2 | 42.2 |
| 2024 | Balance | 2,107.3 | 0.7 % of GDP | 0 | 0.7 | 0.7 |
| 2015 | Revenue | 78,651 | 78,651.4 | 0 | 43.8 | 43.8 |
| 2015 | Spending | 86,677 | 86,677.4 | 0 | 48.3 | 48.3 |
| 2015 | Balance | −8,026 | −8,026.0 | 0 | −4.5 | −4.5 |
| 1995 | Revenue | 34,085 | 33,340.7 | **+2.2 %** | 37.4 | 37.4 |
| 1995 | Spending | 38,798 | 37,951.2 | **+2.2 %** | 42.6 | 42.6 |
| 1995 | Balance | −4,713.4 | −4,610.5 | **+2.2 %** | −5.2 | −5.2 |

Revenue built vs national (Eurostat MIO_NAC equals the INE/PORDATA figures) in the years before the euro: 1996 37,116 vs 36,241.9 (+2.4 %); 1997 40,035 vs 39,656.8 (+1.0 %); 1998 42,383 vs 42,639.8 (−0.6 %). From 1999 the two agree to the rounding.

INE compiles both the national figures and the EDP notification that Eurostat publishes, so there is no definitional difference between them. Two other kinds of figures are not comparable:
- the Finance Ministry's monthly cash-basis budget execution (for example "provisional 2015 deficit 4,559 M EUR") is public accounting, not ESA 2010;
- the March 2026 notification gave a 2025 balance of 2,058.6 M EUR, which the September notification revised to 2,045.4.

## Plausibility

- **Revenue groups, 2024 (share of revenue):** social contributions 28.7 %, VAT 21.1 % (9.0 % of GDP), income tax on people 14.1 %, other taxes 12.9 %, sales 9.4 %, corporate tax 8.8 %, transfers 5.0 %. The groups sum to total revenue in every year.
  - These fit Portugal: it relies heavily on VAT (23 % standard rate), personal income tax is modest, and corporate tax (IRC plus derrama) is relatively high.
  - The income-tax split comes from `gov_10a_main` (`D51A_C1REC` and `D51B_C2REC`) and is identical to `gov_10a_taxag`.
  - The changes match known events: income tax jumps from 9.8 bn to 13.1 bn in 2013 (the "enorme aumento de impostos"), and falls from 18.5 bn to 17.6 bn in 2024 (IRS cuts). VAT dips in 2009 and 2020.
- **COFOG L1, 2024 (share of spending):** social protection 40.5 % (old age `GF1002` alone is 31.4 bn, 25.6 % of spending, as expected for a pensions-heavy system), health 16.1 %, general public services 13.7 % (interest `GF0107` is 6.3 bn), education 10.3 %, economic affairs 8.6 %, defence 2.1 % (0.87 % of GDP, which is plausible: NATO's measure, which includes pensions, is about 1.5 %).
- **One-off spikes, all real:**
  - Defence 3.4 bn in 2010 (submarine delivery).
  - Economic affairs 11.5 bn in 2010 (BPN), 12.1 bn in 2014 (Novo Banco resolution capital, 4.9 bn), 10.3 bn in 2017 (CGD recapitalisation) and 12.5 bn in 2020–2023 (COVID-19 and energy support).
  - Interest peaks at 8.7 bn in 2014, during the bailout years.
- **L1 vs total:** the L1 functions sum to `gov_10a_exp` TOTAL (122,805.3 in 2024, March vintage), which is 0.06 % above TE in `gov_10a_main` (122,726.7, September vintage). This is within tolerance. COFOG 2024 carries Eurostat's `p` flag; 2025 is not yet published (null).
- **L2:** 1995–2024 complete, except GF0203 (civil defence) null in 2000–2001 and GF0205 (defence n.e.c.) null in 1995–1997. Both are tiny.

## Gaps, flags, currency, denominators

- **Currency:** the euro since 1999 (200.482 PTE per EUR). There is no redenomination inside the series. See issue 1 for 1995–1998.
- **Flags:** COFOG 2024 `p`, GDP 2025 `p`, population 2022 `b`, households 2011 and 2021 `b`. All are passed through.
- **Population:** 10.01 M (1995) to 11.39 M (1 January 2025). The step from 10.39 M (2021) to 11.20 M (2024) is real. INE's 2026 revision, based on AIMA data, adds about 825,000 residents in 2021–2025, and 1 January 2025 = 11,387,222 matches INE's 31 December 2024 figure (11,424,031 − 36,809). Eurostat flags the break in 2022.
- **GDP:** 291 bn EUR in 2024 and 309 bn in 2025 (provisional), as expected.
- **Households:**
  - Counted (`lfst_hhnhtych`) from 2006; estimated in 2004–2005 as population ÷ EU-SILC household size. The estimate (3.74 M, 3.75 M) runs smoothly into the counted 3.82 M in 2006. There are none before 2004.
  - Average size: 2.75 in 2006, falling to 2.50 in 2024 (EU-SILC gives 2.4). This is plausible.
  - The LFS count falls from 4.12 M to 3.94 M in 2021 (flagged break, average size 2.64), then rises by 280,000 in 2023. Both move per-household amounts by a few percent (issue 3).
- **HICP** starts in 1996, so 1995 has no value in today's euros. **Price level** ends in 2024, so 2025 has no PPS.

## Verdict

From 1999 the totals match INE/PORDATA and Eurostat exactly, including INE's September 2026 EDP figures for 2025. Revenue groups and COFOG shares are plausible, and every visible spike matches a known event.

There is one issue that spans the pipeline: the 1995–1998 amounts are in ECU-based MIO_EUR, not in the euro-fixed national series. This puts them 2.2–2.4 % above INE in 1995–1996. % of GDP is unaffected. There are minor notes on the households series.

## Issues

1. **Medium, pipeline (same as AT):** euro-area amounts before euro adoption use Eurostat MIO_EUR (ECU at market rates) instead of MIO_NAC (escudo converted at the irrevocable 200.482).
   - For PT this overstates revenue, spending and balance against INE by +2.2 % in 1995, +2.4 % in 1996 and +1.0 % in 1997, and understates them by 0.6 % in 1998. `gov_10a_exp` shows the same gap (1995 TOTAL 38,798.3 EUR vs 37,951.2 NAC).
   - % of GDP is unaffected because GDP CP_MEUR is also in ECU (91,016 vs CP_MNAC 89,028.6). Per person, per household and today's-euro amounts are affected.
   - Fix: for euro members, use MIO_NAC and CP_MNAC for years before adoption.
2. **Low, gap:** GF0203 is null in 2000–2001 and GF0205 in 1995–1997, as published by Eurostat. The L2 sum-check tolerance absorbs this (both are under 0.1 % of defence). No action needed beyond showing null.
3. **Low, households:** the LFS household count has a break in 2021 (−4.4 %, flagged) and a +6.8 % step in 2023. The LFS has not been reweighted to INE's 2026 population revision, so per-person and per-household figures for 2022–2025 rest on population bases that are not consistent with each other. Consider a page note. Acceptable as published data.
4. **Low, gap:** HICP for PT starts in 1996, so there is no 1995 value in today's euros. The price level ends in 2024, so 2025 has no PPS.
