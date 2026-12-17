# Cyprus (CY): verification

Checked 2026-12-17 against `sources/countries/CY.json` (Eurostat ESA 2010, retrieved 2026-12-17), the CY entry in `summary.json` and `detail/CY.json`.

## Sources checked

- Eurostat `gov_10a_main`, % of GDP: https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=CY&sector=S13&unit=PC_GDP&na_item=TR&na_item=TE&na_item=B9
- ECB GFS (national transmission by CYSTAT, euro-fixed national currency, XDC):
  - https://data-api.ecb.europa.eu/service/data/GFS/A.N.CY.W0.S13.S1.P.C.OTR._Z._Z._Z.XDC._Z.S.V.N._T (total revenue)
  - https://data-api.ecb.europa.eu/service/data/GFS/A.N.CY.W0.S13.S1._Z.B.B9._Z._Z._Z.XDC._Z.S.V.N._T (net lending)
- CYSTAT EDP results for 2025 and 2024 as reported by Cyprus Mail, 21 Oct 2026: https://cyprus-mail.com/2026/10/21/cyprus-records-eus-highest-government-surplus-at-3-6-per-cent-of-gdp
- CYSTAT first 2015 estimates (historical vintage): https://www.cyprusprofile.com/articles/cyprus-records-zero-deficit-for-2015 and https://www.stockwatch.com.cy/el/node/272893
- cystat.gov.cy itself was not reachable from the search results; the ECB GFS series are CYSTAT's own ESA transmission.

## Compared figures (million EUR, general government S13)

| Year | Item | Pipeline | National (CYSTAT via ECB GFS / press) | Pipeline % GDP | Eurostat % GDP |
|---|---|---|---|---|---|
| 2025 | Revenue | 15,895.2 | 15,895.2 (ECB); "15.9 bn" (CYSTAT) | 41.5 | 41.5 |
| 2025 | Spending | 14,535.0 | "14.54 bn" (CYSTAT) | 37.9 | 37.9 |
| 2025 | Balance | +1,360.2 | +1,360.2 (ECB); "+1.36 bn, 3.6 %" | 3.6 | 3.6 |
| 2024 | Revenue | 14,755.4 | 14,755.4 (ECB); "14.76 bn" | 40.7 | 40.7 |
| 2024 | Spending | 13,310.4 | "13.31 bn" | 36.7 | 36.7 |
| 2024 | Balance | +1,445.0 | +1,445.0 (ECB) | 4.0 | 4.0 |
| 2015 | Revenue | 7,595.4 | 7,595.4 (ECB) | 42.3 | 42.3 |
| 2015 | Spending | 7,733.2 | 7,733.2 (TR − B9, ECB) | 43.1 | 43.1 |
| 2015 | Balance | −137.8 | −137.8 (ECB); first estimate Apr 2016 −180.2 (−1.0 %) | −0.8 | −0.8 |
| 1995 | Revenue | 2,444.9 | 2,471.4 euro-fixed (ECB) | 32.2 | 32.2 |
| 1995 | Spending | 2,466.8 | 2,493.5 euro-fixed (`gov_10a_exp` MIO_NAC) | 32.5 | 32.5 |
| 1995 | Balance | −21.9 | −22.1 euro-fixed (ECB) | −0.3 | −0.3 |

Differences:
- 2015: the 2016 first estimate differs from today's figure by revision (later benchmark revisions and reclassifications), not by definition.
- 1995 (and all years before euro adoption on 1 January 2008): the pipeline uses Eurostat MIO_EUR, which converts Cypriot pounds at ECU/euro market rates. National data use the irrevocable rate (0.585274 CYP per EUR). The gap is about 1.1 % in 1995. This is the documented design (`build.ts`: Eurostat series in MIO_EUR as published), and GDP uses the same unit, so ratios to GDP are unaffected.

## Plausibility (2024)

- Revenue groups add to TR exactly (14,755.4). Shares: social contributions 30.6 %, VAT 21.5 %, corporate tax 16.3 %, other taxes 11.1 %, income tax on people 8.7 %, sales 6.9 %, transfers 5.0 %. Corporate tax above personal income tax (6.6 % vs 3.5 % of GDP) is real for Cyprus as a holding-company location. The income-tax split equals `gov_10a_taxag`.
- COFOG L1 adds to `gov_10a_exp` TOTAL (13,311.1); TE in `gov_10a_main` is 13,310.4. Social protection 32 % (old age 62 % of it), health 16 %, general public services 14 %, education 13 %, defence 4.7 % of spending (1.7 % of GDP). All plausible.
- Real breaks a citizen will see:
  - Health rises from 812 (2019) to 1,307 (2020) and 2,127 (2024). This is the national health system GESY (2019–20), which moved health funding into government.
  - Economic affairs spikes in 2012 (2,374), 2014 (1,987) and 2018 (2,102), with smaller rises 2019–21. These are bank support (capital transfers to Cyprus Popular Bank and the Cooperative Central Bank). They also explain spending of 10,637 in 2012 and 9,651 in 2018.
  - In 2023, old age (GF1002) is 3,172, against 2,249 in 2022 and 2,682 in 2024. Social contributions jump in the same year (3,520 to 4,381). The two rise together, which suggests a one-off recording on both sides (imputed contributions, or a pension-scheme transaction). This was not confirmed against a national source.

## Gaps, flags, denominators

- Revenue, spending and balance cover 1995–2025; L1 and L2 cover 1995–2024. There are no gaps.
- Flags: GDP 2024–25 provisional (`p`); household breaks (`b`) in 2009 and 2021 (LFS).
- Households: 2005 is estimated (733,067 ÷ 3.0 = 244,356). 2006–2025 is LFS (305k in 2015, 390k in 2025). The average size falls from 2.9 to 2.5, in line with EU-SILC.
- Population 645k (1995) to 983k (2025), and GDP €7.6 bn to €38.3 bn, are right in magnitude. As with all Cyprus official statistics, both cover only the government-controlled area.
- HICP starts in 1996, so 1995 is null. Price level is null for 2025.

## Verdict

OK. The totals match CYSTAT's ESA transmission and Eurostat's % of GDP to the published decimal in all three years. The shares are plausible. The breaks are real events. One low-severity point concerns how the page presents them.

## Issues

1. (low) The one-off in 2023 old-age pensions and social contributions (above), and the bank-support spikes in economic affairs, could look like data errors to a citizen. Suggested fix: a per-country note on the page for 2012/2014/2018 (bank support), 2019–20 (GESY) and 2023 (one-off in pensions and contributions, cause to be confirmed with CYSTAT).
