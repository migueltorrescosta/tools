# Germany (DE): verification

Checked 2026-12-17 against `sources/countries/DE.json`, the DE entry in `summary.json` and `detail/DE.json`. Plan: Eurostat (ESA 2010), general government S13.

## Sources checked

- Eurostat `gov_10a_main`, DE, S13, TR/TE/B9 in MIO_EUR, MIO_NAC and PC_GDP (updated 2026-10-21): https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=DE&sector=S13&unit=PC_GDP&na_item=B9&na_item=TR&na_item=TE
- Eurostat `nama_10_gdp`, B1GQ CP_MNAC (euro-fixed series before 1999): https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nama_10_gdp?geo=DE&na_item=B1GQ&unit=CP_MNAC
- Destatis press release PD26_060 (Feb 2026), 2025 general government deficit in national accounts terms: https://www.destatis.de/DE/Presse/Pressemitteilungen/2026/02/PD26_060_813.html (English: https://www.destatis.de/EN/Press/2026/02/PE26_060_813.html)
- Destatis press release PD26_305 (Aug 2026, corrected), H1 2026 deficit: https://www.destatis.de/DE/Presse/Pressemitteilungen/2026/08/PD26_305_813.html
- Destatis press release PD25_N021 (Apr 2025), Staatsquote 2024 and 1995: https://www.destatis.de/DE/Presse/Pressemitteilungen/2025/04/PD25_N021_81.html
- BMF Monatsbericht table "Entwicklung der Staatsquote" (2026 editions; the pages returned HTTP 503 at check time, so figures come from search snippets): https://www.bundesfinanzministerium.de/Monatsberichte/Ausgabe/2026/06/Inhalte/Kapitel-5-Statistiken/5-1-s14-entwicklung-der-staatsquote.html
- Destatis press release PD26_117 (Apr 2026), finance statistics deficit for 2025 (a different scope, for the note below only): https://www.destatis.de/DE/Presse/Pressemitteilungen/2026/04/PD26_117_711.html

Destatis compiles the German ESA figures and sends them to Eurostat, so the national-accounts figures for Germany (VGR, "Staat") and the Eurostat figures are the same data. Any difference comes from the vintage (the publication date), not from a different definition.

## Compared figures (billion EUR; % of GDP)

| Year | Item | Dataset | Eurostat (Oct 2026) | National source | Difference |
|---|---|---|---|---|---|
| 2025 | Revenue | 2,137.9 (47.2 %) | 2,137.9 (47.2 %) | Destatis Feb 2026: 2,140.2 | −2.3 (vintage) |
| 2025 | Spending | 2,270.0 (50.1 %) | 2,270.0 (50.1 %) | Destatis Feb 2026: 2,259.3 | +10.7 (vintage) |
| 2025 | Balance | −132.1 (−2.9 %) | −132.1 (−2.9 %) | Destatis Feb 2026: −119.1 (−2.7 %) | −13.0 (vintage, see issue 3) |
| 2024 | Balance | −119.1 (−2.7 %) | −119.1 (−2.7 %) | Destatis Feb 2026: −115.3 (−2.7 %) | −3.8 (vintage) |
| 2024 | Spending | 2,147.5 (49.0 %) | 2,147.5 (49.0 %) | Destatis Apr 2025: Staatsquote 49.5 % | GDP revised up since |
| 2015 | Revenue | 1,401.5 (45.3 %) | 1,401.5 (45.3 %) | n/a | |
| 2015 | Spending | 1,373.3 (44.4 %) | 1,373.3 (44.4 %) | BMF: Staatsquote 44.5 % | 0.1 pp (vintage or rounding) |
| 2015 | Balance | +28.2 (+0.9 %) | +28.2 (+0.9 %) | n/a | |
| 1995 | Revenue | 908.4 (45.8 %) | 908.4 (45.8 %); MIO_NAC 870.2 | Euro-fixed (national) basis: 870.2 | +4.4 % (ECU vs euro-fixed, issue 1) |
| 1995 | Spending | 1,095.5 (55.2 %) | 1,095.5 (55.2 %); MIO_NAC 1,049.5 | Destatis/BMF: Staatsquote 55.2 % (48.8 % without the Treuhand debt assumption) | ratio identical; level +4.4 % |
| 1995 | Balance | −187.1 (−9.4 %) | −187.1 (−9.4 %); MIO_NAC −179.3 | euro-fixed: −179.3 | +4.4 % in level |

The pipeline matches Eurostat exactly: the same values in MIO_EUR, and computed shares of GDP equal to Eurostat's PC_GDP in every year checked. Revenue − spending = balance within rounding (≤ 0.05 billion) in every year.

The Destatis finance statistics deficit for 2025 (127.3 billion) uses a different scope: core and extra budgets on a cash basis. It is not comparable with ESA figures, and the page should not cite it.

## Plausibility (2024 unless stated)

- **Revenue groups:** social contributions 37 % of revenue (Germany's Bismarck-type social insurance; plausible), income tax on people 19.5 %, VAT 14.7 % (6.8 % of GDP; plausible), corporate tax 6.2 %, other taxes 9.2 %, transfers 2.1 %, sales/fees/property income 10.9 %. The groups add up to TR within 0.002 %.
- **COFOG L1:** social protection 41 % of spending (old age GF1002 is 427 billion, 9.7 % of GDP: pensions-heavy, as expected), health 15.3 %, general public services 12.9 %, economic affairs 10.9 %, education 9.1 %, defence 2.7 % (1.3 % of GDP). COFOG defence is below the NATO figure (about 2 %) because NATO counts things such as military pensions and the special fund differently. That is definitional, not an error.
- **1995 one-off:** economic affairs (GF04) is 228.5 billion and the deficit is 9.4 % of GDP, because the Treuhand debt (about 119 billion) was taken over and booked as a capital transfer. Destatis gives 48.8 % instead of 55.2 % for spending without it. This is real, but citizens will read it as a spike: the page should explain it (issue 4).
- **L2 breaks:** in 2005 the Hartz IV reform moves money from GF1007 (social exclusion, 17.5 → 8.8 billion) to GF1006 (housing, 5.5 → 11.0) and GF1005 (unemployment). Debt interest (GF0107) falls from 71 billion (2000) to 23.5 billion (2021) and then rises again. Both are real.
- **Households:** LFS households 2006–2025 (39.2–41.7 million), 2005 estimated (82.5 million ÷ 2.1 = 39.3 million). The average size of 2.0 persons matches the Mikrozensus. None before 2005.
- **Population:** Eurostat 1 January. Breaks in 2011 (Census 2011, −1.6 million) and 2023 (Census 2022) are flagged `b`. Per-person values jump at the 2011 break.
- **GDP:** 4,386.9 billion (2024) and 4,529.7 billion (2025) are the right magnitude. GDP is flagged provisional for 2023–2025.
- **Currency:** EUR from 1999, with DEM before that. Eurostat MIO_EUR before 1999 is converted at market ECU rates, not at the fixed 1.95583 DEM/EUR.

## Verdict

Issues, all low severity. The totals equal Eurostat exactly and are consistent with Destatis after allowing for the vintage. The shares are plausible and the sum checks pass. The points to fix or explain are below.

## Issues

1. **(low, units) ECU rather than the euro-fixed series before 1999.** In 1995 the levels are 4.4 % above the euro-fixed figures that Destatis publishes (TE 1,095.5 vs 1,049.5 billion; GDP 1,983.2 vs 1,899.9), +2.4 % in 1996, −0.4 % in 1997 and −0.7 % in 1998. Shares of GDP are not affected, but levels, per-person values and real-terms values are. The fix is to use MIO_NAC (euro-fixed) for euro-area members before 1999, or for all euro members. This affects every euro-area country, and the effect is larger where the currency moved more against the ECU.
2. **(low, gap) HICP has no 1995 value** (`prc_hicp_aind` starts in 1996), so 1995 cannot be shown in real terms.
3. **(low, other) Vintage.** Destatis's Feb 2026 figures (2025: −119.1 billion; 2024: −115.3 billion) were revised to −132.1 and −119.1 billion in the vintage that Eurostat published in October 2026. The dataset uses the newer vintage. The page should show the retrieval date. `gov_10a_exp` (COFOG) lags `gov_10a_main`: its 2024 TOTAL is 2,139.7 billion against TE of 2,147.5 billion (−0.36 %, within tolerance).
4. **(low, other) 1995 Treuhand debt assumption.** The 9.4 % deficit, the 55.2 % spending ratio and GF04 at 20.9 % of spending are real but one-off. A DE note would stop citizens reading them as normal levels.
