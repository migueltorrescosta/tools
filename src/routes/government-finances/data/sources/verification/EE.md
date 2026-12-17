# EE (Estonia): verification

Checked 2026-12-17 against `sources/countries/EE.json`, the EE entry of `summary.json` and `detail/EE.json`. Plan: eurostat (ESA 2010, general government S13).

## Sources checked

- Statistics Estonia, RR055 "Revenue and expenditure of general government by sub-sector (ESA 2010)", updated 2026-10-21: https://andmed.stat.ee/en/stat/majandus__rahandus__valitsemissektori-rahandus__valitsemissektori-tulud-kulud/RR055 (API: `https://andmed.stat.ee/api/v1/en/stat/majandus/rahandus/valitsemissektori-rahandus/valitsemissektori-tulud-kulud/RR055.PX`)
- Statistics Estonia, RR056 "Expenditure of general government by function and sub-sector (consolidated)", updated 2026-11-27: same path, `RR056.PX`
- Statistics Estonia, RV021 "Population by sex and age group, 1 January": `https://andmed.stat.ee/api/v1/en/stat/rahvastik/rahvastikunaitajad-ja-koosseis/rahvaarv-ja-rahvastiku-koosseis/RV021.PX`
- Eurostat `gov_10a_main`, unit PC_GDP, S13, TR/TE/B9, updated 2026-10-21: `https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=EE&sector=S13&unit=PC_GDP&na_item=TR&na_item=TE&na_item=B9`
- Eurostat `demo_pjan` (1998-2001) for the population break.

## Totals (million EUR; % of GDP uses `nama_10_gdp` from the summary)

| Year | Item | Our data | Statistics Estonia | Ours % GDP | Eurostat % GDP |
| ---- | ---- | -------: | -----------------: | ---------: | -------------: |
| 1995 | Revenue | 1,217.6 | 1,166.1 | 40.7 | 40.7 |
| 1995 | Spending | 1,186.3 | 1,136.1 | 39.7 | 39.7 |
| 1995 | Balance | 31.3 | 30.0 | 1.0 | 1.0 |
| 2015 | Revenue | 8,300.4 | 8,300.4 | 39.5 | 39.5 |
| 2015 | Spending | 8,248.1 | 8,248.1 | 39.3 | 39.3 |
| 2015 | Balance | 52.3 | 52.3 | 0.2 | 0.2 |
| 2024 | Revenue | 16,980.7 | 16,980.7 | 42.6 | 42.6 |
| 2024 | Spending | 17,632.9 | 17,632.9 | 44.2 | 44.2 |
| 2024 | Balance | -652.2 | -652.2 | -1.6 | -1.6 |
| 2025 | Revenue | 18,263.1 | 18,263.1 | 43.6 | 43.6 |
| 2025 | Spending | 19,102.4 | 19,102.4 | 45.6 | 45.6 |
| 2025 | Balance | -839.3 | -839.3 | -2.0 | -2.0 |

Additional national checks, all exact for 2015, 2024 and 2025: VAT (D211), current taxes on income (D5) and social contributions (D61).

**1995 difference (4.4 %) is definitional.** Statistics Estonia shows kroon figures divided by the fixed euro conversion rate (15.6466 EEK/EUR). Our data uses Eurostat MIO_EUR as the plan says: market rates, ECU before 1999. The kroon was pegged to the Deutsche Mark, so before 1999 the ECU rate differs from 15.6466 (implied ratio 1.044); from 1999 the peg was to the euro and the two coincide. Shares of GDP are identical because GDP uses the same unit. Euro adoption was 2011; no redenomination problem.

## Spending by function (COFOG L1)

| Function | 2024 ours (Eurostat) | 2024 Statistics Estonia | share of 2024 COFOG total |
| -------- | -------------------: | ----------------------: | ------------------------: |
| Total (COFOG) | 17,516.6 | 17,533.2 | |
| 01 General public services | 1,725.9 | 1,727.9 | 9.9 % |
| 02 Defence | 1,491.2 | 1,489.8 | 8.5 % (3.7 % of GDP) |
| 03 Public order | 732.8 | 729.2 | 4.2 % |
| 04 Economic affairs | 1,843.3 | 1,855.5 | 10.5 % |
| 05 Environment | 280.4 | 289.2 | 1.6 % |
| 06 Housing | 162.8 | 172.1 | 0.9 % |
| 07 Health | 2,520.6 | 2,518.6 | 14.4 % |
| 08 Recreation, culture | 775.7 | 776.9 | 4.4 % |
| 09 Education | 2,492.0 | 2,488.8 | 14.2 % |
| 10 Social protection | 5,492.0 | 5,485.2 | 31.4 % (old age 59 % of it) |

1995 and 2015 L1 values match RR056 exactly (1995 after the same fixed-rate vs ECU factor). The 2024 gap between the COFOG total and TE (17,516.6 vs 17,632.9, 0.7 %) also exists in the national tables (17,533.2 vs 17,632.9), so the `SUM_CHECK_EXCEPTIONS` entry for EE 2024 is justified; the small function differences are vintage (RR056 is a month newer than Eurostat's `gov_10a_exp`).

Plausibility: social protection is the largest function and pensions-heavy; defence rose from 2.0 % of total spending in 2015 to 8.5 % in 2024, in line with Estonia's post-2022 build-up; health and education near 14 % each. Environment protection is negative in 2010 (-38.1) and 2011 (-28.7): this is Estonia's sale of Kyoto emission allowances (recorded as negative acquisition of non-produced assets), a real feature of the source, not an error.

## Revenue groups (2024)

Income tax on people 2,595.5 (15.3 %), corporate tax 1,193.6 (7.0 %), VAT 3,834.1 (22.6 %), other taxes 1,715.0 (10.1 %), social contributions 5,007.9 (29.5 %), transfers 891.3 (5.2 %; of which 504 from EU institutions), sales 1,743.3 (10.3 %). They sum exactly to TR. A high VAT and social-contribution share and a low income-tax share are typical of Estonia (flat income tax, 33 % social tax). The 2025 swing (income tax up, corporate tax down) follows the 2025 tax changes and the one-off 2024 corporate receipts; it is in the source.

## Denominators

- Population: matches Statistics Estonia RV021 exactly (1995, 2015, 2024, 2025). Both national and Eurostat series jump from 1,379,237 (1999) to 1,401,250 (2000): a census break (the 2000 census revision was not carried back). Per-person values for 1995-1999 are about 1.6 % too high relative to later years. The 2023 jump (+34k) is real (Ukrainian refugees, register-based estimate).
- GDP: Eurostat MIO_EUR; % of GDP shares reproduce Eurostat's own figures, so magnitude is right (2024: 39.9 bn EUR).
- Households: LFS counts 2006-2025 (real), 2004-2005 estimated as population / SILC size 2.4 (569k, consistent with the 568k LFS count in 2006). LFS has a break in 2021 (flag `b`, +43k households, 6.7 %). Implied size falls from 2.23 (2015) to 1.85 (2025), while SILC reports 2.1 for 2024-2025: per-household figures after 2021 are lower than a SILC-based count would give.
- HICP starts in 1996 (1995 null), so real-terms values are unavailable for 1995; price level index ends 2024.

## Verdict

Totals, revenue groups and functions are correct and match the national statistics office and Eurostat's % of GDP figures in every checked year. Only minor, documented-or-documentable issues remain (listed below); none needs a data change.

## Issues

1. (low, definitional) Pre-1999 money is converted at ECU market rates, so 1995-1998 figures are about 4 % above the euro figures Statistics Estonia publishes (fixed rate 15.6466). Consider a note on EE (and other pegged pre-euro currencies) saying pre-1999 values use the ECU rate.
2. (low, break) Population break 1999/2000 (+1.6 %) in both national and Eurostat data, unflagged. Consider a note or flag `b` on population 2000.
3. (low, break) Households: LFS break 2021 is flagged, but post-2021 implied size (1.85) is well below SILC (2.1). Note only.
4. (low) Negative environment-protection spending in 2010-2011 (emission-allowance sales): the page must render negative function values.
