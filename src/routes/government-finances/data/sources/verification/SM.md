# San Marino (SM): verification

Checked 2026-12-17 against the files built for w-zduz.1 (`sources/countries/SM.json`, the SM entry in `summary.json`, `detail/SM.json`) and the raw IMF GFS_SOO and GFS_COFOG responses in the fetch cache. Plan: IMF GFS (GFSM 2014), general government (S13), domestic currency (EUR; San Marino has used the euro since 2002, and the series start in 2002, so no lira conversion applies).

## Sources checked

- IMF GFS Statement of Operations, raw cached response (`COUNTRY=SMR, SECTOR=S13, XDC`, IMF update 2026-12-17): https://data.imf.org/en/datasets/IMF.STA:GFS_SOO
- IMF GFS COFOG, raw cached response: https://data.imf.org/en/datasets/IMF.STA:GFS_COFOG
- IMF Country Report 25/312, 2025 Article IV staff report (Tables 2a and 2b: budgetary central government 2021–30, nominal GDP; Annex VIII data adequacy):
  https://www.imf.org/-/media/files/publications/cr/2025/english/1smrea2025001-source-pdf.pdf
- IMF Country Report 17/86, 2017 Article IV (selected indicators: central government 2015 revenue 20.8 %, expenditure 21.0 %, balance −0.2 % of GDP, from the search engine's extract):
  https://imf.org/-/media/Files/Publications/CR/2017/cr1786.ashx
- Segreteria di Stato per le Finanze, "Bilancio in breve" and Programma Economico 2025 (budgetary central government, budget basis; not read in full):
  https://www.finanze.sm/pub1/FinanzeSM/dam/jcr:f1e4c011-aa79-48b8-8080-365d73232213/BILANCIO%20IN%20BREVE%2016-05-2025%20IT.pdf

San Marino publishes no general government (S13) series of its own. The Article IV notes that "due to the lack or long delays on the consolidated general government statistics, the team consolidates the central government and pensions outcomes". The national figures are therefore for the budgetary central government only, and they differ from the built data by definition: they leave out the social security institute (ISS), whose contributions (about 240 M in 2024) and pensions are a large part of general government.

## Compared figures (million EUR, % of GDP)

| Year | Item | Built (summary) | National / other | Note | Built % GDP |
|---|---|---:|---:|---|---:|
| 2024 | Revenue | 783.0 | 410.7 (budgetary CG, Art. IV 25/312) | definitional: CG excludes ISS | 40.6 |
| 2024 | Spending | 785.9 | 403.2 (budgetary CG) | definitional | 40.7 |
| 2024 | Balance | −2.9 | +7.5 (budgetary CG); pension fund −9.8 | CG + pension fund ≈ −2.3, close to built | −0.2 |
| 2024 | GDP | 1,928.8 (WEO) | 1,929.7 (Art. IV) | match | – |
| 2021 | Balance | −48.6 | −257.6 (budgetary CG, incl. 193.7 bank support) | definitional: GFS records the BCIS bank support as a financial transaction, not as expense | −3.1 |
| 2015 | Revenue | 550.7 | 20.8 % of GDP (CG, Art. IV 17/86) | definitional | 43.0 |
| 2015 | Spending | null | 21.0 % of GDP (CG) | **gap**: IMF has no G2M for 2008–2018 | – |
| 2015 | Balance | null | −0.2 % of GDP (CG) | **gap** | – |
| 2002 | Revenue | 438.9 | n/a | no national series found | 36.1 |
| 2002 | Spending | 426.9 | n/a | | 35.1 |
| 2002 | Balance | 12.1 | n/a | revenue − spending = 12.06, matches GNLB | 1.0 |

- The built values equal the raw IMF values exactly (G1, G2M, GNLB). Revenue minus spending equals GNLB in every year both exist.
- 2024 check by components: budgetary CG balance +7.5 plus the pension fund balance −9.8 gives −2.3, against the built GG balance of −2.9. That is consistent given AASS and other extrabudgetary units.
- Income taxes: the Article IV's CG income taxes (2024 195.9, 2023 176.1) are about 25 M above GFS G111 (170.5, 151.1) every year. This is a recurring difference in compilation (likely withholding on interest or refunds), not a pipeline issue.

## Plausibility

- **Revenue groups, 2024 (share of 783.0):** social contributions 30.7 %, income tax on people 9.5 %, corporate tax 12.3 %, other taxes 21.4 %, sales and property income 25.4 %, transfers 0.6 %, VAT 0. The groups sum to G1.
  - **No VAT:** San Marino has no VAT; it levies a single-stage import tax (imposta monofase, about 76 M in 2024, recorded by the Article IV as a tax on international trade). The authorities plan to introduce VAT. The built "VAT" series is 56–85 M in 2002–2013 (IMF filed the import tax as G11411, general taxes on goods and services), null in 2014–2018, and 0 from 2019 (the import tax then sits in Other taxes). This is a classification break in the source, not real change. See issue 2.
  - **Corporate tax 0 in 2006–2019:** IMF reports G1112 = 0 and puts all income tax in G1111 in those years. San Marino taxes companies (IGR, 17 %), so the 0 is false and income tax on people is overstated. The split appears only from 2021 (people 65.0, corporate 57.8). See issue 3.
  - 2003–2005: G1111 is missing although G111 exists, so all income tax falls into Other taxes (147–169 M). The generic note covers it.
  - Transfers: tiny values of ±3e-08 in 2015–2017 (rounding noise in the source); 29.8 M in 2020 (COVID-year grants). Plausible.
- **COFOG L1, 2024 (share of 785.9):** social protection 41.6 % (old age GF1002 261.8 M, 13.6 % of GDP), general public services 16.9 %, economic affairs 12.6 %, health 12.5 %, education 8.4 %, recreation 2.5 %, public order 2.1 %, environment 1.6 %, housing 1.6 %, defence 0. Pensions-heavy social protection is expected given the ISS deficit described by the IMF. Defence 0: San Marino's small ceremonial military corps is not reported under GF02 by the IMF; acceptable but worth a note on the page.
  - Economic affairs spikes to 189.7 M in 2022 (energy-price support), with sales revenue also up to 255 M; plausible.
  - L1 sums equal TOTOUT and G2M exactly (2004: 473.0, 2024: 785.9).
- **L1 coverage:** functions exist only for 2002–2004 and 2019–2024. For 2005–2013 only GF0107 (public debt transactions) is published, so the detail file has a sub-function with no L1 or total. The report's "L1 and L2 2002–2024" overstates the coverage. See issue 4.

## Gaps, denominators

- **Spending and balance 2008–2018 are null** while revenue is present. Raw GFS_SOO has G1 and G2 (expense) for all 23 years but G2M, G31 and GNLB only for 2002–2007 and 2019–2024. Without a note, the page shows revenue with no spending for 11 years. See issue 1.
- **Population** starts in 2004 (WEO LP; Eurostat `demo_pjan` also 2004–2018), so per-person figures are missing for 2002–2003. 34,234 in 2024 matches the official resident count (about 34,000). GDP matches the Article IV (1,928.8 vs 1,929.7 in 2024).
- **Households:** none, because the UN household-size download failed (HTTP 403). San Marino's statistics office (UPECEDS) publishes the number of households (nuclei familiari) in its statistical bulletin; it could be added as a national source.
- **Price level:** HICP is WEO PCPI (2015 ≈ 100); priceLevel (PPP) is null, as for other non-Eurostat countries.
- No flags; currency EUR throughout.

## Verdict

The totals match the IMF source exactly, and the national figures differ only by definition (central government only). Four issues need attention: the 2008–2018 spending and balance gap, the VAT and corporate-tax classification breaks that put misleading zeros on the page, and the thin COFOG coverage.

## Issues

1. Spending and balance null for 2008–2018 although IMF publishes revenue and expense (G2) for those years: add a note, or consider showing G2 with a "expense only, excludes net investment" flag.
2. "VAT" for SM is the single-stage import tax until 2013 and 0 from 2019: null the VAT group for SM (keep the money in Other taxes) and add a note that San Marino has no VAT.
3. Corporate tax shows 0 for 2006–2019 where IMF does not split income tax: treat G1112 = 0 alongside a positive G1111 as "not split" (null), keep the money in income tax with a note, or merge both into a combined line.
4. COFOG only for 2002–2004 and 2019–2024; GF0107 alone for 2005–2013. Correct the coverage line in the report and make the page handle a sub-function with no L1.
5. Households missing (UN 403); UPECEDS publishes household counts.

## National households (2026-12-18, bead w-zduz.3)

- Counts typed into `manual.json` from the Supplemento al Bollettino di Statistica (2018 and 2025 editions): households in the population register 2010 13,761, 2018 14,321, 2021 14,582, 2025 15,150. Flagged `d` (register).
- Other years: WEO population ÷ the size of the counted years (population ÷ count), interpolated between them and held at 2010's before it.
- 2004-2024: 21 years, 3 counted, 18 estimated (2024: 15,010, 2.28 persons per household).
