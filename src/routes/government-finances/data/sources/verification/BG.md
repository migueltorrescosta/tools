# BG (Bulgaria): verification

Checked 2026-12-17 against the source file `sources/countries/BG.json` (Eurostat ESA 2010, `gov_10a_main` updated 2026-10-21), `summary.json` and `detail/BG.json`.

## Sources checked

- Eurostat `gov_10a_main`, % of GDP (live API): https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?format=JSON&lang=EN&geo=BG&sector=S13&unit=PC_GDP&na_item=TR&na_item=TE&na_item=B9&time=1995&time=2015&time=2024&time=2025
- NSI, EDP notification tables for 2025, preliminary (April 2026): https://www.nsi.bg/en/press-release/notifikacionni-tablici-za-dalga-i-deficita-na-sektor-darjavno-upravlenie-8995
- NSI, Bulgaria and EU, deficit and debt for 2024: https://www.nsi.bg/en/press-release/bulgaria-and-eu-deficit-and-debt-of-general-government-institutional-sector-for-2024-8356
- Council document citing Eurostat's 22 April 2026 figure (BG 2025 deficit 3.5 % of GDP): https://data.consilium.europa.eu/doc/document/ST-10952-2026-INIT/en/pdf
- Raw cache: `gov_10a_main`, `gov_10a_exp` (MIO_EUR and MIO_NAC), `lfst_hhnhtych`, `ilc_lvph01`, `demo_pjan`, `nama_10_gdp`, `prc_hicp_aind`.

## Totals compared

The repo's % of GDP is the repo's MIO_EUR value divided by `nama_10_gdp` B1GQ.

| Year | Item | Repo, MIO_EUR | Repo, % GDP | Eurostat, % GDP | NSI (national) |
|---|---|---:|---:|---:|---|
| 2025 | Revenue | 44,347.5 | 38.05 | 38.1 | n/a |
| 2025 | Spending | 49,012.0 | 42.05 | 42.1 | n/a |
| 2025 | Balance | −4,664.5 | −4.00 | −4.0 | −4,113 MEUR, −3.5 % (April 2026, preliminary) |
| 2024 | Revenue | 37,876.0 | 35.98 | 36.0 | |
| 2024 | Spending | 41,067.5 | 39.01 | 39.0 | |
| 2024 | Balance | −3,191.5 | −3.03 | −3.0 | −3.0 % (2024 notification) |
| 2015 | Revenue | 17,643.5 | 38.53 | 38.5 | |
| 2015 | Spending | 18,494.9 | 40.38 | 40.4 | |
| 2015 | Balance | −851.4 | −1.86 | −1.9 | −1.7 % at the time; later GDP and sector revisions moved it to −1.9 % |
| 1995 | Revenue | 3,810.8 | 26.25 | 26.2 | |
| 1995 | Spending | 4,609.9 | 31.75 | 31.8 | |
| 1995 | Balance | −799.1 | −5.50 | −5.5 | |

All the figures match Eurostat to the rounding. The 2025 balance differs from NSI's April figure: the October 2026 EDP notification, which `gov_10a_main` reflects, revised the 2025 deficit from 3.5 % to 4.0 % of GDP. That is a revision at the source, not a definitional difference. The Ministry of Finance's consolidated fiscal programme is cash-based, so it is not comparable with ESA and was not used.

Sum checks: the revenue groups add up to TR (2024: 37,876.1 against 37,876.0). In `gov_10a_exp`, the COFOG TOTAL is 41,059.6 against TE 41,067.5 in `gov_10a_main` (−0.02 %, within tolerance). The balance equals TR − TE.

## Plausibility of the shares, 2024

- **Revenue:** VAT 25.7 %, social contributions 24.5 %, other taxes 16.0 %, income tax on people 9.5 % (flat 10 % rate), corporate tax 8.0 %, EU funds and other transfers 10.1 %, sales and property income 6.1 %. A VAT-heavy mix with low income tax is typical for Bulgaria. `D39REC` has no values for BG, so sales are P11+P12+P131 plus D4.
- **Spending (COFOG L1):** social protection 36.8 % (old age 24.0 %, about 9.4 % of GDP), economic affairs 14.9 %, health 13.7 %, education 10.9 %, general public services 7.5 %, public order 7.1 % (among the highest in the EU, as expected), defence 3.3 % (1.3 % of GDP on COFOG, which is below the NATO measure because pensions and some equipment are counted elsewhere), housing 2.6 %, culture 1.8 %, environment 1.6 %. Plausible.
- **Visible one-offs, all real in Eurostat:**
  - 1995–96: debt interest (GF0107) makes up 31–43 % of spending, from the debt crisis.
  - 2007: foreign economic aid (GF0102) is 903.4 MEUR, against 1–8 in other years. This is very likely a debt write-off recorded as a capital transfer.
  - 2022: economic affairs reaches 7,366 MEUR, from energy support.
  - 2024: foreign military aid (GF0203) is 185 MEUR.

## Currency, denominators, gaps

- **Currency:**
  - Money comes from Eurostat MIO_EUR at market rates. The lev was redenominated 1000:1 in July 1999 and pegged at 1.95583 per EUR from 1999. The collapse of the lev in 1996–97 shows as a dip in EUR values (1996 revenue 2,815 against 3,811 in 1995), which is real.
  - Bulgaria adopted the euro on 1 January 2026. Eurostat now publishes BG's MIO_NAC in euro: values before 1999 are euro-fixed at 1.95583, and from 1999 MIO_NAC equals MIO_EUR (2015 TOTAL is 18,494.9 in both). The source file still says `"currency": "BGN"`, and `schema.ts` lists BGN. Money is not affected, because the build uses MIO_EUR for Eurostat countries.
- **GDP:** 105.3 bn EUR in 2024 and 116.5 bn EUR in 2025. Plausible.
- **Population:** 8.43 m in 1995, 6.44 m in 2025. The drop from 2001 to 2002 (8.15 m to 7.87 m) is the break from the 2001 census and carries no flag.
- **Households:** `lfst_hhnhtych` covers 2006–2025, with breaks flagged and carried to the summary. 2005 is estimated as population ÷ 2.9 (EU-SILC). That gives 2.65 m households against 3.00 m from the LFS in 2006, so per-household figures jump about 13 % artificially between 2005 and 2006. The LFS figure for 2015 (3,116.9 k) is an outlier against 2014 (2,930.8 k) and 2016 (2,913.5 k): the implied size is 2.26 against 2.5 from SILC. Average size in 2024: 6.45 m ÷ 2.85 m = 2.26, against 2.3 from SILC. Plausible.
- **HICP:** starts in 1997, so 1995–96 cannot be shown in today's euros. The price level (PLI) covers 1995–2024 and is missing for 2025.
- **COFOG:** L1 and L2 run 1995–2024, and 2025 is not yet published (normal). Some L2 lines start late: GF0203 from 2011, GF0408 from 2015, GF0701 from 1999. GF0903 ends in 2006.

## Verdict

The data matches Eurostat for every year checked. The issues below are cosmetic or about denominators. None of them affects the money totals.

## Issues

1. Low. The source file and `schema.ts` give BG's currency as BGN, but since Bulgaria adopted the euro on 1 January 2026, Eurostat's MIO_NAC for BG is in euro. Set BG to EUR, as for HR, and add a note on the 2026 euro adoption.
2. Low. Households: the 2005 estimate based on SILC is about 13 % below the LFS in 2006, and the LFS figure for 2015 is a one-year spike of about 6 %. Both make per-household figures step artificially. Consider dropping the estimated year where the SILC and LFS sizes disagree by more than 5 %, or add a note.
3. Low. The 2007 spike in GF0102 (903 MEUR) is real but surprising for citizens. A per-year note would help.
4. Low. HICP is missing for 1995–96: the page must handle null for today's euros.
