# United Kingdom (UK): verification

Checked on 2026-12-17 against the files built for w-zduz.1: `sources/countries/UK.json`, the UK entry in `summary.json`, and `detail/UK.json`. The plan is OECD: revenue from SNA Table 12 (`DF_TABLE12_REV`) and spending by function from Table 11 (`DF_TABLE11`). Both cover general government (S13) on an ESA 2010 basis, in GBP. Amounts in the outputs are converted to EUR with `ert_bil_eur_a`. The figures below are in GBP from the source file, because the national source publishes in GBP.

## Sources checked

- ONS, "ESA Table 2: main aggregates of general government" (questionnaire 0200, sheet S13). This is the dataset the UK sent to Eurostat. It matches the August 2026 public sector finances, released on 22 September 2026, and the next release is due on 22 December 2026:
  - https://www.ons.gov.uk/economy/governmentpublicsectorandtaxes/publicspending/datasets/esatable2mainaggregatesofgeneralgovernment
  - https://www.ons.gov.uk/file?uri=/economy/governmentpublicsectorandtaxes/publicspending/datasets/esatable2mainaggregatesofgeneralgovernment/current/esatable0200.xlsx
  - Series used: OTR (CDID TSYP), OTE (MH8T) and B9 (MDUK).
- Eurostat `gov_10a_main`, unit PC_GDP, geo=UK: https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=UK&sector=S13&unit=PC_GDP&na_item=B9. The query returns no UK values: Eurostat has dropped the UK from its government statistics altogether, including the years before 2020. A Eurostat % of GDP comparison is therefore impossible. The % of GDP figures below use IMF WEO NGDP, which is the GDP the build uses.
- OECD raw responses in the fetch cache: Table 12_REV and Table 11 for GBR. Table 11 has consolidation P and transaction OTE. Table 12_REV is mixed: the taxes, social contributions and sales are N, D4/D7/D9 are C, and OTR is P. The parts add up exactly to OTR in every year.

## Compared figures (million GBP, % of GDP)

| Year | Item | Built | ONS ESA Table 2 | Diff | Built % GDP | ONS % GDP |
|---|---|---:|---:|---:|---:|---:|
| 2024 | Revenue (OTR) | 1,167,200 | 1,167,200 | 0 | 40.2 | 40.2 |
| 2024 | Spending | 1,330,532 (COFOG `_T`) | 1,339,534 (OTE) | **−0.67 %** | 45.8 | 46.1 |
| 2024 | Balance | −163,332 | −172,334 (B9) | **−9.0 bn** | −5.6 | −5.9 |
| 2015 | Revenue | 726,288 | 726,288 | 0 | 37.7 | 37.7 |
| 2015 | Spending | 812,551 | 813,430 | −0.11 % | 42.1 | 42.2 |
| 2015 | Balance | −86,263 | −87,142 | −0.9 bn | −4.5 | −4.5 |
| 1995 | Revenue | 282,664 | 282,664 | 0 | 33.2 | 33.2 |
| 1995 | Spending | 326,262 | 328,874 | **−0.79 %** | 38.3 | 38.6 |
| 1995 | Balance | −43,598 | −46,210 | **−2.6 bn** | −5.1 | −5.4 |

The table uses 2024 as the latest year because spending is null for 2025. ONS already publishes 2025: revenue 1,247,151, which the build has; OTE 1,409,865; and B9 −162,714. The build has neither the 2025 spending nor the 2025 balance.

Revenue matches ONS exactly in every year from 1995 to 2025. Spending is the COFOG total (`_T`) from OECD Table 11. It falls short of ONS OTE by:

- 0.8–1.0 % in 1995–96;
- up to 0.36 % in 2011–20;
- 0.34 % in 2023 and 0.67 % in 2024.

In 1997–2010 and in 2021–22 it agrees to within 0.1 %.

The difference is not definitional: COFOG total expenditure is OTE by definition. It is a vintage difference, because OECD Table 11 lags the latest ONS revision. The build's balance is therefore revenue minus an older spending total, not the published B9. The gap is 9 bn GBP, or 0.3 % of GDP, in 2024 (issue 1).

National and international definitions are the same here. ONS compiles the ESA 2010 GG accounts that the OECD republishes. ONS's headline public sector net borrowing (PSNB, by financial year, public sector) is a different measure, and the page should not be compared with it.

## Plausibility

- **Revenue groups, 2024, as a share of revenue:**
  - Income tax on people (D51M): 26.5 %.
  - Social contributions: 19.7 %.
  - Other taxes: 18.8 %. This includes council tax and business rates, which are in D59 and D29.
  - VAT (D211): 17.1 %, or 6.9 % of GDP.
  - Corporate tax (D51O): 8.4 %.
  - Sales: 8.4 %.
  - Transfers: 1.2 %.

  The groups sum to total revenue, and the mix is plausible for the UK: heavy income tax and a low share of social contributions compared with continental Europe. ESA D211 (199 bn GBP) is higher than HMRC's VAT cash receipts (about 170 bn GBP). That gap is the usual accrual and gross-recording difference, and ONS's own D211 is the same 199,414.
- **One-offs in transfers and sales, all real events:**
  - 2005: D99 is 8.3 bn GBP, the British Nuclear Fuels liabilities taken over by the NDA (Nuclear Decommissioning Authority).
  - 2013: D42 is 20.7 bn GBP, the Bank of England Asset Purchase Facility (APF) cash transfers, recorded as dividends. They show as the 2013 jump in sales (sales includes D4).
  - 2022: D99 is 20.9 bn GBP. The cause was not identified.

  These make the transfers series spiky. A page note would help (issue 3).
- **COFOG L1, 2024, as a share of spending:**
  - Social protection: 34.5 %. Old age (GF1002, 246 bn GBP) is 18.5 % of all spending.
  - Health: 19.0 %, which is high, as expected with the NHS.
  - General public services: 13.1 %, including 83 bn GBP of debt interest (GF0107). The interest share is large because of index-linked gilts, and it peaks at 110 bn GBP in 2022.
  - Education: 10.6 %.
  - Economic affairs: 8.6 %. It peaks in 2020 (furlough) and stays high in 2022–23: in 2023 fuel and energy (GF0403) is 39.8 bn GBP, from the energy price support schemes.
  - Defence: 4.9 %, about 2.2 % of GDP, in line with the UK's NATO figure.
  - Public order: 4.7 %.

  All are plausible. The L1 functions sum exactly to `_T`.

## Gaps, flags, currency, denominators

- **Currency:** GBP throughout, with no redenomination. The EUR conversion uses `ert_bil_eur_a`, for example 0.84662 GBP/EUR in 2024 (the ECB average) and the ECU rate for 1995–98. The amounts were checked: revenue groups in the summary for 2024, multiplied by 0.84662, give back D51M, D51O, D211 and D61 exactly.
- **Flags:** the money series have none. D612_D614 has OECD status E (estimated) in every year. It is a small part of social contributions and the build does not surface it. Households carry the 2007–08 LFS break (`b`).
- **Households:**
  - Counted 2006–2019 from Eurostat `lfst_hhnhtych`; 2005 is estimated as population ÷ 2.3, the EU-SILC household size.
  - Average size in 2015: 65.09 M ÷ 27.95 M = 2.33, which is plausible. ONS Families and Households gives 2.36 in 2023.
  - 2020–2024 have no households, because Eurostat stopped collecting UK data, although ONS publishes a series (28.4 M in 2023). See issue 2.
- **Population:** IMF WEO, 58.0 M in 1995 and 69.3 M in 2024, which matches the ONS mid-year estimates. 2025 is null because WEO stops at 2024.
- **GDP:** IMF WEO NGDP, 2,905 bn GBP in 2024, which is plausible. 2025 is null.
- **Price level:** Eurostat `prc_ppp_ind` runs to 2024.
- **CPI:** the CPI field uses WEO PCPI (UK CPI) for 1995–2024, so 1995 can be deflated.
- **Note wording:** the source note says "The UK left Eurostat government statistics after 2020". In fact Eurostat no longer holds any UK government series (a minor point, issue 4).

## Verdict

Revenue and its groups match ONS ESA Table 2 exactly for 1995–2025. COFOG shares are plausible. The main issue is that total spending is the COFOG `_T` from OECD Table 11, a vintage behind ONS OTE. Spending is understated by up to 1 % (1995–96) and 0.67 % in 2024. The balance is therefore off from the published B9 by up to 9 bn GBP (0.3 % of GDP), and 2025 spending and balance are missing although ONS publishes them. Minor: households are missing for 2020 onwards, and there are one-off spikes in transfers and sales.

## Issues

1. **Medium, pipeline/source vintage:** UK total spending is Table 11 COFOG `_T`, not OTE. The balance is OTR − `_T`, not B9.
   - Evidence:
     - 2024: `_T` 1,330,532 vs ONS OTE 1,339,534; balance −163,332 vs B9 −172,334.
     - 1995: 326,262 vs 328,874; balance −43,598 vs −46,210.
     - 2025: OTE and B9 are published (1,409,865 and −162,714) but are null in the build.
   - Fix: take spending OTE and balance B9 from a source with the same vintage as revenue. Options are the OECD Table 12 expenditure side (OTE and B9, same dataflow family) or ONS ESA Table 2 (MH8T, MDUK). Then treat the Table 11 functions like Eurostat's `gov_10a_exp` vs TE, with a sum-check exception where the COFOG vintage lags (1995–96, 2023–24).
2. **Low, gap:** there are no households for 2020–2024, while population runs to 2024. ONS Families and Households has the UK series. The plan's one-source rule may argue for leaving the gap; if so, add a note.
3. **Low, source one-offs:** transfers jump in 2005 (BNFL liabilities, D99 8.3 bn) and 2022 (D99 20.9 bn). Sales jump in 2013 (APF transfers to HM Treasury as D42, 20.7 bn). These are real ESA recordings, but citizens may misread them. Consider page notes for these years.
4. **Low, wording:** change the note to say that Eurostat no longer publishes any UK government series (not only "after 2020"), so OECD is used for all years.

## National households (2026-12-18, bead w-zduz.3)

Households now come from the ONS for the whole series (owner): Families and households in the UK, sheet 5 (households by size, UK), the "All households" row under the "<year> Estimate" headers, thousands, April-June (LFS), read from the .xlsx linked on the dataset page (today `familiesandhouseholdsuk2025.xlsx`). It replaces Eurostat `lfst_hhnhtych` (2005-2019) and the 2005 estimate.

- Checked against the workbook: 2005 25,217, 2010 26,240, 2015 27,046, 2019 27,824, 2020 27,893, 2025 29,003 thousand, all as expected (the summary keeps 4 significant digits: 25,220,000 …).
- 2005-2025: 21 years, all counted, none estimated. Per household now works in 2020-2025 too.
- Break flagged in 2011 (ONS definition change); a country note says the ONS reweighted 2020 and 2021 for the pandemic. Population ÷ households stays between 2.38 and 2.42.
- Against the old Eurostat counts the ONS series is 3-4 % lower (2005: 26.31 against 25.22 million), a level difference of definition, not a trend.
