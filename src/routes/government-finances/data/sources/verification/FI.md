# Finland (FI): verification

Checked 2026-12-17 against the committed `sources/countries/FI.json`, the FI entry in `summary.json` and `detail/FI.json`.

## Sources checked

- Eurostat `gov_10a_main`, PC_GDP (updated 2026-10-21): https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=FI&sector=S13&unit=PC_GDP&na_item=TR&na_item=TE&na_item=B9
- Statistics Finland, 122g General government EDP deficit and debt, annually (updated 2026-10-20): https://pxdata.stat.fi/PxWeb/pxweb/en/StatFin/StatFin__jali/statfin_jali_pxt_122g.px/
- Statistics Finland, 11zf General government revenue and expenditure, quarterly (updated 2026-09-16; quarters summed to years): https://pxdata.stat.fi/PxWeb/pxweb/en/StatFin/StatFin__jtume/statfin_jtume_pxt_11zf.px/
- Statistics Finland, 12a6 General government expenditure by function (updated 2026-07-01): https://pxdata.stat.fi/PxWeb/pxweb/en/StatFin/StatFin__jmete/statfin_jmete_pxt_12a6.px/
- Statistics Finland, 115a Household-dwelling units (register): https://pxdata.stat.fi/PxWeb/pxweb/en/StatFin/StatFin__asku/statfin_asku_pxt_15fd.px/

## Totals (general government S13, million EUR)

| Year | Item | Ours | Statistics Finland | Ours % GDP | Eurostat % GDP |
|---|---|---|---|---|---|
| 2025 | Revenue | 151,221 | 151,221 (OTRS, 11zf) | 53.7 | 53.7 |
| 2025 | Spending | 161,966 | 161,966 (OTES, 11zf) | 57.5 | 57.5 |
| 2025 | Balance | -10,745 | -10,745 (122g) | -3.8 | -3.8 |
| 2024 | Revenue | 147,513 | 147,513 | 53.4 | 53.4 |
| 2024 | Spending | 159,790 | 159,790 | 57.9 | 57.9 |
| 2024 | Balance | -12,277 | -12,277 | -4.4 | -4.4 |
| 2015 | Revenue | 112,067 | 112,067 | 53.3 | 53.3 |
| 2015 | Spending | 117,168 | 117,168 | 55.7 | 55.7 |
| 2015 | Balance | -5,101 | -5,101 | -2.4 | -2.4 |
| 1995 | Revenue | 56,589 | 54,332 (derived: 12a6 total − deficit) | 55.2 | 55.2 |
| 1995 | Spending | 62,570 | 60,074 (12a6 COFOG total) | 61.0 | 61.0 |
| 1995 | Balance | -5,981 | -5,742 (122g) | -5.8 | -5.8 |

1995 differs by a constant factor of 1.0415: our pre-1999 values are Eurostat MIO_EUR (markka converted to ECU at the 1995 market rate, about 5.709 FIM/ECU), while Statistics Finland (and Eurostat MIO_NAC) uses the irrevocable rate 5.94573 FIM/EUR. Definitional, not an error; % of GDP is identical. The plan's rule (MIO_EUR at market rates before euro adoption) is followed, but the country has no note saying so.

## COFOG L1 (million EUR)

| Function | 2024 ours (Eurostat) | 2024 Statistics Finland | 2015 ours | 2015 SF |
|---|---|---|---|---|
| Total | 159,373 | 159,373 | 117,168 | 117,168 |
| GF01 General public services | 19,721 | 19,744 | 15,193 | 15,193 |
| GF02 Defence | 4,300 | 4,277 | 2,807 | 2,807 |
| GF07 Health | 21,330 | 21,330 | 15,337 | 15,337 |
| GF09 Education | 17,270 | 17,270 | 13,374 | 13,374 |
| GF10 Social protection | 73,006 | 73,006 | 53,488 | 53,488 |

2024: 23 million moved between GF01 and GF02 in Statistics Finland's July 2026 release; Eurostat has the earlier vintage. The COFOG total (159,373) is 0.26 % below TE (159,790), inside the sum-check tolerance. No COFOG data for 2025 yet (expected).

## Plausibility

- Revenue groups 2024 (sum = TR exactly): income tax 24.4 %, social contributions 22.2 %, sales/fees/property income 19.5 %, VAT 17.5 %, other taxes 10.1 %, corporate tax 4.8 %, transfers 1.5 %. Typical Nordic profile. Social contributions fall 4 % in 2024 (34,143 to 32,728), consistent with the 2024 cut in unemployment insurance contribution rates.
- COFOG 2024: social protection 45.8 % of COFOG spending (old age 42,720 = 27 %), health 13.4 %, general public services 12.4 %, education 10.8 %, economic affairs 8.5 %, defence 2.7 % (1.6 % of GDP; NATO-basis is higher because ESA records equipment at delivery). GF0203 foreign military aid jumps to 778 in 2023 (Ukraine aid). Economic affairs 1995 (9,135, falling to 7,034 in 1996) reflects bank-crisis support. All plausible.
- Sub-functions sum to L1 in the years checked; L2 runs 2001–2024 (as reported).

## Gaps, breaks, denominators

- Revenue, spending, balance 1995–2025; L1 1995–2024; L2 2001–2024. No gaps.
- Break 2015 (flag `b`) on TR, TE, sales and most COFOG lines is propagated to the summary and detail flags. P11_P12_P131 drops 14,487 to 12,188 and GF07 16,163 to 15,337 at the break. Balance carries no flag (Eurostat does not flag B9). D5REC break 2010 is shown on Other taxes.
- Population (1 Jan, demo_pjan) 5.10 M to 5.64 M; GDP 102.5 bn (1995, ECU basis) to 281.8 bn (2025). Correct magnitudes.
- HICP (2015 = 100) starts 1996, so 1995 cannot be shown in today's euros.
- Households: LFS `lfst_hhnhtych` 2006–2025, estimated 2004–2005 as population ÷ 2.1 (SILC size rounded to one decimal). Average size 2.18 (2006) to 1.89 (2025), plausible. Against Statistics Finland's register (household-dwelling units): 2005 estimate 2,493.6 k vs 2,429.5 k (+2.6 %); 2015 LFS 2,622.5 k vs 2,634.3 k (−0.4 %); 2024 2,950 k vs 2,861 k (+3.1 %); 2025 2,978.8 k vs 2,869.9 k (+3.8 %). LFS breaks 2007 and 2021 (+3 % jump in 2021) are flagged. Per-household figures for recent years are therefore about 3–4 % lower than they would be on the national register count. Definitional (survey vs register), not an error.

## Verdict

OK. All totals match Statistics Finland exactly for 2015, 2024 and 2025 and Eurostat's % of GDP for every year checked. Only low-severity notes:

1. Pre-1999 values are ECU-based (4.15 % above the euro-fixed national figures for 1995); no note tells the reader.
2. LFS household counts run 3–4 % above the national register since 2021.
3. No HICP for 1995.
