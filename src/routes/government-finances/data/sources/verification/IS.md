# Iceland (IS): verification

Checked 2026-12-17 against the files built for w-zduz.1 (`sources/countries/IS.json`, the IS entry in `summary.json`, `detail/IS.json`). Plan: Eurostat (ESA 2010), general government (S13), consolidated. Iceland reports to Eurostat as an EEA country; money series are published by Eurostat directly in million EUR, so the pipeline does no ISK conversion of its own.

## Sources checked

- Eurostat `gov_10a_main`, units `PC_GDP` and `MIO_NAC` (TR, TE, B9), last updated 2026-10-21:
  https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=IS&sector=S13&unit=PC_GDP&unit=MIO_NAC&na_item=TR&na_item=TE&na_item=B9
- Statistics Iceland (Hagstofa Íslands), "General government main aggregates 1980-2025" (THJ05111, updated 2026-09-15), national ESA 2010 figures in million ISK and % of GDP:
  https://px.hagstofa.is/pxen/pxweb/en/Efnahagur/Efnahagur__fjaropinber__fjarmal_opinber__fjarmal_opinber/THJ05111.px
  (API: https://px.hagstofa.is/pxen/api/v1/en/Efnahagur/fjaropinber/fjarmal_opinber/fjarmal_opinber/THJ05111.px)
- Eurostat `demo_pjan` (IS, total, 2019 onwards) and `nama_10_gdp` (B1GQ, CP_MNAC and CP_MEUR, 2023 onwards), queried to check the denominators.

## Compared figures

Built values are million EUR from `summary.json`; national values are million ISK from Hagstofa. The implied rate is ISK per EUR (national ISK ÷ built EUR); it is the same for all three items in a year, which shows the EUR series is the national series converted at one rate.

| Year | Item | Built (M EUR) | Hagstofa (M ISK) | Implied ISK/EUR | Built % GDP | Hagstofa % GDP | Eurostat % GDP |
|---|---|---:|---:|---:|---:|---:|---:|
| 2025 | Revenue | 14,690 | 2,125,023 | 144.66 | 42.8 | 43.0 | 43.0 |
| 2025 | Spending | 15,594 | 2,255,854 | 144.66 | 45.4 | 45.7 | 45.7 |
| 2025 | Balance | −904.4 | −130,831 | 144.66 | −2.6 | −2.6 | −2.6 |
| 2024 | Revenue | 13,196 | 1,970,259 | 149.31 | 43.1 | 43.1 | 43.1 |
| 2024 | Spending | 14,450 | 2,157,469 | 149.31 | 47.2 | 47.1 | 47.1 |
| 2024 | Balance | −1,253.8 | −187,209 | 149.31 | −4.1 | −4.1 | −4.1 |
| 2015 | Revenue | 6,846.4 | 1,001,633 | 146.30 | 42.9 | 42.9 | 42.9 |
| 2015 | Spending | 6,869.5 | 1,005,011 | 146.30 | 43.0 | 43.0 | 43.0 |
| 2015 | Balance | −23.1 | −3,377 | 146.2 | −0.1 | −0.1 | −0.1 |
| 1998 | Revenue | 3,058.2 | 243,742 | 79.70 | 39.8 | 39.8 | 39.8 |
| 1998 | Spending | 3,100.6 | 247,116 | 79.70 | 40.3 | 40.3 | 40.3 |
| 1998 | Balance | −42.3 | −3,374 | 79.8 | −0.6 | −0.6 | −0.6 |

Eurostat `MIO_NAC` equals the Hagstofa table to the unit in every year checked (Hagstofa compiles the EEA transmission), so there is no national-vs-international difference, definitional or otherwise.

The built % of GDP divides by Eurostat `nama_10_gdp` in EUR. For 2025 that is 4,965,645 M ISK (34,326 M EUR), against 4,941,211 M ISK in the Hagstofa September 2026 release that `gov_10a_main` uses: a 0.5 % vintage gap, so 2025 shows 42.8 / 45.4 instead of 43.0 / 45.7. 2024 and earlier agree to 0.1 point (issue 4).

Hagstofa also publishes the main aggregates for 1980–1997 (1995: revenue 179,720, spending 193,116, balance −13,396 M ISK; −2.8 % of GDP). Eurostat starts in 1998, so the page has no IS money data for 1995–1997 (issue 5).

## Plausibility

- **Revenue groups, 2024 (share of revenue):** income tax on people 35.7 %, VAT 20.4 % (8.8 % of GDP), other taxes 14.3 %, sales and property income 13.7 %, corporate tax 7.6 %, social contributions 6.9 %, transfers 1.4 %. The groups sum exactly to TR (13,195.8). This is the expected Icelandic profile: a high personal income tax (municipal plus state), a 24 % standard VAT rate, and low social contributions because occupational pensions are paid into funds outside general government; the payroll "tryggingagjald" is recorded as D61 (3.0 % of GDP). EU funds (`D3REC_S212`) are zero, correct for a non-EU member.
- **One-off in 2016:** revenue jumps to 11,163 (58.5 % of GDP, balance +12.7 %), all of it in other taxes (4,092, up from 1,164). This is the stability contributions paid by the estates of the failed banks under the 2015–16 settlement, and matches Hagstofa. Real, but nothing on the page explains it (issue 3).
- **COFOG L1, 2024 (share of spending):** social protection 26.6 %, health 18.3 %, general public services 16.2 %, education 14.9 %, economic affairs 10.4 %, recreation and culture 6.4 %, public order 3.8 %, environment 1.6 %, housing 1.4 %, defence 0.4 % (0.21 % of GDP). Plausible for Iceland: there is no army, so defence is only civil defence and NATO-related costs, and the coast guard sits in public order. Old age (`GF1002`) is only 5.9 % of spending because most pensions come from the occupational funds outside S13, so social protection is less pensions-heavy than in the EU. Education and culture shares are high, as expected. The L1 functions sum to `gov_10a_exp` TOTAL (14,456.1), 0.04 % off TE (14,449.6).
- **Spikes that are real events:** economic affairs 2,025 in 2008 (bank and Central Bank recapitalisation after the banking collapse); social protection 2,477 in 2016 (one-off payment to the public-sector pension fund LSR in the pension reform); social protection n.e.c. (`GF1009`) 642 in 2024, up from 214 (purchase of residential property in Grindavík after the volcanic eruptions, via Þórkatla); general public services n.e.c. (`GF0106`) 339 in 2017.
- **Defence sub-functions:** the money moves from `GF0203` (foreign military aid) before 2011 to `GF0202` (civil defence) from 2011. Tiny amounts (under 0.1 % of spending before 2011); a classification change, not worth a note.

## Gaps, flags, currency, denominators

- **Coverage:** revenue, spending, balance 1998–2025; COFOG L1 and L2 1998–2024 (2025 not yet published, null as expected). No gaps inside the range.
- **Currency:** Icelandic króna throughout, no euro adoption and no redenomination in the period (the 1981 redenomination is before the series). Conversion is Eurostat's own MIO_EUR; implied rates (79.7 in 1998, about 146 in 2015, 149.3 in 2024, 144.7 in 2025) match the ECB reference rates, including the 2008 collapse (EUR values halve in 2008–09 while ISK values grow).
- **Flags:** none on the money series.
- **Population:** 267 k (1995) to 389 k (2025), the right magnitude. But `demo_pjan` falls from 387,758 (1 Jan 2023) to 383,567 (1 Jan 2024) in a period when Iceland's population grew. Statistics Iceland revised its population estimates down (people registered but no longer resident); Eurostat's 2024 value is on the new basis and the earlier values are not. Hagstofa's own mean population is 370,068 (2022), 379,472 (2023), 386,585 (2024), 391,884 (2025). Per-person values for roughly 2021–2023 are therefore about 2 % too low, and the step in 2024 is a break (issue 2).
- **GDP:** 30.6 bn EUR in 2024 (4.58 tn ISK), the right magnitude.
- **Households:** no counted series (`lfst_hhnhtych` has no IS data). All of 2004–2020 is estimated as population ÷ EU-SILC average household size (`ilc_lvph01`), and there are no households from 2021 (SILC for IS ends in 2020), so the default per-household unit is empty for 2021–2025 and 1995–2003. The size is published to one decimal and moves 2.5 → 2.4 → 2.5 → 2.3 → 2.6 → 2.5, so the household count swings by up to 9 % in a year: 151,500 in 2018 to 137,304 in 2019, back to 145,654 in 2020. The 2.3 (2017–18) to 2.6 (2019) step is not real (issue 1). An average size around 2.4–2.5 is plausible for Iceland.
- **HICP** from 1996; **price level** to 2024, so 2025 has no PPS. Same as other Eurostat countries.

## Verdict

Totals are correct: revenue, spending and balance match Statistics Iceland and Eurostat exactly in ISK for every year checked, and the EUR conversion is consistent. Revenue groups and functions are plausible for Iceland. The issues are in the denominators: households are entirely estimated from a rounded, jumpy household size and stop in 2020, and the Eurostat population has a break in 2024. Smaller points: a 0.5 % GDP vintage gap in 2025, no explanation of the 2016 one-off, and no data for 1995–1997 although Hagstofa publishes it.

## Issues

1. **Households (medium):** estimated for every year from `ilc_lvph01` sizes rounded to 0.1, with a spurious 2.3 → 2.6 step in 2019 (−9 % households, so per-household values jump about +10 %), and nothing after 2020. Suggested fix: interpolate or smooth the size, or use the Statistics Iceland 2021 census household count as an anchor; at least hold the per-household unit to years where the size is stable, or default IS to per person.
2. **Population break 2023 → 2024 (low):** Eurostat `demo_pjan` mixes the old and revised Statistics Iceland bases. Suggested fix: note the break on the page, or take population for IS from Hagstofa (or WEO) on one basis.
3. **2016 one-off not explained (low):** revenue 58.5 % of GDP from the stability contributions of the failed banks' estates. Suggested fix: add a country note for 2016 (and optionally 2008 economic affairs and the 2016 pension payment).
4. **2025 % of GDP 0.2–0.3 points low (low):** `nama_10_gdp` 2025 is from a different vintage than `gov_10a_main`. Suggested fix: none needed beyond awareness; it closes with the next Eurostat release. Could use `gov_10a_main` PC_GDP (or back out GDP from it) for consistency.
5. **1995–1997 missing (low):** Hagstofa publishes the main aggregates back to 1980 on the national accounts basis; Eurostat starts in 1998. Suggested fix: leave as is (only totals, no groups or functions), or add the national totals with a source note.
