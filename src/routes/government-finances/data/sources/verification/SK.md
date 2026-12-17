# SK (Slovakia): verification

Checked 2026-12-17 against the committed `sources/countries/SK.json`, the SK entry in `summary.json` and `detail/SK.json`. Source plan: Eurostat ESA 2010, S13 general government (all levels). Eurostat vintage: `gov_10a_main` and `gov_10a_exp` updated 2026-10-21 (October 2026 EDP notification).

## Sources checked

- Eurostat `gov_10a_main`, PC_GDP and MIO_NAC (live API, one request): https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=SK&sector=S13&unit=PC_GDP&unit=MIO_NAC&na_item=TR&na_item=TE&na_item=B9
- ŠÚ SR spring 2026 EDP notification, as reported by TASR ("Public deficit falls to 4.45% of GDP in 2025"): https://www.tasr.sk/tasr-clanok/TASR:2026042100000090
- ŠÚ SR autumn 2025 notification for 2024 (5.5 %): https://www.tasr.sk/tasr-clanok/TASR:2025102000000134
- Council for Budget Responsibility (RRZ), 2025 budget results: https://www.rrz.sk/en/hospodarenie-rozpoctu-verejnej-spravy-v-roku-2025/
- RRZ, 2015 general government budget results (April 2016 notification, 2.97 %): https://www.rrz.sk/wp-content/uploads/2016/04/2015-General-Government-Budget-Results.pdf
- Cached raw responses in the gf-cache scratchpad: `gov_10a_main`, `gov_10a_exp` (MIO_EUR and MIO_NAC), `gov_10a_taxag`, `nama_10_gdp`, `demo_pjan`, `lfst_hhnhtych`, `ilc_lvph01`, `prc_hicp_aind`, `prc_ppp_ind`.

## Compared figures

The page values are MIO_EUR from `SK.json`. The page % of GDP is computed against `nama_10_gdp` B1GQ (MIO_EUR).

| Year | Item | Page (EUR m) | Page % GDP | Eurostat % GDP | Eurostat MIO_NAC | National (ŠÚ SR / RRZ) |
|---|---|---|---|---|---|---|
| 2025 | Revenue (TR) | 59,542.7 | 42.9 | 42.9 | 59,542.7 | n/a |
| 2025 | Spending (TE) | 65,688.6 | 47.3 | 47.3 | 65,688.6 | n/a |
| 2025 | Balance (B9) | -6,145.9 | -4.43 | -4.4 | -6,145.9 | -6,090 (-4.45 %), April 2026 vintage |
| 2024 | Balance (B9) | -7,162.1 | -5.42 | -5.4 | -7,162.1 | -5.5 % (Oct 2025), -5.35 % (Apr 2026) |
| 2015 | Revenue | 33,231.1 | 41.3 | 41.3 | 33,231.1 | n/a |
| 2015 | Spending | 35,467.2 | 44.1 | 44.1 | 35,467.2 | n/a |
| 2015 | Balance | -2,236.1 | -2.78 | -2.8 | -2,236.1 | -2.97 % (April 2016 vintage) |
| 1995 | Revenue | 6,894.9 | 44.4 | 44.4 | 8,895.0 (euro-fixed) | n/a |
| 1995 | Spending | 7,427.1 | 47.8 | 47.8 | 9,581.6 (euro-fixed) | n/a |
| 1995 | Balance | -532.2 | -3.43 | -3.4 | -686.6 (euro-fixed) | n/a |

- **Currency.** Slovakia adopted the euro on 1 January 2009 (30.1260 SKK/EUR). Eurostat's MIO_NAC for SK is "euro-fixed" (SKK ÷ 30.126) before 2009; MIO_EUR uses the market ECU/EUR rate of each year. The implied SKK/EUR is 30.126 × 686.6 / 532.2 = 38.87 for 1995 and 30.126 × 1,741.9 / 1,678.6 = 31.26 for 2008, matching the annual average rates. From 2009 on the two units are identical. The page uses MIO_EUR, as the plan says, so pre-2009 EUR values carry the koruna's appreciation (e.g. GDP +24 % in 2007, 45.6 to 56.4 bn EUR). Shares of GDP and per-person ratios within a year are unaffected; year-on-year EUR growth before 2009 is partly exchange rate. No redenomination.
- **National vs international.** ŠÚ SR compiles and transmits the ESA S13 figures itself, so the series is the same concept. Differences are vintage only: 2024 was -5.5 % in October 2025, -5.35 % in April 2026 and -5.42 % now; 2025 is -6.09 bn in April 2026 and -6.15 bn now; 2015 was -2.97 % in April 2016 and is -2.78 % after later revisions (GDP benchmark revisions and EU-funds timing). None is definitional. The cash state-budget deficit in Slovak debate is a different (central, cash) concept.

## Plausibility (2024 unless noted)

- **Revenue groups.** The seven groups sum to TR (54,568.8 vs 54,569.0).
  - Social contributions 20,964 = 15.9 % of GDP, the largest group, as expected (contribution-funded pensions and health insurance).
  - VAT 9,915 = 7.5 % of GDP, plausible (standard rate 20 %, 23 % from 2025; 2025 VAT 10,704).
  - Corporate tax 5,129 (3.9 %) slightly above personal income tax 4,858 (3.7 %). Plausible for SK: low PIT yield due to the child tax bonus (doubled 2023), bank and energy windfall levies partly in CIT.
  - Transfers (D7 + D92–D99) peak in 2015 (4,062) and 2023 (5,025), the closing years of the 2007–13 and 2014–20 EU-funds periods. Real.
- **COFOG L1 shares of the COFOG total (61,806).**
  - Social protection 38.8 %, of which old age (GF1002) 12,018 = 9.1 % of GDP: pensions-heavy, as expected (13th pension from 2023).
  - Health 14.6 % (6.8 % of GDP), general public services 11.5 %, economic affairs 11.5 %, education 10.8 %.
  - Defence 2.9 % (1.36 % of GDP). Slovakia reports about 2 % of GDP to NATO for 2024; the NATO definition is wider (military pensions, payment/delivery basis). Definitional; footnote-worthy.
- **Visible one-offs.**
  - 2023: GF0201 military defence is negative (-266.1) and GF0203 foreign military aid is 1,500.6. This is the donation of MiG-29 fighters and the Kub air-defence system to Ukraine: negative GFCF on disposal and a matching capital transfer. Real, but a citizen will be puzzled by a negative sub-function; a note would help.
  - 2023: economic affairs 9,239 (energy-price compensation) and spending +26 %. Real.
  - 2010: GF0108 (transfers between levels of government) is -144.5. Small and odd but as published.
- **Break in health vs social protection, 2012 to 2013.** GF0706 (health n.e.c.) falls from 1,684 to 206, health from 5,254 to 3,810 (7.1 % to 5.1 % of GDP) while GF1004 family and GF1007 social exclusion rise by about 840. Total spending is smooth (29.5 to 30.7 bn). This looks like a reclassification in the SK COFOG series (the provisional 2010–12 back-cast), not a real drop in health spending; nothing flags it beyond the blanket `p`.
- **Sum check.** COFOG TOTAL differs from TE by at most 0.2 % (2024: 61,806.4 vs 61,731.1); within tolerance, no exception needed.
- **Magnitudes.** Population 5.36 m (1995) to 5.42 m (2025), smooth; the 2022 dip (-25k) follows the 2021 census. GDP 2024 132.0 bn EUR, correct. Price level 80.2 (EU27 = 100) in 2024, plausible.

## Households

`lfst_hhnhtych` covers 2006–2025; 2005 is estimated as population ÷ EU-SILC size 2.9 = 1.853 m, which is above the 2006 LFS figure (1.773 m), a -4.3 % artefact of the rounded (one-decimal) SILC size. Average size (population ÷ households) falls from 3.03 (2006) to 2.67 (2020), then jumps to 2.95 in 2021 (households -9.3 %, flagged `b`, census reweighting) and to 3.16 in 2023 (households -7.1 %, **not flagged**). EU-SILC gives 2.8–2.9 until 2021 and 3.1 from 2022, so the level after 2023 agrees with SILC, but the steps are statistical breaks, not real changes. Raw Eurostat also repeats values exactly in 2022 (= 2021, 1,852.1) and 2025 (= 2024, 1,726.6), which suggests carried-forward figures. Per-household amounts jump by about 10 % in 2021 and 8 % in 2023 for these reasons alone.

## Gaps and flags

- Revenue, spending, balance and revenue groups: 1995–2025, complete.
- Functions (L1 and L2): **2010–2024 only**. Eurostat's raw `gov_10a_exp` for SK has no values before 2010 (checked in the cache for both MIO_EUR and MIO_NAC); this is a source gap, not a pipeline bug. Every year 2010–2024 carries flag `p` (provisional).
- HICP starts in 1996; price level ends in 2024.
- Households flagged `b` in 2011 and 2021; the 2023 break is unflagged.
- `notes` is empty in `SK.json`; the only summary note is the generic household-estimate note (true for 2005).

## Verdict

Issues (minor). Headline totals match Eurostat's own % of GDP figures exactly in all checked years and match ŠÚ SR's notified balances up to vintage revisions. The currency treatment around the 2009 euro adoption is correct. Revenue and COFOG structure is plausible for SK. Open points:
1. unflagged household break in 2023 (plus the 2021 census break and the 2005 estimate step);
2. COFOG health/social-protection classification break 2012–13;
3. COFOG only from 2010, all provisional: worth a page note;
4. footnotes: negative 2023 defence sub-function (MiG-29 donation), defence vs NATO, and pre-2009 EUR growth partly exchange rate.
