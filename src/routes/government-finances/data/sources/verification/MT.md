# Malta (MT): verification

Checked 2026-12-17 against the files built for w-zduz.1 (`sources/countries/MT.json`, the MT entry in `summary.json`, `detail/MT.json`) and the raw Eurostat responses in the fetch cache. Plan: Eurostat (ESA 2010), general government (S13), consolidated.

## Sources checked

- Eurostat `gov_10a_main`, unit `PC_GDP` and `MIO_NAC` (TR, TE, B9), last updated 2026-10-21:
  - https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=MT&sector=S13&unit=PC_GDP&na_item=TR&na_item=TE&na_item=B9
  - https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=MT&sector=S13&unit=MIO_NAC&na_item=TR&na_item=TE&na_item=B9
- NSO Malta, "General Government Balance and Debt under the Maastricht Treaty: First Reporting for 2026" (22 April 2026, ESA 2010, accrual). nso.gov.mt returns HTTP 403 to automated fetches, so these figures come from the search engine's extract of the release, not from the page itself:
  https://nso.gov.mt/general-government-balance-and-debt-under-the-maastricht-treaty-first-reporting-for-2026/
- October 2026 EDP notification for Malta, as reported by MNA/Italpress (2025 deficit EUR 505.7 M, 2.05 % of GDP; 2024 3.53 %). The NSO second reporting page could not be fetched:
  https://www.italpress.com/maltas-deficit-more-than-doubles-to-e698-5-million-in-first-half/
- NSO 2016 release on the 2015 deficit, as reported by MaltaToday (EUR 120.3 M, 1.4 % of GDP, an older vintage):
  https://www.maltatoday.com.mt/business/business_news/70825/malta_government_deficit_in_2015_at_120_million_14_of_gdp
- Central Bank of Malta, Government Finance tables (https://www.centralbankmalta.org/government-finance): HTTP 403, so they were not read.

## Compared figures (million EUR, % of GDP)

| Year | Item | Built (summary) | National | Diff | Built % GDP | Eurostat % GDP |
|---|---|---:|---:|---:|---:|---:|
| 2025 | Revenue | 8,646.4 | 8,553.8 (NSO Apr 2026) | +1.1 % (vintage) | 35.0 | 35.1 |
| 2025 | Spending | 9,152.0 | 9,099.1 (NSO Apr 2026) | +0.6 % (vintage) | 37.1 | 37.1 |
| 2025 | Balance | −505.7 | −505.7 (EDP Oct 2026); −545.3 (NSO Apr 2026) | 0 against Oct 2026 | −2.0 | −2.1 |
| 2024 | Revenue | 7,815.3 | 7,817.6 (NSO Apr 2026) | 0.0 % | 33.8 | 33.9 |
| 2024 | Spending | 8,630.3 | 8,611.6 (NSO Apr 2026, revenue minus deficit) | +0.2 % | 37.4 | 37.4 |
| 2024 | Balance | −814.9 | −794.0 (NSO Apr 2026); 3.53 % of GDP (EDP Oct 2026) | 0 against Oct 2026 % | −3.5 | −3.5 |
| 2015 | Revenue | 3,782.8 | n/a | – | 37.0 | 37.0 |
| 2015 | Spending | 3,868.5 | n/a | – | 37.8 | 37.8 |
| 2015 | Balance | −85.7 | −120.3, 1.4 % (NSO 2016 vintage) | vintage | −0.8 | −0.8 |
| 1995 | Revenue | 1,009.0 | 1,084.5 (Eurostat MIO_NAC) | **−7.0 %** | 35.6 | 35.6 |
| 1995 | Spending | 1,107.3 | 1,190.2 (Eurostat MIO_NAC) | **−7.0 %** | 39.0 | 39.0 |
| 1995 | Balance | −98.3 | −105.7 (Eurostat MIO_NAC) | **−7.0 %** | −3.5 | −3.5 |

- **2024 and 2025:** the built data is the October 2026 EDP vintage (the Eurostat update of 2026-10-21). The NSO April 2026 figures differ by up to 1.1 % because they are the earlier notification. They differ by revision, not by definition: NSO compiles the ESA 2010 EDP figures that Eurostat publishes. The NSO monthly "Government finance data" releases are on a different basis (Consolidated Fund, cash) and were not used.
- **2025 revenue, % of GDP:** the built 35.0 % (8,646.4 ÷ 24,689.6) is 0.1 point below Eurostat's 35.1 %. Eurostat divides by an EDP GDP that differs slightly from `nama_10_gdp`. This is rounding.
- **2015:** the only national figure found is the 2016 vintage (deficit 120.3 M, 1.4 % of GDP). The current figure is −85.7 M, 0.8 % of GDP. Since then Malta's national accounts have been revised several times, including the 2019 benchmark revision that raised GDP by about 15 %. That is why the old revenue and spending ratios (about 43 % and 44.5 % of GDP) were much higher than the current 37 %. Against Eurostat's current release the built figures match exactly.
- **1995:** no national general government series in euros was found for 1995, since Malta used the lira then. Against Eurostat's euro-fixed MIO_NAC (MTL 0.4293 per EUR) the built MIO_EUR figures are 7.0 % lower. % of GDP matches exactly. See issue 1.

## Plausibility

- **Revenue groups, 2024 (share of total revenue 7,815.3):** income tax on people 22.7 %, corporate tax 18.2 % (6.2 % of GDP), VAT 17.9 % (6.1 % of GDP), social contributions 15.0 %, other taxes 12.5 %, sales 10.3 %, transfers 3.4 %. The groups sum to TR exactly. Corporate tax well above the EU norm is typical for Malta: international companies are taxed at 35 %, and most of that tax is refunded to shareholders. Social contributions are lower than in most EU countries. Both are as expected.
  - **Corporate tax jump in 2024:** corporate tax (`D51B_C2REC`) rises from 835.6 M in 2023 to 1,424.3 M in 2024 (+70 %), then to 1,635.8 M in 2025. This is in the raw Eurostat response, so the pipeline is not the cause. It may be real (a 2024 windfall) or a change in how tax refunds are recorded. See issue 3.
  - **2025 VAT equals 2025 corporate tax:** both are exactly 1,635.8 M. This is also in the raw response (`D211REC` and `D51B_C2REC` are separate cells), so it is a coincidence in the source, not a mapping error.
  - **EU funds:** transfers peak at 338 M in 2015 (`D9REC_S212` 256.8 M, at the end of the 2007–13 programming period). This is plausible.
- **COFOG L1, 2024 (share of COFOG total 8,640.6):** social protection 26.1 % (old age `GF1002` 1,366.4 M is 15.8 % of spending, 5.9 % of GDP), economic affairs 20.3 %, health 13.4 %, general public services 13.3 %, education 12.6 %, public order 3.9 %, recreation 3.9 %, environment 3.3 %, housing 1.7 %, defence 1.4 % (0.5 % of GDP).
  - A low social protection share and a low defence share are expected for Malta, which is neutral and has a young pension system with relatively low pension spending.
  - Economic affairs is high because the government keeps energy prices fixed by subsidising the state energy company, which is recorded in `GF0403` fuel and energy (430 M in 2024). This is plausible.
- **L1 vs total:** in 2024 the L1 functions sum to 8,640.6 (the `gov_10a_exp` TOTAL) against TE of 8,630.3, a gap of 0.12 %, which is inside the tolerance. The L2 lines sum to L1, for example GF01 2024: 1,146.2 against 1,146.3. COFOG 2025 is not yet published (null), as expected.

## Gaps, flags, currency, denominators

- **Coverage:** revenue, spending and balance 1995–2025 with no gaps. L1 1995–2024, L2 2001–2024. All 7 revenue groups 1995–2025. `D3REC_S212` and `D39REC` are 0 in every year, which is plausible.
- **Currency:** euro since 1 January 2008 (MTL 0.4293 per EUR). Before 2008 the built amounts are MIO_EUR (ECU or euro at market rates): −7.0 % against euro-fixed in 1995, −6.2 % in 1996, +6.2 % to +6.5 % in 2000–2001, +5.0 % in 2002, and within 1 % from 2003, with no gap in 2006–2007. See issue 1. The source file already holds `gov_10a_exp` in MIO_NAC, but summary and detail use the MIO_EUR copy.
- **Flags:** population 2022 `p` and households 2021 `b`, both passed through. No flags on the money series.
- **Households:**
  - Counted (`lfst_hhnhtych`) from 2006. 2005 is estimated as population ÷ EU-SILC size 2.9, giving 138.9 k. The counted 2006 value is 130.5 k, a size of 3.10, so the series falls by 6 % at the join. See issue 2.
  - Average size from the counted households falls from 3.1 (2006) to 2.39 (2024), close to SILC's 2.4. That is plausible for Malta's rapid growth in the number of one-person and migrant households.
  - 2020 is out of line (198.9 k households, size 2.59 against 2.49 in 2019 and 2.39 in 2021), just before the 2021 LFS break. This comes from the source.
- **Population:** 376 k (1995) to 574 k (2025). The fast growth since 2014 matches the inflow of foreign workers. 2023 is +4 % on 2022, after the 2021 census-based revision. Plausible.
- **GDP:** 23.1 bn EUR in 2024 and 24.7 bn in 2025, as expected.
- **HICP** starts in 1996 (`prc_hicp_aind`), so 1995 cannot be shown in today's euros. **Price level** ends in 2024.

## Verdict

From 2003 the totals match Eurostat exactly, and the latest years match the October 2026 EDP notification. The national NSO April 2026 vintage is within 1.1 %, a revision difference rather than a definitional one. Revenue groups and COFOG shares are plausible for Malta. The one material issue is the pipeline-wide one: amounts before euro adoption are in ECU-based MIO_EUR rather than euro-fixed MIO_NAC. For Malta that is up to ±7 % in 1995–2002. A direct national check of 1995 and of the current 2015 vintage was not possible, because nso.gov.mt and centralbankmalta.org return 403 to automated fetches.

## Issues

1. **Medium, pipeline:** before euro adoption (2008) the amounts use Eurostat MIO_EUR, which is the ECU or euro at market rates, instead of MIO_NAC (lira converted at the irrevocable 0.4293). Against MIO_NAC this understates MT by 7.0 % in 1995 and 6.2 % in 1996, and overstates it by 6.2–6.5 % in 2000–2001 and 5.0 % in 2002. % of GDP is not affected. Per person, per household and inflation-adjusted amounts are. Fix: for euro-area members take `gov_10a_main`/`gov_10a_exp`/`gov_10a_taxag` in MIO_NAC and GDP in CP_MNAC. This is the same as AT issue 1. `gov_10a_exp` MIO_NAC is already in MT.json but not used.
2. **Low, gap:** the 2005 households estimate (population ÷ SILC size 2.9 = 138.9 k) is 6 % above the counted 2006 value (130.5 k, size 3.1), so households fall at the join while population rises. This is acceptable for an estimate that is already flagged.
3. **Low, source:** corporate tax rises 70 % from 2023 to 2024 (835.6 M to 1,424.3 M) and income tax on people does not. This is in the raw Eurostat data. It could be a 2024 windfall or a change in how shareholder tax refunds are recorded. Check a national note before the page shows it without comment.
