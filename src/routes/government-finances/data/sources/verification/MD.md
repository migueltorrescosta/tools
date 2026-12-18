# Moldova (MD): verification

Checked 2026-12-17 against the files built for w-zduz.1 (`sources/countries/MD.json`, the MD entry in `summary.json`, `detail/MD.json`). Plan: IMF GFS (GFSM 2014), general government (S13), national currency (MDL), converted at Eurostat `ert_bil_eur_a`.

## Sources checked

- IMF GFS, GFS_SOO and GFS_COFOG (raw cache `gf-cache`), as stored in `MD.json`.
- Ministry of Finance, report on the execution of the national public budget (BPN) for 2024: https://www.mf.gov.md/sites/default/files/Raport%20anual%202024.pdf and https://mf.gov.md/sites/default/files/Raport%20executarea%20BS%202024.docx (BPN deficit 12,624.1 million lei, 3.9 % of GDP).
- Monitorul Fiscal, "Raportul privind executarea bugetului de stat pe anul 2015, votat" (BPN 2015 revenue 43,681.1, expenditure 46,395.8, deficit 2,714.7 million lei): https://monitorul.fisc.md/editorial/raportul-privind-executarea-bugetului-de-stat-pe-anul-2015-votat.html ; MoF preliminary 2015 figures: https://www.mf.gov.md/sites/default/files/info_2015.docx
- Court of Accounts, report on the 2003 consolidated budget (revenue 6,620.5, spending 6,183.4, surplus 437.1 million lei): https://ccrm.md/ro/upload/6107ce2b62245/1910/attached_files
- IMF staff report 2024 (Moldova, fiscal deficit 2024 4.4 % of GDP on the programme basis): https://www.imf.org/-/media/files/publications/cr/2024/english/1mdaea2024002-print-pdf.pdf
- Not a Eurostat country, so no Eurostat % of GDP comparison.

## Compared figures (million MDL; % of GDP uses IMF WEO NGDP)

| Year | Item | Pipeline (IMF GFS) | % GDP | National source | Difference |
|---|---|---|---|---|---|
| 2024 | Revenue (G1) | 110,338.5 | 34.1 | BPN execution: deficit 12,624.1 (3.9 % GDP) | balance identical |
| 2024 | Spending (G2M) | 122,962.6 | 38.0 | | |
| 2024 | Balance (GNLB) | -12,624.1 | -3.9 | -12,624.1 (3.9 %) | 0 |
| 2015 | Revenue | 43,681.1 | 29.8 | 43,681.1 | 0 |
| 2015 | Spending | 46,540.1 | 31.7 | 46,395.8 | +144.3 (0.3 %) |
| 2015 | Balance | -2,859.0 | -1.9 | -2,714.7 | -144.3 |
| 2003 | Revenue | 9,410.8 | 34.1 | 6,620.5 (consolidated budget) | +2,790 |
| 2003 | Spending | 8,743.7 | 31.7 | 6,183.4 | +2,560 |
| 2003 | Balance | +667.1 | +2.4 | +437.1 | +230 |
| 2002 | Revenue | 7,376.0 | 32.7 | 5,084.4 (consolidated budget) | +2,292 |

Notes on differences:
- 2024: IMF GFS reproduces the MoF national public budget balance exactly. The IMF programme figure (4.4 %) is a different, adjusted basis.
- 2015: revenue identical; spending 144 million higher in GFS. Most likely net lending / acquisition of financial assets that the national budget classification records below the line and GFSM records in expenditure (definitional).
- 2002-2003: the national "consolidated budget" of that time covered the state and local budgets only; the social insurance budget (BASS) was outside it and compulsory health insurance (CNAM) only started in 2004. The GFS general government is wider, so the gap is definitional (coverage), not an error.
- Both fiscal and population data exclude Transnistria (the area outside the control of the constitutional authorities), so per-person figures are consistent in coverage.

Conversion check: 2024 revenue 110,338.5 / 19.25326 = 5,730.9 million EUR, matching `summary.json`; 2002: 7,376 / 12.83368 = 574.7. The MDL was never redenominated after its 1993 introduction and Moldova has no euro link; Eurostat rates match NBM annual averages.

## Plausibility (2024)

- Revenue: VAT 33.4 bn (30 % of revenue), social contributions 33.6 bn (30 %), personal income tax 8.7 bn (8 %), corporate tax 9.1 bn (8 %), grants 2.6 bn. A VAT-heavy, contribution-heavy structure typical of Moldova. Corporate tax collapses in 2008-2011 (675 / 277 / 329 / 571 million) because the corporate income tax rate was 0 % in those years: real, not an error. Property income tax G1113 is zero except 2005 (26.1).
- Functions: social protection 38 % of spending (old-age pensions 28.7 bn, 23 % of spending, 8.9 % of GDP), education 16 %, health 15 % (mostly CNAM), defence 1.4 % (0.55 % of GDP), public order 5.8 %. All plausible.
- 2014-2015: economic affairs n.e.c. (GF0490: 768 and 1,289 million) and general public services R&D/n.e.c. one-offs coincide with the bank-fraud period; they vanish from 2016. Plausible.
- L1 functions sum exactly to TOTOUT = G2M in every year 2002-2025; balance = G1 - G2M exactly.

## Gaps, flags, currency, denominators

- Revenue 2002-2025; spending and balance 2003-2025 (G2M and GNLB start in 2003, though COFOG TOTOUT exists for 2002), so 2002 shows revenue and functions with no total spending or balance.
- L2: health sub-functions have a classification break at 2013/2014. Up to 2013 IMF puts nearly all health spending in 07.4 public health services (5,208 of 5,227 million in 2013); from 2014 it is split into outpatient (2,046) and hospital (2,202) with 07.4 at 1,188. In 2010 the published health lines sum to 631 of 3,998 million. Social protection L2 exists only from 2013. Partly covered by the existing L2 exception (MD 2002-12), but 2013 health is "complete" yet misclassified, and nothing on the page explains the break.
- Population: Eurostat `demo_pjan` is used, and it has an unflagged break: 3,559,497 on 1 Jan 2013 then 2,869,302 on 1 Jan 2014 (-19 %). Before 2014 it is the old de jure population (including long-term emigrants); from 2014 it is the usual-resident population after the 2014 census. IMF WEO `LP` (already fetched) is a consistent usual-resident series back to 1995 (2,920,194 in 2002 vs Eurostat 3,627,812) and matches Eurostat from 2014 to within 0.3 %. Per-person figures for 2002-2013 are therefore understated by about 20-24 % and jump in 2014.
- GDP: WEO NGDP (MDL) converted to EUR, 1995-2024; 2025 is null although Eurostat `nama_10_gdp` has 2025 (18,045 million EUR) and fiscal data exist for 2025, so 2025 % of GDP is missing. 2014-2024 WEO-based EUR GDP matches Eurostat (2024: 16,825 vs 16,824.8). GDP 1995-1998 uses a rate implied by WEO (no Eurostat MDL rate before 1999) without a note; irrelevant for money years.
- Price index: WEO PCPI, ends 2024 (2025 null).
- Households: none (UN file not fetched). NBS publishes average household size from the Household Budget Survey (about 2.6-2.8 persons) and the 2014 and 2024 censuses, so a real source exists.

## Verdict

Totals are correct: they match the Ministry of Finance national public budget exactly in 2024 and on revenue in 2015, and the early-year gaps are definitional (wider GFS coverage than the old consolidated budget). Revenue and function shares are plausible. Issues: an unflagged population break in 2014 that distorts per-person figures for 2002-2013, a health sub-function classification break at 2014, a missing 2025 GDP, a missing 2002 spending total, and no households.

## Issues

1. (high, pipeline) Population break 2013/2014 in Eurostat `demo_pjan` for MD (de jure to usual residents). Use WEO `LP` for MD (2002-2024) with Eurostat for 2025, or flag the break and add a note.
2. (medium, source) Health L2 classification break 2013/2014 (07.4 holds nearly all health spending before 2014). Add a note or hide health L2 before 2014; extend the MD L2 handling to 2013 for health.
3. (low, gap) GDP and price index null for 2025 although Eurostat GDP 2025 exists; fall back per year to Eurostat GDP.
4. (low, gap) 2002 has revenue and functions but no spending or balance; use TOTOUT 2002 (7,257.4) as spending or drop 2002.
5. (low, gap) No households; NBS HBS / census household size could fill it.

## National households (2026-12-18, bead w-zduz.3)

- Size: NBS statbank PxWeb, average size of households, whole country (Household Budget Survey): `NIV030100.px` (2025: 2.3), `Serii intrerupte/NIV030_2019-2024/NIV030100_2019-2024.px` (2.4 … 2.2), `Serii intrerupte/04 NIV_2014-2018/NIV030100rcl.px` (usual residents, 2.5 … 2.3) and `Serii intrerupte/04 NIV_2006-2018/NIV030100.px` (resident population) for 2006-2013 (2.8 … 2.4). The current table holds only 2025 now, so the 2019-2024 table (discontinued in 2026) is chained in as well.
- Households = WEO population ÷ size (3-year mean, not across 2014), unscaled (no count), all estimated. Break flagged and noted in 2014 (resident to usual-resident basis).
- 2006-2024: 19 years, all estimated (2024: 1.085 million, 2.23 persons per household). 2025 has no households: the WEO population ends in 2024, so per household falls back to % of GDP in 2025, the page's default year.
