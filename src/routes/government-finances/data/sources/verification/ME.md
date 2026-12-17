# Montenegro (ME): verification

Checked 2026-12-17 against the files built for w-zduz.1: `sources/countries/ME.json`, the ME entry in `summary.json` and `detail/ME.json`. The plan is `weo`, which gives IMF World Economic Outlook general government totals only (GGR, GGX, GGXCNL), 2002–2024, in EUR.

## Sources checked

- IMF GFS, probed for every sector (not only S13):
  - https://api.imf.org/external/sdmx/2.1/data/IMF.STA,GFS_SOO/MNE...G1_T+G2M_T+GNLB_T.XDC.A?startPeriod=1995
  - https://api.imf.org/external/sdmx/2.1/data/IMF.STA,GFS_COFOG/MNE...TOTOUT_T+GF10_T.XDC.A?startPeriod=1995
  - Result: GFS_SOO has budgetary central government only (S1311B), 2013–2015. Every S13, S1311, S1313 and S1314 series is empty, and so is every GFS_COFOG series. IMF GFS therefore cannot give general government groups or functions, which confirms the `weo` plan.
- Eurostat `gov_10a_main` and `gov_10dd_edpt1` with `geo=ME`: no values. Montenegro does not transmit ESA government finance data.
- European Commission assessment of Montenegro's Economic Reform Programme 2026–2028 (Council doc ST 8124/26), Table 3 (2024 outturn, national general government, Ministry of Finance consolidated basis): https://data.consilium.europa.eu/doc/document/ST-8124-2026-INIT/en/pdf
- Ministry of Finance, 2024 budget outturn as reported: a cash deficit of EUR 247.5 M (3.3 % of GDP), or EUR 258.8 M (3.5 %) adjusted for arrears. IMF 2025 Article IV, concluding statement: general government deficit 2.9 % of GDP in 2024. https://www.imf.org/en/News/Articles/2025/09/25/cs-montenegro-staff-concluding-statement-of-the-2025-article-iv-mission
- Montenegro Economic Forecast, Spring 2016: "At the end of 2015, the general government deficit surged above 8% of GDP". https://senat.me/wp-content/uploads/Montenegro-Economic-Forecast-Spring-2016.pdf
- Eurostat `demo_pjan` (ME, 2018–2025), which shows the 2024 jump, re-fetched with flags.

## Compared figures

GDP is WEO NGDP, which equals Eurostat `nama_10_gdp` B1GQ to the rounding for 2006–2024.

| Year | Item | Built (EUR M) | Built % GDP | National / other | Diff |
|---|---|---:|---:|---|---|
| 2024 | Revenue | 3,161.1 | 41.4 | ERP 41.7 % | −0.3 pp |
| 2024 | Spending | 3,410.5 | 44.6 | ERP 45.0 % | −0.4 pp |
| 2024 | Balance | −249.4 | −3.3 | ERP −3.3 %; MoF cash −247.5 M (−3.3 %); IMF 2025 Art. IV −2.9 % | 0 pp vs MoF |
| 2015 | Revenue | 1,524.5 | 42.2 | IMF GFS S1311B 1,318.8 M (central budget only) | coverage |
| 2015 | Spending | 1,827.0 | 50.5 | IMF GFS S1311B 1,593.6 M (central budget only) | coverage |
| 2015 | Balance | −302.5 | −8.4 | "above 8 % of GDP" (Spring 2016 forecast); S1311B −274.9 M | consistent |
| 2002 | Revenue | 483.6 | 36.1 | no national general government series found | unverified |
| 2002 | Spending | 503.0 | 37.5 | none found | unverified |
| 2002 | Balance | −19.3 | −1.4 | none found | unverified |

The balance equals revenue minus spending in every year, to within 0.01.

2024: the gaps of 0.3–0.4 pp are definitional. The ERP and Ministry of Finance figures are the national consolidated public spending (GFSM 1986, cash basis), while WEO is IMF staff's GFSM 2014 general government presentation. The two balances agree. The IMF's later −2.9 % is a revision after WEO's October 2026 vintage was frozen, or a different treatment of arrears. 2015: the general government is larger than the central budget, as expected, and the deficit matches the national "above 8 %" (the Bar–Boljare highway).

## Plausibility

- **Revenue groups and COFOG functions:** none exist for ME (0/7 groups, no L1 or L2), so shares cannot be checked. No international source publishes them on a general government basis (see above). The national consolidated public spending tables have an economic classification only, and they count only as a note under the plan.
- **Totals:** revenue of 39–45 % of GDP and spending of 43–47 % are typical for Montenegro. The peaks are plausible: the 2007 surplus (+3.5 %, the property boom), the 2009 crisis (−7.2 %), 2015 highway spending (−8.4 %), 2020 COVID-19 (−11.2 %, spending 56 % of GDP) and the 2023 surplus (+0.6 %, one-off revenues). The 2022 fall in revenue to 39.0 % matches the "Europe Now" halving of health contributions.
- **2005 to 2006:** revenue rises from 36.8 % to 45.3 % of GDP (+47 % in nominal terms) and spending from 38.2 % to 44.9 %. The 2002–2005 values are carried at three decimals, unlike the later years, which suggests a different, older data vintage. Part of the rise is the 2006–07 boom, but a coverage break at independence (2006) cannot be ruled out, and no national series was found to confirm it (issue 3).

## Gaps, flags, currency, denominators

- **Currency:** the euro has been used unilaterally since 1 January 2002 (the Deutsche Mark before that), and money data start in 2002, so no conversion is needed. The rate is 1. GDP for 2000–2001 (WEO) is already in EUR.
- **Gaps:** no money before 2002. 2025 is left out (WEO projection), although the ERP assessment gives an outturn (revenue 41.1 %, spending 45.4 %).
- **Population:** Eurostat `demo_pjan`, 603 k (2000) to 623 k (2025). It jumps 1.1 % from 2023 (616,695) to 2024 (623,680), because the 2023 census results enter only from 2024 and earlier years are not revised. Eurostat sets no flag. WEO LP is smoother (623.5 k in 2023).
- **Households:** counted (Eurostat LFS `lfst_hhnhtych`) for 2011–2025, none estimated. The average size is 3.19 (2011), which matches the 2011 census (about 3.2), and 2.93 (2024). There is a break in 2019 (191.8 k to 213.8 k, flag `b`, passed through). 2022–2025 are all exactly 212.8 k, which looks like a carried value, but it comes from the source. No households for 2002–2010, so the per-household view starts in 2011.
- **GDP:** EUR 7.6 bn (2024), as expected. **HICP:** taken from WEO PCPI, which covers the high-inflation years 1999–2002.
- **Notes:** the summary note says "Revenue is not broken down into transfers and sales." ME has no revenue breakdown at all and no spending by function, so the note understates the gap (issue 1).

## Verdict

The totals match the national 2024 figures and the 2015 deficit, within definitional differences (GFSM 1986 cash basis nationally, WEO GFSM 2014). The currency and denominators are correct. There is no breakdown, because no international general government source publishes one for ME. The issues are a misleading note, the unflagged 2024 population break, and an unverified 2005/06 jump.

## Issues

1. **Low, pipeline:** the generic note "Revenue is not broken down into transfers and sales" (`build.ts`, around line 604) is emitted for ME, which has no revenue groups at all and no functions. Fix: when every revenue group is empty, write "Only totals are published: revenue is not broken down by type and spending not by function", and keep the transfers and sales note for LI.
2. **Low, source break:** Eurostat population jumps 1.1 % in 2024 (census 2023, earlier years not revised) with no flag, so per-person amounts drop by about 1 % from 2023 to 2024. Fix: add a page note for ME 2024, or a `b` flag.
3. **Low, other:** 2002–2005 WEO totals (older vintage) sit 8 pp of GDP below 2006, and there is no national series to confirm continuity at independence. Fix: add a note that 2002–2005 come from an older IMF series and may not be comparable with 2006 onwards, or start ME at 2006.
4. **Low, gap:** no revenue groups and no COFOG functions exist from IMF GFS (only S1311B 2013–2015) or Eurostat. This is inherent to the sources. The Ministry of Finance's consolidated public spending (economic classification, cash basis) is the only breakdown, and under the plan it counts as a note, not data.
