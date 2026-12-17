# IE (Ireland): verification

Checked 2026-12-17 against `sources/countries/IE.json`, the IE entry in `summary.json` and `detail/IE.json`. Source plan: Eurostat (ESA 2010), Eurostat release of 2026-10-21.

## Sources checked

- CSO PxStat GFA03 (general government revenue, ESA 2010), 2000–2025: https://ws.cso.ie/public/api.restful/PxStat.Data.Cube_API.ReadDataset/GFA03/JSON-stat/2.0/en
- CSO PxStat GFA04 (general government expenditure, ESA 2010), 2000–2025: https://ws.cso.ie/public/api.restful/PxStat.Data.Cube_API.ReadDataset/GFA04/JSON-stat/2.0/en
- CSO, Government Finance Statistics 2025 (April 2026), revenue and expenditure: https://www.cso.ie/en/releasesandpublications/ep/p-gfsa/governmentfinancestatistics2025april2026/revenueandexpenditure/
- Eurostat `gov_10a_main`, unit PC_GDP and MIO_NAC: https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=IE&sector=S13&unit=PC_GDP&na_item=TR&na_item=TE&na_item=B9
- Census 2022 (CSO), private households 1,841,152, average size 2.74: https://www.cso.ie/en/releasesandpublications/ep/p-cpp1/censusofpopulation2022profile1-housinginireland/

CSO publishes general government back to 2000 only, so 1995 is checked against Eurostat alone, and 2000 is added as the earliest national year.

## Compared figures (million EUR; % of GDP)

| Year | Item | Page data | CSO (national) | Page % GDP | Eurostat % GDP |
|---|---|---|---|---|---|
| 2025 | Revenue | 144,803 | 144,803 (GFA03); 145,053 in the April 2026 release | 24.0 | 24.0 |
| 2025 | Spending | 134,136 | 134,136 (GFA04); 133,831 in April 2026 | 22.3 | 22.3 |
| 2025 | Balance | 10,667 | 10,667; 11,222 in April 2026 | 1.8 | 1.8 |
| 2024 | Revenue | 149,142 | 149,142 | 26.5 | 26.5 |
| 2024 | Spending | 125,708 | 125,708 | 22.4 | 22.4 |
| 2024 | Balance | 23,433 | 23,434 | 4.2 | 4.2 |
| 2015 | Revenue | 71,058 | 71,058 | 26.1 | 26.1 |
| 2015 | Spending | 76,436 | 76,436 | 28.1 | 28.1 |
| 2015 | Balance | −5,378 | −5,378 | −2.0 | −2.0 |
| 2000 | Revenue / spending | 38,432 / 33,165 | 38,432 / 33,165 | n/a | n/a |
| 1995 | Revenue | 20,240 (ECU-based MIO_EUR) | none (Eurostat MIO_NAC at the fixed euro rate: 20,958.7) | 38.3 | 38.3 |
| 1995 | Spending | 21,338 (ECU-based) | none (MIO_NAC: 22,095.8) | 40.4 | 40.4 |
| 1995 | Balance | −1,098 | none | −2.1 | −2.1 |

Groups compared with CSO GFA03 in 2024: VAT 21,940 equal; social contributions 22,967 equal; capital transfer revenue (D9N) 14,810 equal to D92_D99REC. Income tax on people 36,861 (taxag D51A_C1) against CSO "income tax" 35,324, and corporate tax 28,384 (D51B_C2) against CSO 28,110. The gap is definitional: D51A_C1 also counts other household taxes on income and capital gains that CSO keeps out of its "income tax" line.

The page matches CSO's current tables exactly. The April 2026 CSO release differs by €0.3–0.6 bn for 2025 because the October 2026 notification revised it. That is a vintage difference, not an error.

## Shares (2024)

- **Revenue:** income tax 24.7 %, corporate tax 19.0 %, VAT 14.7 %, other taxes 10.9 % (including D91 capital taxes), social contributions 15.4 %, transfers 10.6 %, sales and property income 4.6 %. The very high corporate-tax share is real for Ireland. Transfers are inflated by the one-off €14.2 bn Apple state-aid receipt (CJEU ruling, recorded as D99 capital transfer revenue). Without it, transfers would be about 0.7 %.
- **Spending by function (share of COFOG total):** social protection 36.3 % (old age 13.4 %), health 23.2 %, education 12.0 %, economic affairs 9.3 %, general public services 8.9 % (interest 2.7 %), public order 3.3 %, housing 2.7 %, environment 1.9 %, recreation 1.8 %, defence 0.67 %. This fits a young population and a neutral state with a small defence budget. Defence rises to 1,108.5 in 2023 (GF0201 966.8) and falls back to 840.7 in 2024; that spike is in Eurostat as published.
- **Breaks that are real:** in 2010 spending is 108.6 bn and economic affairs 42.0 bn (GF0401 32.0 bn, the bank recapitalisations). In 2020–21 GF0401 is about 6 bn (COVID supports).

## Gaps, conversion, denominators

- **Gaps:** revenue, spending and balance run 1995–2025 with no gaps, and the functions 1995–2024, which is normal since Eurostat COFOG lags a year. The series carry no Eurostat flags.
- **Currency:** euro member since 1999. For 1995–1998 the build uses Eurostat MIO_EUR, which is ECU at market rates; Eurostat's MIO_NAC and CSO-style national figures use the fixed rate of IEP 0.787564. The 1995 figures are 3.4 % lower than the fixed-rate ones, and the gap closes by 1998 (TE 27,535 against 27,488). Ratios to GDP are unaffected, because GDP is on the same basis. This applies to every euro country with pre-euro years.
- **GDP:** 52.9 bn (1995) to 602.4 bn (2025). The magnitude is correct, but the 36 % jump in 2015 (200 bn to 272 bn) is the multinational relocation of intellectual property ("leprechaun economics"). Irish GDP greatly overstates national income. National fiscal bodies (Department of Finance, Irish Fiscal Advisory Council) use modified GNI (GNI*), which is about 55–60 % of GDP, so every Irish "% of GDP" value on the page looks roughly 40 % smaller than the national measure.
- **Population:** 3.60 m (1995) to 5.44 m (2025), which matches CSO.
- **Households:** 2003–2005 are estimated (population divided by the EU-SILC size of 2.9/2.9/2.8, which is plausible). From 2006 they are Eurostat LFS counts (`lfst_hhnhtych`). The implied average size falls from 2.71 (2015) to 2.47 (2022), 2.59 (2023), 2.41 (2024) and 2.34 (2025), while EU-SILC (`ilc_lvph01`) stays at 2.7 and Census 2022 found 1.84 m households averaging 2.74. The LFS count for 2022 (2.08 m) is 13 % above the census, and it jumps by 8.9 % from 2023 to 2024. Per-household amounts for 2022–2025 are therefore about 10–14 % too low against the national census basis, and they move unevenly from year to year.

## Verdict

Issues found, but the core money data is right. Totals, balance, VAT, social contributions and transfers equal CSO's current national tables, and the % of GDP values equal Eurostat for every year checked. The problems are in presentation and denominators:

1. **Households 2022–2025 (medium):** the LFS series diverges from SILC and the census, and the household is the page's default unit.
2. **Apple receipt (medium):** the 2024 transfers group, labelled "EU funds and other transfers", jumps to €15.9 bn because of the one-off €14.2 bn Apple state-aid receipt, which has nothing to do with EU funds. It also makes the 2024 surplus €23.4 bn instead of about €9 bn.
3. **GDP distortion (medium, definitional):** every Irish % of GDP value is shrunk by the GDP distortion described above; the page should note GNI*.
4. **Pre-1999 euro conversion (low):** the 1995–1998 figures are at ECU market rates, 3.4 % below fixed-rate euros in 1995.
