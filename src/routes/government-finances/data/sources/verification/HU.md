# HU (Hungary): verification

Checked 2026-12-17 against `sources/countries/HU.json`, the HU entry in `summary.json` and `detail/HU.json`.
Plan: Eurostat (ESA 2010). Currency HUF, not in the euro area, so no redenomination. Series are Eurostat MIO_EUR.

## Sources checked

- KSH (Hungarian Central Statistical Office), STADAT 21.1.1.17, "Main aggregates of General Government" (ESA 2010, S.13 and subsectors, million HUF, 1995-2025): https://www.ksh.hu/stadat_files/gdp/en/gdp0017.html
- Eurostat `gov_10a_main`, unit PC_GDP, S13, TR/TE/B9: https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?format=JSON&geo=HU&unit=PC_GDP&sector=S13&na_item=TR&na_item=TE&na_item=B9
- Cached Eurostat responses for HU (gov_10a_main, gov_10a_exp, gov_10a_taxag, nama_10_gdp, demo_pjan, lfst_hhnhtych, ilc_lvph01, prc_hicp_aind, prc_ppp_ind). None of the government tables carries a status flag for HU.

## Totals compared

The KSH figures are converted at the rate implied by `gov_10a_exp` (TOTAL MIO_NAC / MIO_EUR): 164.55 (1995), 310.0 (2015), 395.3 (2024). These match the ECU/EUR annual averages.

| Year | Item | KSH (million HUF) | KSH in million EUR | Dataset (million EUR) | Dataset % of GDP | Eurostat % of GDP |
|---|---|---|---|---|---|---|
| 1995 | Revenue | 2,721,603 | 16,540 | 16,540 | 46.5 | 46.5 |
| 1995 | Spending | 3,223,479 | 19,590 | 19,590 | 55.0 | 55.0 |
| 1995 | Balance | -501,876 | -3,050 | -3,050 | -8.6 | -8.6 |
| 2015 | Revenue | 16,915,453 | 54,566 | 54,566 | 48.3 | 48.3 |
| 2015 | Spending | 17,616,154 | 56,826 | 56,826 | 50.4 | 50.4 |
| 2015 | Balance | -700,701 | -2,260 | -2,260 | -2.0 | -2.0 |
| 2024 | Revenue | 34,283,733 | 86,728 | 86,728 | 42.1 | 42.1 |
| 2024 | Spending | 38,469,294 | 97,317 | 97,317 | 47.2 | 47.2 |
| 2024 | Balance | -4,185,561 | -10,588 | -10,588 | -5.1 | -5.1 |
| 2025 | Revenue | 37,447,425 | - | 94,143 | 42.9 | 42.9 |
| 2025 | Spending | 41,592,419 | - | 104,564 | 47.6 | 47.6 |
| 2025 | Balance | -4,144,994 | - | -10,421 | -4.7 | -4.7 |

National and international figures are identical. KSH compiles the ESA tables that it sends to Eurostat. The Ministry of Finance's cash-based budget figures (ÁHT, central subsystem) differ by definition: they use cash accounting and cover a different set of units. They are not a like-for-like check. Revenue minus spending equals the balance in every year.

## Composition (2024)

Revenue groups, as a share of total revenue (86,728 million EUR):
- income tax 13.3 %
- corporate tax 3.8 %
- VAT 21.9 %
- other taxes 19.8 %
- social contributions 24.8 %
- EU funds and other transfers 4.0 %
- sales, fees and property income 12.4 %

The groups add up to the total. The shares are plausible for Hungary:
- VAT is 9.2 % of GDP, which fits the 27 % standard rate, the highest in the EU.
- Income tax is a low 5.6 % of GDP under the 15 % flat tax.
- Transfers peak in 2015 (6.1 bn EUR) at the close of the 2007-13 EU funds period. They fall in 2016 and again in 2024, when EU funds were suspended under conditionality.
- Sales include property income (D4), which rose to 2.9 bn EUR in 2023-24 when interest rates were high.

COFOG L1 functions, as a share of COFOG total spending (97,137 million EUR):
- general public services 21.2 % (interest is 10.2 bn EUR, about 5 % of GDP)
- defence 4.2 % (2.0 % of GDP)
- public order 3.7 %
- economic affairs 16.3 %
- environment 0.8 %
- housing 2.0 %
- health 10.0 %
- recreation and culture 5.2 %
- education 10.4 %
- social protection 26.0 % (old age is 56 % of it)

These fit Hungary's known profile:
- Social protection is low by EU standards.
- Spending on economic affairs and on recreation and culture is very high.
- Interest costs are high after 2022.
- Defence reaches the 2 % target in 2024.

Some spikes look odd but are real and come from the source:
- GF06 in 2023: the housing development line GF0601 rose to 373 bn HUF.
- GF0403 fuel and energy, 2022-24: compensation under the utility price cap.

The COFOG total in `gov_10a_exp` (97,137) is within 0.2 % of TE (97,317), so HU needs no sum-check exception.

## Gaps, flags and denominators

- Revenue, spending and balance run 1995-2025. Functions L1 and L2 run 1995-2024; 2025 is null because COFOG is published later. No gaps.
- Some sub-function values are negative: GF0601 in 1995 (-23,679 million HUF) and GF0106 in 1999. They come from the source, and the page must handle them.
- Population is about 9.5-10.3 million, with a 2012 break (census). GDP is 35.6 bn EUR in 1995 and 219.5 bn EUR in 2025, with 2025 provisional. Both are plausible.
- HICP 1996-2000 is flagged d (definition differs).
- Households:
  - Real (EU-LFS) for 2006-2025, about 3.8-4.15 million, or 2.4-2.6 persons per household. This fits the 2011 and 2022 census counts.
  - Breaks in 2018 and 2021 are flagged.
  - 2005 is estimated as population ÷ EU-SILC size (2.5), which gives 4.04 million. The LFS figure for 2006 is 3.84 million. See issue 1.

## Verdict

Issues, both minor. Totals match KSH and Eurostat exactly for every year checked, and the composition is plausible. The one data problem is the 2005 household estimate; the other is a note for the page.

## Issues

1. (low, gap) The 2005 household estimate (pop / SILC 2.5 = 4.04 M) is 5 % above the first LFS year (2006: 3.84 M, implied size 2.63). This makes a false drop in per-household figures between 2005 and 2006. The SILC size is rounded to one decimal, and SILC and LFS measure household size differently. Fix: drop estimated years that come before the LFS series starts, or scale the estimate to the first LFS year.
2. (low, other) Some COFOG L2 values are negative: GF0601 1995 and GF0106 1999. The page must not drop them or break on them, for example in treemaps or share bars.
