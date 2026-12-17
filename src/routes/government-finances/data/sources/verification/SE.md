# SE (Sweden): verification

Checked 2026-12-17 against the committed `sources/countries/SE.json`, the SE entry in `summary.json` and `detail/SE.json` (Eurostat release of 2026-10-21).

## Sources checked

- Eurostat `gov_10a_main`, % of GDP and SEK million: <https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=SE&sector=S13&unit=PC_GDP&unit=MIO_NAC&na_item=TR&na_item=TE&na_item=B9&time=1995&time=2015&time=2024&time=2025>
- Statistics Sweden (SCB), "Institutional non-financial sector accounts (ESA2010), SEK million", table NR0103F/SektorENS2010Ar (updated 2026-11-27), S13, items OTR.REC, OTE.PAY, B9, D61.REC, D29.REC, D211.REC, D51.REC: <https://api.scb.se/OV0104/v1/doris/en/ssd/NR/NR0103/NR0103F/SektorENS2010Ar> (POST query)
- SCB, "Number of persons and households" (register-based), table BE0101S/HushallT09, Sweden total 2011-2025: <https://api.scb.se/OV0104/v1/doris/en/ssd/BE/BE0101/BE0101S/HushallT09>
- Raw Eurostat cache: `gov_10a_main` (f69cc72e...json), `gov_10a_exp` (4244008d..., 582dc252...), `nama_10_gdp` (0729a073...), `lfst_hhnhtych` (4b253155...), `ilc_lvph01` (8733a5fe...).

## Totals compared

Data = `summary.json` (million EUR, 5 significant figures); % GDP = data / `nama_10_gdp`; SCB = SektorENS2010Ar in SEK million; Eurostat NAC = `gov_10a_main` MIO_NAC.

| Year | Item | Data (M EUR) | Data % GDP | Eurostat % GDP | Eurostat NAC (M SEK) | SCB (M SEK) | Match |
|---|---|---|---|---|---|---|---|
| 1995 | Revenue | 114,660 | 56.2 | 56.2 | 1,069,972 | 1,069,972 | exact |
| 1995 | Spending | 128,960 | 63.2 | 63.2 | 1,203,481 | 1,203,481 | exact |
| 1995 | Balance | -14,307 | -7.0 | -7.0 | -133,509 | -133,509 | exact |
| 2015 | Revenue | 226,530 | 50.1 | 50.1 | 2,118,828 | 2,118,828 | exact |
| 2015 | Spending | 228,400 | 50.5 | 50.5 | 2,136,311 | 2,136,311 | exact |
| 2015 | Balance | -1,869.1 | -0.4 | -0.4 | -17,483 | -17,483 | exact |
| 2024 | Revenue | 273,190 | 48.5 | 48.5 | 3,123,296 | 3,123,296 | exact |
| 2024 | Spending | 281,930 | 50.0 | 50.0 | 3,223,200 | 3,223,200 | exact |
| 2024 | Balance | -8,738.6 | -1.55 | -1.6 | -99,904 | -99,904 | exact |
| 2025 | Revenue | 286,790 | 47.7 | 47.8 | 3,173,692 | 3,177,823 | vintage |
| 2025 | Spending | 296,110 | 49.3 | 49.3 | 3,276,791 | 3,276,996 | vintage |
| 2025 | Balance | -9,316.5 | -1.55 | -1.6 | -103,099 | -99,173 | vintage |

The implied exchange rates (MIO_NAC / MIO_EUR: 9.33 in 1995, 9.35 in 2015, 11.43 in 2024, 11.07 in 2025) are the ECU/euro annual averages. SCB and Eurostat publish the same ESA 2010 S13 aggregates, so the totals have no definitional differences. SCB's November 2026 release revises 2025 (balance -99.2 bn SEK against -103.1 bn in Eurostat's October release); that is vintage only. The 0.1 point gap in 2025 revenue % GDP comes from Eurostat dividing by the GDP of its EDP release, while the page uses the later `nama_10_gdp` vintage.

## Plausibility

- **Groups add up:** the seven revenue groups sum to TR (2024: 273,194.6 vs 273,194.5) and the ten COFOG L1 functions sum to TE (2024: 281,931.9 vs 281,933.1; `gov_10a_exp` TOTAL equals TE for SE in every year checked).
- **Revenue mix (2024):** income tax on people 28.2 % of revenue (13.7 % of GDP), corporate tax 6.9 %, VAT 17.8 % (8.6 % of GDP; SCB D211 555,722 M SEK = 48,607 M EUR, data 48,609), other taxes 25.6 %, social contributions 7.5 %, transfers 1.8 %, sales and property income 12.2 %. All in line with Sweden's profile.
- **Social contributions look low (3.7 % of GDP) and other taxes high (12.4 % of GDP).** This is definitional: in Swedish national accounts most employer fees (arbetsgivaravgifter) are recorded as other taxes on production (D29: 651 bn SEK in 2024 in SCB, against D61 of 236 bn). The 1998 step (social contributions 15.8 to 11.3 bn EUR, other taxes 33.6 to 39.9 bn) is the pension-reform reclassification, and it is in both SCB (D61 136.8 to 100.5 bn SEK, D29 198.4 to 257.6 bn) and Eurostat. The page does not explain it. OECD Revenue Statistics counts these fees as social contributions (about 9 % of GDP), so a citizen comparing sources may be confused.
- **Spending by function (2024):** social protection 38.0 %, health 14.7 %, education 14.4 %, general public services 10.9 %, economic affairs 9.6 %, defence 3.9 % (1.95 % of GDP), public order 3.2 %. Defence falls from 2.3 % of GDP (1995) to 1.2 % (2015) and climbs back after 2022 (6.5 to 11.0 bn EUR, 2020-2024), which matches Sweden's post-2022 rearmament and NATO accession. Social protection is lower than in some peers because the premium pension (PPM) is outside S13. Plausible.
- **Defence dip in 2005** (50.0 bn SEK in 2004, 38.8 bn in 2005, 46.1 bn in 2006) is in Eurostat's `gov_10a_exp` (military equipment recorded at delivery). It is in the source, not a pipeline error.
- **Economic affairs 2020** (30.1 bn EUR, up from 22.9 bn) shows the COVID business support. Plausible.

## Gaps, flags, currency, denominators

- **Coverage:** revenue, spending and balance 1995-2025; L1 functions 1995-2024; L2 sub-functions 2001-2024 (Eurostat publishes SE sub-functions from 2001). COFOG 2025 is not yet published. No gaps inside the ranges.
- **Currency:** SEK, never adopted the euro. Values are Eurostat MIO_EUR directly, so there is no redenomination to handle.
- **Population** 10.55 M (1 January 2024) and **GDP** 563.6 bn EUR (2024) are right in magnitude.
- **Households:** the page uses LFS `lfst_hhnhtych` (2009-2025) and estimates 2004-2008 as population / 2.1 (EU-SILC). The LFS series swings far more than the SCB register count:

| Year | Data (households) | Estimated | Persons per household | SCB register (HushallT09) | Data vs SCB |
|---|---|---|---|---|---|
| 2004 | 4,274,129 | yes (pop / 2.1) | 2.10 | - | - |
| 2011 | 4,541,400 | no | 2.07 | 4,345,582 | +4.5 % |
| 2014 | 4,590,900 | no | 2.10 | 4,432,614 | +3.6 % |
| 2015 | 5,099,800 | no | 1.91 | 4,481,746 | +13.8 % |
| 2016 | 4,825,000 | no | 2.04 | 4,536,214 | +6.4 % |
| 2018 | 5,243,800 | no (flag b) | 1.93 | 4,657,395 | +12.6 % |
| 2020 | 5,563,800 | no | 1.86 | 4,776,239 | +16.5 % |
| 2021 | 4,671,100 | no (flag b) | 2.22 | 4,831,811 | -3.3 % |
| 2024 | 4,807,700 | no | 2.19 | 4,971,975 | -3.3 % |

The LFS count jumps 11 % in 2015 and falls 5 % in 2016, rises 8 % in 2018 (break) and falls 16 % in 2021 (break), while the register grows about 1 % a year. Per-household figures therefore drop about 10 % in 2015 and rise about 20 % in 2021 for no real reason. The flags `b` are carried, but the 2015 jump has no flag and the page has no note explaining either.

## Verdict

Totals match SCB and Eurostat exactly for 1995, 2015 and 2024; 2025 differs only by release vintage. Revenue groups and functions add up and are plausible. One medium issue: the LFS household denominator is unstable (up to +16.5 % against the register, a 16 % fall in 2021), which distorts the per-household view. One low issue: the low social contributions share is definitional but unexplained.

## Issues

1. **Medium, source break:** `lfst_hhnhtych` households for SE swing by 5-16 % from year to year (2015, 2016, 2018 b, 2020, 2021 b) against an SCB register that grows about 1 % a year. Fix: for SE use the SCB register count (BE0101S/HushallT09, 2011-2025) and splice earlier years to it, or at least add a page note on the breaks.
2. **Low, definitional:** Swedish employer fees are recorded as other taxes on production (D29), so social contributions show only about 7 % of revenue and other taxes about 26 %, with a reclassification step in 1998. Fix: add a country note saying so.
