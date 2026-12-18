# Andorra (AD): verification

Checked 2026-12-17 against the committed `sources/countries/AD.json`, the AD entry in `summary.json` and `detail/AD.json`, and the raw IMF responses in the fetch cache.

## Sources checked

- IMF GFS_SOO / GFS_COFOG raw responses (cache): S13, national currency, 2018–2024 only. The query asked for 1995–2025, and IMF publishes nothing for Andorra before 2018 or for 2025.
- IMF, 2026 Article IV staff report (Country Report, May 2026), Table 3 "General Government Operations" (general government = central government, comuns, CASS): https://www.imf.org/-/media/files/publications/cr/2026/english/1andea2026001-source-pdf.pdf
- IMF, 2025 Article IV staff report (Country Report 25/92), Table 2 (gives 2021): https://www.imf.org/-/media/files/publications/cr/2025/english/1andea2025001-print-pdf.pdf
- IMF, 2026 Article IV concluding statement: https://www.imf.org/en/news/articles/2026/03/09/cs-principality-of-andorra-staff-concluding-statement-of-the-2026-article-iv-mission
- Departament d'Estadística, A028 "Despesa pública en educació, any 2023" (published 2024-11-04). It gives education spending and its share of "total liquidated S.13 spending, without financial assets or liabilities and without Govern transfers to other general-government units", 2018–2023. Copy: https://www.altaveu.com/uploads/s1/18/68/90/5/despesa-publica-en-educacio-l-any-2023.pdf (original on www.estadistica.ad)
- Departament d'Estadística, A132 "Pressupost del Sector públic 2024": S.13 budgets 2019–2024, with and without Govern transfers. Copy: https://www.altaveu.com/uploads/s1/16/92/64/6/despesa-del-sector-pu-blic-2024.pdf
- Departament d'Estadística, Estadística de llars (households), quarterly. Reported via https://www.alto.ad/other/2026/04/andorra-households-40928-q1-2026-growth and https://www.altaveu.com/uploads/s1/23/40/80/4/estadi-stica-de-llars-any-2025.pdf

Andorra is not covered by Eurostat government finance statistics, so there is no Eurostat % of GDP comparison.

## Totals (general government S13, million EUR)

Years: 2024 is the latest. There is no 2015 because IMF GFS starts in 2018, which is the earliest year.

| Year | Item | Ours (IMF GFS) | IMF Article IV (unconsolidated) | National (Estadística) | Ours % GDP | Art. IV % GDP |
|---|---|---|---|---|---|---|
| 2024 | Revenue | 1,259.8 | 1,491.2 | – | 33.7 | 39.9 |
| 2024 | Spending | 1,146.5 | 1,387.2 | 1,178.8 (budget, consolidated) / 1,406.4 (budget, gross) | 30.7 | 37.1 |
| 2024 | Balance | 113.2 | 104.0 | – | 3.0 | 2.8 |
| 2023 | Revenue | 1,117.8 | 1,331.3 | – | 31.9 | 38.0 |
| 2023 | Spending | 1,033.2 | 1,256.0 | ≈1,070 (outturn, consolidated: 85.6 = 8.0 %) | 29.5 | 35.9 |
| 2023 | Balance | 84.6 | 75.3 | – | 2.4 | 2.2 |
| 2022 | Balance | 116.7 | 155.5 | – | 3.6 | 4.8 |
| 2021 | Revenue | 847.4 | 1,064.7 | – | 30.1 | 37.9 |
| 2021 | Spending | 882.5 | 1,097.5 | ≈910 (82.8 = 9.1 %) | 31.4 | 39.0 |
| 2021 | Balance | −35.1 | −32.7 | – | −1.3 | −1.2 |
| 2019 | Spending | 829.5 | – | ≈857 (outturn, 80.6 = 9.4 %); 851.7 (budget, consolidated) | 29.4 | – |
| 2018 | Revenue | 852.4 | – | – | 31.3 | – |
| 2018 | Spending | 767.4 | – | ≈824 (78.3 = 9.5 %) | 28.2 | – |
| 2018 | Balance | 85.0 | – | – | 3.1 | – |

The "≈" national outturn totals are derived from the education release: education spending ÷ its stated share, which is rounded to 0.1 point, so they carry about ±0.5 %.

What the comparison shows:

- **The balance agrees** with the IMF Article IV within about 10 million a year (2021, 2023 and 2024). 2022 is the exception: 116.7 here against 155.5 there.
- **The levels differ by definition.** Article IV revenue and spending are both about 220–240 million higher, roughly 6–7 points of GDP. Article IV adds up the Govern, the comuns and the CASS without netting out transfers between them: its "Other revenue" (482 in 2024, against our sales of 233) includes the transfers that the comuns and the CASS receive from the Govern. Estadística's budget table shows the same gap. S.13 spending is 1,406.4 million gross and 1,178.8 million without Govern transfers to other general-government units, a difference of 228. IMF GFS is consolidated, so our totals are the right ones for a citizen-facing "what government spends".
- **Against national consolidated outturn, our spending is about 3 % lower** (2019–2023) and 7 % lower in 2018. Two likely causes: GFS records on an accrual basis and nets fixed-capital transactions (G31 net acquisition of non-financial assets is only 18–52 million, against 72–188 million gross in the Article IV), while the national figure is budget liquidation. This is not an error.
- **The tax lines are consistent.** Social contributions match the Article IV (2022–2024: 308.7/350.5/384.5 against 312.5/351.9/384.1). Total taxes are within 3–6 %.
- **GDP is the same series** as the Article IV (WEO NGDP: 3,210.3 / 3,500.6 / 3,736.4). Estadística's older publications show 3,447.5 for 2023, which has since been revised.

## Revenue groups (2024, share of total revenue; groups sum to G1 exactly)

| Group | 2018 | 2024 | Comment |
|---|---|---|---|
| Income tax on people (G1111) | 7.1 % | 9.5 % | IRPF exists only since 2015. Low share is plausible. |
| Corporate tax (G1112) | 5.6 % | 9.5 % | Plausible (IS since 2012, 10 % rate). |
| VAT (G11411, IGI) | 17.7 % | 15.8 % | Plausible (IGI at 4.5 % standard rate, broad tourist base). |
| Other taxes | 19.6 % | 16.2 % | Import duties and excise on fuel and tobacco, plus property and transfer taxes. Plausible: "international trade" is 151 million in the Article IV. |
| Social contributions (G12) | 30.9 % | 30.5 % | CASS. Matches the Article IV. |
| Transfers (G13) | 0 | 0 | Andorra gets no EU funds and consolidated grants are nil. Correct. |
| Sales, fees, property income | 19.1 % | 18.5 % | Plausible. |

Personal income tax is volatile: 59.3 (2021), 40.3 (2022), 96.5 (2023), 120.3 (2024). The Article IV income-tax total is smooth (150.7, 170.0, 209.7), so the 2022 dip and 2023 jump look like timing or reclassification in the GFS submission between individual and other income taxes. Our total income taxes (G111: 127.8, 197.3, 239.4) also differ from the Article IV in both directions. This is as published by IMF, so it is low severity, but it is visible on a per-group chart.

## COFOG L1 (share of total outlays; L1 sums to TOTOUT = G2M exactly, and L2 sums to L1 in every year)

| Function | 2018 | 2020 | 2024 |
|---|---|---|---|
| GF01 General public services | 10.5 % | 10.1 % | 9.5 % |
| GF02 Defence | 0 | 0 | 0 |
| GF03 Public order | 8.0 % | 6.4 % | 6.1 % |
| GF04 Economic affairs | 13.6 % | 15.1 % | 13.7 % |
| GF07 Health | 22.2 % | 22.8 % | 23.1 % |
| GF09 Education | 10.0 % | 9.4 % | 7.8 % |
| GF10 Social protection | 25.4 % | 27.4 % | 30.7 % |

- **Defence:** 0 is correct. Andorra has no armed forces, and Spain and France are responsible for its defence.
- **Social protection** is low by European standards (old age 187 million in 2024) because the population is young and the CASS pension system is young. It rises fast: GF1060 housing jumps from 3.7 (2022) to 29.3 (2024) with the housing-emergency measures (rental aid and public housing).
- **Health** share is high, which fits SAAS and CASS health spending in a small, high-cost system.
- **COVID shows in 2020:** GF0740 public health 32.7 and GF0409 economic affairs not elsewhere classified 58.6.
- **Education** GF09: 76.6 (2018) and 84.8 (2023), against Estadística's 78.3 and 85.6 (excluding Spanish and French spending on their schools in Andorra). Close agreement. Our figure correctly excludes the Spanish and French contributions, about 34 million.

## Gaps, breaks, currency, denominators

- **Coverage:** revenue, spending, balance and functions run 2018–2024 with no gaps. 2025 is not yet in IMF GFS. There are no flags, which is right: IMF publishes none.
- **Currency:** Andorra has used the euro de facto since 2002 and under a monetary agreement since 2012 (before that, the peseta and the franc). All data are 2018 or later, in EUR, so no conversion is needed.
- **GDP** (WEO NGDP) 1,551 million (2000) to 3,736 million (2024), which matches the Article IV.
- **Population** (WEO LP) 70,290 (2010) to 87,097 (2024). These are end-of-year figures: WEO 2018 (76,177) equals Eurostat 1 January 2019, and Estadística gives 89,058 at 31 December 2025. Other countries use Eurostat's 1 January population, so AD per-person values sit on a population about one year later, which is 2–4 % higher in 2022–2024. The difference is minor. The Eurostat `demo_pjan` series in the source file (stale, unrevised, with gaps 2014–2018) is correctly not used.
- **Price index:** WEO PCPI (Andorra CPI) 2001–2024 stands in for HICP. Acceptable.
- **Households:** none. The page note says "No household count or average household size is published for this country", which is not true. Estadística publishes a quarterly household estimate: 40,664 households at 31 December 2025 (2.19 persons per household), averaging 2.20 over 2021–2025, and the Enquesta de pressupostos familiars gave 2.33 for 2021. Per-household values, the page's default unit, could be shown. For example, 2024 is about 87,097 ÷ 2.2 ≈ 39.6 thousand households.

## Verdict

**Issues (minor).** The totals, groups and functions are correct transcriptions of IMF GFS. They are consolidated and internally consistent (every sum check is exact), and they agree with national consolidated outturn within about 3 % (7 % in 2018). The balance matches the IMF Article IV, except in 2022. Revenue and spending levels are about 6–7 points of GDP below the IMF Article IV because the Article IV is not consolidated; the page could say so, since Andorra's headline figures in the press (around 38–40 % of GDP) come from the Article IV. There is nothing before 2018. The household note is wrong: Andorra publishes household counts.

## Issues

1. **Household note wrong; no households (medium, gap).** Estadística publishes quarterly household counts (40,664 at the end of 2025, 2.19 per household, average 2.20 over 2021–2025). Fix: add a national or manual source for AD households (count, or population ÷ 2.2 marked estimated), or at least change the generic note to "not available in our sources".
2. **Totals below the headline figures (low, national-mismatch, definitional).** The 2024 IMF Article IV gives revenue of 39.9 % and spending of 37.1 % of GDP; ours are 33.7 % and 30.7 %. The Article IV counts transfers between the Govern, the comuns and the CASS twice; Estadística's own consolidated figure (1,178.8 against 1,406.4 gross, 2024 budget) confirms this. Fix: add a country note that the figures are consolidated, so transfers between levels of government are counted once, and that this is why they sit below IMF Article IV totals.
3. **Volatile income-tax split (low, source-error).** Personal income tax 59 → 40 → 96 million in 2021–2023 while the Article IV income total is smooth. This is as published in IMF GFS. Fix: none in the data; optionally add a note.
4. **Population is end-of-year (low, other).** WEO LP for AD is end-of-year (31 December), while other countries use Eurostat's 1 January. Fix: optionally shift WEO LP by one year for AD (use LP[t−1] as 1 January t) or note it.
5. **Coverage starts in 2018 (low, gap).** WEO general government totals exist for earlier years but are on the unconsolidated Article IV basis. Splicing them would create a break of about 6 points of GDP. Fix: do not extend with WEO; keep 2018–2024.

## National households (2026-12-18, bead w-zduz.3)

- Counts typed into `manual.json` from the Departament d'Estadística, A013 Estadística de llars 2025 (table 1.1, households on 31 December, from the population estimate built on the parish registers): 2021 36,349, 2022 37,605, 2023 37,878, 2024 39,271, 2025 40,664. The 2025 release gives 89,058 residents and 2.19 persons per household, which matches.
- Register-based, so the counted years are flagged `d`. 2018-2020: WEO population ÷ the 2021 size (population ÷ count), estimated.
- 2018-2024: 7 years, 4 counted, 3 estimated (2024: 39,270).
