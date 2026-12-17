# LT (Lithuania): verification

Checked 2026-12-17 against `sources/countries/LT.json`, the LT entry of `summary.json` and `detail/LT.json`. Plan: eurostat (ESA 2010, general government S13).

## Sources checked

- Statistics Lithuania (Official Statistics Portal), S7R268 "General government revenue and expenditure", annual table, updated 2026-10-20: SDMX `https://osp-rs.stat.gov.lt/rest_xml/data/S7R268_M2040218` (quarterly variant `S7R268_M2040217`). Page: https://osp.stat.gov.lt/statistiniu-rodikliu-analize#/ (table S7R268).
- Statistics Lithuania, S7R229 "General government expenditure (ESA 2010)" by COFOG, updated 2026-04-22: `https://osp-rs.stat.gov.lt/rest_xml/data/S7R229_M2040214`
- Eurostat `gov_10a_main`, unit PC_GDP, S13, TR/TE/B9, updated 2026-10-21: `https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=LT&sector=S13&unit=PC_GDP&na_item=TR&na_item=TE&na_item=B9`
- Background only: Ministry of Finance draft budgetary plan 2026, https://finmin.lrv.lt/public/canonical/1791874649/28107/DBP_2026_EN.pdf

## Totals (million EUR; % of GDP uses `nama_10_gdp` from the summary)

| Year | Item | Our data | Statistics Lithuania | Ours % GDP | Eurostat % GDP |
| ---- | ---- | -------: | -------------------: | ---------: | -------------: |
| 1995 | Revenue | 1,692.6 | 2,564.8 | 32.8 | 32.8 |
| 1995 | Spending | 1,771.9 | 2,684.9 | 34.4 | 34.4 |
| 1995 | Balance | -79.3 | -120.1 | -1.5 | -1.5 |
| 2015 | Revenue | 12,892.2 | 12,892.2 | 34.4 | 34.4 |
| 2015 | Spending | 13,179.3 | 13,179.3 | 35.2 | 35.2 |
| 2015 | Balance | -287.1 | -287.1 | -0.8 | -0.8 |
| 2024 | Revenue | 30,313.9 | 30,313.9 | 38.0 | 38.0 |
| 2024 | Spending | 31,338.9 | 31,338.9 | 39.3 | 39.3 |
| 2024 | Balance | -1,025.0 | -1,025.0 | -1.3 | -1.3 |
| 2025 | Revenue | 33,494.8 | 33,494.8 | 39.4 | 39.4 |
| 2025 | Spending | 34,993.1 | 34,993.1 | 41.1 | 41.1 |
| 2025 | Balance | -1,498.2 | -1,498.2 | -1.8 | -1.8 |

From 2002 on, revenue, spending and balance match Statistics Lithuania within 10.2 million every year (exact in 2015, 2024, 2025). National detail also matches exactly for 2015, 2024 and 2025: VAT (D211), taxes on income (D5), household and corporate income tax (D51M / D51O), social contributions (D61), current transfers (D7).

**1995-2001 differences are definitional but large.** Statistics Lithuania converts litas at the fixed euro rate (3.4528 LTL/EUR, the same as Eurostat's MIO_NAC). Our data uses Eurostat MIO_EUR as the plan says: market ECU/EUR rates. The litas was pegged to the US dollar (4 LTL/USD) until February 2002, so the ratio national / ours moves with the dollar: 1.515 (1995), 1.471 (1996), 1.314 (1997), 1.299 (1998), 1.235 (1999), 1.070 (2000), 1.038 (2001), 1.002 (2002). Shares of GDP are identical because GDP uses the same unit. Consequence for the page: in EUR at market rates Lithuanian revenue grows 7.6x from 1995 to 2015, against 5.0x in the national fixed-rate series; any real-terms (HICP-deflated) or per-person growth chart starting before 2002 shows extra growth that is really dollar/ECU exchange-rate movement. Euro adoption was 2015-01-01; no redenomination break in Eurostat data.

## Spending by function (COFOG L1)

| Function | 2024 ours (Eurostat) | 2024 Statistics Lithuania | share of 2024 COFOG total |
| -------- | -------------------: | ------------------------: | ------------------------: |
| Total (COFOG) | 31,136.9 | 31,136.9 | |
| 01 General public services | 2,806.5 | 2,806.5 | 9.0 % |
| 02 Defence | 2,037.3 | 2,037.3 | 6.5 % (2.6 % of GDP) |
| 03 Public order | 1,232.2 | 1,232.2 | 4.0 % |
| 04 Economic affairs | 2,503.4 | 2,503.4 | 8.0 % |
| 05 Environment | 421.2 | 421.2 | 1.4 % |
| 06 Housing | 658.8 | 658.8 | 2.1 % |
| 07 Health | 4,548.9 | 4,548.9 | 14.6 % |
| 08 Recreation, culture | 995.4 | 995.4 | 3.2 % |
| 09 Education | 4,337.4 | 4,337.4 | 13.9 % |
| 10 Social protection | 11,595.8 | 11,595.8 | 37.2 % (old age 47 % of it) |

2015 L1 values match S7R229 exactly; 1995 values differ by the same fixed-rate vs ECU factor (1.515) as the totals. National S7R229 has 2025 only for defence (2,276.9), so our L1 ending in 2024 is consistent with the source.

The 2024 gap between the COFOG total and TE (31,136.9 vs 31,338.9, 0.6 %) exists in the national tables too: S7R229 (April 2026) was not yet revised to the October 2026 main aggregates (S7R268). The `SUM_CHECK_EXCEPTIONS` entry for LT 2023-24 is justified as a vintage difference.

Plausibility: social protection is the largest function and pensions-heavy; defence rose from 3.6 % of spending in 2015 to 6.5 % in 2024 (post-2014 and post-2022 build-up; COFOG defence is below the NATO-definition figure, as usual). The 1997 spike in general public services (1,570.4) and in total spending (4,486.2, deficit -1,048.9) is the restitution of Soviet-era savings deposits recorded as a capital transfer: a real feature of the source. Negative values in GF0106 (2005-2006, 2011-2014, 2021-2022) are in the source; the page must render negative sub-function values.

## Revenue groups (2024)

Income tax on people 6,336.4 (20.9 %), corporate tax 2,001.4 (6.6 %), VAT 6,408.5 (21.1 %), other taxes 2,803.7 (9.2 %), social contributions 8,690.4 (28.7 %), transfers 1,521.4 (5.0 %), sales 2,552.0 (8.4 %). They sum to TR (30,313.8 vs 30,313.9). Shares are plausible for Lithuania. Two real breaks in the source, not errors: personal income tax halves in 2009 (2,118 to 1,097) after the 2009 tax reform shifted revenue to social contributions, and it jumps from 2019 after the 2019 reform that moved employer social contributions onto employees (D611 employer contributions fall to 629 in 2024, D613 household contributions 7,770).

## Denominators

- Population: Eurostat `demo_pjan`, 3.64 m (1995) to 2.89 m (2025); the steady fall (emigration) and the 2023 rise (Ukrainian refugees) are real.
- GDP: Eurostat MIO_EUR; % of GDP reproduces Eurostat's own figures in every checked year (2024: 79.8 bn EUR). Pre-2002 GDP has the same ECU-rate conversion as the fiscal data.
- HICP starts in 1996 (1995 null); price level index ends 2024.
- Households: LFS counts 2006-2025 (real, flag `b` 2021), 2005 estimated as population / SILC size 2.5 = 1,342,088. The estimate is 13 % above the 2006 LFS count (1,187,300, implied size 2.77), so 2005 to 2006 shows an artificial drop in households. Implied LFS size falls from 2.20 (2015) to 1.64 (2025) while SILC gives 2.3 and 1.8; LFS households rise 26 % from 2021 to 2025 while population rises 3 %. Per-household values after 2021 are therefore lower than a SILC-based count would give.

## Verdict

Totals, revenue groups and functions match Statistics Lithuania and Eurostat's % of GDP from 2002 on, exactly in the checked years. Pre-2002 money values are correct for the plan's conversion rule but differ from national euro figures by up to 52 % because of the dollar peg; this needs a note and care in real-terms charts. Household issues are minor.

## Issues

1. (medium, definitional) 1995-2001 EUR values use market ECU/EUR rates while the litas was pegged to the USD; national (fixed 3.4528) figures are 3.8-51.5 % higher. Real-terms and per-person growth from before 2002 is overstated. Suggest a page note for LT (and other pre-euro pegged currencies), or convert pre-euro years at the irrevocable rate (Eurostat MIO_NAC for euro-area members) for time-series views.
2. (low, break) Households 2005 estimate (SILC size 2.5) is 13 % above the 2006 LFS count; drop the estimated year or scale it to the LFS level.
3. (low, break) LFS households after the 2021 break imply 1.64 persons per household in 2025 against SILC 1.8. Note only.
4. (low) Negative general-public-services sub-function values (GF0106) and the 1997 deposit-restitution spike: the page must render negatives and could note the 1997 one-off.
