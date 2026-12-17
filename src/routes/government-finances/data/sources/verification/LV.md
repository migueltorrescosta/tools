# LV (Latvia): verification

Checked 2026-12-17 against `sources/countries/LV.json`, the LV entry of `summary.json` and `detail/LV.json`. Plan: eurostat (ESA 2010, general government S13).

## Sources checked

- Official Statistics Portal (CSB), VFV010 "Main aggregates of general government (million euro) 1995-2025", updated 2026-10-21: https://data.stat.gov.lv/pxweb/en/OSP_PUB/START__VEK__VF__VFV/VFV010/ (API: `https://data.stat.gov.lv/api/v1/en/OSP_PUB/VEK/VF/VFV/VFV010`)
- CSB VFV030 "Detailed tax and social contribution receipts", updated 2026-10-21: same path, `VFV030`
- CSB VFV040 "Expenditure of general government by function by sub-sectors 2001-2025", updated 2026-12-03: same path, `VFV040`
- CSB IRS010 "Population at the beginning of year": `https://data.stat.gov.lv/api/v1/en/OSP_PUB/POP/IR/IRS/IRS010`
- CSB MVS011 "Total number and average size of private households 2012-2026": `https://data.stat.gov.lv/api/v1/en/OSP_PUB/POP/MV/MVS/MVS011`
- Eurostat `gov_10a_main`, unit PC_GDP, S13, TR/TE/B9, updated 2026-10-21: `https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=LV&sector=S13&unit=PC_GDP&na_item=TR&na_item=TE&na_item=B9`
- Eurostat `gov_10a_exp` live (TE, TOTAL/GF04/GF05, 2018/2023/2024), updated 2026-10-21, to confirm the fetched vintage.

## Totals (million EUR; % of GDP uses `nama_10_gdp` from the summary)

| Year | Item | Our data | CSB VFV010 | Ours % GDP | CSB % GDP | Eurostat % GDP |
| ---- | ---- | -------: | ---------: | ---------: | --------: | -------------: |
| 1995 | Revenue | 1,414.3 | 1,387.6 | 35.3 | 35.28 | 35.3 |
| 1995 | Spending | 1,473.3 | 1,445.5 | 36.8 | 36.76 | 36.8 |
| 1995 | Balance | -59.1 | -58.0 | -1.5 | -1.47 | -1.5 |
| 2015 | Revenue | 9,132.5 | 9,132.5 | 38.5 | 38.46 | 38.5 |
| 2015 | Spending | 9,493.8 | 9,493.8 | 40.0 | 39.98 | 40.0 |
| 2015 | Balance | -361.3 | -361.3 | -1.5 | -1.52 | -1.5 |
| 2024 | Revenue | 17,630.6 | 17,630.6 | 42.9 | 42.89 | 42.9 |
| 2024 | Spending | 18,375.5 | 18,375.5 | 44.7 | 44.70 | 44.7 |
| 2024 | Balance | -744.8 | -744.8 | -1.8 | -1.81 | -1.8 |
| 2025 | Revenue | 18,693.5 | 18,693.5 | 42.8 | 42.83 | 42.8 |
| 2025 | Spending | 19,778.7 | 19,778.7 | 45.3 | 45.31 | 45.3 |
| 2025 | Balance | -1,085.3 | -1,085.3 | -2.5 | -2.49 | -2.5 |

Additional national checks (VFV030), exact for 2015, 2024 and 2025: VAT (D211), taxes on production and imports (D2), current taxes on income (D5), household income tax (D51A = D51M) and corporate income tax (D51O).

**1995 difference (1.9 %) is definitional.** CSB shows lats figures divided by the fixed euro conversion rate (0.702804 LVL/EUR). Our data uses Eurostat MIO_EUR, as the plan says: market rates (ECU before 1999). The lats was pegged to the SDR until 2004 and to the euro from 2005, so the ratio is about 1.019 in 1995 and disappears once the peg is to the euro. Our `gov_10a_exp` MIO_NAC TOTAL for 1995 (1,445.5) equals CSB exactly, which confirms it. Shares of GDP are identical because GDP uses the same unit. Euro adoption 2014; no redenomination issue in the euro series.

## Spending by function (COFOG L1, 2024)

| Function | Ours (Eurostat `gov_10a_exp`) | CSB VFV040 (2026-12-03) | Share of our COFOG total |
| -------- | ----------------------------: | ----------------------: | -----------------------: |
| Total (COFOG) | 18,418.9 | 18,375.5 (= TE) | |
| 01 General public services | 1,850.3 | 1,869.2 | 10.0 % |
| 02 Defence | 1,104.2 | 1,104.2 | 6.0 % (2.7 % of GDP) |
| 03 Public order | 1,284.4 | 1,237.3 | 7.0 % |
| 04 Economic affairs | 2,665.6 | 2,736.1 | 14.5 % |
| 05 Environment | 213.9 | 139.0 | 1.2 % |
| 06 Housing | 387.8 | 386.3 | 2.1 % |
| 07 Health | 2,188.2 | 2,188.2 | 11.9 % |
| 08 Recreation, culture | 560.3 | 560.3 | 3.0 % |
| 09 Education | 2,468.8 | 2,455.6 | 13.4 % |
| 10 Social protection | 5,695.4 | 5,699.2 | 30.9 % (old age 58 % of it) |

2015 and 2001 L1 values match VFV040 exactly. **Vintage difference 2018-2024:** CSB's December 2026 COFOG release makes the function total equal TE in every year (2018: 11,385.7; 2023: 17,081.8; 2024: 18,375.5) and reclassifies spending between functions (2024: environment -75 million, public order -47, economic affairs +71). Eurostat's live `gov_10a_exp` (updated 2026-10-21) still has the older vintage (TOTAL 2018 11,457.4, 2023 17,190.1, 2024 18,418.9), which is what we fetched. So the `SUM_CHECK_EXCEPTIONS` entry LV 2018-23 is real for the current Eurostat table, but it is a vintage gap, not a definitional one; 2024 (0.23 %) passes only on tolerance. Expect it to close when Eurostat loads the new transmission (normally February-March). CSB also already publishes 2025 functions (total 19,778.7 = TE; defence 1,431.0).

Plausibility: social protection is the largest function and pensions-heavy (old age 3,281 of 5,695). Defence rises from 2.6 % of spending in 2015 to 6.0 % in 2024 (1.1 % to 2.7 % of GDP), in line with Latvia's post-2014 and post-2022 build-up (NATO-definition figures are higher because they include items outside COFOG 02). Health 11.9 % and education 13.4 % are normal for the region. Economic affairs at 14.5 % reflects EU-funded transport investment.

## Revenue groups (2024)

Income tax on people 2,869.8 (16.3 %), corporate tax 791.1 (4.5 %), VAT 3,845.0 (21.8 %), other taxes 2,093.0 (11.9 %), social contributions 4,668.2 (26.5 %), transfers 1,316.8 (7.5 %), sales 2,046.9 (11.6 %). Plausible for Latvia: VAT and social contributions dominate. The corporate tax fall from 427.4 (2017) to 163.4 (2018) is the 2018 reform to a distributed-profit tax, a real feature. The transfers step-up in 2023 (1,401.4) and 2025 (1,751.9) is EU funds (RRF and cohesion), mostly D7/D9 from S212. The 2008-2010 collapse in VAT, income and corporate tax is the Latvian crisis, real.

## Denominators

- Population: matches CSB IRS010 exactly (1995, 2015, 2021-2025). The 2023 rise (1,875,757 to 1,895,239) followed by declines is in the national series too (Ukrainian refugees counted on 1 January 2023). Not a data error.
- GDP: Eurostat MIO_EUR; % of GDP shares reproduce Eurostat's and CSB's own figures, so magnitude is right (2024: 41.1 bn EUR).
- Households: LFS counts 2006-2025 (real), 2005 estimated as population / SILC size 2.6 (865k, about 4 % above the 2006 LFS count of 831k). LFS break 2021 is flagged `b`. LFS counts are about 5 % higher than CSB's register-based private households (2015: 832.7k vs 787.7k; 2024: 882.5k vs 838.4k); implied size 2.13 in 2024 against CSB's 2.21 and SILC's 2.2. Per-household figures are therefore about 5 % lower than a national count would give; acceptable but worth knowing.
- HICP starts in 1996 (1995 null), so real-terms values are unavailable for 1995; price level index ends 2024.
- No gaps or breaks in the money series 1995-2025; COFOG L2 starts in 2001, the same as the national table.

## Verdict

Totals, revenue groups and the tax splits match CSB and Eurostat's % of GDP in every checked year (1995 differs only by the definitional ECU-vs-fixed-rate conversion). COFOG functions match Eurostat's current table but are one national vintage behind for 2018-2024; the differences are small for most functions but large for environment protection. No pipeline bug found.

## Issues

1. (medium, vintage) Eurostat `gov_10a_exp` for LV 2018-2024 is older than CSB's 2026-12-03 COFOG release, which reconciles the function total to TE and moves spending between functions (2024 environment 213.9 vs 139.0, public order 1,284.4 vs 1,237.3, economic affairs 2,665.6 vs 2,736.1). Re-fetch after Eurostat loads the new transmission and remove the LV 2018-23 exception if the sum check then passes; until then, the exception reason should say "older COFOG vintage" for LV.
2. (low, definitional) Pre-2005 money is converted at Eurostat market/ECU rates, so 1995 is about 1.9 % above CSB's fixed-rate euro figures. Same pattern as other pegged pre-euro currencies; a general note suffices.
3. (low) Households: 2005 estimated value is about 4 % above the 2006 LFS count, and LFS counts are about 5 % above CSB's register-based households. Note only.
