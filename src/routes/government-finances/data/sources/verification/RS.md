# Serbia (RS): verification

Checked 2026-12-17 against the files built for w-zduz.1 (`sources/countries/RS.json`, the RS entry in `summary.json`, `detail/RS.json`). Plan: IMF GFS (GFSM 2014), general government (S13), national currency (RSD), converted with Eurostat `ert_bil_eur_a`.

## Sources checked

- IMF GFS `GFS_SOO` and `GFS_COFOG` for SRB, raw responses in the fetch cache. The newest year IMF has for Serbia is 2022, and COFOG covers 2007–2012 only (every L1 series has 6 observations). The pipeline keeps everything IMF has.
- Ministry of Finance of Serbia, "Table 3. Consolidated General Government from 2005 to 2026" (cash basis, national definition), from
  https://www.mfin.gov.rs/en/documents2-2/macroeconomic-and-fiscal-data2,
  file https://www.mfin.gov.rs//upload/media/ok5xBe_6b169bcb0ccca.xlsx (annual total columns, in RSD million).
- Eurostat: `gov_10a_main`, `gov_10dd_edpt1` and `gov_10a_exp` return no values for geo=RS. Serbia is not a Eurostat GFS reporter, so there is no Eurostat % of GDP comparison.
- GDP used for the ratios below: IMF WEO `NGDP` (RSD), from the RS source file.

## Totals compared (RSD billion; % of GDP as IMF / MoF)

| Year | Revenue IMF | Revenue MoF | Spending IMF (G2M) | Spending MoF | Balance IMF (GNLB) | Balance MoF | Revenue % GDP | Spending % GDP | Balance % GDP | GDP (WEO) |
|---|---|---|---|---|---|---|---|---|---|---|
| 2007 (earliest) | 1,040.1 | 1,046.8 | 1,069.2 | 1,091.9 | -29.1 | -45.0 | 39.6 / 39.9 | 40.7 / 41.6 | -1.1 / -1.7 | 2,624 |
| 2012 | 1,462.8 | 1,472.1 | 1,680.2 | 1,717.3 | -217.4 | -245.2 | 36.9 / 37.1 | 42.3 / 43.3 | -5.5 / -6.2 | 3,968 |
| 2013 | 1,835.3 | 1,538.1 | 2,010.3 | 1,750.2 | -174.9 | -212.1 | 42.7 / 35.8 | 46.8 / 40.7 | -4.1 / -4.9 | 4,297 |
| 2015 | 2,005.1 | 1,694.8 | 2,127.8 | 1,844.0 | -122.7 | -149.1 | 44.6 / 37.7 | 47.4 / 41.0 | -2.7 / -3.3 | 4,494 |
| 2017 | 2,230.7 | 1,973.4 | 2,179.3 | 1,921.1 | 51.4 | 52.3 | 45.0 / 39.8 | 44.0 / 38.8 | 1.0 / 1.1 | 4,954 |
| 2022 (latest) | 3,282.0 | 3,103.3 | 3,493.2 | 3,328.2 | -211.2 | -224.8 | 44.0 / 41.6 | 46.8 / 44.6 | -2.8 / -3.0 | 7,460 |

Line items, 2007, 2012 and 2022 (IMF / MoF, RSD billion):
- Personal income tax: 115.8 / 115.8; 165.3 / 165.3; 301.1 / 302.4.
- Corporate income tax: 29.7 / 29.7; 54.8 / 54.8; 209.3 / 209.3.
- VAT: 265.5 / 265.5; 367.5 / 367.5; 775.0 / 779.5.
- Social contributions: 313.0 / 313.0; 445.6 / 445.6; 862.8 / 952.2.
- Interest (COFOG GF0170 vs MoF interest), 2012: 68.2 / 68.2.

Conversion: 2022 revenue 3,282,018 / 117.4588 RSD per EUR = 27,942 EUR million, the value in `summary.json`.

## Reading the comparison

- **2007–2012:** the IMF series is the MoF consolidated cash table, line for line (taxes, contributions and interest match exactly). Totals differ by under 1 % on revenue and about 2 % on spending, where IMF records net lending and activated guarantees differently. The differences are definitional (cash vs GFS classification).
- **From 2013 the IMF series is a different compilation.** Revenue rises 25 % in one year (36.9 % to 42.7 % of GDP) while the MoF table rises 4.5 %. The difference is in G14 (other revenue), which goes from 148 to 459 billion. Spending rises by the same amount, so the balance stays close to MoF. This looks like wider institutional coverage and gross recording (IMF GFSM 2014, accrual basis) from 2013, not a real change in the economy. Neither the source file nor `summary.json` flags or notes it. On the page, Serbia's revenue and spending per person would jump about 25 % between 2012 and 2013 with no explanation.
- From 2013 IMF levels sit 5–7 points of GDP above MoF. The balance agrees within about 0.7 points, and exactly in 2017.

## Plausibility

- Revenue groups (2022): VAT 24 % of revenue, social contributions 26 %, PIT 9 %, CIT 6 %. These are plausible for Serbia, which relies on VAT and contributions and has a low flat PIT. The VAT share falls from 25 % to 21 % in 2013 only because the denominator changes (see the break).
- Transfers (G13 grants) are negative in 2013 and 2014 (-25.4 and -30.2 billion RSD, -224 and -257 EUR million in the summary). Negative grant revenue makes no sense to a citizen; MoF shows positive grants of 3.1 and about 5 billion in those years.
- Social contributions in 2022 are 90 billion (9 %) below MoF, while 2015 and 2017 match within 0.5 %. The cause is unknown (possibly IMF consolidating government's own employer contributions). Low impact.
- COFOG L1 shares of TOTOUT, 2007 / 2012: social protection 34.8 % / 37.5 % (pensions-heavy, plausible: MoF pensions were 27.6 % of spending in 2012), economic affairs 12.7 / 13.6 %, health 14.5 / 12.8 %, education 9.3 / 8.7 %, general public services 9.4 / 11.0 % (interest included, it matches MoF), defence 5.6 / 3.2 %.
- Defence in RSD falls from about 74 billion (2011) to 54 billion (2012), -27 %, and to 1.4 % of GDP. The MoD budget did not fall that much. This is the IMF figure, unverified; low.
- L1 functions cover only 2007–2012, so the page shows no spending by function for Serbia in the last 10 years. Sub-functions exist only for some groups in 2011–2012, which the sum-check exception covers.

## Gaps, breaks, flags, denominators

- Money years are 2007–2022. IMF has nothing later. MoF publishes 2023–2025 on its national cash basis, but that would break the series further.
- Currency: RSD throughout. The 1994 and 2003 redenominations come before the money years, so they do not matter here. Eurostat EUR/RSD rates are present for every money year.
- Population (Eurostat `demo_pjan`, excluding Kosovo, which is consistent with fiscal coverage): 7.40 million (2007) to 6.57 million (2025), with census breaks in 2011 and 2023 flagged. Plausible.
- Households (Eurostat `lfst_hhnhtych`, real, not estimated): 2.62 million (2010) to 2.55 million (2025). Average size is 2.79 in 2010 and 2.57 in 2025 (the 2022 census gives about 2.5). Breaks in 2014 and 2021 are flagged. No household denominator exists for 2007–2009, which have money data.
- GDP (Eurostat `nama_10_gdp`, EUR): 2022 is 63.5 billion EUR, against WEO 7,460 billion RSD / 117.46 = 63.5 billion. Consistent. Values before 2001 (28.2 billion EUR in 1995, 15.3 billion in 2001) come from the hyperinflation and FRY era, are erratic, and are outside the money years.

## Verdict

Totals and conversion are right against IMF, and 2007–2012 agree with the Ministry of Finance. The issues are: an unflagged coverage break in 2013 (revenue and spending +25 %, mainly other revenue), negative grant revenue in 2013–14, and spending by function only for 2007–2012.
