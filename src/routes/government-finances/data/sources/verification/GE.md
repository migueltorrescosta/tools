# Georgia (GE): verification

Checked 2026-12-17 against the files built for w-zduz.1 (`sources/countries/GE.json`, the GE entry in `summary.json`, `detail/GE.json`). Plan: IMF GFS (GFSM 2014), general government, national currency (GEL), converted to EUR at Eurostat `ert_bil_eur_a` (implied WEO rate before 1999). Denominators: IMF WEO.

## Sources checked

- Ministry of Finance of Georgia, Government Finance Statistics, "Update to GFSM 2014", general government, annual (1995–2025, million GEL, includes COFOG by L1 and L2):
  - page: https://mof.ge/en/fl/GFSM_2014_metodologiit_ganakhlebuli_monatsemebi
  - file: https://mof.ge/files/download/ENGGAGFSM2014.xlsx/79144f4b-52fc-4f25-9aa0-f082f7b62936
- Ministry of Finance of Georgia, "General Government Operations", annual (2002–2025, older budget-based coverage):
  - page: https://mof.ge/en/fl/sakhelmtsifo_finansebis_statistika__naerti_biujeti
  - file: https://mof.ge/files/download/general20022025.xlsx/2135a1f1-5823-4aa6-a3d0-3ae7e8c610dd
- Geostat, "Gross Domestic Product of Georgia 2024" (revised Nov 2025: 93,022.3 million GEL): https://geostat.ge/media/74981/Gross-Domestic-Product-of-Georgia_--2024.pdf
- Geostat, 2024 Population and Agricultural Census, final results (3,929,581 persons on 14 Nov 2024; population revised back to 2015): https://geostat.ge/media/78282/2024-Population-and-Agricultural-Census-of-Georgia-Finalized-results.pdf
- Raw IMF responses in the fetch cache (GFS_SOO, GFS_COFOG, WEO), as copied into `GE.json`.

Georgia is not an ESA country, so there is no Eurostat % of GDP figure to compare with; the % of GDP below uses WEO NGDP, which equals Geostat's revised GDP for 2024.

## Compared figures (million GEL unless stated)

| Year | Item | Built (GE.json) | MoF GFSM 2014 file | Diff | Built EUR (summary) | % GDP (built) | MoF older series |
|---|---|---:|---:|---:|---:|---:|---:|
| 2025 | Revenue | 32,026.8 | 32,026.8 | 0 | 10,336 | n/a (no GDP) | 28,468.5 |
| 2025 | Spending (2M) | 33,121.7 | 33,121.7 | 0 | 10,690 | n/a | 29,743.8 |
| 2025 | Balance (NLB) | −1,094.9 | −1,094.9 | 0 | −353 | n/a | −1,275.3 |
| 2024 | Revenue | 28,613.9 | 28,613.9 | 0 | 9,714 | 30.8 | 25,722.8 |
| 2024 | Spending | 30,547.1 | 30,547.1 | 0 | 10,370 | 32.8 | 27,799.4 |
| 2024 | Balance | −1,933.2 | −1,933.2 | 0 | −656 | −2.1 | −2,076.6 |
| 2015 | Revenue | 10,317.3 | 10,317.3 | 0 | 4,090 | 29.9 | 8,963.3 |
| 2015 | Spending | 10,668.4 | 10,668.4 | 0 | 4,229 | 30.9 | 9,304.3 |
| 2015 | Balance | −351.1 | −351.1 | 0 | −139 | −1.0 | −341.0 |
| 1995 | Revenue | 271.7 | 271.7 | 0 | 161 | 10.8 | n/a |
| 1995 | Spending | 380.3 | 380.3 | 0 | 226 | 15.1 | n/a |
| 1995 | Balance | −108.6 | −108.6 | 0 | −64 | −4.3 | n/a |

Other checks: 2020 balance −4,435.8 (−8.9 % of GDP), the COVID year, as expected. COFOG TOTOUT equals 2M in every year and the ten L1 functions sum to it exactly (1995, 2004–2008, 2015, 2020, 2024, 2025 checked).

**National vs international:** the IMF series is the MoF's GFSM 2014 submission, identical to the decimal. The MoF's older "General Government Operations" table is smaller (2024 revenue 25.7 bn vs 28.6 bn, mostly in other revenue and expense). That difference is about coverage, not an error: the GFSM 2014 update widens general government (more extra-budgetary units and legal entities of public law; the MoF file does not itemise the change). The built data uses the wider, internationally comparable series, which is the right choice.

## Plausibility

- **Revenue groups, 2024 (share of revenue):** VAT 33.1 % (10.2 % of GDP, standard rate 18 %), income tax on people 25.3 %, sales/fees/property income 18.0 %, other taxes 11.9 %, corporate tax 10.9 %, transfers (grants) 0.7 %, social contributions 0. All plausible. Notes:
  - Social contributions fall to 0 from 2008 and income tax on people jumps from 527 to 1,296 million GEL that year: the social tax was abolished in 2008 and merged into a 25 % (later 20 %) personal income tax. This is real. The 2019 funded pension scheme sits outside general government, so contributions stay 0.
  - Corporate tax drops in 2017 (Estonian-style tax on distributed profits) and rises in 2022–2024 (bank profit tax raised to 20 %). Real.
  - Grants are large in 1995 (26 % of revenue) and in 2008–2010 (post-war donor support). Real.
- **COFOG L1, 2024 (share of spending):** social protection 22.2 % (old age alone 13.2 %, the state pension), economic affairs 18.0 % (transport 12.9 %, road building), education 15.9 %, general public services 11.5 % (of which interest 4.9 %), public order 8.4 %, health 7.1 %, defence 5.2 % (1.7 % of GDP), housing 5.3 %, recreation 4.0 %, environment 2.5 %. Plausible for Georgia.
  - Defence 2007–2008: 1,498 and 1,552 million GEL (8.6 % and 7.9 % of GDP): the pre-war build-up and the August 2008 war. Real.
  - **Economic affairs is negative in 2005–2007** (−49, −247, −233 million GEL; −22, −111, −102 million EUR in the summary). The MoF books disposals of non-financial assets (privatisation and land sales, 438–888 million GEL a year) as negative spending in 7049 "economic affairs n.e.c."; GF0490 equals −(GFS 312) in every year. This is consistent with GFSM 2014 (COFOG classifies 2M = expense + net acquisition of non-financial assets) but will look like an error to a citizen. See issue 2.
- **Sum checks:** the L2 exception for GE 1995–2004 is correct: the MoF file shows "NA" for most level-2 lines before 2005 (only 7017, 704x and 705x are published), so the coverage line "L2 1995–2025" in the pipeline report overstates it: most sub-functions start in 2005.

## Gaps, flags, currency, denominators

- **Currency:** lari introduced on 25 September 1995 (1 GEL = 1,000,000 coupons); the IMF reports all of 1995 in GEL, no redenomination after. EUR conversion: Eurostat rate from 1999; 1995–1998 use GEL/USD implied by WEO (1995: 1.288) times USD/ECU (1.308), i.e. 1.685 GEL per EUR. Correct, and the page note says so. 2024 check: 30,547.1 / 2.9457 = 10,370 EUR million, matching the summary.
- **GDP:** WEO NGDP 2024 = 93,022.3 million GEL, equal to Geostat's revised figure. 1995 2,526 million GEL. Plausible. **2025 has no GDP** (WEO kept only up to 2024), so 2025 has no % of GDP although 2025 fiscal data is there (issue 3).
- **Population:** from WEO. 2015–2023 are the old pre-census estimates (about 3.72 M), but 2024 is the census count of 3,929,581, a 5.2 % jump in one year (issue 1). 2025 is null. Eurostat `demo_pjan` (also fetched, 2000–2025) is still on the pre-census basis (3.69 M in 2024).
- **HICP:** WEO PCPI, 1996–2024. 1995 and 2025 cannot be shown in today's euros.
- **Households:** none. The UN file failed (403). Geostat publishes household counts from the 2014 and 2024 censuses and the Integrated Household Survey (average size around 3.3). See issue 4. The page note ("No household count or average household size is published") is not true for Georgia.
- **Flags:** none on the series. No breaks other than the 2008 social-tax reform and the 2024 population break.

## Verdict

Revenue, spending and balance match the Ministry of Finance's GFSM 2014 general government data exactly for 1995, 2015, 2024 and 2025, and COFOG L1 sums to total spending in every year. Revenue groups and function shares are plausible. Issues are in the denominators and in presentation: a census break in WEO population in 2024, no GDP or population for 2025, negative economic-affairs spending in 2005–2007, and missing households.

## Issues

1. **Medium, source break (population):** WEO LP is the 2024 census count (3,929,581) in 2024 but old estimates (3.72–3.74 M) in 2015–2023, so per-person amounts fall by about 5 % in 2024 for no real reason. Geostat has revised 2015–2024 to the census basis. Fix: take population from Geostat's revised series, or note the 2024 break on the page.
2. **Medium, mapping/presentation:** economic affairs (GF04) is negative in 2005–2007 because the MoF records privatisation and land sales (GFS 312) as negative spending in GF0490. Fix: add a page note for GE ("asset sales are netted against economic affairs"), and make sure the chart handles a negative L1 share; optionally show GF0490 separately.
3. **Medium, gap:** 2025 has revenue, spending and functions but no GDP, population or CPI, because WEO values after 2024 are dropped for every WEO-denominator country. Fix: for countries whose money series comes from GFS actuals, allow the WEO estimate for the latest fiscal year (flagged as an estimate), or fall back to Eurostat/Geostat for that year.
4. **Low, gap:** no households, and the page note says none are published. Geostat publishes them (censuses 2014 and 2024, Integrated Household Survey). Fix: reword the note to "not available in the sources used" or add Geostat as a households source.
5. **Low, other:** the pipeline report gives GE L2 as 1995–2025; most sub-functions start in 2005 (only debt interest, economic affairs and environment sub-functions exist before). The sum-check exception covers it; only the report wording is off.

## National households (2026-12-18, bead w-zduz.3)

- Size: Geostat PxWeb `income.px` (Integrated Household Survey), average monthly income per household ÷ per person, total income, whole country, 2006-2025 (2006: 336.03 ÷ 90.17 = 3.73; 2025: 2025.8 ÷ 630.7 = 3.21).
- Count: 2014 census, `54_Distribution of private  households by size.px`: 1,109,130 private households and 3,702,130 persons in them (census size 3.34).
- Households = population ÷ survey size × (survey size 2014 ÷ census size), counted in 2014. Decided on rec: the owner's "scale to the 2014 census count" is applied through the census's own size, not count ÷ estimate in 2014, because Eurostat's population is on the pre-census basis until 1 January 2014 (4.49 million, against 3.73 million from 2015): scaling with it put every later year 17 % low (921,500 in 2015 against 1,109,130 counted in 2014).
- 2006-2012 and 2014-2025: 19 years, 1 counted (2014), 18 estimated; 2013 has no Eurostat population, so no households. 2025: 1.234 million (population ÷ households 3.00).
- Break flagged and noted in 2014: households before 2014 rest on the pre-census population and are about 17 % high against 2014 onwards (2012: 1.35 million).
