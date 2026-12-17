# RO (Romania): verification

Checked 2026-12-17 against `sources/countries/RO.json` (Eurostat ESA 2010, `gov_10a_main` updated 2026-10-21), the RO entry in `summary.json` and `detail/RO.json`.

## Sources checked

- Eurostat `gov_10a_main`, % of GDP (live API): https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?format=JSON&lang=EN&geo=RO&sector=S13&unit=PC_GDP&na_item=TR&na_item=TE&na_item=B9&time=1995&time=2015&time=2024&time=2025
- Reports of the April 2026 EDP notification (INS / Ministry of Finance): 2025 ESA deficit 7.9 % of GDP, 2024 9.3 %: https://www.economica.net/?p=934274
- Eurostat quarterly data as reported (2024 −9.2 %, 2025 −7.8 %): https://economedia.ro/?p=379407
- National cash-basis deficit for 2025 (RON 145 bn, 7.65 % of GDP; not comparable with ESA): https://www.romania-insider.com/romania-budget-deficit-media-january-2026
- Raw values in the source file: `gov_10a_main`, `gov_10a_taxag`, `gov_10a_exp` (MIO_EUR and MIO_NAC), `demo_pjan`, `nama_10_gdp`, `prc_hicp_aind`, `prc_ppp_ind`, `lfst_hhnhtych`, `ilc_lvph01`.

## Totals compared

Repo % of GDP is the repo's MIO_EUR value divided by `nama_10_gdp` B1GQ (MIO_EUR).

| Year | Item | Repo, MIO_EUR | Repo, % GDP | Eurostat, % GDP | National (INS / MoF, ESA) |
|---|---|---:|---:|---:|---|
| 2025 | Revenue | 136,380.1 | 35.63 | 35.6 | |
| 2025 | Spending | 166,074.4 | 43.39 | 43.4 | |
| 2025 | Balance | −29,694.3 | −7.76 | −7.8 | −7.9 % (April 2026 notification) |
| 2024 | Revenue | 120,846.7 | 34.01 | 34.0 | |
| 2024 | Spending | 153,358.6 | 43.16 | 43.2 | |
| 2024 | Balance | −32,511.9 | −9.15 | −9.2 | −9.3 % (April 2025 and 2026 notifications) |
| 2015 | Revenue | 56,678.2 | 35.36 | 35.4 | |
| 2015 | Spending | 57,514.7 | 35.88 | 35.9 | |
| 2015 | Balance | −836.6 | −0.52 | −0.5 | not re-checked against the 2016 notification |
| 1995 | Revenue | 9,234.4 | 32.30 | 32.3 | |
| 1995 | Spending | 9,806.5 | 34.30 | 34.3 | |
| 1995 | Balance | −572.1 | −2.00 | −2.0 | |

All figures match Eurostat to the rounding. The 0.1-point gaps to the national notifications come from later revisions (October 2026 notification, GDP revisions), not definitions. The national cash-basis deficit (7.65 % in 2025) is a different, non-ESA concept and was not used.

Sum checks: the revenue groups add up to TR (2024: 120,846.6 against 120,846.7; `D39REC` has no values for RO, so sales are P11+P12+P131 plus D4). The `gov_10a_exp` COFOG TOTAL for 2024 is 153,074.1 against TE 153,358.6 (−0.19 %, within tolerance). The balance equals TR − TE. The summary rounds large values (2024 revenue 120,850), which is the formatter's design.

## Plausibility of the shares, 2024

- **Revenue:** social contributions 34.3 %, VAT 19.8 %, other taxes 14.0 %, sales and property income 9.8 %, income tax on people 8.5 % (flat 10 % rate, 2.9 % of GDP), corporate tax 7.3 % (2.5 % of GDP), EU funds and other transfers 6.2 %. A low overall tax take (34 % of GDP, among the lowest in the EU) with a low PIT share is typical for Romania. Plausible.
- **Spending (COFOG L1):** social protection 31.4 % (old age 22.6 %, 9.7 % of GDP), economic affairs 15.6 %, general public services 13.5 % (interest 8,669 MEUR, 2.4 % of GDP, rising fast since 2022), health 12.0 %, education 9.3 %, public order 6.5 %, recreation and culture 2.5 %, defence 3.8 % (1.6 % of GDP on COFOG, below the NATO measure of about 2.2 %, as expected), housing 3.5 %, environment 2.0 %. Plausible.
- **Visible jumps, all in the Eurostat source:** GF0101 doubles from 2006 to 2007 (2,023 to 4,100 MEUR), consistent with EU accession and the start of GNI-based contributions; GF0107 (interest) more than doubles in 2009 with crisis borrowing; defence GF0201 rises to 5,469 MEUR in 2024.

## Currency, denominators, gaps

- **Currency:** RON; the leu was redenominated 10,000:1 in July 2005. Eurostat MIO_NAC is already in new lei for all years (1995 COFOG TOTAL 2,610.5 MIO_NAC against 9,806.5 MIO_EUR), and money uses MIO_EUR anyway, so the redenomination causes no break. Not in the euro area. The 1996–99 high inflation shows in EUR values (1996 revenue 8,595 against 9,234 in 1995), which is real.
- **GDP:** 355.3 bn EUR in 2024, 382.7 bn EUR in 2025 (flagged provisional). Plausible.
- **Population:** 22.71 m in 1995 to 19.04 m in 2025. Unflagged steps at 2001–02 (−0.60 m, 2002 census) and 2007–08 (−0.50 m), both from census back-revisions in `demo_pjan`. 2020 and 2022–25 carry flag `e`, which is carried to the summary.
- **Households:** real LFS counts (`lfst_hhnhtych`) for 2006–2025, breaks flagged in 2010 and 2021; nothing estimated (SILC household size starts in 2007, so 2003–05 could not be estimated and stay null). Average size in 2024: 19.07 m ÷ 7.57 m = 2.52, against 2.5 from SILC. Plausible. The LFS value is identical (7,470.4 k) for 2014, 2015 and 2016, which looks carried forward at the source.
- **HICP:** starts in 1996, so 1995 cannot be shown in today's euros. PLI covers 1995–2024; 2025 not yet published.
- **COFOG:** L1 1995–2024, L2 2001–2024; 2025 not yet published (normal). GF0106 and GF0108 are zero throughout (Romania reports none).

## Verdict

The data matches Eurostat for every year checked and agrees with the national ESA notifications up to later revisions. Shares are plausible. Only minor denominator observations remain; none affects the money totals.

## Issues

1. Low: households 2014–2016 are the same value (7,470.4 k) in `lfst_hhnhtych`; per-household figures for 2015–16 rest on a carried-forward count. Source data; could get a note.
2. Low: unflagged population breaks in 2002 and 2008 (census revisions) give 2–3 % jumps in per-person figures. Could get a note.
3. Low: no households before 2006 and no HICP for 1995; the page must handle these gaps (expected).
