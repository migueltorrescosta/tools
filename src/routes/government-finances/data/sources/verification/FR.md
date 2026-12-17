# France (FR): verification

Checked 2026-12-17 against the files `sources/countries/FR.json`, the FR entry of `summary.json` and `detail/FR.json` (built 2026-12-17, plan `eurostat`, ESA 2010).

## Sources checked

- Eurostat `gov_10a_main`, S13, unit PC_GDP (TR, TE, B9), queried live:
  https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=FR&sector=S13&unit=PC_GDP&na_item=TE&na_item=TR&na_item=B9
- INSEE, Comptes nationaux annuels base 2020, table 3.106 "Déficit des administrations publiques (S13) au sens de Maastricht", in billions of euros and % of GDP, 1949–2025, with the GDP series used for the ratio (published 28/08/2026):
  https://www.insee.fr/fr/statistiques/8988843 (file `t_3106_fr.xlsx`)
- INSEE, "Finances publiques en 2025", APU spending, revenue and deficit as % of GDP for 2024 and 2025 (published 29/05/2026):
  https://www.insee.fr/fr/statistiques/8988841
- INSEE Informations Rapides no 78 (27/03/2026), first estimate of the 2025 deficit (152.5 bn EUR, 5.1 % of GDP):
  https://www.insee.fr/fr/statistiques/8956575
- Eurostat metadata on the LFS household series (`lfst_hhnhtych`) for France: overseas departments are included from 2014.

## Totals compared

Money in billion EUR. Pipeline % of GDP = pipeline money ÷ pipeline GDP (`nama_10_gdp`).

| Year | Item | Pipeline (bn EUR) | Pipeline % GDP | Eurostat % GDP | INSEE (bn EUR) | INSEE % GDP |
|---|---|---|---|---|---|---|
| 1995 | Revenue | 621.6 | 50.9 | 50.9 | – | – |
| 1995 | Spending | 684.0 | 56.1 | 56.1 | – | – |
| 1995 | Balance | −62.4 | −5.1 | −5.1 | −62.0 | −5.1 |
| 1995 | GDP | 1,220.2 | | | 1,213.8 | |
| 2015 | Revenue | 1,182.3 | 53.7 | 53.7 | – | – |
| 2015 | Spending | 1,268.0 | 57.6 | 57.6 | – | – |
| 2015 | Balance | −85.7 | −3.9 | −3.9 | −85.7 | −3.9 |
| 2024 | Revenue | 1,503.6 | 51.2 | 51.2 | – | 51.2 |
| 2024 | Spending | 1,672.7 | 57.0 | 57.0 | – | 57.0 |
| 2024 | Balance | −169.1 | −5.8 | −5.8 | −169.1 | −5.8 |
| 2025 | Revenue | 1,562.5 | 52.2 | 52.2 | – | 52.2 |
| 2025 | Spending | 1,714.1 | 57.3 | 57.3 | – | 57.3 |
| 2025 | Balance | −151.6 | −5.1 | −5.1 | −151.6 (−152.5 in the March first estimate) | −5.1 |

- From 1999 the balance matches INSEE table 3.106 to the million in every year checked, and so does GDP.
- For 1995–1998 the pipeline's euro amounts are 0.5 % above INSEE's. The pipeline uses Eurostat MIO_EUR, which converts francs at the ECU market rate before 1999. INSEE (and Eurostat MIO_NAC) uses the fixed rate of 6.55957 FRF per EUR. This is a difference of definition, not an error. Ratios to GDP are unaffected because GDP is converted the same way.
- The 2025 figures are from the October 2026 EDP vintage. INSEE's March first estimate (−152.5 bn) has since been revised to −151.6 bn.

## Plausibility

**Revenue groups, 2024 (share of total revenue):**
- Income tax on people: 18.3 %
- Corporate tax: 5.6 %
- VAT: 13.8 % (7.1 % of GDP)
- Other taxes: 18.4 %
- Social contributions: 32.2 %
- Transfers: 1.8 %
- Sales, fees and property income: 9.9 %

The groups add up to total revenue within rounding in every year. All shares are plausible for France: social contributions are high and VAT is about 7 % of GDP. Under ESA, income tax includes CSG and CRDS (D51), so it is about three times the French "impôt sur le revenu". CSG was raised in 1998 in place of employee health contributions, so income tax rises from 11.0 % to 15.1 % of revenue between 1997 and 1998 while social contributions fall from 37.9 % to 34.1 %. Both changes are real.

Transfers rise from 10.8 bn in 2020 to 27.7 bn in 2021, then stay around 27–31 bn. This is consistent with NextGenerationEU Recovery and Resilience Facility grants (capital transfers, D92).

**COFOG L1, 2024 (share of total spending):**
- Social protection: 41.4 %. Of this, old age (GF1002) is 392 bn, which is 23.4 % of spending and 13.4 % of GDP. This is pensions-heavy, as expected for France.
- Health: 15.6 %
- General public services: 10.8 %
- Economic affairs: 9.9 %
- Education: 8.9 %
- Defence: 3.2 % (1.85 % of GDP, consistent with COFOG, which excludes military pensions)
- Public order: 3.1 %

The functions sum to the COFOG total (1,671.8 bn), which is 0.05 % below TE. 2023–2024 are flagged provisional. No 2025 COFOG data exists yet, as expected.

**Denominators:**
- Population: 59.3 m (1995) to 68.9 m (2025). This is the whole of France including the overseas departments. Breaks are flagged in 2012 and 2014 (Mayotte).
- GDP: 2.94 trillion EUR in 2024, which matches INSEE.
- HICP: starts in 1996, so 1995 has no real-terms value.

**Households:** see the issue below.

## Verdict

The totals, balance, revenue groups and functions are correct and match both Eurostat and INSEE. Two issues remain:
- The household denominator has coverage breaks (medium).
- Pre-1999 euro amounts use ECU conversion rather than the fixed franc rate (low; a definitional choice).

The page should also explain that CSG counts as income tax.

## Issues

1. **Households 2004–2013 are not consistent with 2014–2025 or with the population (medium).**
   - The Eurostat LFS household count for France covers metropolitan France only until 2013. The overseas departments are added in 2014, which is flagged `b`: households rise 3.4 % while population rises 0.9 %. The population and the money cover the whole of France in every year, so per-household figures for 2006–2013 are about 3 % too high.
   - The 2004–2005 estimates (population ÷ EU-SILC size 2.3, rounded to one decimal) give 27.1 m and 27.3 m households. The measured LFS figure for 2006 is 26.2 m, a 4 % drop at the splice.
   - Fix: scale the LFS households for 2006–2013 to the whole of France using the 2014 overlap, or start households in 2014. Splice the SILC estimates by ratio to the first LFS year instead of using the rounded size directly. At the least, show the 2014 break on the page.
2. **Pre-1999 money uses ECU market rates (low, definitional).**
   - 1995 values are 0.53 % above the national euro-fixed figures (balance −62.4 bn against −62.0 bn).
   - This is by design (see `build.ts`). For euro-area members, MIO_NAC is the euro-fixed series that national statistics offices publish, and it removes exchange-rate noise from real-terms comparisons over time.
   - Fix: consider MIO_NAC for euro-area members for years before they joined the euro, or note the choice on the page.
3. **Income tax includes CSG and CRDS (low, national mismatch).**
   - The ESA classification puts CSG and CRDS (about 150 bn) under taxes on income. French citizens know "impôt sur le revenu" as about 90 bn, so they may read the figure as wrong. It also produces the 1997–98 shift between social contributions and income tax.
   - Fix: add a country note for FR.
