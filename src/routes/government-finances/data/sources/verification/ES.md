# Spain (ES): verification

Checked 2026-12-17 against the files `sources/countries/ES.json`, the ES entry of `summary.json` and `detail/ES.json` (built 2026-12-17, plan `eurostat`, ESA 2010).

## Sources checked

- Eurostat `gov_10a_main`, S13, unit PC_GDP (TR, TE, B9), queried live:
  https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=ES&sector=S13&unit=PC_GDP&na_item=TE&na_item=TR&na_item=B9
- Eurostat `gov_10a_main`, S13, unit MIO_NAC (to check the pre-1999 conversion):
  https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=ES&sector=S13&unit=MIO_NAC&na_item=TE&na_item=TR&na_item=B9
- IGAE (Intervención General de la Administración del Estado, Ministerio de Hacienda), national accounts of general government, "Administraciones Públicas (S.13). Operaciones no financieras. SEC 2010. Revisión Estadística 2024", million EUR, 1995–2025(P), updated 30/09/2026:
  https://www.igae.pap.hacienda.gob.es/sitios/igae/es-ES/Contabilidad/ContabilidadNacional/Publicaciones/Paginas/ianofinancierasTotal.aspx (file `Documents/AAPP_A/A_AAPP.xlsx`, sheet Tabla1a)

IGAE is the national compiler of the ESA general government accounts that Spain sends to Eurostat, so it is the national source on the same basis.

## Totals compared

Money in billion EUR. Pipeline % of GDP = pipeline money ÷ pipeline GDP (`nama_10_gdp`).

| Year | Item | Pipeline (bn EUR) | Pipeline % GDP | Eurostat % GDP | IGAE (bn EUR) |
|---|---|---|---|---|---|
| 1995 | Revenue | 175.36 | 37.3 | 37.3 | 171.80 |
| 1995 | Spending | 207.28 | 44.1 | 44.1 | 203.06 |
| 1995 | Balance | −31.92 | −6.8 | −6.8 | −31.27 |
| 2015 | Revenue | 417.65 | 38.4 | 38.4 | 417.65 |
| 2015 | Spending | 474.89 | 43.7 | 43.7 | 474.89 |
| 2015 | Balance | −57.25 | −5.3 | −5.3 | −57.25 |
| 2024 | Revenue | 674.32 | 42.2 | 42.2 | 674.32 |
| 2024 | Spending | 725.12 | 45.4 | 45.4 | 725.12 |
| 2024 | Balance | −50.81 | −3.2 | −3.2 | −50.81 |
| 2025 | Revenue | 725.66 | 42.9 | 42.9 | 725.66 (P) |
| 2025 | Spending | 766.30 | 45.3 | 45.3 | 766.30 (P) |
| 2025 | Balance | −40.64 | −2.4 | −2.4 | −40.64 (P) |

- From 1999 revenue, spending and balance match IGAE to the million in every year (all 1999–2025 columns compared).
- For 1995–1998 the pipeline's euro amounts are about 2 % above IGAE (1995: 175,364 vs 171,795 revenue). The pipeline uses Eurostat MIO_EUR, which converts pesetas at the ECU market rate of each year. IGAE and Eurostat MIO_NAC use the fixed rate of 166.386 ESP per EUR. This is a definitional difference, not an error; ratios to GDP are unaffected because GDP is converted the same way. 2015 and 2024 are identical.
- IGAE's D.51 (income taxes) equals taxag `D51A_C1` + `D51B_C2` exactly (2024: 145,873 + 47,471 = 193,344), and IGAE's VAT (D.211) equals the pipeline's VAT from 1999. This confirms the taxag fallback used for Spain's income-tax split.
- IGAE marks 2025 as provisional; the pipeline does not flag 2025 revenue or spending as provisional (Eurostat carries no flag on these cells).

## Plausibility

**Revenue groups, 2024 (share of total revenue 674.3 bn):**
- Income tax on people: 21.6 %
- Corporate tax: 7.0 %
- VAT: 15.2 % (6.4 % of GDP)
- Other taxes: 12.7 %
- Social contributions: 31.2 %
- EU funds and other transfers: 4.8 %
- Sales, fees and property income: 7.4 %

The groups sum to TR within 4 million. All shares are plausible for Spain: social contributions are about a third of revenue and VAT yield is low relative to the EU average. Notable real movements:
- VAT falls to 36.8 bn in 2009 (from 52.3 bn in 2008) and recovers to 55.3 bn in 2010. This is real: the 2009 collapse plus the new monthly refund system (REDEME) and the 2010 rate rise.
- Corporate tax falls from 49.4 bn (2007) to 18.9 bn (2011), consistent with the housing bust.
- Transfers rise from 17.6 bn (2020) to 26–33 bn from 2021, consistent with NextGenerationEU Recovery and Resilience Facility grants.
- D39 (other subsidies received) is zero in every year, also in IGAE.

**COFOG L1, 2024 (share of COFOG total 725.0 bn, 2024 provisional):**
- Social protection: 41.0 %. Old age (GF1002) is 165.1 bn, 22.8 % of spending and 10.3 % of GDP: pensions-heavy, as expected.
- Health: 14.2 %
- General public services: 12.8 % (of which public debt interest 39.6 bn)
- Economic affairs: 11.2 %
- Education: 9.1 %
- Public order: 3.9 %
- Recreation and culture: 2.6 %
- Environment: 2.1 %
- Defence: 2.0 % (0.89 % of GDP; COFOG excludes military pensions and some defence programmes counted in NATO figures)
- Housing: 1.0 %

The COFOG total is within 0.02 % of TE in 2024 and equal in 1995 and 2015. Economic affairs peaks at 90.5 bn in 2012 (bank recapitalisations recorded as capital transfers), which is real.

**Sub-functions:** hospital services (GF0703) are 0 in 1995–2000 while outpatient services (GF0702) carry all of health; from 2001 they split roughly in half. This is a classification break in Eurostat's own data, not a pipeline error; the L1 health total is continuous.

**Denominators:**
- Population: 39.6 m (1995) to 49.1 m (2025), matching INE's 1 January figures in magnitude.
- GDP: 1,598.6 bn EUR in 2024 (Eurostat, flagged provisional), consistent with Eurostat's % of GDP figures above.
- HICP starts in 1996, so 1995 has no real-terms value.
- Price level index (PLI EU27 = 100): 86.8 to 92.5, plausible.

**Households:** real LFS counts (`lfst_hhnhtych`) from 2006, estimated for 2004–2005 as population ÷ EU-SILC household size, none before 2004. Average size falls smoothly from 2.71 (2006) to 2.49 (2025), plausible for Spain. Breaks are flagged in 2006 and 2021. The estimated years use a household size rounded to 0.1 (2.7, 2.8), so 2005 (15.46 m) is below 2004 (15.76 m) and jumps to 16.24 m in 2006; see the issue below.

**Currency:** euro from 1999; pre-1999 values are Eurostat ECU-based euro amounts (see above). No redenomination issue.

## Verdict

The totals, balance, revenue groups and functions are correct: they match Eurostat's % of GDP figures and IGAE to the million from 1999. Remaining issues are minor:
- Pre-1999 euro amounts use the ECU conversion, about 2 % above the fixed peseta rate used by IGAE (low; definitional).
- The estimated households for 2004–2005 come from a household size rounded to one decimal, producing a dip in 2005 and a jump in 2006 (low).
- Health sub-functions have a classification break in 2000/2001 (low; source).
