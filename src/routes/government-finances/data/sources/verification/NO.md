# NO (Norway): verification

Checked 2026-12-17 against the committed `sources/countries/NO.json`, the NO entry in `summary.json` and `detail/NO.json` (Eurostat `gov_10a_main` release of 2026-10-21, `nama_10_gdp` of 2026-12-16).

## Sources checked

- Eurostat `gov_10a_main`, % of GDP: <https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=NO&sector=S13&unit=PC_GDP&na_item=TR&na_item=TE&na_item=B9&na_item=D4REC>
- Eurostat `gov_10a_main`, MIO_NAC (TR, TE, B9, P12): <https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=NO&sector=S13&unit=MIO_NAC&na_item=TR&na_item=TE&na_item=B9&na_item=P12>
- Eurostat `nama_10_gdp` (CP_MNAC, CP_MEUR) and `ert_bil_eur_a` (NOK, AVG).
- Statistics Norway (SSB) table 14668 "General government revenue and expenditure, by sector and type (NOK million) 1995-2025": <https://data.ssb.no/api/v0/en/table/14668> (items A, E, F, A21, A4, A5, A1111, A1112, A12, A6, W1-W3; sector C_OFF).
- SSB table 10725 "General government. Total expenditure, by function" (COFOG, 2019-2024 and earlier): <https://data.ssb.no/api/v0/en/table/10725>
- SSB table 06076 "Private households, persons in private households and persons per private household" (register, 1 January): <https://data.ssb.no/api/v0/en/table/06076>

## Totals compared

Data = `summary.json` (million EUR). Data x rate = data times the Eurostat annual average NOK/EUR rate. SSB = table 14668 (national presentation). SSB + P.12 = SSB plus own-account capital formation (W1+W2+W3), which ESA records on both sides of the account and SSB's national table nets out.

| Year | Item | Data (M EUR) | Data x rate (M NOK) | Eurostat MIO_NAC | SSB 14668 | SSB + P.12 | Data % GDP | Eurostat % GDP |
|---|---|---|---|---|---|---|---|---|
| 1995 | Revenue | 62,539 | 518,182 | 518,182 | 502,639 | 518,177 | 54.1 | 54.1 |
| 1995 | Spending | 58,887 | 487,917 | 487,917 | 472,379 | 487,917 | 51.0 | 51.0 |
| 1995 | Balance | 3,653 | 30,265 | 30,265 | 30,260 | 30,260 | 3.2 | 3.2 |
| 2015 | Revenue | 191,998 | 1,718,303 | 1,718,303 | 1,693,960 | 1,718,305 | 53.2 | 53.2 |
| 2015 | Spending | 171,088 | 1,531,168 | 1,531,168 | 1,506,821 | 1,531,166 | 47.4 | 47.4 |
| 2015 | Balance | 20,910 | 187,135 | 187,135 | 187,139 | 187,139 | 5.8 | 5.8 |
| 2024 | Revenue | 280,014 | 3,256,286 | 3,256,286 | 3,219,227 | 3,257,338 | 59.9 | 60.5 |
| 2024 | Spending | 221,050 | 2,570,589 | 2,570,589 | 2,532,885 | 2,570,996 | 47.3 | 47.8 |
| 2024 | Balance | 58,964 | 685,697 | 685,697 | 686,342 | 686,342 | 12.6 | 12.7 |
| 2025 | Revenue | 282,118 | 3,305,666 | 3,305,666 | 3,291,447 | 3,329,528 | 59.2 | 60.0 |
| 2025 | Spending | 232,513 | 2,724,428 | 2,724,428 | 2,687,921 | 2,726,002 | 48.8 | 49.4 |
| 2025 | Balance | 49,605 | 581,238 | 581,238 | 603,526 | 603,526 | 10.4 | 10.5 |

- The pipeline reproduces Eurostat exactly in NOK; the EUR conversion uses the annual average rate (2024: 11.629).
- SSB's national table is lower than Eurostat on both sides by exactly the own-account capital formation (P.12: 15.5 bn NOK 1995, 24.3 bn 2015, 38.3 bn 2024). Definitional; the balances agree within 0.1 %.
- 2025: SSB's later release raises revenue by about 24 bn NOK and the surplus by 22 bn NOK (3.8 %) compared with the Eurostat October release. A vintage difference that the next Eurostat update will close.
- % of GDP for 2024-2025 is 0.5-0.8 points below Eurostat's own figure. The page divides by `nama_10_gdp` of 2026-12-16 (GDP 2024 5,438.9 bn NOK), while Eurostat's PC_GDP in `gov_10a_main` still uses the GDP before Norway's national-accounts revision (about 5,378 bn NOK). Vintage, not a pipeline error; 1995 and 2015 agree to 0.1.

## Revenue groups (2024, NOK at 11.629)

| Group | Data (M NOK) | Share | SSB check |
|---|---|---|---|
| Income tax on people (D51A_C1) | 513,291 | 18.3 % | ordinary personal income tax 399,726 plus bracket and wealth taxes |
| Corporate tax (D51B_C2) | 510,497 | 18.2 % | companies 108,224 + petroleum taxes 381,982 + resource rent: about 510,000 |
| VAT | 386,600 | 13.8 % | A21 386,600 (exact) |
| Other taxes | 196,925 | 7.0 % | |
| Social contributions | 501,929 | 17.9 % | A4 502,029 |
| Transfers | 23,052 | 0.7 % | |
| Sales, fees and property income | 1,123,990 | 34.5 % | property income A5 921,801 (Government Pension Fund Global returns, SDFI withdrawal, Equinor dividends) + sales |

Plausible. Norway's revenue is unusual: about a third is property income from the petroleum fund and state oil holdings, and most of "corporate tax" is petroleum tax (2022: 104 bn EUR at the gas-price peak). Both are real, not mapping errors, but a citizen reading the page will need a note.

## Spending by function (COFOG L1, 2024)

Shares of total spending: social protection 38.7 % (old age 44 % of it, sickness and disability 32 %), health 15.1 %, general public services 11.2 %, economic affairs 11.9 %, education 9.8 %, defence 4.5 % (2.1 % of GDP, in line with NATO reporting), public order 2.2 %. Plausible for Norway (high disability spending, rising defence and Ukraine military aid in GF0203 in 2024).

L1 sums equal TE every year (`gov_10a_exp` TOTAL = TE in NOK). SSB's national COFOG table 10725 matches Eurostat for defence (115,096 vs 115,366) and education (249,286 vs 251,263) but classifies long-term care differently: SSB health 416,176 vs Eurostat 388,902, SSB old age 357,115 vs Eurostat 437,753 (2024). Definitional; Eurostat is the comparable basis.

## Gaps, breaks, flags, currency, denominators

- Revenue, spending and balance 1995-2025 with no gaps; functions L1 and L2 1995-2024 (2025 not yet published). No Eurostat flags on the money series.
- Currency NOK throughout, no redenomination; EUR values move with the NOK rate (e.g. 2015-2016 and 2020 depreciation), which the page should not read as fiscal change.
- Population 4.35 M (1995) to 5.59 M (2025): matches SSB. GDP 467.7 bn EUR (2024): right magnitude. Price level 124.4 (EU27 = 100) plausible.
- **Households:** real LFS counts only 2021-2025 (2.51-2.72 M; 2024 is 2.2 % above the SSB register, fine). 2003-2020 are estimated as population / EU-SILC household size, which Eurostat gives to one decimal (2.1, 2.0, 1.9) and which is below the register size (2.15-2.27). Result:

| Year | Estimated (data) | SSB register 06076 | Difference |
|---|---|---|---|
| 2005 | 2,193,506 | 2,011,000 | +9.1 % |
| 2014 | 2,432,884 | 2,286,445 | +6.4 % |
| 2015 | 2,582,901 | 2,316,647 | +11.5 % |
| 2017 | 2,767,535 | 2,376,971 | +16.4 % |
| 2018 | 2,647,810 | 2,409,257 | +9.9 % |
| 2020 | 2,683,790 | 2,475,168 | +8.4 % |
| 2021 (LFS, real) | 2,514,500 | 2,512,317 | +0.1 % |

The rounded size makes the estimated series jump +6 % in 2015, +6 % in 2017, -4 % in 2018 and -6 % at the 2021 switch to LFS, so per-household figures for 2003-2020 are 6-14 % too low and show artificial steps.

## Verdict

Totals, the balance, VAT and social contributions match Statistics Norway and Eurostat; every difference is definitional (own-account capital formation, COFOG classification of long-term care) or a vintage (2025 SSB revision, GDP revision for % of GDP). One real data issue: the estimated households 2003-2020. Two presentation points: the "EU funds" label and the property-income-heavy revenue mix.

## Issues

1. **Medium, households:** estimated 2003-2020 households overstate the SSB register by 6-16 % and jump in 2015, 2017, 2018 and 2021 because `ilc_lvph01` household size is rounded to one decimal. Fix: splice the estimate to the first real LFS year (scale by LFS 2021 / estimate 2021), or for NO use SSB table 06076 (register count, 2005-2026), with a note.
2. **Low, vintage:** % of GDP for 2024-2025 differs by 0.5-0.8 points from Eurostat's PC_GDP because `nama_10_gdp` (Dec 2026) includes a GDP revision that `gov_10a_main` (Oct 2026) does not. Fix: none needed; optionally note that % of GDP uses the latest GDP.
3. **Low, label:** the revenue group "EU funds and other transfers" is misleading for Norway (not an EU member; D7/D9 receipts are domestic and other transfers). Fix: label it "Transfers received" for non-EU countries, or generally.
4. **Low, presentation:** "Sales, fees and property income" is 34.5 % of NO revenue (petroleum fund and state oil holdings) and corporate tax is mostly petroleum tax. Fix: a country note for NO explaining both.
