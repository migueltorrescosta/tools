# HR (Croatia): verification

Checked 2026-12-17 against `sources/countries/HR.json`, the HR entry in `summary.json` and `detail/HR.json`. Plan: eurostat (ESA 2010, general government S13, all levels).

## Sources checked

- Eurostat `gov_10a_main`, unit `PC_GDP` (vintage 2026-10-21): https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=HR&sector=S13&unit=PC_GDP&na_item=TR&na_item=TE&na_item=B9&na_item=D211REC
- DZS (Croatian Bureau of Statistics), EDP first release, April 2026 notification (published 22 April 2026): https://podaci.dzs.hr/2026/en/121264 (report PDF: https://podaci.dzs.hr/media/g0dgfzts/nr-2026-4-1_1-excessive-deficit-procedure-report-republic-of-croatia-april-2026.pdf)
- DZS, EDP first release, April 2016 notification (published 21 April 2016, the only DZS release found with revenue and spending totals for 2015): https://web.dzs.hr/Hrv_Eng/publication/2016/12-01-02_01_2016.htm
- Ministry of Finance statistical reviews (GFS 2001, consolidated general government): https://mfin.gov.hr/UserDocsImages//en/Statistical_Reviews/2016//253-255%20October%20-December%202016.pdf. I did not take figures from them. The MoF series is on a GFS/cash basis, and the reviews say it is not comparable with earlier years.
- I could not find the October 2026 DZS notification, which would match the Eurostat vintage the data uses.

DZS compiles the ESA 2010 government accounts that it sends to Eurostat, so the national ESA figures and Eurostat's are the same series. Where they differ, the cause is the vintage, not the definitions.

## Compared figures

Money in million EUR. "Ours" is the data in `summary.json`, with % of GDP worked out against `nama_10_gdp`.

| Year | Item | Ours (mn EUR) | Ours % GDP | Eurostat % GDP | National (DZS) | Note |
|---|---|---|---|---|---|---|
| 2025 | Revenue | 43,651 | 46.4 | 46.4 | n/a | |
| 2025 | Spending | 46,478 | 49.4 | 49.4 | n/a | |
| 2025 | Balance | -2,827.3 | -3.0 | -3.0 | -2,796 (-3.0%), Apr 2026 | revised in the Oct 2026 vintage |
| 2024 | Revenue | 39,565 | 45.3 | 45.3 | n/a | |
| 2024 | Spending | 41,706 | 47.8 | 47.8 | n/a | |
| 2024 | Balance | -2,140.9 | -2.5 | -2.5 | -2,001 (-2.3%), Apr 2026 | revised in the Oct 2026 vintage |
| 2023 | Balance | -946.7 | -1.2 | -1.2 | -865 (-1.1%), Apr 2026 | revised in the Oct 2026 vintage |
| 2015 | Revenue | 20,074 (≈152,800 mn HRK) | 44.2 | 44.2 | 146,086 mn HRK (43.7%), Apr 2016 | later benchmark revisions |
| 2015 | Spending | 21,656 (≈164,900 mn HRK) | 47.7 | 47.7 | 156,793 mn HRK (46.9%), Apr 2016 | later benchmark revisions |
| 2015 | Balance | -1,582.3 | -3.5 | -3.5 | -10,706 mn HRK (-3.2%), Apr 2016 | later benchmark revisions |
| 1995 | Revenue | 10,055 | 57.4 | 57.4 | n/a | Eurostat back-calculation |
| 1995 | Spending | 10,141 | 57.9 | 57.9 | n/a | |
| 1995 | Balance | -86.5 | -0.5 | -0.5 | n/a | |

HRK amounts use the 2015 average rate of 7.6137 HRK per EUR. Every % of GDP we compute matches Eurostat's own figure to 0.1 point. The 2015 gap to the April 2016 release (revenue +4.6 %, spending +5.2 %, GDP +3.4 %) comes from benchmark revisions and units reclassified into general government since 2016. The definitions have not changed.

## Plausibility

- **Revenue mix, 2024:** VAT is 29 % of revenue and 13.1 % of GDP, the same as Eurostat's D211REC % of GDP and among the highest VAT shares in the EU. Income tax on people is 8.6 % of revenue, which is low; this fits Croatia's large allowances. Social contributions are 25 %, and transfers received are 7 % (D7 plus D92–D99, mostly EU funds since 2016).
- **VAT in 1995–1997 is 0.** Croatia introduced VAT on 1 January 1998, and the sales tax it replaced sits in Other taxes. The zero is correct, but it causes a visible break in VAT and Other taxes between 1997 and 1998.
- **Transfers received are large in 1995–1998** (D7REC 1.4 bn EUR in 1995, 1.7 bn in 1997), followed by a fall in 1999. That is what the source publishes. The 1995–2001 figures are Eurostat back-calculations from before Croatia's ESA reporting.
- **Spending by function, 2024:** social protection is 28.8 % of spending, and old age (GF1002) is 60 % of social protection, so pensions dominate. Health is 18.7 %, economic affairs 13.2 %, general public services 11.5 %, education 10.5 % and defence 3.1 % (1.4 % of GDP; COFOG defence excludes military pensions, so it is below NATO's figure).
- **Spikes in economic affairs** follow known events: shipyard restructuring (GF0404 in 2011), COVID support (GF0401 in 2020–21) and energy support (GF0403 in 2022–23).
- **Defence in 1995 is 2.6 % of GDP.** Croatia was at war that year, so the share looks low. It is the Eurostat back-cast; I have not checked it against other data.
- **COFOG total vs TE:** the gap grows from 2017 and reaches -324 mn EUR (0.9 %) in 2023 and -468 mn EUR (1.1 %) in 2024. The COFOG table has not yet taken the latest revision of TE. The existing `SUM_CHECK_EXCEPTIONS` entry for 2023–24 covers it; 2017–2022 stay within the tolerance.

## Gaps, flags, currency, denominators

- Revenue, spending and balance run 1995–2025. Functions and sub-functions run 1995–2024; 2025 is null, as expected before the COFOG release. There are no gaps inside the range.
- **Currency:** Croatia adopted the euro on 1 January 2023 at 7.5345 HRK per EUR. All money series use Eurostat `MIO_EUR`, with years before 2023 converted at market rates. The source file also keeps the `gov_10a_exp` `MIO_NAC` series: the euro-fixed series, which converts the whole past at 7.5345, so 1995 shows 9,097 instead of 10,141. Neither the summary nor the detail file uses it, which is correct. No redenomination falls in the range (the kuna started in 1994).
- **Population:** 4.66 m (1995) to 3.87 m (2025). Flags `e` for 1995–2000 and `b` for 2001 carry the 2001 census break, which shows as a drop of 0.2 m. This is plausible: the 2021 census counted 3.87 m.
- **GDP:** 87.3 bn EUR in 2024 and 94.0 bn in 2025, flagged `p`. This is plausible.
- **Households:** real LFS counts for 2006–2025, none estimated, with break flags for 2007 and 2021. Average size runs from 2.75 (2006) to 2.64 (2025), in line with `ilc_lvph01` (2.6–2.8) and the 2021 census (about 2.7). Years before 2006 are null.
- HICP starts in 1998, and the price level ends in 2024 (2025 is null). Both are expected.

## Verdict

**OK.** Totals, ratios to GDP, conversion and denominators are correct and match Eurostat exactly. Only small points remain: notes about the period before 1998 that would help readers, and the gap between vintages against the latest DZS release I could find.

## Issues

1. Low: VAT is 0 in 1995–1997 because VAT did not exist yet; it was a sales tax. Add a note so the zero is not read as missing data.
2. Low: the 1995–2001 fiscal figures are Eurostat back-calculations, with unusual levels of transfers received and low war-year defence spending. The page has no note about them; only population is flagged.
3. Low: the 2023–2025 balances differ from DZS's April 2026 notification by 30–140 mn EUR. The data uses Eurostat's 21 October 2026 vintage, which is newer. This is a revision, not a definitional difference.
