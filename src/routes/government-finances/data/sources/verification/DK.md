# DK (Denmark): verification

Checked 2026-12-17 against the committed `sources/countries/DK.json`, the DK entry in `summary.json` and `detail/DK.json` (Eurostat release of 2026-10-21).

## Sources checked

- Eurostat `gov_10a_main`, % of GDP: <https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=DK&sector=S13&unit=PC_GDP&na_item=TR&na_item=TE&na_item=B9&na_item=D4REC>
- Eurostat EDP table `gov_10dd_edpt1` (B9, MIO_EUR): <https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10dd_edpt1?geo=DK&sector=S13&unit=MIO_EUR&na_item=B9>
- Statistics Denmark, StatBank OFF3 "General government, expenditure and income" (ESA 2010, DKK million, updated 2026-06-03): <https://api.statbank.dk/v1/data/OFF3/CSV?lang=en&UI=1.17,2.17,2.19&SEKTOR=TOTAL&Tid=1995,2015,2023,2024,2025>
- Statistics Denmark, StatBank FAM55N "Households 1 January" (register count): <https://api.statbank.dk/v1/data/FAM55N/CSV?lang=en&OMR%C3%85DE=000&Tid=2003,2006,2015,2020,2021,2024,2025>
- Raw Eurostat cache: `gov_10a_main` (565e0b5d...json), `ilc_lvph01` (e4ca02bb...json).

## Totals compared

Data = `summary.json` (million EUR); DST = OFF3 in DKK million converted at the rate implied by Eurostat MIO_NAC / MIO_EUR; % GDP = data / `nama_10_gdp`.

| Year | Item | Data (M EUR) | Data % GDP | Eurostat % GDP | DST OFF3 (M DKK) | Data x rate (M DKK) | Match |
|---|---|---|---|---|---|---|---|
| 1995 | Revenue | 78,066.5 | 55.2 | 55.2 | 572,071 | 572,071 | exact |
| 1995 | Spending | 83,019.0 | 58.7 | 58.7 | 608,363 | 608,363 | exact |
| 1995 | Balance | -4,952.5 | -3.5 | -3.5 | -36,292 | -36,292 | exact |
| 2015 | Revenue | 145,686.1 | 53.5 | 53.5 | 1,086,629 | 1,086,6xx | exact |
| 2015 | Spending | 148,122.3 | 54.4 | 54.4 | 1,104,800 | 1,104,800 | exact |
| 2015 | Balance | -2,436.2 | -0.9 | -0.9 | -18,171 | -18,171 | exact |
| 2023 | Revenue | 190,417.3 | 51.0 | 51.0 | 1,418,780 | 1,418,780 | exact |
| 2023 | Spending | 177,329.9 | 47.5 | 47.5 | 1,321,267 | 1,321,257 | <0.01 % |
| 2023 | Balance | 13,087.4 | 3.5 | 3.5 | 97,513 | 97,513 | exact |
| 2024 | Revenue | **null** | - | **blank** | 1,511,376 | - | gap |
| 2024 | Spending | 186,069.1 | 46.5 | 46.5 | 1,387,871 | 1,387,871 | exact |
| 2024 | Balance | **null** | - | **blank** (EDP table: 16,477.6 M EUR) | 123,505 | - | gap |
| 2025 | Revenue / Balance | **null** | - | blank (EDP B9: 12,088.9 M EUR) | 1,563,763 / 90,924 | - | gap |

National and Eurostat figures are the same ESA 2010 general government (S13) aggregates; there are no definitional differences in the totals. The 2024 DST balance (123,505 M DKK = 16,558 M EUR) differs from the EDP table (16,477.6 M EUR) only by vintage (June vs October 2026).

## Plausibility (2023)

- **Revenue mix:** income tax on people 49.8 % of revenue, social contributions 1.4 %, VAT 18.3 %, corporate tax 7.3 % (3.7 % of GDP). This is Denmark's known profile: the welfare state is tax-financed (labour-market contribution and pension yield tax sit in D51, not D61). The 2014 income-tax peak (77.4 bn) is the one-off tax on the conversion of capital pensions. Plausible.
- **Groups add up:** the seven groups sum to TR exactly (190,417 M EUR).
- **Transfers** dip to 133 M EUR in 2014 and 392 M in 2015 because `D92_D99REC` is negative (Denmark records written-off taxes as negative capital transfers). Definitional, not an error.
- **Spending by function:** social protection 41.5 %, health 17.5 %, general public services 12.4 %, education 11.7 %, defence 3.8 %. Defence jumps from 4.6 bn (2022) to 6.7 bn (2023), driven by GF0203 foreign military aid (126 M to 1,786 M, Ukraine). Plausible.
- **L1 vs total:** COFOG total 2024 = 185,721 vs TE 186,069 (0.19 %), within tolerance.

## Gaps, flags, currency, denominators

- **Revenue, balance and sales 2024-2025 are null.** In the 2026-10-21 Eurostat release `gov_10a_main` leaves TR, B9 and D4REC blank for DK 2024-2025 with no status flag (D41REC interest is published; the other property-income items are not), while TE is published. Statistics Denmark (OFF3) and the Eurostat EDP table (`gov_10dd_edpt1`) do publish them. No note on the page explains the gap, and the build report attributes it only to "revenue ends in 2023".
- **Currency:** DKK, never adopted the euro (ERM II peg). Values are Eurostat MIO_EUR directly; the implied rates (7.33 in 1995, 7.46 in 2015-2024) are correct.
- **Population** 5.96 M (2024) and **GDP** 400 bn EUR (2024) are right in magnitude. The 2023 nominal GDP dip (380.6 to 373.3 bn) is in the Eurostat source.
- **Households:** `lfst_hhnhtych` (LFS) differs a lot from Statistics Denmark's register count, and has breaks:

| Year | Data (households) | Estimated | Persons per household | DST FAM55N |
|---|---|---|---|---|
| 2003 | 2,691,754 | yes (pop / 2.0) | 2.00 | 2,469,332 |
| 2006 | 2,363,700 | no | 2.30 | 2,517,137 |
| 2015 | 2,557,500 | no | 2.21 | 2,636,586 |
| 2020 | 2,690,800 | no | 2.16 | 2,728,132 |
| 2021 | 3,077,200 | no (flag b) | 1.90 | 2,757,161 |
| 2024 | 3,111,400 | no | 1.92 | 2,834,240 |

The estimated years 2003-2005 sit 14 % above the first LFS year (EU-SILC size is rounded to 2.0), and the 2021 LFS break adds 14 % in one year while the register grows 1 %. Per-household figures therefore fall about 12 % in 2021 for no real reason, and are about 10 % too low from 2021 against the national count. The break is flagged `b`, but nothing on the page explains it.

## Verdict

Totals, groups and functions match Statistics Denmark and Eurostat exactly where present. Two issues: revenue and balance (and the sales group) are missing for 2024-2025 although official figures exist, and the household denominator has large breaks (2005/2006, 2021) that distort the default per-household view.

## Issues

1. **Medium, gap:** TR, B9 and D4REC are blank in Eurostat `gov_10a_main` for DK 2024-2025. Fix: take B9 from `gov_10dd_edpt1` and derive TR = TE + B9 (or use DST OFF3), add a note; leave sales null or fill D4 from D41REC with a note.
2. **Medium, source break:** LFS households jump 14 % in 2021 (flag b) and the 2003-2005 estimates are 14 % above the 2006 LFS level. Fix: for DK use the Statistics Denmark register (FAM55N), or a page note on the 2021 break, and splice the pre-2006 estimate to the first LFS year.
