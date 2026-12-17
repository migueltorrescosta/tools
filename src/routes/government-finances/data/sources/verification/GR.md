# GR (Greece): verification

Checked 2026-12-17 against the built `sources/countries/GR.json`, the GR entry in `summary.json` and `detail/GR.json`. Method ESA 2010, source Eurostat (`gov_10a_main`, `gov_10a_exp`, `gov_10a_taxag`; vintage 2026-10-21, after the October 2026 EDP notification).

## Sources checked

- Eurostat API, % of GDP: https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=EL&unit=PC_GDP&sector=S13&na_item=TR&na_item=TE&na_item=B9&time=1995&time=2015&time=2024&time=2025
- ELSTAT, "Fiscal data 2022-2025", first EDP notification 2026 (22 April 2026), Table 2: https://www.statistics.gr/documents/20181/57cea13d-32f3-71d2-c250-236b2e68e2a6
- Raw Eurostat responses in the fetch cache (`lfst_hhnhtych`, `ilc_lvph01`, `nama_10_gdp`, `gov_10a_exp` in MIO_EUR and MIO_NAC).

## Totals (million EUR; % of GDP)

| Year | Item | Data (Eurostat) | Data % GDP | Eurostat % GDP | ELSTAT (Apr 2026) |
|---|---|---|---|---|---|
| 2025 | Revenue | 124,282 | 49.8 | 49.8 | 124,165 (50.0) |
| 2025 | Spending | 119,347 | 47.8 | 47.8 | 119,875 (48.3) |
| 2025 | Balance | +4,935 | +2.0 | +2.0 | +4,290 (+1.7) |
| 2024 | Revenue | 117,062 | 49.2 | 49.2 | 117,059 (49.5) |
| 2024 | Spending | 113,736 | 47.8 | 47.8 | 113,870 (48.1) |
| 2024 | Balance | +3,326 | +1.4 | +1.4 | +3,189 (+1.3) |
| 2015 | Revenue | 85,680 | 48.9 | 48.9 | n/a (not in this release) |
| 2015 | Spending | 96,036 | 54.8 | 54.8 | n/a |
| 2015 | Balance | -10,356 | -5.9 | -5.9 | n/a |
| 1995 | Revenue | 37,960 | 36.8 | 36.8 | n/a |
| 1995 | Spending | 48,144 | 46.6 | 46.6 | n/a |
| 1995 | Balance | -10,185 | -9.9 | -9.9 | n/a |

- Every Eurostat % of GDP figure matches to one decimal.
- The ELSTAT differences are vintage, not definition. The ELSTAT release is the April 2026 notification; Eurostat's table was updated on 21 October 2026, after the October notification revised 2025 (spending down about EUR 530 million, balance from 1.7 % to 2.0 % of GDP) and 2024 slightly. ELSTAT's GDP (2025: 248,354) is also older than Eurostat's (249,726), which is why its percentages differ a little more. Same ESA 2010 general government definition, consolidated.
- I did not find an ELSTAT October 2026 release to confirm the 2.0 %.

## Internal checks

- Revenue groups sum to total revenue in every year (max difference 2 million).
- L1 functions sum to `gov_10a_exp` TOTAL; the gap to TE is at most 482 million (0.4 %, 2024), within tolerance.
- 2025 has no functions yet (COFOG lags one year); L2 starts in 2001, L1 in 1995.
- Flags carried through: GDP 2024-25 `p`, households 2009 and 2021 `b`. No flags on the fiscal series.

## Plausibility

- Social protection is 36-41 % of spending since 2010 (26 % in 1995), with old age (GF1002) at about EUR 28 billion, about two thirds of it. That fits Greece's pension-heavy system.
- Defence is 4-6 % of spending (about 2.2-2.5 % of GDP), peaking at 7.3 % in 1999. This is high for the EU and fits Greece.
- VAT is 14-19 % of revenue, rising to 18.9 % in 2025; social contributions are about 26 %. Corporate tax drops to about EUR 2 billion in 2012-13 and 2020, which matches the crisis years.
- Economic affairs is EUR 30.6 billion in 2013 (bank recapitalisation, capital transfers) and EUR 14.4 billion in 2012, 13.6 billion in 2015 and 17-21 billion in 2020-22 (COVID and energy support). These are real ESA events, not errors, but the 2013 spike (spending 63.9 % of GDP) needs an explanation for citizens.
- Health falls to 8.5-9.4 % of spending in 2013-15, then recovers. This is plausible given the austerity years.

## Currency

- Greece adopted the euro on 1 January 2001 (EUR 1 = GRD 340.750). The 1995-2000 values are Eurostat MIO_EUR, which converts drachma at the market ECU/euro rate of each year. Eurostat's MIO_NAC series converts at the fixed 2001 rate and is about 12 % lower in 1995 (spending 42,809 against 48,144).
- GDP uses the same MIO_EUR basis, so shares and % of GDP are unaffected. "Today's euros", however, deflates ECU-converted values with the Greek HICP, which mixes the drachma's depreciation into real growth for 1995-2000 (about 12 % overstatement of 1995 in real terms). This affects every country that adopted the euro after 1995.

## Denominators

- Population 10.37-11.12 million (peak 2010-11, falling since) and GDP EUR 103-250 billion, the 2008-13 fall included. Both plausible.
- Households: LFS `lfst_hhnhtych` 2006-2025, estimated (population ÷ 2.7) for 2003-05.
  - 2006-2020 LFS counts (4.36-4.65 million) imply 2.29-2.52 persons per household, below EU-SILC's 2.6-2.7 and the 2011 census (about 4.13 million households).
  - In 2021 the series drops 10.7 % (4.617 to 4.123 million) at the LFS break (`b`). Average size then becomes 2.55, consistent with SILC.
  - The estimated 2003-05 values (4.04-4.06 million) join the LFS 2006 value (4.36 million) with a 7 % step.
  - Effect: per-household figures jump about 11 % from 2020 to 2021 for purely statistical reasons. The flag exists, but the page should show it.

## Verdict

Totals, groups and functions are correct and match Eurostat exactly. No data errors. Issues are presentational: the household break in 2021 and how deflation works before the euro.
