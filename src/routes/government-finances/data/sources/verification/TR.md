# Türkiye (TR): verification

Checked 2026-12-17 against the files built for w-zduz.1 (`sources/countries/TR.json`, the TR entry in `summary.json`, `detail/TR.json`) and the raw IMF responses in the fetch cache. Plan: IMF GFS (GFSM 2014), general government (S13), accrual (`BASES_OF_RECORDING_CASH_NON_CASH="AC"`), every observation `NATURE_OF_DATA="A"` (actual), including 2025. The IMF data are the Ministry of Treasury and Finance's general government fiscal statistics (Muhasebat).

## Sources checked

- IMF GFS `GFS_SOO` and `GFS_COFOG`, TUR, S13, XDC, scale 9 (cache files `a6cc99a1fca48c6f8c735d41ec34b94edc818236.json`, `e7ef23e6f240f7354a2a45452c8e54848acbbd97.json`).
- TÜİK (TurkStat), "Devlet Hesapları, 2025", released 2026-10-01 (ESA 2010 general government accounts; after the 2025 national-accounts benchmark revision). The bulletin was read through press reproductions:
  - https://www.alomaliye.com/2026/10/01/genel-devlet-acigi-600-4-milyar-tl-oldu-2025/
  - https://www.foreks.com/haber/detay/6abe0577f3c5b95d82f8e7e7/FRKS/tr/genel-devlet-aciginin-gsyh-ye-orani-2025-yilinda-yuzde-0-9-oldu-01-10-26/
- TÜİK, "Devlet Hesapları, 2024" (released 2025-10, before the benchmark revision): https://www.alomaliye.com/2025/10/02/devlet-hesaplari-2024/
- TÜİK revision release with 2015 general government totals (ESA 2010): https://www.dunya.com/ekonomi/tuikin-revizyon-calismasi-haberi-341398
- 2008: no national general-government (GFS or ESA) total was found online. TÜİK's ESA government accounts do not reach back to 2008 in any release I could find, and the Ministry's 2008 reports give central-government budget figures only. 2008 is therefore checked only internally (balance = revenue − spending, GDP vs WEO).
- Eurostat does not publish `gov_10a_main` for TR, so there is no Eurostat % of GDP comparison.

## Compared figures (million TRY; % of GDP on the built GDP)

| Year | Item | Built (IMF GFS) | TÜİK (ESA 2010) | Diff | Built % GDP | TÜİK % GDP |
|---|---|---:|---:|---:|---:|---:|
| 2025 | Revenue | 21,029,997 | 21,429,677 | −1.9 % | 33.3 | 33.9 |
| 2025 | Spending | 21,737,389 | 22,030,104 | −1.3 % | 34.4 | 34.8 |
| 2025 | Balance | −707,392 | −600,427 | −107 bn | −1.1 | −0.9 |
| 2024 | Revenue | 14,578,075 | 14,882,218 (pre-revision) | −2.0 % | 32.6 | 33.4 |
| 2024 | Spending | 16,189,892 | 16,321,072 (pre-revision) | −0.8 % | 36.2 | 36.6 |
| 2024 | Balance | −1,611,817 | −1,438,854 (pre-revision) | −173 bn | −3.6 | −3.2 (revised −3.4) |
| 2015 | Revenue | 762,260 | 804,987 | −5.3 % | 32.4 | 34.2 |
| 2015 | Spending | 751,662 | 774,363 | −2.9 % | 31.9 | 32.9 |
| 2015 | Balance | +10,598 | +30,624 | −20 bn | +0.5 | +1.3 |
| 2008 | Revenue | 327,915 | not found | | 32.5 | |
| 2008 | Spending | 356,222 | not found | | 35.3 | |
| 2008 | Balance | −28,307 | not found | | −2.8 | |

EUR amounts in `summary.json` are these values divided by Eurostat `ert_bil_eur_a` (2024: 14,578,075 / 35.5734 = 409,800; 2025: 21,029,997 / 44.8161 = 469,250), as expected. Balance = G1 − G2M and G2M = G2 + G31 hold exactly in every year.

The national-vs-international gaps are definitional: the IMF series is the Ministry's GFSM 2014 compilation from public accounts, while TÜİK's is ESA 2010 national accounts (different unit coverage, e.g. revolving funds and market/non-market tests, and different recording of some capital transfers and imputed items). The two agree in direction and roughly in level (within 1–2 % of GDP); TÜİK's revenue is consistently higher. No pipeline error is indicated.

## Plausibility

- **GDP:** Eurostat `nama_10_gdp` in EUR × the exchange rate gives 1,009 bn TRY (2008), 2,354 bn (2015) and 44.68 trn (2024), identical to IMF WEO `NGDP` (post-benchmark revision). 2025: 63.2 trn TRY, consistent with TÜİK's 2025 ratios (21.43 trn = 33.9 %).
- **Population:** 70.6 M (2008), 77.7 M (2015), 85.4 M (2024), 85.7 M (2025), Eurostat `demo_pjan` (1 January, ABPRS register). As expected.
- **Households:** counted (`lfst_hhnhtych`) 2006–2025, none estimated. 18.8 M (2008) to 27.0 M (2025); average size 3.75 (2008) to 3.17 (2025), in line with TÜİK's 3.1–3.2 and `ilc_lvph01`. Breaks flagged in 2014 and 2021 (passed through).
- **Currency:** the 2005 redenomination (1,000,000 TRL = 1 TRY) is before the first money year (2008), so it does not touch the money series. The high inflation since 2018 makes EUR amounts swing with the lira (EUR/TRY 3.03 in 2015, 35.6 in 2024, 44.8 in 2025); see issue 1 for today's euros.
- **Revenue groups, 2024 (share of revenue):** social contributions 22.4 %, other taxes 20.9 % (special consumption tax, ÖTV, is large in Türkiye), sales, fees and property income 23.0 %, VAT 16.4 % (5.3 % of GDP), income tax on people 11.0 %, corporate tax 6.2 %, transfers 0.3 %. Groups sum to total revenue in every year. Corporate tax at 12.8 % in 2022 reflects inflation-boosted profits; plausible. The sales group is high for a GFS country (19–23 %), and jumps to 27.9 % in 2023 (G14 2.60 trn vs 0.88 trn in 2022); see issue 4.
- **COFOG L1, 2024 (share of spending):** social protection 28.2 % (about 10 % of GDP, pensions-heavy as expected), general public services 19.0 % (interest-heavy), health 15.5 %, economic affairs 13.1 %, education 9.1 %, public order 5.1 %, defence 3.9 % (1.4 % of GDP; the gendarmerie sits in public order). In 2022–23 economic affairs rises to 21–22 % and social protection falls to 21–25 %: energy subsidies (BOTAŞ) and FX-protected deposit (KKM) costs, plus 2023 earthquake reconstruction. Plausible. L1 functions sum to G2M in every year (TOTOUT = G2M).
- **L2:** see issues 2 and 3 for classification breaks and negative values.

## Gaps, flags

- Money data start in 2008 (IMF GFS has no earlier general-government accrual series for TR); L2 sub-functions start in 2014; 1995–2007 are empty, which is expected.
- HICP carries Eurostat flag `d` (definition differs) in every year, passed through. Price level ends in 2024.
- No sum-check exception is needed for TR.

## Verdict

Totals are correct IMF GFS values, correctly converted to EUR, and agree with TÜİK's ESA 2010 general-government accounts within the expected definitional margin (revenue 2–5 % lower, balance 0.2–0.8 pp of GDP weaker in the IMF series). Denominators are consistent and plausible. One high-severity pipeline issue affects TR most of all countries: "today's euros" as specified (EUR × own HICP ratio) is badly wrong for a high-inflation, depreciating currency. Two L2 classification breaks (2014, 2018) and a few negative sub-functions need notes or handling on the page.

## Issues

1. **High, pipeline:** the plan's "today's euros = value × hicp[last] / hicp[y]" applies Türkiye's own HICP to amounts already converted to EUR at each year's rate, which counts lira depreciation twice. Turkish HICP rises 12.2× from 2015 to 2025 while EUR/TRY rises 14.8×; so 2015 spending (248 bn EUR) shows as 3.03 trn "2025 euros", against an actual 2025 spending of 485 bn EUR, a sixfold fall where the TRY series shows a real 2.4× rise. Fix: deflate in national currency and convert at the latest rate (value_nac × hicp[last] / hicp[y] / rate[last]), which needs the NAC-per-EUR rate series (or a precomputed real factor) in `summary.json`; or deflate the EUR amounts with euro-area HICP. Identical for euro members; matters for every non-euro country, most for TR, UA, BY, MD, GE, RS.
2. **Medium, source break (L2):** 2014 COFOG sub-functions are on a different classification: old age (GF1002) is 127 M EUR in 2014 vs 50.0 bn in 2015, while n.e.c. (GF1009) is 58.0 bn vs 12.7 bn; GF0106 (+16.8 bn) and GF0108 (−15.4 bn) offset each other in 2014. Fix: drop TR L2 for 2014 (start L2 in 2015) or add a page note; L1 for 2014 is fine.
3. **Low, source break / negatives (L2):** survivors (GF1003) is 0 until 2017 and 8.5 bn EUR from 2018, while old age falls from 50.3 bn to 36.0 bn: survivors' pensions were split out of old age in 2018 (note it). IMF publishes negative sub-functions: GF0606 −2.38 bn EUR (2024), GF0108 −15.4 bn (2014), −0.43 bn (2019), −0.22 bn (2024), GF0106 −1.66 bn (2017), GF1005 −0.08 bn (2017). The page must cope with negative parts (treemaps or shares) or clamp and note them.
4. **Low, other:** the "Sales, fees and property income" group (G14 − G144) is 19–23 % of revenue and 27.9 % in 2023 (G14 2.60 trn TRY vs 0.88 trn in 2022). G14 in Turkish GFS includes property income and other one-off revenues (e.g. restructuring and amnesty receipts), so the label may mislead citizens. Consider a TR note that this group includes property income and miscellaneous revenue, and flag the 2023 jump.
5. **Low, national-mismatch:** IMF GFS (Ministry, GFSM 2014) and TÜİK (ESA 2010) differ by 2–5 % on revenue and by up to 0.8 pp of GDP on the balance (2015: +0.5 % vs +1.3 %; 2025: −1.1 % vs −0.9 %). Definitional; worth a source note that TÜİK's headline deficit differs.
