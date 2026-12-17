# Bosnia and Herzegovina (BA): verification

Checked 2026-12-17 against the files built for w-zduz.1 (`sources/countries/BA.json`, the BA entry in `summary.json`, `detail/BA.json`). Plan: IMF GFS (GFSM 2014), general government (S13), Statement of Operations (`GFS_SOO`) and `GFS_COFOG`, national currency (BAM). The national compiler is the Central Bank of Bosnia and Herzegovina (CBBH), which reports GFS to the IMF and since 2026 also publishes ESA 2010 / EDP tables for 2022–2025.

## Sources checked

- IMF `GFS_SOO` and `GFS_COFOG` responses in the fetch cache (`gf-cache/3db9d652…json`, `gf-cache/c0003553…json`), vintage of 2026-12-17.
- CBBH, "Government finance statistics – Excessive Deficit Procedure (EDP) and ESA 2010": https://cbbh.ba/Content/Read/1286
  - ESA 2010 Questionnaire 0200, Main aggregates of general government (2022–2025, mil. KM), published 2026-03-24: https://cbbh.ba/content/DownloadAttachment/?id=702c8573-c4ff-4dac-b3fd-29409fe2809e&langTag=en
  - ESA 2010 Questionnaire 0900, Detailed breakdown of taxes and social contributions (2022–2025): https://cbbh.ba/content/DownloadAttachment/?id=e714dccb-594d-41b1-bb7b-230895c79ffb&langTag=en
  - EDP reporting tables (B9 by subsector, debt, GDP), 2026-04-14: https://cbbh.ba/content/DownloadAttachment/?id=575c1bdc-fee0-4e95-a289-d357e15237a6&langTag=en
- CBBH GFS metadata (ESMS, via BHAS): https://bhas.gov.ba/data/Publikacije/ESMS/CB_general_government_operations_of_BiH_EN.htm. Annual GFS from 2004; revenue on a cash basis, expense on accrual; consolidated general government; data in the CBBH statistics portal (dashboard only, no downloadable annual table found) and at the IMF.
- CBBH methodology pages https://www.cbbh.ba/content/read/1108 and https://www.cbbh.ba/content/read/935: no downloadable annual GFS tables for 2005–2021.

## Compared figures (million BAM, % of GDP)

National ESA 2010 figures are only published for 2022–2025. For 2015 and 2005 no national table could be downloaded (the CBBH GFS series is behind a dashboard), so those years are checked only for internal consistency of the IMF series, which the CBBH itself reports.

| Year | Item | Built (IMF GFS) | CBBH ESA 2010 | Diff | Built % GDP | CBBH % GDP |
|---|---|---:|---:|---:|---:|---:|
| 2025 | Revenue | null | 25,956 | gap | – | 44.6 |
| 2025 | Spending | null | 27,137 | gap | – | 46.6 |
| 2025 | Balance | null | −1,181 | gap | – | −2.0 |
| 2024 | Revenue | 22,433 | 23,364 | −4.0 % | 41.7 | 43.5 |
| 2024 | Spending | 23,287 | 24,396 | −4.5 % | 43.3 | 45.4 |
| 2024 | Balance | −855 | −1,031 | −176 | −1.6 | −1.9 |
| 2023 | Revenue | 20,309 | 21,501 | −5.5 % | 40.7 | 43.1 |
| 2023 | Spending | 20,799 | 22,040 | −5.6 % | 41.7 | 44.1 |
| 2023 | Balance | −490 | −539 | −49 | −1.0 | −1.1 |
| 2022 | Revenue | 18,213 | 19,186 | −5.1 % | 39.9 | 42.1 |
| 2022 | Spending | 18,136 | 19,126 | −5.2 % | 39.8 | 41.9 |
| 2022 | Balance | 76 | 60 | +16 | 0.2 | 0.1 |
| 2015 | Revenue | 12,335 | n/a | – | 42.6 | – |
| 2015 | Spending | 12,143 | n/a | – | 42.0 | – |
| 2015 | Balance | 192 | n/a | – | 0.7 | – |
| 2005 | Revenue | 7,122 | n/a | – | 40.4 | – |
| 2005 | Spending | 6,711 | n/a | – | 38.0 | – |
| 2005 | Balance | 411 | n/a | – | 2.3 | – |

GDP (BAM): built 53,752 (WEO NGDP; Eurostat `nama_10_gdp` gives the same in EUR) equals the CBBH EDP figure for 2024 (53,752.19).

Revenue items, 2024 (million BAM):

| Item | IMF GFS code | Built | CBBH ESA code | CBBH |
|---|---|---:|---|---:|
| Social contributions | G12 | 8,172 | D61 | 8,176 |
| Taxes on income | G111 | 2,327 | D5 | 2,584 |
| "VAT" | G11411 | **9,427** | D211 VAT | **6,021** |
| All taxes on products and production | – | – | D21 + D29 | 9,460 |
| Excise duties | (inside G11411) | – | D214A | 2,554 |
| Import duties | (inside G11411) | – | D2121 | 607 |

Internal checks of the built series: revenue − spending = balance (GNLB) in every year 2005–2024; spending G2M = G2 + G31 (2005: 6,359.5 + 351.8 = 6,711.3); EUR values are BAM ÷ 1.95583 throughout.

The 4–6 % level gap to the ESA figures is mostly definitional: the ESA accounts record payments for non-market output (P131, 1,148 in 2024) and other current transfers (D7, 1,502) gross, and the GFS revenue is cash-based while ESA is accrual; the GFS and ESA vintages also differ. The balance differs by 0.0–0.3 % of GDP, which is within what the basis difference explains.

## Plausibility

- **Revenue groups, 2024 (share of revenue, built):** VAT 42.0 %, social contributions 36.4 %, sales 8.2 %, income tax on people 5.2 %, corporate tax 5.1 %, other taxes 1.3 %, transfers 0.5 %.
  - Social contributions (36 %) and low income taxes are right for BiH: contributions are high and the flat 10 % personal income tax has a large allowance.
  - **VAT at 42 % of revenue (17.5 % of GDP) is not plausible.** The 17 % VAT yields 6,021 million (11.2 % of GDP, 26.8 % of revenue) per the CBBH ESA table. The IMF series G11411 for BiH equals the whole of the indirect taxes collected by the Indirect Taxation Authority (VAT + excises + import duties + road toll), 9,427 vs D21 + D29 = 9,460. As a result Other taxes is shown at 1.3 % of revenue instead of about 16 %. See issue 1.
  - Break in 2011: VAT is null for 2005–2010 (G11411 starts in 2011, although VAT was introduced in January 2006), so Other taxes falls from 2,564 to 147 million EUR between 2010 and 2011. The generic note covers the null, not the size of the jump.
  - Income tax on people is tiny before 2009 (44 million BAM in 2006) and jumps in 2009–2010; this matches the Federation's 2009 personal income tax law, which replaced older wage taxes. G1113 (unallocable) is non-zero 2006–2010 and 2021–2024 and goes to Other taxes, as planned.
- **COFOG:** IMF publishes no functional breakdown for BiH except `GF0170` (public debt transactions, 2005–2017) and `TOTOUT` (2005–2017). The page therefore has no L1 functions and a single L2 sub-function (GF0107). Its size is plausible (264 million BAM in 2015, 2.2 % of spending, in line with CBBH interest of 297–570 million in 2022–2024). Social protection, defence and other shares cannot be checked. See issue 3.
- **Totals over time:** surplus in 2005–2007 (VAT introduction), deficits 2008–2014, surpluses 2015–2019 (2.5 % of GDP in 2017), −5.2 % in 2020 (COVID-19), back near balance 2021–2022. This matches the known fiscal history of BiH.

## Gaps, flags, currency, denominators

- **Coverage:** money data 2005–2024. CBBH has published 2025 (ESA) but IMF GFS does not have it yet. Years 1995–2004 are null; CBBH GFS starts in 2004 but IMF has 2005 as first year.
- **Currency:** convertible mark (BAM), pegged at 1.95583 per EUR since its 1998 introduction; no redenomination in the money years. The Eurostat `ert_bil_eur_a` rate is 1.95583 in every year.
- **Flags:** GDP 2015 `b` (Eurostat break, ESA 2010 revision of BHAS national accounts); households 2021 `b` (new LFS). Both passed through.
- **Households:** counted (Eurostat `lfst_hhnhtych`, LFS) 2021–2025, none estimated: 1.27 M (2021) to 1.36 M (2024–2025). Average size 3.48 M ÷ 1.27 M = 2.73 (2021) falling to 3.46 M ÷ 1.36 M = 2.54 (2024). The 2013 census had 1.15 M households and 3.05 persons each; the fall is large but consistent with emigration and ageing, and the WEO population (which has not been revised down for emigration) may overstate residents, which inflates the average size a little. Per-household amounts exist only for 2021–2024.
- **Population:** WEO, 3.76 M (1996) to 3.46 M (2024). The 2013 census (3.53 M) is matched; plausible.
- **GDP:** 27.5 bn EUR in 2024 (53.8 bn BAM), as expected. Price level (`prc_ppp_ind`) 59 % of EU in 2024, plausible. HICP is WEO PCPI (2015 = 100).

## Verdict

Totals are internally consistent and match the CBBH's ESA 2010 figures to within the definitional GFS vs ESA difference (levels 4–6 % lower, balance within 0.3 % of GDP); 2015 and 2005 could not be checked against a downloadable national table. There is one material error: the IMF "VAT" series for BiH (G11411) holds all indirect taxes, so VAT is overstated by about 55 % (3.4 bn BAM in 2024) and Other taxes understated by the same amount from 2011 onwards. COFOG is effectively absent.

## Issues

1. **High, mapping/source:** `G11411` for BA contains all indirect taxes (VAT, excises, import duties, road toll), not VAT alone. 2024: 9,427 million BAM vs CBBH ESA D211 VAT 6,021 and D21 + D29 9,460. VAT shows as 42 % of revenue instead of about 27 %, and Other taxes as 1.3 % instead of about 16 %, for 2011–2024. Fix: for BA, set VAT to null and keep G11411 in Other taxes (with a note that IMF does not separate VAT from the other indirect taxes), or take VAT from CBBH ESA D211 for 2022 onwards; add a `SUM_CHECK`-independent unit case so a country-specific override is tested.
2. **Low, national mismatch:** IMF GFS levels are 4–6 % below CBBH ESA 2010 for 2022–2024 (revenue 2024: 22,433 vs 23,364; spending 23,287 vs 24,396; balance −855 vs −1,031). Definitional (gross recording of P131 and D7 in ESA, cash vs accrual revenue). Consider a page note that BA figures are GFS, not ESA.
3. **Low, gap:** COFOG has only GF0170 (public debt transactions) 2005–2017; the page would show one lone sub-function with no L1. Fix: drop L2 for BA when no L1 exists for that year, or show a "no breakdown by function" note.
4. **Low, gap:** VAT is null 2005–2010 although VAT exists since 2006, so Other taxes has a large break in 2011 (2,564 to 147 million EUR) once G11411 appears; moot if issue 1 is fixed by nulling VAT.
5. **Low, gap:** 2025 totals are published nationally (CBBH ESA: revenue 25,956, spending 27,137, balance −1,181 million BAM) but not yet by IMF GFS; no action unless a national-source fallback is added.
