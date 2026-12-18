# Liechtenstein (LI): verification

Checked 2026-12-17 against the files built for w-zduz.1 (`sources/countries/LI.json`, the LI entry in `summary.json`, `detail/LI.json`). Plan: IMF WEO totals (`GGR`, `GGX`, `GGXCNL`, years to 2024) plus OECD Global Revenue Statistics taxes by type (1100, 1200, 5111, 2000, rest). Currency CHF throughout, converted with Eurostat `ert_bil_eur_a` EUR/CHF. LI is not in Eurostat's government finance tables, so there is no Eurostat % of GDP to compare.

## Sources checked

- Raw WEO response in the fetch cache (`gf-cache/a9bd0e589f5cd7fd15a9280a9b11420240da1066.json`, WEO 9.0.0, country update 25 Sep 2026). Its metadata says `HISTORICAL_DATA_SOURCE="National Statistics Office"`, `METHODOLOGY="GFSM 2014"`, `FISCAL_SECTOR_GENERAL_GOVERNMENT_COMPOSITION="State Government"`, `LATEST_ACTUAL_ANNUAL_DATA="2024"`.
- Amt für Statistik (Statistik Liechtenstein), Finanzstatistik 2011–2013 (general government S13 = Land + Gemeinden + Sozialversicherungen, ESA 2010, unconsolidated and consolidated):
  https://www.statistikportal.li/statistikportal/publications/768-finanzstatistik/2013/01/1/768.2013.01_01_finanzstatistik-2011-2013.pdf
- Amt für Statistik, Finanzstatistik 2019 (tables for 2015–2019):
  https://www.statistikportal.li/statistikportal/publications/768-finanzstatistik/2019/01/1/768.2019.01_01_finanzstatistik-2019.pdf
- Amt für Statistik, Finanzstatistik 2024, Methodik und Qualität (says the series starts in 2011, ESA 2010, consolidated within and between subsectors):
  https://www.statistikportal.li/statistikportal/publications/501-oeffentliche-finanzen/2024/01/1/501.2024.01.1._03_finanzstatistik-2024-methodik-und-qualitaet.pdf
- Regierung / Liechtenstein-Institut, Wirtschafts- und Finanzdaten zu Liechtenstein 2025 (consolidated revenue and spending 2011–2023 in bn CHF, surplus 2023 +4.4 % of GDP):
  https://regierung.li/files/attachments/wirtschafts-und-finanzdaten-2025-final.pdf
- Öffentliche Finanzen 2024 (the release with 2024 figures) returned HTTP 403 to both WebFetch and curl, so 2024 is not checked against a national figure:
  https://www.statistikportal.li/de/publikation/oeffentliche-finanzen-2024/2024/01/v-1/p46934/pdf

## Compared figures (million CHF)

Built EUR values from `summary.json` times the EUR/CHF rate give the WEO CHF values exactly (2019: 1,620.4 × 1.1124 = 1,802.5), so the conversion is right. The % of GDP use WEO `NGDP`, the GDP the page uses.

| Year | Item | Built (WEO) | Built % GDP | National, not consolidated | National, consolidated | National consolidated % GDP |
|---|---|---:|---:|---:|---:|---:|
| 2024 | Revenue | 2,131.7 | 28.6 | not retrieved | not retrieved | |
| 2024 | Spending | 1,887.7 | 25.3 | not retrieved | not retrieved | |
| 2024 | Balance | 244.0 | 3.3 | not retrieved | not retrieved | |
| 2023 | Revenue | 2,106.6 | 28.5 | | 1,920 (rounded, bn) | 25.9 |
| 2023 | Spending | 1,781.2 | 24.1 | | 1,600 (rounded, bn) | 21.6 |
| 2023 | Balance | 325.4 | 4.4 | | 320 | 4.4 (published) |
| 2019 | Revenue | 1,802.5 | 28.2 | 1,816.8 | 1,631.8 | 25.5 |
| 2019 | Spending | 1,572.3 | 24.6 | 1,572.4 | 1,387.4 | 21.7 (20.9 published, older GDP) |
| 2019 | Balance | 230.2 | 3.6 | 244.4 | 244.4 | 3.8 |
| 2015 | Revenue | 1,679.9 | 28.4 | 1,692.6 | 1,480 (rounded) | 25.0 |
| 2015 | Spending | 1,465.4 | 24.7 | 1,465.3 | 1,250 (rounded) | 21.1 |
| 2015 | Balance | 214.5 | 3.6 | 227.3 | 227.3 | 3.8 |
| 2011 | Revenue | 1,711.3 | 30.9 | 1,723.9 | 1,452.4 | 26.2 |
| 2011 | Spending | 1,602.8 | 28.9 | 1,602.9 | 1,331.3 | 24.0 |
| 2011 | Balance | 108.5 | 2.0 | 121.1 | 121.1 | 2.2 |
| 2000 | Revenue | 959.6 | 20.9 | none (national series starts 2011) | | |

Findings:

- **WEO spending is the national figure before consolidation.** WEO `GGX` equals the Amt für Statistik's sum of Land, Gemeinden and social insurance spending to within 0.1 M in 2011, 2015 and 2019. Transfers between the levels (Land to municipalities and to the pension and family funds) are counted twice: 271.5 M in 2011 and 185 M in 2019. Revenue is inflated by the same amount. Built revenue and spending are therefore 10–20 % above general government on an ESA basis. Spending is 24.6 % of GDP in 2019 against 21.7 % consolidated. The balance is not affected (issue 2).
- WEO revenue is 12.6–14.3 M below the national figure before consolidation in 2011, 2015 and 2019, so the balance is about 13 M lower too. In 2023 the balance agrees with the published +4.4 % of GDP. This is probably a revision between vintages. It is small, and I have not followed it further.
- The WEO metadata says "State Government", but the money matches Land + Gemeinden + Sozialversicherungen. It covers every level of government, only without consolidation.
- **2000–2010 revenue is taxes only.** WEO `GGR` for 2000–2010 equals OECD `TOTALTAX` to the 0.001 M (2000: 959.568 vs 959.568086). WEO has no spending or balance before 2011, and the national Finanzstatistik starts in 2011. From 2010 to 2011 revenue jumps from 1,164.7 to 1,711.3 M CHF (+47 %). This is a series break: non-tax revenue starts in 2011 (property income from LI's large reserves, sales, and transfers within government). The economy did not change. The page draws one revenue line through it (issue 1).

## Plausibility

- **Revenue groups, 2019 (share of WEO revenue):** income tax on people 17.0 %, corporate tax 14.6 %, VAT 12.4 %, other taxes 9.1 %, social contributions 23.1 %, unallocated non-tax 23.8 %. National 2019: taxes 53.4 %, social contributions 22.9 %, sales 6.8 %, other current revenue (mostly property income) 16.7 %. The tax and social contribution shares agree (built taxes 53.1 %). National taxes 970.3 + social contributions 416.9 = 1,387 M, against OECD total 1,374.9 M. Sales, fees and property income are a quarter of LI revenue, and the page shows them as unallocated. The national tables have the split from 2011 (issue 3).
- **VAT** is 12–13 % of revenue (about 3.5 % of GDP). VAT is collected under the customs treaty with Switzerland and shared at the Swiss 8.1 % rate, so this is plausible.
- **Corporate tax 2020:** 565.5 M CHF, against 241–330 M in nearby years. Real: the 2025 Wirtschafts- und Finanzdaten explain the 2020 rise by "einen einmaligen Steuereffekt". It also explains the WEO 2020 revenue of 2,328.8 M. The page does not explain it (issue 6).
- **Income tax on people** jumps from 188.6 M (2013) to 283.7 M (2014) while other taxes fall. This looks like an OECD reclassification after the 2011 tax law, which taxes wealth through an imputed return inside income tax. It is in the OECD source and not a pipeline error (issue 7).
- **Spending 2012:** 1,883.9 M, a peak with a deficit of −137 M. This is real: the state staff pension fund was recapitalised in 2012, which the national publication confirms.
- **COFOG:** none on the page. National 2019 spending by function: social protection 39.0 %, general public services 18.6 %, education 16.4 %, health 10.1 %, economic affairs 5.5 %, public order 4.1 %, defence 0 (LI has had no army since 1868). The Amt für Statistik publishes COFOG L1 for general government from 2011, but it is not used (issue 4).

## Gaps, flags, currency, denominators

- **Coverage:** revenue 2000–2024, but 2000–2010 is taxes only. Spending and balance 2011–2024. Revenue groups 1998–2024, which means 1998–1999 have groups and no total. No functions. No 2025 (WEO projection, correctly dropped).
- **WEO actual years:** the WEO response carries `LATEST_ACTUAL_ANNUAL_DATA="2024"` for LI. The doc says WEO marks no year as actual and uses the "update year minus two" rule instead. Here both give 2024, but the attribute exists and is the exact marker (issue 8).
- **Currency:** Swiss franc throughout, with no euro adoption or redenomination. Rates run from 1.5579 CHF/EUR (2000) to 0.9526 (2024), which matches the ECB reference rates, including the 2011 and 2015 franc shocks. EUR values for 2015 jump about 14 % from the rate alone, as expected.
- **Flags:** none on the money series. Eurostat GDP flags (2023 p, 2024 e) are in the source file but unused, because GDP comes from WEO.
- **Population:** Eurostat `demo_pjan` (1 January), 30,629 (1995) to 40,886 (2025). Right. WEO `LP` is the same series shifted by one year (end of year). The page uses Eurostat, which is fine.
- **GDP:** WEO `NGDP` converted to EUR. 2023: 7,403 M CHF, equal to Eurostat (7,617.8 M EUR). 2024: WEO 7,452.7 M CHF (7,823.6 M EUR), against Eurostat's estimate of 8,231.2 M EUR (about 7,841 M CHF), 5 % higher. LI national accounts come out with a lag of about two years, so WEO 2024 GDP is an IMF estimate. 2024 % of GDP is uncertain by about 1.5 points of revenue (issue 5).
- **Households:** none, because the UN file could not be fetched. Statistik Liechtenstein publishes private households in the censuses (2010, 2015, 2020) at an average of about 2.3 people, so an estimate is possible (issue 9).
- **Price index:** WEO `PCPI` (the Swiss-franc CPI, 2024 ≈ 100). No PPS price level, as for the other WEO countries.

## Verdict

The CHF to EUR conversion, the population and the GDP level are right, and the balance agrees with the national figures within about 13 M CHF (2023 exactly at 4.4 % of GDP). Revenue and spending are not comparable with the other countries. WEO publishes Liechtenstein's general government without consolidation, so revenue and spending are 10–20 % too high (spending 24.6 % of GDP in 2019 against 21.7 % ESA consolidated). Revenue for 2000–2010 is only OECD taxes, which makes a 47 % break in 2011. The national Finanzstatistik (ESA 2010, S13 consolidated, 2011 onwards) would fix both and add the non-tax revenue split and COFOG L1.

## Issues

1. High, gap/mapping: 2000–2010 revenue is OECD taxes only (WEO back-cast), so the line breaks in 2011 (+47 %). Drop WEO `GGR` before 2011, or flag the years as taxes only.
2. High, national-mismatch: WEO `GGX`/`GGR` are general government before consolidation (Land + municipalities + social insurance summed), so transfers between levels count twice. 2019: 1,572.3 against 1,387.4 M CHF consolidated. Use the Amt für Statistik consolidated series (eTab, Finanzstatistik) for 2011 onwards, or at least note it.
3. Medium, gap: non-tax revenue (about 24 % of revenue: property income, sales) is unallocated, but the national tables split sales and other current revenue from 2011.
4. Medium, gap: no COFOG L1, but the national Finanzstatistik publishes spending by function (COFOG) for S13 from 2011.
5. Low, other: 2024 GDP is a WEO estimate, 5 % below Eurostat's 2024 estimate.
6. Low, other: one-offs (2012 pension fund recapitalisation, 2020 one-time corporate tax) have no note.
7. Low, source-error: OECD moves money from other taxes into income tax on people in 2014 (188.6 to 283.7 M), probably a reclassification.
8. Low, pipeline-bug: WEO has `LATEST_ACTUAL_ANNUAL_DATA` per country. The pipeline's "update year minus two" heuristic and the doc's claim that WEO has no actual marker should use it instead.
9. Low, gap: no households, although census households (average about 2.3 people) exist.

## Finanzstatistik and households (2026-12-18, bead w-zduz.3)

The owner chose the national Finanzstatistik over the IMF WEO totals, **unconsolidated** (so the functions add up), with a note. eTab PxWeb `Staat und Politik/Öffentliche Finanzen/` 501.021 (revenue and spending by type, S.13 Staat, total of all units), 501.031 (by function), 501.032 (by function and type), ESA 2010, 2011-2024, million CHF.

| M CHF | WEO revenue | eTab revenue | WEO spending | eTab spending | WEO balance | eTab balance | eTab consolidated revenue / spending |
| ----- | ----------- | ------------ | ------------ | ------------- | ----------- | ------------ | ------------------------------------ |
| 2011  | 1,711.3     | 1,723.9      | 1,602.8      | 1,602.9       | 108.5       | 121.1        | 1,452.4 / 1,331.3                    |
| 2015  | 1,679.9     | 1,692.6      | 1,465.4      | 1,465.3       | 214.5       | 227.3        | 1,477.6 / 1,250.3                    |
| 2020  | 2,328.8     | 2,329.1      | 1,884.1      | 1,883.6       | 444.7       | 445.5        | 1,955.8 / 1,510.3                    |
| 2023  | 2,106.6     | 2,106.6      | 1,781.2      | 1,781.2       | 325.4       | 325.5        | 1,921.5 / 1,596.1                    |
| 2024  | 2,131.7     | 2,130.9      | 1,887.7      | 1,911.7       | 244.0       | 219.1        | 1,910.8 / 1,691.7                    |

- The expected values hold: revenue 2011 1,723.9 and 2023 2,106.6, spending 2011 1,602.9 and 2023 1,781.2. Functions add up to spending (501.031 total = Ausgaben) and the types to each function; revenue groups to revenue.
- Revenue groups: income tax on people, corporate tax and VAT stay OECD (1100, 1200, 5111); other taxes = Steuern − those; social contributions = Sozialbeiträge (equal to OECD 2000 from 2014, within 3 M before); sales = Verkäufe + Sonstige laufende Einnahmen (holding the internal transfers received); grants = Vermögenstransfereinnahmen. The OECD splits fit inside Direkte and Indirekte Steuern in every year, so the revenue bases and items have no negative residual (2023 other income taxes 7.2 M).
- Internal transfers (Transfereinnahmen innerstaatlich), in the generated country note: 2011 271.5, 2012 270.5, 2013 272.7, 2014 224.0, 2015 215.1, 2016 217.4, 2017 217.8, 2018 189.0, 2019 183.1, 2020 373.3, 2021 190.6, 2022 190.7, 2023 185.1, 2024 220.1 M CHF (10-22 % of consolidated revenue).
- Issues above: 1 (taxes-only revenue before 2011), 3 (non-tax revenue), 4 (COFOG) and 9 (households) are resolved; 2 stays as the owner's choice (unconsolidated, with the note).

Households: census 2010 15,463, 2015 16,506, 2020 17,571 (eTab 251.001d, 31 December) and the household finance register 2021-2024 (eTab 411.222, Total/Total/Bruttofinanzvermögen: 17,681 … 18,351; 2020 17,499 is not used, the census wins). Register years flagged `d`. Other years: population ÷ the size of the counted years, interpolated, held at 2010's before it. 2011-2024: 14 years, 6 counted, 8 estimated (2024: 18,350).
