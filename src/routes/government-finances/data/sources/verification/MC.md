# MC (Monaco): verification

Plan: `none`. Checked on 2026-12-17.

## What the pipeline produced

- `sources/countries/MC.json`: `method: "none"`, currency EUR, no series. One note: "No comparable government finance statistics: the country does not report to Eurostat, the IMF or the OECD."
- `summary.json` entry: revenue, spending, balance, every revenue group, function and denominator are all `null` for 1995–2025 (31 years). `householdsEstimated` is all `false`, which is consistent with no household data. The note is the same as in the source file.
- `detail/MC.json`: `firstYear` 1995, no functions, no sources, no flags.
- The fetch cache has no Monaco responses (nothing matched `MC`, `MCO` or `Monaco`), as expected for a country with no plan.

## Does a comparable general government series exist?

No. Checked:

| Source | Covers Monaco? | Notes |
|---|---|---|
| Eurostat `gov_10a_main` / `gov_10a_exp` | No | Monaco is not in the EU or EEA and does not report ESA tables. |
| IMF GFS (GFS_SOO, GFS_COFOG) and WEO | No | Monaco is not an IMF member, so it is in neither GFS nor WEO. |
| OECD Revenue Statistics (Global) and SNA Tables 11/12 | No | Not an OECD member and not in the RS Global country set. |
| IMSEE "Focus Finances publiques" (https://www.gouv.mc/content/download/517928/5926871/file/Focus%20Finances%20publiques%202023.pdf, https://www.gouv.mc/content/download/527594/6056861/file/Focus%20Finances%20publiques%202024.pdf) | Note only | State budget execution on a cash, budget-law basis, e.g. a 2023 budget surplus of EUR 126.3 million. |
| Budget laws in the Journal de Monaco (e.g. Loi 1.543 budget 2023: https://journaldemonaco.gouv.mc/en/content/download/192152/4479716/file/ANNEXE_%20LOI%201543%20(BUDGET%202023).pdf; Loi 1.551 rectificatif 2023: https://journaldemonaco.gouv.mc/en/content/download/196252/4573521/file/JO%208.666_TABLEAU%20LOI%201.551.pdf) | Note only | Budget-law figures for the central State: revenue EUR 2,030 million initial and EUR 2,206 million revised for 2023. |
| Commission Supérieure des Comptes, Rapport public 2024 (https://en.gouv.mc/content/download/527308/6052659/file/Rapport%20Public%202024%20-%20D%C3%A9finitif%20au%2020%20f%C3%A9vrier%202025.pdf) | Note only | Audit of State budget management; still on a budget basis. |

The national figures do not compare with the rest of the page, for definitional reasons:
- They cover the State budget only. The social security funds (Caisses Sociales de Monaco: CCSS, CAR) are separate bodies and are not consolidated in. In ESA/GFS terms, that means no S1314 sector, and those funds would dominate social protection.
- They are budget/cash accounting, not accrual ESA 2010 or GFSM 2014. Movements to and from the Fonds de Réserve Constitutionnel are handled on a budget basis.
- There is no COFOG breakdown and no ESA/GFS revenue classification.

## Compared figures

None. There is no international series to check, and the national budget figures are not general government on an ESA/GFS basis. The task allows them only as a note.

## Checks

- Totals (latest year, about 2015, earliest year): not applicable, all null.
- Revenue group and COFOG plausibility: not applicable.
- Gaps, breaks and flags: the whole span is null, which is consistent. There are no stray non-null values and no flags.
- Currency: EUR is correct. Monaco used the French franc until 1999/2002 and has used the euro since then by monetary agreement with France. No conversion is applied.
- Population, GDP and households: all null. This is consistent because there is no money data to scale. IMSEE does publish GDP (about EUR 8–9 billion) and population (about 38,000), but they are not needed.

## Verdict

OK. "No comparable data" is correct for Monaco, and the source file, summary and detail agree. Optional: the page note could mention that the State budget is published nationally (IMSEE "Focus Finances publiques"), but that this is not comparable, because it is a central State cash budget with no social security funds.

## Issues

None.
