# Luxembourg (LU): verification

Checked 2026-12-17 against the files built for w-zduz.1 (`sources/countries/LU.json`, the LU entry in `summary.json`, `detail/LU.json`). Plan: Eurostat (ESA 2010), general government (S13), consolidated.

## Sources checked

- Eurostat `gov_10a_main`, units `PC_GDP`, `MIO_NAC` and `MIO_EUR` (TR, TE, B9), last updated 2026-10-21:
  https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=LU&sector=S13&unit=PC_GDP&unit=MIO_NAC&unit=MIO_EUR&na_item=TR&na_item=TE&na_item=B9
- Eurostat `gov_10a_exp`, COFOG TOTAL, na_item TE (2015, 2023, 2024), last updated 2026-10-21:
  https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_exp?geo=LU&sector=S13&unit=MIO_EUR&cofog99=TOTAL&na_item=TE
- STATEC (LUSTAT), table E3200 "Government revenue and expenditure (GFS presentation) - General government (S.13 - consolidated) (in millions EUR)", 1995–2025:
  - https://lustat.statec.lu/rest/data/LU1,DF_E3200,1.0/all
  - STATEC publishes no COFOG table in LUSTAT (searched the dataflow list for "function" and "COFOG"), so the functions were checked only against Eurostat.

## Compared figures (million EUR, % of GDP)

| Year | Item | Built (summary) | STATEC E3200 | Diff | Built % GDP | Eurostat % GDP |
|---|---|---:|---:|---:|---:|---:|
| 2025 | Revenue | 42,837 | 42,836.6 | 0 | 46.9 | 46.9 |
| 2025 | Spending | 44,441 | 44,440.7 | 0 | 48.7 | 48.7 |
| 2025 | Balance | −1,604.1 | −1,604.1 | 0 | −1.8 | −1.8 |
| 2024 | Revenue | 41,338 | 41,337.8 | 0 | 47.3 | 47.3 |
| 2024 | Spending | 40,824 | 40,824.4 | 0 | 46.8 | 46.8 |
| 2024 | Balance | 513.4 | 513.4 | 0 | 0.6 | 0.6 |
| 2015 | Revenue | 22,783 | 22,783.1 | 0 | 42.1 | 42.1 |
| 2015 | Spending | 22,141 | 22,141.3 | 0 | 40.9 | 40.9 |
| 2015 | Balance | 641.8 | 641.8 | 0 | 1.2 | 1.2 |
| 1995 | Revenue | 7,049.2 | 6,736.8 | **+4.6 %** | 44.2 | 44.2 |
| 1995 | Spending | 6,577.9 | 6,286.3 | **+4.6 %** | 41.3 | 41.3 |
| 1995 | Balance | 471.4 | 450.5 | **+4.6 %** | 3.0 | 3.0 |

STATEC E3200 equals Eurostat `gov_10a_main` MIO_NAC to the last digit in every year, so there is no definitional national-vs-international difference: STATEC compiles the ESA 2010 figures that Eurostat publishes. From 1999 the built figures match both. For 1995–1998 the build uses Eurostat MIO_EUR (ECU at market rates) instead of MIO_NAC (francs converted at the irrevocable 40.3399 LUF per EUR): built vs national revenue is +4.6 % in 1995, +2.6 % in 1996 (7,326.3 vs 7,137.2) and −0.7 % in 1998 (8,075.0 vs 8,131.2). % of GDP is unaffected because the GDP denominator is also MIO_EUR (issue 1).

## Plausibility

- **Revenue groups, 2024 (share of revenue):** social contributions 25.4 %, income tax on people 24.7 %, VAT 13.9 % (6.6 % of GDP), other taxes 13.0 %, corporate tax 12.9 % (6.1 % of GDP), sales 9.4 %, transfers 0.8 %. The groups sum to total revenue in every year. All plausible for Luxembourg: corporate tax is very high by EU standards (financial sector and holding companies), and VAT per GDP is high despite low rates because of fuel and tobacco sales to non-residents. The 2015 fall in VAT (3,681 to 2,981) is real: from 1 January 2015 VAT on e-services is due in the customer's country (MOSS), which removed most of the e-commerce VAT that Luxembourg had collected. The split of income taxes comes straight from `gov_10a_main` (`D51A_C1REC`/`D51B_C2REC`) and equals `gov_10a_taxag`.
- **COFOG L1, 2024 (share of spending, functions summed):** social protection 42.5 % (old age `GF1002` 9.0 bn is 22 % of spending; the large family-benefits line `GF1004` 3.1 bn reflects family allowances also paid to cross-border workers' children), economic affairs 12.6 %, general public services 11.9 %, health 12.0 %, education 10.6 %, recreation 2.8 %, public order 2.7 %, environment 2.2 %, defence 1.4 % (0.66 % of GDP, rising to about 1.0 % of GDP in 2025, 925 m, in line with the NATO spending path), housing 1.2 %. All plausible. Health is relatively low because most health care is financed through social security as reimbursements (still under GF07) and GDP per resident is high.
- **L1 vs total spending:** the functions sum to `gov_10a_exp`'s own TOTAL, which is 1–2 % below TE in `gov_10a_main` from 2009 onwards (2015: 21,861.4 vs 22,141.3; 2023: 38,092.8 vs 38,868; 2024: 40,370.1 vs 40,824.4). `gov_10a_exp`'s own TE row for TOTAL gives the same lower figure, and both tables carry the same update date (2026-10-21), so this is a gap inside Eurostat's LU data, not a pipeline error. It is already covered by the `SUM_CHECK_EXCEPTIONS` entry for LU 2009–25. Before 2009 the two agree within 0.3 %.
- **COFOG 2025** is published for LU (Luxembourg transmits it early), so L1 and L2 run to 2025, as the report states.

## Gaps, flags, currency, denominators

- **Currency:** the euro since 1999 (LUF 40.3399 per EUR, at par with BEF). No redenomination inside the series. See issue 1 for 1995–1998.
- **Flags:** none on the money series. GDP 2024–2025 are provisional (`p`). Population has breaks (`b`) in 2012 and 2017, households in 2007, 2009, 2015 and 2021; all are passed through.
- **Households:** counted (`lfst_hhnhtych`) from 2006, estimated 2003–2005 as population ÷ EU-SILC household size (2.5). The estimate (184.5 k in 2005) joins the counted 187.1 k in 2006 smoothly. Average size falls from 2.51 (2006) to 2.37 (2024), which is plausible. 1995–2002 have no households.
- **Population:** 406 k (1995) to 682 k (2025), as expected (fast growth from immigration). **GDP:** 87.3 bn EUR in 2024, as expected.
- **HICP** starts in 1996, so 1995 cannot be shown in today's euros. **Price level** ends in 2024, so 2025 has no PPS.
- **Per-person reading:** about 47 % of people employed in Luxembourg live abroad. They pay income tax and social contributions in Luxembourg and receive part of its benefits (pensions, family allowances), but are not in the resident population. Per-person and per-household amounts are therefore high compared with other countries, and % of GDP is lower than per-resident figures suggest (GDP includes cross-border workers' output). This is real, not an error, but a citizen reading the page could misread it (issue 2).

## Verdict

From 1999 the totals match STATEC and Eurostat exactly, and % of GDP matches Eurostat in every checked year. Revenue groups and COFOG shares are plausible. There is one pipeline issue shared with the other euro members: 1995–1998 amounts are ECU-based MIO_EUR rather than euro-fixed, 4.6 % above STATEC in 1995. The COFOG total being 1–2 % below TE is a known Eurostat inconsistency already covered by an exception.

## Issues

1. **Medium, pipeline:** euro-area amounts before euro adoption use Eurostat MIO_EUR (ECU at market rates) instead of MIO_NAC (euro-fixed). For LU 1995 revenue, spending and balance are 4.6 % above STATEC (+2.6 % in 1996, −0.7 % in 1998). The fetch already downloads `gov_10a_exp` in MIO_NAC for LU, but the build uses MIO_EUR; `gov_10a_main` is fetched in MIO_EUR only. Fix: for euro-area members, use MIO_NAC for `gov_10a_main`, `gov_10a_exp`, `gov_10a_taxag` and CP_MNAC for GDP (equal to EUR from adoption onwards). Same as AT issue 1.
2. **Low, other:** per-person amounts for LU are inflated relative to other countries by cross-border workers (taxed and partly paid benefits in LU, not counted in its population). Consider a page note for LU.
3. **Low, source:** COFOG total in `gov_10a_exp` is 1–2 % below TE in `gov_10a_main` for 2009–2025, so the functions sum to less than total spending. Already covered by `SUM_CHECK_EXCEPTIONS`; the page should not present the functions as summing to total spending for LU.
