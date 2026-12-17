# Netherlands (NL): verification

Checked 2026-12-17 against the files built for w-zduz.1 (`sources/countries/NL.json`, the NL entry in `summary.json`, `detail/NL.json`). Plan: Eurostat (ESA 2010), general government (S13), consolidated.

## Sources checked

- Eurostat `gov_10a_main`, units PC_GDP and MIO_NAC (TR, TE, B9), last updated 2026-10-21:
  https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=NL&sector=S13&unit=PC_GDP&unit=MIO_NAC&na_item=TR&na_item=TE&na_item=B9
- CBS StatLine 85968NED "Overheidsfinanciën; kerncijfers" (ESA 2010, 1995–2025, modified 2026-09-23):
  - https://opendata.cbs.nl/ODataApi/odata/85968NED/TypedDataSet?$format=json&$select=Perioden,Overheidsinkomsten_1,Overheidsuitgaven_2,Overheidssaldo_3,Overheidsinkomsten_12,Overheidsuitgaven_13,Overheidssaldo_14
  - https://www.cbs.nl/nl-nl/cijfers/detail/85968NED
- CBS news on 2024 (the first estimate was corrected; the current table supersedes it): https://www.cbs.nl/nl-nl/erratum/2025/13/tekort-overheid-opgelopen-1-1-procent-bbp-over-2024
- Raw Eurostat responses in the fetch cache (`gov_10a_exp` in MIO_EUR and MIO_NAC, `lfst_hhnhtych`, `ilc_lvph01`, `demo_pjan`, `nama_10_gdp`, `prc_hicp_aind`).

## Compared figures (million EUR, % of GDP)

| Year | Item | Built (summary) | CBS 85968NED | Diff | Built % GDP | Eurostat % GDP | CBS % GDP |
|---|---|---:|---:|---:|---:|---:|---:|
| 2025 (p) | Revenue | 510,200 | 510,195 | 0 (rounding) | 43.6 | 43.6 | 43.6 |
| 2025 (p) | Spending | 529,090 | 529,090 | 0 | 45.2 | 45.2 | 45.2 |
| 2025 (p) | Balance | −18,895 | −18,895 | 0 | −1.6 | −1.6 | −1.6 |
| 2024 | Revenue | 489,400 | 489,402 | 0 | 43.9 | 43.9 | 43.9 |
| 2024 | Spending | 497,480 | 497,477 | 0 | 44.6 | 44.6 | 44.6 |
| 2024 | Balance | −8,075 | −8,075 | 0 | −0.7 | −0.7 | −0.7 |
| 2015 | Revenue | 303,560 | 303,558 | 0 | 43.4 | 43.4 | 43.4 |
| 2015 | Spending | 316,320 | 316,324 | 0 | 45.2 | 45.2 | 45.2 |
| 2015 | Balance | −12,766 | −12,766 | 0 | −1.8 | −1.8 | −1.8 |
| 1995 | Revenue | 159,610 | 152,021 | +5.0 % | 46.1 | 46.1 | 46.1 |
| 1995 | Spending | 189,840 | 180,812 | +5.0 % | 54.8 | 54.8 | 54.8 |
| 1995 | Balance | −30,229 | −28,791 | +5.0 % | −8.7 | −8.7 | −8.7 |

CBS and Eurostat MIO_NAC agree exactly for every year 1995–2025. From 1999 the built amounts match both exactly (differences are only the summary's rounding to 5 significant figures). Before 1999 the built amounts are ECU-based Eurostat MIO_EUR; the gap to the euro-fixed CBS series is +5.0 % (1995), +3.0 % (1996), −0.3 % (1997) and −0.7 % (1998). All % of GDP figures match, because `nama_10_gdp` MIO_EUR is on the same ECU basis.

2024: CBS first published a deficit of 1.1 % of GDP, then corrected it to 0.9 %; the September 2026 vintage used here shows 0.7 %. The build has the current vintage.

## Revenue groups and COFOG shares

Revenue shares (of total revenue), 1995 / 2015 / 2024:

- Income tax on people 15.5 / 18.2 / 22.5 %; corporate tax 6.6 / 6.0 / 9.8 %; VAT 13.0 / 14.7 / 16.1 % (VAT 2024 EUR 79.0 bn, plausible); other taxes 12.9 / 14.4 / 12.5 %.
- Social contributions 35.4 / 32.9 / 28.8 %: high, as expected for the Dutch system where social insurance (AOW, Zvw, Wlz, WW) is mostly financed by contributions. Note: income tax and the national-insurance premiums are levied jointly in the Netherlands; ESA splits them, so "income tax" looks lower than in Dutch budget presentations.
- Transfers about 1.2 % (NL is a net EU payer; small receipts are plausible). Sales and property income 15.4 % in 1995 falling to 9.0 % in 2024 (declining natural gas revenues from Groningen in D4, plausible).
- The groups sum to total revenue in every checked year.

COFOG L1 shares of spending, 1995 / 2015 / 2024:

- Social protection 35.0 / 38.0 / 37.3 %, health 8.5 / 16.8 / 16.3 %, education 9.3 / 11.5 / 11.5 %, general public services 16.7 / 10.6 / 9.3 % (interest falling from 10.1 % of spending to 1.6 %), economic affairs 9.3 / 9.7 / 9.9 %, defence 3.4 / 2.4 / 3.7 % (1.6 % of GDP in 2024, plausible for COFOG which excludes military pensions counted by NATO), housing 10.0 / 1.1 / 1.4 %.
- Housing 1995 (EUR 19.0 bn, 10 % of spending) and the 1995 balance of −8.7 % of GDP reflect the one-off 1995 "bruteringsoperatie" (settlement of social-housing loans with housing corporations), recorded as a capital transfer. Real and definitional, not an error; spending drops 10 % into 1996.
- Health jumps from EUR 29.5 bn (2005) to 38.8 bn (2006) and social contributions from 76.7 to 85.4 bn: the 2006 health insurance reform (Zvw) brought basic health insurance into general government. It is a real institutional change, not a data error, but it is not flagged.
- COFOG total (`gov_10a_exp` TOTAL) differs from TE by at most 0.2 % (2024: 498,516 vs 497,477), within tolerance. No COFOG for 2025 yet (expected).

## Gaps, flags, currency, denominators

- Revenue, spending and balance 1995–2025, no gaps; 2025 flagged provisional (p). L1 and L2 1995–2024, complete.
- Currency: euro since 1999 at NLG 2.20371; no redenomination. Pre-1999 conversion uses ECU market rates (see issue 1).
- Population (`demo_pjan`) 15.42 m (1995) to 18.04 m (2025): matches CBS orders of magnitude. GDP EUR 1,115 bn (2024), 1,171 bn (2025): plausible.
- HICP starts in 1996; 1995 has no price index, so 1995 cannot be shown in today's euros.
- Households: LFS `lfst_hhnhtych` 2006–2025 (real), 2005 estimated as population ÷ 2.3 (EU-SILC size, rounded to 0.1, so ±2 %). Average size 2.30 (2005) to 2.08 (2024), plausible (CBS reports about 2.1). Breaks flagged in 2006 and 2021; the 2021 LFS redesign raises households by 4.8 % (7.94 m to 8.32 m) in one year, which will show as a fall in per-household amounts. LFS counts about 8.6 m households in 2024 against about 8.2 m in the CBS register; definitional.

## Verdict

Totals match CBS and Eurostat exactly from 1999 to 2025, and all % of GDP figures match from 1995. Revenue groups and COFOG shares are plausible. Issues: the pipeline-wide pre-1999 ECU conversion (+5 % in 1995 for NL) and two unflagged real breaks (1995 housing one-off, 2006 health reform) that the page should explain to citizens.

## Issues

1. **Medium, pipeline (all euro members):** 1995–1998 amounts use Eurostat MIO_EUR (ECU market rates) instead of MIO_NAC (euro-fixed), which is what CBS publishes. NL 1995 is 5.0 % above CBS (1996 +3.0 %, 1997 −0.3 %, 1998 −0.7 %). % of GDP is unaffected; per-person and real-terms amounts are affected. Fix: use MIO_NAC / CP_MNAC for euro-area members.
2. **Low, notes:** add page notes for the 1995 housing-corporation settlement (brutering: housing 10 % of spending, deficit −8.7 % of GDP) and the 2006 health insurance reform (health and social contributions up about EUR 9 bn each).
3. **Low, gap:** no HICP for 1995, so 1995 has no real-terms value.
4. **Low, households:** the 2021 LFS break (+4.8 %) is flagged but will appear as a drop in per-household amounts; the 2005 estimate uses a household size rounded to 0.1.
