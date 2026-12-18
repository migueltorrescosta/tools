# Government finances: verification index

Each country's data was checked on 2026-12-17 against its national statistics office or ministry of finance and against the publisher's own ratios to GDP. The checks are in `verification/<ISO2>.md`. Four checks ran across all countries: overlap (the same country from IMF GFS and from ESA), time series, units and mapping. Fixes from those checks are in `src/lib/government-finances/build.ts` and `scripts/government-finances/fetch.ts`, and the method is in `docs/government-finances.md`.

Verdicts: **OK** means the totals match the national source, with differences only from vintage or definition. **OK, notes** means the data is right and the page needs notes, which are now in the data. **Fixed** means the data had an error that the build now corrects or leaves out. **Open** means something remains to decide, listed in the last column.

## Cross-country changes after verification

- **Real terms:** today's euros used to apply each country's own HICP to amounts converted at each year's exchange rate. Depreciation (TR, UA, BY, HU) and appreciation (CH) were counted as real change, and for euro members before adoption, so were ECU-era moves (SI +55 % in 1995). The fix is the `prices` series, the CPI divided by national currency per EUR, so amounts are deflated in national currency. Over 2008 to 2025, TR spending goes from −87 % to ×3.0 in real terms and CH from ×2.5 to ×1.45.
- **Pre-euro amounts:** euro members' years before adoption stay at market rates (Eurostat MIO_EUR, ECU before 1999), so nominal amounts are comparable across countries within a year. Five country checks asked for euro-fixed MIO_NAC instead. Real terms now follow the national euro series (see above), and a method note explains the gap in nominal amounts.
- **IMF transfers:** the IMF publishes no G144 anywhere. It is now derived from G14's parts (G141, G142, G143, G145), so non-grant transfers no longer count as sales. RS 2019: transfers 574 → 2,966 M EUR. TR 2023: 1,077 → 52,465.
- **Households:** estimates (population ÷ EU-SILC size, rounded to 0.1) now use a 3-year mean of the size and are scaled to the nearest survey count. This removes the 6-14 % steps when the series switches from estimates to counts (DK, BG, PL, LT, MT, GR, AT, FR, HU, NO). A `b` flag is added wherever the population or the average household size moves by more than 5 % in a year (CZ 2023, SK 2023, LT 2008, SE 2015 and the 2021 breaks).
- **Flags and notes:** IMF provisional and estimated values and changes of recording basis (cash or accrual) are now flagged, and cash-basis years get a note. Country notes, method notes, overrides and sum-check exceptions are now page notes.
- **Derived notes (review of PR #101):** functions are now checked against their own source's COFOG total (`gov_10a_exp` TOTAL, OECD Table 11, IMF `TOTOUT`), and where that total differs from total spending a generated note gives the years, replacing the listed COFOG-vs-TE exceptions (HR, CZ, EE, LT, LU, CH, LV, UK, UA, XK, part of BY). The only listed exceptions left are AL 2007-10 and BY 2004-06 (functions against `TOTOUT`) and SM 2003 (economic affairs groups above the function). LV's functions match Eurostat's COFOG total, so its gap with TE (2018, 2022-23) is now a generated note. IMF years where only some groups of a function are published are detected from the data (GE, MD, UA, AL, BY, SM, RS, as listed before). Coverage notes ("published for fewer years"), the LI non-tax revenue (now in sales, so LI revenue groups add up) and the break notes (`BREAKS`, one entry per flag and note) are generated too.
- **Code review of the pipeline:** `prices` is 100 in a stated base year (`denominators.pricesBase`, 2024 for UA, BY, SM, AD, MK, BA and LI and 2022 for RS, whose prices end before the last year), and today's euros = value × 100 / prices[y]. No country shows revenue groups in a year without total revenue, so LI's OECD taxes for 1998-2010 are gone. Rules with no effect on today's data, each with a spec case: a split is unpublished only when published as 0 (either way round), an override's left-out split moves to Other taxes even where Other taxes is null, a missing D91REC counts as zero in Eurostat transfers, and flags come from the series that supplied each year's value (IMF expense-only and outlay years, the EDP balance, IMF COFOG codes sharing a group, the `gov_10a_taxag` fallback).
- **Labels:** "EU funds and other transfers" is now "Grants and transfers received", because it also holds the Apple recovery (IE 2024), wartime foreign grants (UA) and non-EU countries' transfers.
- **Revenue layers and spending by type (December 18, bead w-zduz.2):** the detail files gained revenue bases and items and spending by function × economic type (method in `docs/government-finances.md`, "Revenue layers" and "Spending by type"). They were not checked against national sources; the spec checks that they add up to the summary's revenue, groups and functions, which were. The summary did not change.
- **National households and LI (December 18, bead w-zduz.3):** households for UK (ONS, whole series 2005-2025), GE, MD, UA, BY, AD, SM and LI come from national statistics offices (method in `docs/government-finances.md`, "National households"); register counts are flagged `d`. LI's revenue, spending, functions and types come from the national Finanzstatistik (unconsolidated, owner's choice) instead of IMF WEO totals. Each country's file has a section on the check.
- **Sources:** `gov_10a_taxag` is listed only where it fills a value (AT, CH, ES, FI, IE, NO, PL, SI). Duplicate source keys are removed. WEO years are cut at `LATEST_ACTUAL_ANNUAL_DATA`. Each `api` template in `sources.json` is now the exact query the fetch sends (built from the same definitions, checked by the spec), with `{currency}` for exchange rates.

## Countries

| Country | Plan | Verdict | Changed after verification | Still open |
| --- | --- | --- | --- | --- |
| [AT](verification/AT.md) | Eurostat | OK, notes | Real terms pre-1999; 1997 reclassification note and flag; household splice | |
| [BE](verification/BE.md) | Eurostat | OK | Real terms pre-1999; household splice | |
| [BG](verification/BG.md) | Eurostat | OK, notes | Currency EUR (euro since 2026); 2007 aid note; household splice | 2015 survey spike (flagged by the 5 % rule) |
| [HR](verification/HR.md) | Eurostat | OK, notes | VAT 1998 note and flag; back-calculation note | |
| [CY](verification/CY.md) | Eurostat | OK, notes | Bank support and GESY notes | Cause of the 2023 pension and contributions one-off not confirmed |
| [CZ](verification/CZ.md) | Eurostat | OK, notes | 2023 household break flagged; 2003 transfer note; COFOG vs TE note | |
| [DK](verification/DK.md) | Eurostat | Fixed | 2024-25 revenue and balance from the EDP notification, flagged `d`; groups hidden for those years; household splice | Household source: LFS 2021 break against the national register |
| [EE](verification/EE.md) | Eurostat | OK, notes | Negative environment 2010-11 note; 2000 census note; real terms pre-1999 | |
| [FI](verification/FI.md) | Eurostat | OK | Real terms pre-1999; household splice | |
| [FR](verification/FR.md) | Eurostat | OK, notes | CSG note; 2014 overseas households break flagged and noted; household splice | Households 2006-13 cover metropolitan France only (not rescaled) |
| [DE](verification/DE.md) | Eurostat | OK, notes | Treuhand 1995 note; real terms pre-1999 | |
| [GR](verification/GR.md) | Eurostat | OK, notes | Bank recapitalisation note; real terms pre-2001; household splice | LFS 2021 break (flagged) |
| [HU](verification/HU.md) | Eurostat | OK | Household splice; real terms in HUF | |
| [IE](verification/IE.md) | Eurostat | OK, notes | GDP 2015 break flagged; GNI* note; Apple 2024 note; transfers label | GNI* as an alternative denominator; LFS households below SILC and census |
| [IT](verification/IT.md) | Eurostat | OK, notes | IRAP 1998 note and flags; Superbonus note; real terms pre-1999 | |
| [LV](verification/LV.md) | Eurostat | OK | COFOG exception reworded as an older vintage | Re-check COFOG at the next Eurostat release |
| [LT](verification/LT.md) | Eurostat | OK, notes | 1997 restitution note; real terms pre-2015 in fixed euros (peg distortion removed); household splice | |
| [LU](verification/LU.md) | Eurostat | OK, notes | Cross-border workers note; COFOG vs TE note | |
| [MT](verification/MT.md) | Eurostat | OK | Real terms pre-2008; household splice | 2024 corporate tax jump not explained nationally |
| [NL](verification/NL.md) | Eurostat | OK, notes | 1995 housing and 2006 Zvw notes and flags | |
| [PL](verification/PL.md) | Eurostat | OK, notes | 1996 transfer note; household splice; taxag fallback documented | Population concept (Eurostat usual residents vs GUS) |
| [PT](verification/PT.md) | Eurostat | OK | Real terms pre-1999; household splice | |
| [RO](verification/RO.md) | Eurostat | OK, notes | Census break and repeated household count notes | |
| [SK](verification/SK.md) | Eurostat | OK, notes | 2023 household break flagged; COFOG from 2010 note; 2013 reclassification flag; 2023 donation note | |
| [SI](verification/SI.md) | Eurostat | Fixed | Real terms pre-2007 now in fixed euros (the double counting of tolar inflation is removed); VAT 1999 note and flag; 1995 one-off note | |
| [ES](verification/ES.md) | Eurostat | OK, notes | Hospital vs outpatient before 2001 note and flag; household splice | |
| [SE](verification/SE.md) | Eurostat | OK, notes | Payroll fees note and 1998 flag; 5 % household breaks flagged | Household source: LFS swings against the SCB register |
| [NO](verification/NO.md) | Eurostat | Fixed | Estimates spliced to the 2021 count (were 6-16 % high); oil fund note; transfers label | |
| [IS](verification/IS.md) | Eurostat | OK, notes | Smoothed household size; 2016, 2008 and 2024 population notes | No households after 2020 |
| [CH](verification/CH.md) | Eurostat | Fixed | Real terms in CHF (appreciation no longer counts as growth); SILC 2014 break passed through; health insurance note; transfers label | HICP before 2005 |
| [UK](verification/UK.md) | OECD | Fixed | Spending and balance from Table 12 (OTE, B9), the same vintage as revenue; 2025 now complete; COFOG exceptions; source note reworded; households from the ONS for 2005-2025, 2011 break | |
| [TR](verification/TR.md) | IMF | Fixed | Real terms in TRY; G144 derived; 2014 sub-functions left out; 2018 survivors flag; notes | |
| [GE](verification/GE.md) | IMF | Fixed | Population from Eurostat (WEO 2024 census break); WEO latest-actual cut; negative economic affairs and 2008 social tax notes and flags; households from the IHS size and the 2014 census, 2014 break | Population 2013 missing in Eurostat (so no households that year) |
| [MD](verification/MD.md) | IMF | Fixed | Population from WEO (Eurostat break in 2014); 2002 spending from TOTOUT, flagged `d`; health classification note and flag; households from the HBS size, 2014 break | No households in 2025 (WEO population ends in 2024) |
| [UA](verification/UA.md) | IMF | Fixed | IMF provisional flags; cash basis note; 2011 functions left out; territory note; population ends in 2022 (WEO later years are estimates); households from survey counts and sizes, 2014 break | No households after 2022 |
| [AL](verification/AL.md) | IMF | OK, notes | Cash/accrual breaks flagged (2011, 2025) and noted; 2016 income tax note; 2009 COFOG note; smoothed household size | |
| [BY](verification/BY.md) | IMF | OK, notes | Health and social protection classification note; 2014-15 flags; source key deduplicated; households from the UN DESA size | |
| [XK](verification/XK.md) | IMF | Fixed | 2019 functions (a copy of 2017) left out; GF0107 2022 left out; interest-only sub-functions without a function dropped; 2022, population and classification notes | Households only in 2018 |
| [SM](verification/SM.md) | IMF | Fixed | VAT left out (no VAT); unsplit income tax before 2021 treated as unpublished; 2008-18 spending is expense only, flagged `d`, with no balance; households from the register counts | |
| [AD](verification/AD.md) | IMF | OK, notes | Consolidation note; household note reworded; transfers now include the G144 residual; households from Estadística de llars 2021-2025 | |
| [RS](verification/RS.md) | IMF | Fixed | 2013 coverage break flagged and noted; negative grants note; G144 derived | |
| [MK](verification/MK.md) | IMF | Fixed | Population and GDP from WEO; 2008-12 gap and no-COFOG note; lone GF0107 dropped | |
| [BA](verification/BA.md) | IMF | Fixed | VAT left out (the IMF series holds all indirect taxes); income tax 2005-08 left out; no-COFOG note; lone GF0107 dropped | |
| [ME](verification/ME.md) | WEO | OK, notes | Totals-only note; pre-independence note | |
| [LI](verification/LI.md) | Finanzstatistik + OECD | OK, notes | National Finanzstatistik from 2011 (unconsolidated, owner's choice, with the internal transfers in a note), COFOG functions, types and revenue bases; households from census and register; one-off notes | |
| [MC](verification/MC.md) | none | OK | | |
| [VA](verification/VA.md) | none | OK | | |

## Cross-checks

- **Overlap (IMF GFS vs ESA for PT, DE, PL, SE, CH, NO, UK):** tax groups agree within about 1 % and COFOG level 1 matches, except NO health against social protection (long-term care). GFSM revenue and spending run 1-3 % below ESA, with sales 13-25 % lower and the same balance. This is now a method note. Before the G144 fix, transfers were 46-98 % too low. With G144 derived they agree within −8 to +16 %. The IMF UK series was rejected: its social contributions are 18 % low and its balance twice the deficit.
- **Time series:** unflagged breaks are now flagged or noted (RS 2013, GE 2008, BY 2014-15, XK 2020 and 2023, IE 2015, CZ, SK and LT households). Gaps now show as gaps with a note (MK 2008-12, AL 2009, SM, DK 2024-25). The UA 2011 and XK 2019 function breakdowns are left out.
- **Units:** real terms fixed (`prices`). Household breaks are flagged and the estimates spliced. Population breaks are flagged at 5 %, and MD, MK and GE take the consistent source. The price level index ends in 2024 everywhere, and 2025 stays without PPS. Denominators are trimmed to the years with money data, so the RS GDP from before 2001 no longer appears.
- **Mapping:** the IMF G144 is derived. GF0712 is mapped to GF0701 explicitly. SM and BA VAT and the SM income-tax split are fixed. Notes cover NO property income, SE payroll fees and CH health insurance. Fines (ESA D75 in transfers, GFSM G143 in sales) and D39 subsidies stay where they are, documented as small (D39 is under 0.4 % of revenue).
