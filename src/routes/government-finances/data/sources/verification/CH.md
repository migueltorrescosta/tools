# Switzerland (CH): verification

Checked 2026-12-17 against the files built for w-zduz.1: `sources/countries/CH.json`, the CH entry in `summary.json` and `detail/CH.json`. The plan is Eurostat (ESA 2010), general government (S13), consolidated, in million EUR at market rates (CHF is not the euro).

## Sources checked

- Eurostat `gov_10a_main`, units `PC_GDP` and `MIO_NAC` (TR, TE, B9), last updated 2026-10-21:
  https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=CH&sector=S13&unit=PC_GDP&unit=MIO_NAC&na_item=TR&na_item=TE&na_item=B9
- Eurostat `nama_10_gdp`, units CP_MNAC and CP_MEUR, last updated 2026-12-16, and `ert_bil_eur_a` (CHF, annual average):
  - https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nama_10_gdp?geo=CH&na_item=B1GQ&unit=CP_MNAC&unit=CP_MEUR
  - https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/ert_bil_eur_a?currency=CHF&statinfo=AVG
- Swiss Federal Finance Administration (EFV/AFF). It compiles Swiss government finance statistics and the ESA/GFS figures sent abroad.
  - Taschenstatistik 2025 (data as of February 2026). It has "Rechnungsabschlüsse des Staates" (FS model, CHF million, 2022–2024), "Kennzahlen des Staates" (GFS model, % of GDP, 2021–2024) and an international comparison:
    https://www.efv.admin.ch/dam/de/sd-web/bjAPAViEZor6/Taschenstatistik-2025-d-web.pdf
  - "Swiss public finances", main publication 2025 (FS data as of 30.09.2025; GFS section):
    https://www.efv.admin.ch/dam/en/sd-web/eN3o9LnwCuBV/2025-hauptpublikation-e.pdf
  - Kurzbericht zur Finanzstatistik, 06.03.2017, "Entwicklung der Staatsfinanzen: erste Resultate 2015". It has Table 1 (FS model, CHF million) and Table 2 (GFS model, % of GDP):
    https://www.newsd.admin.ch/newsd/message/attachments/47459.pdf
  - EFV data portal (GFS and FS model spreadsheets, e.g. `gfs_dashboard/staat-d.xlsx`), linked from https://www.efv.admin.ch/efv/de/home/themen/finanzstatistik/daten.html. The files could not be downloaded: the portal's firewall answered "Request Rejected" to an automated request. So there is no national 1995 figure below.

## Compared figures

Built values are from `summary.json` (million EUR). The EUR figures are Eurostat MIO_EUR, which is MIO_NAC divided by `ert_bil_eur_a`: for example, 1995 TR is 131,347.2 / 1.5457 = 84,976. Built % of GDP is the built EUR value divided by the built GDP (`nama_10_gdp` CP_MEUR).

| Year | Item | Built (M EUR) | ESA in CHF (Eurostat MIO_NAC) | National (EFV, CHF M) | Built % GDP | Eurostat % GDP | EFV GFS % GDP |
|---|---|---:|---:|---:|---:|---:|---:|
| 2024 | Revenue | 296,710 | 282,643 | 266,457 (FS, est.) | 32.8 | **33.1** | – |
| 2024 | Spending | 294,100 | 280,163 | 262,375 (FS, est.) | 32.5 | **32.8** | 31.5 (Kennzahlen); 32.4 (intl. comparison) |
| 2024 | Balance | 2,603 | 2,480 | 4,081 (FS, est.) | 0.3 | 0.3 | 0.4; 0.5 |
| 2023 | Revenue | 279,710 | 271,827 | 255,898 (FS) | 32.5 | 32.6 | – |
| 2023 | Spending | 276,840 | 269,029 | 252,067 (FS) | 32.1 | **32.3** | 31.0 |
| 2023 | Balance | 2,879 | 2,798 | 3,831 (FS) | 0.3 | 0.3 | 0.3 |
| 2015 | Revenue | 212,760 | 227,212 | 214,504 (FS, 2017 vintage) | 33.4 | 33.4 | – |
| 2015 | Spending | 209,720 | 223,963 | 213,080 (FS, 2017 vintage) | 33.0 | 33.0 | 33.6 (2017 vintage) |
| 2015 | Balance | 3,042 | 3,249 | 1,424 (FS, 2017 vintage) | 0.5 | 0.5 | 0.2 (2017 vintage) |
| 1995 | Revenue | 84,976 | 131,347 | not obtained | 31.0 | 31.0 | – |
| 1995 | Spending | 90,021 | 139,145 | not obtained | 32.9 | 32.9 | – |
| 1995 | Balance | −5,045 | −7,798 | not obtained | −1.8 | −1.8 | – |

Other years against the EFV FS model: 2020 balance ESA −18.7 bn CHF vs FS −18.9 bn; 2021 −8.6 bn vs −7.4 bn; 2022 +9.9 bn vs +7.5 bn.

**Built vs Eurostat.** Built EUR amounts equal Eurostat MIO_EUR exactly in every year. Built % of GDP equals Eurostat's PC_GDP from 1995 to 2022. In 2023–2025 the built ratios are 0.1–0.5 points lower: 2025 revenue is 33.3 vs 33.8 and spending 33.0 vs 33.6. Eurostat's PC_GDP implies a 2024 GDP of 853.9 bn CHF. The `nama_10_gdp` vintage the build uses (2026-12-16) has 860.9 bn, and 2025 has 881.6 bn against an implied 868.0 bn. GDP was revised up after the October government release (issue 2).

**National vs international.** The EFV publishes two national views:
- **FS model** (Finanzstatistik): the Swiss national definition. It is consolidated and records "Einnahmen/Ausgaben" on a financial-statistics basis. Its revenue and spending are about 16–18 bn CHF (6 %) lower than ESA TR/TE in 2023–2024. ESA counts gross market and non-market output sales, property income and imputed items that the FS model nets or leaves out. Balances differ by up to 2.4 bn CHF (accrual and timing adjustments, extraordinary items). These differences are definitional: the FS model is not an ESA/GFS aggregate.
- **GFS model** (IMF GFSM 2014): the international comparison. It gives a spending ratio of 31.0 % (2023) and 31.5–32.4 % (2024, estimate), against ESA's 32.3 % and 32.8 %. The balance agrees to within 0.1–0.2 points. The GFS model's expenditure concept (expense plus net acquisition of non-financial assets) and GDP vintage differ from ESA TE, so the 1–1.3 point gap is definitional plus revision. The 2017-vintage 2015 figures (33.6 %, +0.2 %) predate the Swiss GDP benchmark revisions of 2019–2020 and the later government revisions.

The ESA numbers on Eurostat are transmitted by the Swiss Federal Statistical Office (FSO) and the EFV under the EU–CH statistical agreement. There is no other ESA source to compare them with, and the built data reproduces them exactly.

## Plausibility

- **Revenue groups, 2024 (share of revenue):** income tax on people 25.0 %, social contributions 19.8 %, other taxes 17.1 %, sales/fees/property income 15.3 %, corporate tax 10.4 % (3.4 % of GDP), VAT 9.5 % (3.1 % of GDP), transfers 3.0 %. The groups sum to total revenue in every year.
  - All are plausible for Switzerland. The VAT rate is low (8.1 % standard), so VAT's share is about half the EU norm.
  - Corporate profit taxes are high relative to GDP, because many multinationals book their profits there. The rise from 5.3 % of revenue (1995) to 10.4 % (2024) matches the EFV's reported growth in profit-tax receipts.
  - Income tax on people (households' D51A from `gov_10a_taxag`; `gov_10a_main` has no split for CH) includes the cantonal and communal income taxes, which are the core of Swiss taxation.
  - Social contributions are relatively low: occupational pensions (BVG/LPP) and compulsory health insurance (KVG/LAMal) premiums are outside general government (EFV footnote 4).
  - The swings in sales/property income match the SNB profit distribution: none for fiscal years 2022 and 2023 (2023: −3.1 bn EUR on 2022), and resumed in 2025 (D4 +3.5 bn EUR).
- **COFOG L1, 2024 (share of spending):** social protection 38.8 % (old age `GF1002` 56.0 bn EUR, 19 % of spending, AHV/AVS-driven), education 16.1 %, general public services 13.2 %, economic affairs 11.6 %, health 6.7 %, public order 4.9 %, recreation 2.9 %, defence 2.5 % (0.8 % of GDP).
  - These are plausible and close to the EFV's own COFOG chart for 2023: social security 39.6 % and education 18.0 % (FS model).
  - Health is low by European standards because KVG health insurance is private-law and outside S13. Only hospital subsidies and premium reductions are in GG. This is a real feature, not an error, and the page might note it.
  - Defence falls from 4.6 % of spending (1995) to 2.3 % (2015) and rises again to 2.5 % (2024), consistent with Swiss army budgets.
  - Social protection jumps to 43.0 % in 2020 (short-time work, COVID-19 income replacement), then normalises.
- **L1 vs total:** the L1 functions match TE to within 0.05 % up to 2023. In 2024 they sum to 291,054 against TE of 294,104 (−1.0 %), the `gov_10a_exp` vs `gov_10a_main` revision gap already covered by the CH 2024 sum-check exception. COFOG 2025 is not published (null), as expected.
- **L2:** sub-functions for 1995–2024 are present and sum to L1. Zeros where Switzerland reports nothing (GF0106, GF0601, GF0701, GF0903) are plausible.

## Gaps, flags, currency, denominators

- **Currency:** CHF throughout, with no redenomination. Before 1999 MIO_EUR is ECU at market rates, which is the correct continuation for a non-euro country. The CHF went from 1.546 per EUR (1995) to 0.937 (2025). EUR amounts therefore rise 65 % more than CHF amounts over the period, from the exchange rate alone. The largest step is 2015 (1.21 to 1.07, after the end of the SNB floor), when spending rose 15 % in EUR but 1.6 % in CHF (issue 1).
- **Flags:**
  - `gov_10a_main` carries only `m` (missing) flags for CH, on the EU-institution items D3/D7/D9REC_S212, which are not used.
  - Population has the 2011 break (`b`, the switch to the STATPOP register) and GDP has `p` for 2024–2025. Both are passed through.
  - The household-size series `ilc_lvph01` has a `b` in 2014 that is not passed through to `flags.households` (issue 3).
- **Households:** all estimated, 2007–2024, as population ÷ EU-SILC average size. The sizes are published to one decimal: 2.3 to 2013, 2.2 from 2014, 2.1 in 2022, 2.2 in 2023.
  - The estimate therefore jumps by 5.9 % in 2014 (3.50 M to 3.70 M), then by 5.6 % in 2022 (3.94 M to 4.16 M), and falls back by 3.7 % in 2023 (4.01 M).
  - The FSO (STATPOP) counts about 4.0 M private households in 2023 with an average size of about 2.2, so the level is plausible, but the year-to-year moves are artefacts (issue 3).
  - 1995–2006 and 2025 have no households, so the default unit has no value in those years.
- **Population:** 7.02 M (1995) to 9.05 M (2025), as expected. **GDP:** 904 bn EUR (861 bn CHF) in 2024, as expected.
- **HICP** for CH starts in 2005 (`prc_hicp_aind`), so 1995–2004 cannot be shown in today's euros. **Price level** (`prc_ppp_ind`) ends in 2024, so 2025 has no PPS.

## Verdict

The totals match Eurostat exactly: in EUR for every year, and in % of GDP for 1995–2022. The national FS and GFS figures differ in level for definitional reasons, which the page could note. Revenue groups and COFOG shares are plausible for Switzerland. Three things need attention:
- Today's euros deflate market-rate EUR with Swiss HICP. CHF's appreciation then shows up as real growth (medium, pipeline).
- The GDP vintage is newer than the government release, which moves 2023–2025 % of GDP by up to 0.5 points (low).
- Estimated households jump because the household size is rounded, and the 2014 break flag is dropped (low).

## Issues

1. **Medium, pipeline (units):** "today's euros" is computed as the EUR value × HICP[last]/HICP[y]. For non-euro countries the EUR value already carries the exchange-rate change. For CH, 2005 spending converted at 1.548 CHF/EUR and 2025 spending at 0.937 is then deflated by Swiss HICP, which rose only about 10 %. Real spending growth 2005–2025 then shows as about 2.8× instead of about 1.7× (CHF TE 172.8 bn to 291.3 bn, CPI +10 %). The same applies to every non-euro country (SE, NO, DK, PL, CZ, HU, UK, …), in either direction. Fix: for today's euros, deflate in national currency and convert at the last year's rate, `value_nac[y] × hicp[last]/hicp[y] / rate[last]`. For CH this needs `gov_10a_main`/`gov_10a_exp`/`gov_10a_taxag` in MIO_NAC (or the `ert_bil_eur_a` series) in the source file. Euro countries are unchanged. Alternatively, label the unit "today's euros at each year's exchange rate".
2. **Low, pipeline (vintage):** `nama_10_gdp` (2026-12-16) is newer than `gov_10a_main` (2026-10-21) and has higher CH GDP for 2023–2025. Built % of GDP is 0.1–0.5 points below Eurostat's published PC_GDP: 2025 revenue 33.3 vs 33.8, spending 33.0 vs 33.6; 2024 32.8 vs 33.1 and 32.5 vs 32.8. Fix: accept and note it, or take the % of GDP denominator from the GDP implied by `gov_10a_main` PC_GDP (MIO_NAC / PC_GDP). Check whether other Eurostat countries had GDP revisions in the same window.
3. **Low, gap (households):** CH households are estimated in every year from an EU-SILC size rounded to 0.1. This makes spurious jumps of +5.9 % (2014), +5.6 % (2022) and −3.7 % (2023) in per-household amounts. The 2014 break flag (`b`) on `ilc_lvph01` is not passed to `flags.households`. Fix: pass the size series' flags through when households are estimated. Optionally smooth the size, or use the FSO STATPOP private-household count (about 3.3 M in 2010 to 4.0 M in 2023), which would be a national source outside the plan's Eurostat-only rule.
4. **Low, gap:** HICP for CH starts in 2005, so 1995–2004 have no today's-euros value; PPS ends in 2024. This is inherent to Eurostat's coverage. The page should show the gap rather than extrapolate.
5. **Low, mapping (label):** the revenue group "EU funds and other transfers" holds D7REC + D92_D99REC. CH receives no EU funds (the D*_S212 items are missing), so the label misleads Swiss readers. Consider "Transfers received" for non-EU countries, or a neutral label everywhere.
6. **Note, definitional:** health spending (6.7 % of GG spending) and social contributions look low because compulsory health insurance and occupational pensions are outside Swiss general government. Consider a page note for CH. National FS-model totals are about 6 % below ESA because of the national definition. This is not an error.
