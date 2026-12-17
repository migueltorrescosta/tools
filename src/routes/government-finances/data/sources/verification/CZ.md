# CZ (Czechia): verification

Checked 2026-12-17 against the committed `sources/countries/CZ.json`, the CZ entry in `summary.json` and `detail/CZ.json`. Source plan: Eurostat ESA 2010, S13 general government (all levels). Eurostat vintage: `gov_10a_main` updated 2026-10-21, which is the October 2026 EDP notification.

## Sources checked

- Eurostat `gov_10a_main`, PC_GDP and MIO_NAC (live API): https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=CZ&sector=S13&unit=PC_GDP&na_item=TR&na_item=TE&na_item=B9
- CZSO, EDP notification for 2025 (second notification, data notified by Eurostat): https://csu.gov.cz/rychle-informace/notification-of-government-deficit-and-debt-2025-second-notification-data-notified-by-eurostat-
- CZSO, government deficit and debt in Q4 2025: https://csu.gov.cz/rychle-informace/government-deficit-and-debt-4-quarter-of-2025
- CZSO, 2015 deficit as published in 2016: https://www.czso.cz/csu/czso/ari/notification-of-government-deficit-and-debt-2016__
- Cached raw responses in the gf-cache scratchpad, which hold the EUR series only.

## Compared figures

The page values are MIO_EUR from `CZ.json`. The % of GDP is computed against `nama_10_gdp` B1GQ.

| Year | Item | Page (EUR m) | Page % GDP | Eurostat % GDP | Eurostat CZK m | CZSO (national) |
|---|---|---|---|---|---|---|
| 2025 | Revenue (TR) | 142,847.6 | 41.1 | 41.1 | 3,526,622 | n/a |
| 2025 | Spending (TE) | 150,360.1 | 43.3 | 43.3 | 3,712,091 | n/a |
| 2025 | Balance (B9) | -7,512.5 | -2.16 | -2.2 | -185,469 | -185,469 (-2.2 %) |
| 2024 | Balance (B9) | -6,338.5 | -1.97 | -2.0 | -159,222 | -159,222 (-2.0 %) |
| 2015 | Revenue | 69,969.5 | 41.0 | 41.0 | 1,908,698 | n/a |
| 2015 | Spending | 71,104.8 | 41.7 | 41.7 | 1,939,667 | n/a |
| 2015 | Balance | -1,135.3 | -0.67 | -0.7 | -30,969 | -28,635 (-0.63 %), 2016 vintage |
| 1995 | Revenue | 18,787.6 | 40.5 | 40.5 | 651,854 | n/a |
| 1995 | Spending | 24,476.3 | 52.8 | 52.8 | 849,230 | n/a |
| 1995 | Balance | -5,688.7 | -12.3 | -12.3 | -197,376 | n/a |

- **Implied CZK/EUR rates** (CZK ÷ EUR) are 34.70 for 1995 (ECU), 27.28 for 2015, 25.12 for 2024 and 24.69 for 2025. All of them match the annual average rates. Czechia does not use the euro and had no redenomination, so there is no break.
- **National vs international.**
  - The CZSO compiles and transmits the ESA S13 figures itself, so the 2024 and 2025 balances are identical to Eurostat's.
  - The 2015 difference (-31.0 bn now vs -28.6 bn in 2016) comes from later revisions, including benchmark revisions and EU-funds data. It is not a definitional difference.
  - The figure in Czech public debate, the cash state-budget deficit (about CZK 270–290 bn in 2024–25), covers the central state budget only and is on a cash basis. It is definitionally different and larger than the general government deficit, because regions, municipalities and health insurers run surpluses or smaller deficits. A citizen-facing note on this would help.
- I did not retrieve national revenue and expenditure totals in CZK separately: the CZSO releases give only the balance and quarterly ratios. These are the same ESA figures the CZSO transmits.

## Plausibility (2024 unless noted)

- **Revenue groups.** The seven groups sum to TR exactly (132,235).
  - Social contributions are 15.8 % of GDP, high as expected for CZ, with a contribution-funded health and pension system.
  - VAT is 7.3 % of GDP.
  - Corporate tax is 4.5 % of GDP and above personal income tax (3.9 %). That is plausible: CZ has a low PIT, and 2023–25 include the windfall tax and strong bank profits.
  - The 2021 drop in personal income tax (11.25 bn to 8.89 bn EUR) is real: the super-gross wage was abolished and the basic credit raised.
- **COFOG L1 shares of the COFOG total.**
  - Social protection is 30.8 %, of which old age (GF1002) is 25.6 bn EUR, 8.0 % of GDP: pensions-heavy, as expected.
  - Health is 21.1 % (9.0 % of GDP), economic affairs 12.7 %, education 10.6 % and general public services 10.9 %.
  - Defence is 3.0 % (1.30 % of GDP). Czechia reports about 2.1 % of GDP to NATO for 2024. The NATO definition is wider: it includes military pensions, some police, military aid and equipment on a delivery or payment basis. The difference is definitional and worth a footnote on the page.
- **Visible one-offs, all real events.**
  - 1995: economic affairs is 18.7 % of GDP, of which GF0409 is 2.96 bn. Together with the 12.3 % deficit this reflects bank and enterprise restructuring transfers (Konsolidační banka).
  - 2012: general public services spikes (GF0101 6.9 bn). These are the church property restitution capital transfers.
  - 2020–21: deficits of 5.6 % and 5.0 % (COVID).
  - 2015: transfers spike at 5.1 bn. That is the end of the 2007–13 EU funds period.
  - 2003: transfers jump to 3.45 bn, from `D92_D99REC` 2.85 bn. This is before EU accession, so it is a one-off capital transfer and not EU funds (see issues).
- **Sum check.** COFOG TOTAL (`gov_10a_exp`) is below TE (`gov_10a_main`) by 0.54 %, 0.68 % and 0.79 % in 2022–24. This is a known vintage mismatch between the two tables and is covered by `SUM_CHECK_EXCEPTIONS` (CZ 2022–24). In 1995–2021 the two are equal.
- **Magnitudes.**
  - Population is 10.33 m (1995) to 10.91 m (2025). The `b` flag in 2021 is the census rebase (-199k). The +311k step in 2023 is real: it counts holders of temporary protection from Ukraine from 1 January 2023.
  - GDP in 2024 is 321 bn EUR, about CZK 8.07 trn, which is correct.
  - The price level (PLI EU27 = 100) is 80.8 in 2024, which is plausible.

## Households

The households series comes from LFS `lfst_hhnhtych` for 2006–2025. 2005 is estimated as population ÷ EU-SILC size 2.5. Average size (population ÷ households) falls smoothly from 2.46 (2006) to 2.16 (2021), then 2.20 in 2022, and jumps to 2.40 in 2023–25: the number of households drops by 258k (-5.4 %) between 2022 and 2023 with no break flag, while the population rises by 311k. EU-SILC puts the size at 2.3 throughout. The 2023 step looks like an LFS reweighting break (census-based household weights). It is not a real fall in households. Per-household values jump by about 6 % in 2023 for this reason alone.

## Gaps and flags

- Revenue, spending and balance cover 1995–2025.
- Functions (L1 and L2) cover 1995–2024. There are no COFOG data for 2025 yet, which is expected.
- HICP starts in 1996. The price level ends in 2024.
- Flags: population 2021 `b`, households 2011 and 2021 `b`. There are no missing years inside the ranges.

## Verdict

Issues (minor). The headline totals match Eurostat's own % of GDP figures and the CZSO's notified balances exactly. The currency conversion is correct. The revenue and COFOG structure is plausible for CZ. The open points are presentational or source breaks:
1. a household break in 2023 that the data do not flag;
2. the "EU funds and other transfers" label on the 2003 one-off;
3. footnotes on the COFOG defence share vs NATO and on the state-budget vs general-government deficit.
