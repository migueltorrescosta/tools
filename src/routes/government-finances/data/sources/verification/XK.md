# Kosovo (XK): verification

Checked 2026-12-17 against the files built for w-zduz.1 (`sources/countries/XK.json`, the XK entry in `summary.json`, `detail/XK.json`). Plan: IMF GFS (GFSM 2014), general government, `GFS_SOO` for revenue, expenditure and balance, and `GFS_COFOG` for functions. Kosovo uses the euro unilaterally (it used the Deutsche Mark until 2002), so no conversion or redenomination applies to any year with data (2011–2025).

## Sources checked

- IMF Country Report, Kosovo 2026 Article IV, Table 2 "General Government Fiscal Operations, 2021–31 (Euro million)" and Table 3 (percent of GDP). The figures come from the Ministry of Finance consolidated budget, including donor grants and PAK operations:
  https://www.imf.org/-/media/files/publications/cr/2026/english/1kosea2026001-source-pdf.pdf
- IMF Country Report, Kosovo 2025, Table 2 "Consolidated Government Budget, 2020–30 (Euro million)":
  https://meetings.imf.org/-/media/Files/Publications/CR/2025/English/1kosea2025001-print-pdf.ashx
- IMF Country Report 18/368 (2018 Article IV), consolidated government budget: 2015 revenue and grants, and the 2015 balance in % of GDP:
  https://www.imf.org/-/media/files/publications/cr/2018/cr18368.pdf.md
- Not reachable: the Ministry of Finance annual financial reports (mfpt.rks-gov.net) were not found in a form I could read, and older IMF reports (cr1768, cr1622) returned HTTP 403. **2011 has no national or staff cross-check.**

## Compared figures (million EUR, % of GDP)

The IMF staff tables use the Ministry of Finance consolidated budget presentation, which is a cash basis close to GFSM 2014. Built % of GDP uses Eurostat `nama_10_gdp`, which matches WEO NGDP exactly.

| Year | Item | Built | IMF staff / MoF | Diff | Built % GDP | Staff % GDP |
|---|---|---:|---:|---:|---:|---:|
| 2025 (prel.) | Revenue | 3,349.1 | 3,349 | 0 | 30.3 | 30.4 |
| 2025 | Spending | 3,415.3 | 3,437 | −0.6 % | 30.9 | 31.2 |
| 2025 | Balance | −66.3 | −88 | +22 | −0.6 | −0.8 |
| 2024 | Revenue | 3,094.1 | 3,094 | 0 | 29.9 | 29.9 |
| 2024 | Spending | 3,123.5 | 3,123 | 0 | 30.2 | 30.2 |
| 2024 | Balance | −29.4 | −29 | 0 | −0.3 | −0.3 |
| 2023 | Revenue | 2,860.3 | 2,860 | 0 | 29.5 | 29.5 |
| 2023 | Spending | 2,875.4 | 2,882 | −0.2 % | 29.7 | 29.8 |
| 2023 | Balance | −15.2 | −23 | +8 | −0.2 | −0.2 |
| 2022 | Revenue | 2,499.7 | 2,499 | 0 | 28.1 | 28.1 |
| 2022 | Spending | **2,737.6** | 2,565 | **+6.7 %** | 30.8 | 28.8 |
| 2022 | Balance | **−238.0** | −66 | **−172** | **−2.7** | −0.7 |
| 2021 | Revenue | 2,250.7 | 2,212 | +1.8 % | 28.3 | 27.8 |
| 2021 | Spending | 2,310.8 | 2,311 | 0 | 29.0 | 29.0 |
| 2021 | Balance | −60.1 | −99 | +39 | −0.8 | −1.2 |
| 2020 | Revenue | 1,731.4 | 1,736 | −0.3 % | 25.6 | 25.6 |
| 2020 | Spending | 2,241.3 | 2,265 | −1.0 % | 33.1 | 33.5 |
| 2020 | Balance | −509.9 | −529 | +19 | −7.5 | −7.8 |
| 2015 | Revenue | 1,478.6 | 1,456 | +1.5 % | 26.1 | 25.1 (older GDP vintage) |
| 2015 | Balance | −105.1 | n/a | | −1.9 | −1.9 |
| 2011 (earliest) | Revenue / Spending / Balance | 1,311.6 / 1,367.7 / −56.1 | not checked | | 28.8 / 30.0 / −1.2 | |

Small differences in 2021, 2023, 2025 and 2015 are the usual GFS-versus-budget presentation ones (grants timing, PAK operations, revisions of the preliminary year). 2022 is not: IMF GFS `G2M` is 172 million above the staff/MoF figure, all of it in expense (`G2` 2,342.6 vs current expenditure 2,142), and the GFS balance is −2.7 % of GDP against −0.7 % in the national and staff figures. The IMF's own COFOG total outlays for 2022 (`TOTOUT` 2,505.6) are much closer to the national figure than `G2M` is. The published 2022 deficit is therefore likely to be overstated by about 2 points of GDP (issue 2).

## Plausibility

- **Revenue groups, 2024 (share of revenue):** VAT 46.8 % (14 % of GDP), other taxes 28.8 % (excise and customs on imports), sales 8.9 %, income tax on people 7.7 %, corporate tax 7.4 %, transfers 0.3 %, social contributions 0. Plausible for Kosovo. Revenue relies on taxes on imports, and there are no social security contributions: the pension contributions go to the Kosovo Pension Savings Trust, a funded scheme outside general government, and the basic pension is paid from taxes. GFS VAT (1,449) is net of refunds, while the staff table shows gross VAT (1,505) with refunds on a separate line. Grants (`G13`) spike in 2023 at 81, which matches the staff table.
- **COFOG L1, 2024 (share of total outlays):** social protection 24.4 % (old age `GF1020` 658), education 21.4 %, economic affairs 14.7 %, general public services 11.3 %, public order 9.2 %, health 9.1 %, defence 5.4 % (1.6 % of GDP), environment 0.2 %. Defence trebles from 2022 to 2023 (49 to 178) as the Kosovo Security Force is built up, and social protection rises in 2025 (+23 %) with the new pension and child benefits. Both are plausible. Two breaks look like reclassifications rather than real changes:
  - Education jumps from 347 (3.9 % of GDP) in 2022 to 590 (6.1 %) in 2023, all in secondary education `GF092` (55 to 382), while primary `GF091` falls. 6.5 % of GDP is high for Kosovo (issue 5).
  - Mining, manufacturing and construction `GF044` drops from 222 in 2019 to 58 in 2020 and stays there.

## Gaps, breaks and denominators

- **2019 functions are a copy of 2017 (issue 1).** In `GFS_COFOG` every L1 and L2 value for 2019 equals 2017 to within rounding (for example `GF04` 418.82 and 418.8193, `GF10` 401.37 and 401.3696, `GF1020` 296.1 and 296.097). The one exception is interest `GF0170` (16.37 and 21.08). 2019 `TOTOUT` (1,782.3) is 2017 `TOTOUT` (1,777.55) plus that interest difference, and 15 % below `G2M` (2,099.8). The build's sum-check exception for XK 2019–22 hides this. It is a source error at the IMF, so the 2019 functions should not be shown.
- **Interest 2022 is 0 (issue 3).** `GF0170` is 32.2 in 2021, 0 in 2022 and 41.0 in 2023, while the staff table shows interest payments of 35 in 2022. Together with issue 2, this is why 2022 `TOTOUT` is 8.5 % below `G2M`.
- **Interest alone in 2011–2015 (issue 4).** `GF0170` comes from `TOTOUT`-era rows for 2011–2015, when no other function exists. The summary therefore has sub-functions from 2011 with no L1, and the page would show general public services as interest only.
- **Population (issue 6).** The series is IMF WEO `LP`, which matches Eurostat `demo_pjan` shifted by one year (WEO year end ≈ Eurostat 1 January of the next year). It falls 9 % from 2022 (1.762 m) to 2023 (1.603 m) because WEO rebased on the 2024 census (1.586 m residents) without revising earlier years. Per-person figures jump by about 10 % in 2023 for that reason alone. 2000 and 2001 are equal (1,472,253), which is a WEO fill. No note on the page says this.
- **Households:** only 2018 (299,278), estimated as population ÷ an EU-SILC average size of 6 (`ilc_lvph01`, a rounded value). A size of about 6 matches the 2011 census (about 5.9 persons). It is plausible for 2018 but too high for recent years, and one estimated year is of little use (low).
- **GDP:** 4.6 bn EUR in 2011, 10.35 bn in 2024 and 11.05 bn in 2025 (flagged provisional). This matches WEO and the IMF staff tables.
- **HICP:** WEO `PCPI` (2016 = 100), a sensible choice, since Eurostat's `prc_hicp_aind` starts only in 2016.
- **Flags:** only GDP 2025 `p`. The 2025 GFS figures are preliminary (the staff table says "Prel."), but no flag marks them.

## Verdict

Issues. Revenue matches the national/staff figures in every year checked, and spending and balance match in 2020, 2021, 2023, 2024 and, within the preliminary revision, 2025. Problems:

1. COFOG 2019 is a copy of 2017 in the IMF source. Drop the 2019 functions and add a note (high).
2. 2022 GFS expenditure and balance are 172 million (2 points of GDP) worse than the MoF/IMF staff figures (medium).
3. 2022 interest `GF0170` is 0 in the source (medium).
4. Sub-functions 2011–2015 contain only interest, with no L1 (low).
5. Education 2023+ reclassification break, and `GF044` 2020 break (low).
6. Population break in 2023 (census rebasing) with no note (medium).
7. Households: one estimated year from a rounded size (low).
