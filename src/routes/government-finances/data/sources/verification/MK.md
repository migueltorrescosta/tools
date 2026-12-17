# MK (North Macedonia): verification

Checked 2026-12-17 against `sources/countries/MK.json` (IMF GFS, GFSM 2014, `GFS_SOO` sector S13, national currency), `summary.json` and `detail/MK.json`. Raw IMF and Eurostat responses were read from the fetch cache, with no re-fetch.

## Sources checked

- IMF GFS `GFS_SOO`, MKD, S13, XDC (cached): revenue `G1`, expense `G2`, net acquisition of nonfinancial assets `G31`, `G2M`, `GNLB`, taxes `G1111`, `G1112`, `G11411`, `G11`, `G12`, `G13`, `G14`. Data exists for 2006, 2007 and 2013–2024 only.
- IMF GFS `GFS_COFOG`, MKD, S13 (cached): 81 series. Only `GF0170` (public debt transactions) has values, for 2006 and 2007.
- IMF WEO, October 2026 vintage (`COUNTRY_UPDATE_DATE` 9/26/2026; cached): `NGDP`, `LP`.
- Eurostat `gov_10a_main` and `gov_10dd_edpt1` with geo=MK (live API, 2026-12-17): both empty, so Eurostat publishes no ESA government finance data for MK.
- Ministry of Finance outturn for 2024, as reported by MIA: https://mia.mk/story/2024-budget-implemented-according-to-plan-2025-starts-with-liquid-and-stable-finances-ministry
- State Audit Office summary (2024 central budget deficit 4.4 % of GDP, 4.8 % in 2023): https://dzr.mk/en/node/4628
- IMF 2025 Article IV statement (2024 deficit 4.4 % of GDP): https://www.imf.org/en/News/Articles/2025/02/26/cs-northmacedonia-2025
- Eurostat `demo_pjan`, `nama_10_gdp`, `lfst_hhnhtych`, `ilc_lvph01`, `ert_bil_eur_a`, `prc_hicp_aind` (cached).

## Totals compared

Repo values are in MKD millions from the source file. "% WEO GDP" divides by IMF WEO `NGDP`, which is the GDP level the Ministry of Finance and the IMF use. "% page GDP" divides the repo's EUR value by Eurostat `nama_10_gdp`, which is the denominator the page uses.

| Year | Item | Repo, MIO_MKD | Repo, MIO_EUR | % WEO GDP | % page GDP | National (MoF, central budget, cash) |
|---|---|---:|---:|---:|---:|---|
| 2024 | Revenue | 316,199 | 5,140.1 | 32.8 | 30.6 | 306.3 bn MKD |
| 2024 | Spending | 359,843 | 5,849.5 | 37.3 | 34.9 | 348.5 bn MKD |
| 2024 | Balance | −43,644 | −709.5 | −4.53 | −4.23 | about −42.2 bn MKD, −4.4 % |
| 2015 | Revenue | 166,162 | 2,697.0 | 29.7 | 29.7 | |
| 2015 | Spending | 185,907 | 3,017.4 | 33.3 | 33.3 | |
| 2015 | Balance | −19,745 | −320.5 | −3.53 | −3.53 | −3.5 % (budget outturn) |
| 2006 | Revenue | 109,212 | 1,784.8 | 32.6 | 32.6 | |
| 2006 | Spending | 109,864 | 1,795.5 | 32.8 | 32.8 | |
| 2006 | Balance | −652 | −10.7 | −0.19 | −0.19 | central budget about −0.5 % |

- **2024:** the IMF general government figures are about 3 % above the MoF central budget. The difference is definitional. GFS S13 consolidates local government and extra-budgetary funds, and it records capital spending as net acquisition of nonfinancial assets (`G2M` = `G2` + `G31`, and the identity holds exactly). Both deficits are about 4.4–4.5 % of the WEO GDP level.
- **2015:** the balance matches the national outturn of 3.5 % of GDP.
- **Earliest year:** IMF's 2006 balance is a little smaller than the national central budget figure. Sources for 2006 disagree by a few tenths of a point, so this is consistent.
- **Identities:** the balance equals G1 − G2M in every year, to within 0.1 million. The revenue groups add up to G1.

## Plausibility of the shares, 2024

- **Revenue:**

  | Group | Share of revenue |
  |---|---:|
  | Social contributions | 32.1 % |
  | VAT | 25.7 % |
  | Other taxes (excises, customs, property) | 18.7 % |
  | Income tax on people (flat 10 %) | 10.6 % |
  | Corporate tax (10 %) | 6.3 % |
  | Sales and property income | 5.7 % |
  | Grants | 0.9 % |

  This is a typical Western Balkan mix with heavy reliance on VAT and contributions. Corporate tax more than doubles from 2014 to 2015 (5.2 bn to 11.9 bn MKD). That fits the end of the exemption for reinvested profit. G1113 (unallocable income tax) is 0, so no money is hidden there.
- **Spending by function:** IMF publishes no COFOG for MK. The only value is `GF0170` for 2006–07 (3.1 bn and 2.9 bn MKD, mapped to GF0107 public debt transactions, about 2.9 % and 2.4 % of spending). Without a level-1 total, the page would show debt interest as the only sub-function. Pensions, defence and other shares cannot be checked.
- **Magnitudes:** revenue at 29–33 % of GDP and spending at 33–38 % (37.7 % in the COVID year 2020) fit IMF Article IV figures for North Macedonia.

## Currency, denominators, gaps

- **Gap 2008–2012:** IMF `GFS_SOO` has no observations for 2008–2012, so the series breaks after 2007. Neither the source file nor the summary carries a note about it.
- **Currency:** the denar has been stable at about 61.2–61.7 per EUR (`ert_bil_eur_a`) throughout. The 1993 redenomination falls before the data starts. The EUR conversion checks out, for example 2024: 316,199 / 61.5165 = 5,140.1.
- **GDP:** Eurostat `nama_10_gdp` (flag `b` from 2018) is above WEO `NGDP` from 2018 on.

  | Year | Eurostat above WEO |
  |---|---:|
  | 2018 | +1.5 % |
  | 2020 | +3.1 % |
  | 2022 | +6.6 % |
  | 2024 | +7.0 % (1,031.7 bn against 964.1 bn MKD) |

  Up to 2017 the two series are identical. As a result, the page's ratios to GDP for 2018–2024 are up to 7 % lower than the national and IMF ratios: a 4.2 % deficit against 4.4–4.5 %.
- **Population:** Eurostat `demo_pjan` was not revised back for the 2021 census. It shows 2,068,808 people in 2021 and 1,837,114 in 2022, a fall of 11.2 % flagged `b`. IMF WEO `LP` is revised back and declines smoothly (2015: 1,912,430 against Eurostat's 2,069,172). On the page, per-person values for every year before 2022 are about 8–12 % too low, and they jump about 12 % from 2021 to 2022.
- **Households:** LFS `lfst_hhnhtych` covers 2006–2025 with real values, none estimated. There is a break in 2021 (flagged). The average size is 3.79 in 2006 and 3.07 in 2024, against 3.8 (2010) and 3.0 (2024) in `ilc_lvph01`. Plausible. Before 2022, though, the size is computed from the unrevised population, so it is overstated.
- **HICP:** carries flag `d` in every year (definition differs), which is expected for a candidate country. PLI covers 1997–2024.

## Verdict

The money totals match the national outturns once the definitional differences are allowed for: general government against central budget, and accrual against cash. There are four issues:

- The 2008–2012 gap has no note.
- COFOG is effectively absent.
- The population break at 2022 makes per-person figures wrong before 2022.
- The page's GDP is up to 7 % higher than the GDP behind the official ratios.
