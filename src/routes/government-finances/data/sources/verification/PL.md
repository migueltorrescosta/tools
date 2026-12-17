# PL (Poland): verification

Checked 2026-12-17 against the committed `sources/countries/PL.json`, the PL entry in `summary.json` and `detail/PL.json`. Source plan: Eurostat ESA 2010, S13 general government (all levels). Eurostat vintage: `gov_10a_main` updated 2026-10-21, which is the October 2026 EDP notification.

## Sources checked

- Eurostat `gov_10a_main`, PC_GDP and MIO_NAC (live API): https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=PL&sector=S13&unit=PC_GDP&unit=MIO_NAC&na_item=TR&na_item=TE&na_item=B9
- Statistics Poland (GUS), general government deficit and debt 2022–2025, October 2026 EDP notification: https://stat.gov.pl/en/topics/national-accounts/general-government-statistics/general-government-deficit-and-debt-in-the-years-2022-2025,5,43.html
- GUS, April 2026 release (same series, April vintage): https://stat.gov.pl/files/gfx/portalinformacyjny/en/defaultaktualnosci/3302/5/43/1/general_government_deficit_and_debt_in_the_years_2022-2025.pdf
- GUS, general government deficit and debt in 2015 (April 2016 vintage): https://stat.gov.pl/en/topics/national-accounts/general-government-statistics/general-government-deficit-and-debt-in-2015,5,3.html
- Eurostat EDP notification tables, Poland, April 2016: https://ec.europa.eu/eurostat/documents/1015035/7237516/PL-2016-04.pdf
- GUS, NSP 2021 final results (population 38,036,118): https://stat.gov.pl/spisy-powszechne/nsp-2021/nsp-2021-wyniki-ostateczne/

## Compared figures

The page values are MIO_EUR from `PL.json`. The page % of GDP is computed against `nama_10_gdp` B1GQ.

| Year | Item | Page (EUR m) | Page % GDP | Eurostat % GDP | Eurostat PLN m | GUS (national) |
|---|---|---|---|---|---|---|
| 2025 | Revenue (TR) | 402,768.6 | 43.6 | 43.6 | 1,707,618 | n/a |
| 2025 | Spending (TE) | 469,663.7 | 50.9 | 50.9 | 1,991,233 | n/a |
| 2025 | Balance (B9) | -66,895.1 | -7.24 | -7.2 | -283,615 | -283,615 (-7.2 %), Oct 2026; -283,969 (-7.3 %), Apr 2026 |
| 2024 | Revenue | 364,598.2 | 42.8 | 42.8 | 1,569,887 | n/a |
| 2024 | Spending | 419,538.5 | 49.2 | 49.2 | 1,806,449 | n/a |
| 2024 | Balance | -54,940.3 | -6.45 | -6.4 | -236,562 | -6.4 % |
| 2015 | Revenue | 168,244.0 | 38.9 | 38.9 | 703,949.8 | n/a |
| 2015 | Spending | 179,464.9 | 41.5 | 41.5 | 750,899 | n/a |
| 2015 | Balance | -11,221.0 | -2.59 | -2.6 | -46,949.6 | -46,666 (-2.6 %), Apr 2016 vintage |
| 1995 | Revenue | 47,519.9 | 43.5 | 43.5 | 150,662 | n/a |
| 1995 | Spending | 52,082.6 | 47.7 | 47.7 | 165,128 | n/a |
| 1995 | Balance | -4,562.7 | -4.18 | -4.2 | -14,466 | n/a (ESA 2010 back-cast only) |

- **Implied PLN/EUR rates** (PLN ÷ EUR) are 3.17 for 1995 (ECU), 4.18 for 2015, 4.31 for 2024 and 4.24 for 2025. All match the annual averages. Poland does not use the euro. The 1995 redenomination (10,000 old zloty = 1 PLN, 1 January 1995) is before the first year shown, and Eurostat publishes all years in new PLN, so there is no break.
- **Revenue − spending = balance** to within 0.3 m EUR every year (rounding).
- **National vs international.**
  - GUS compiles and transmits the ESA S13 figures, so the 2025 balance is identical to Eurostat's to the million.
  - The 2015 difference (-46.9 bn now vs -46.7 bn in 2016) comes from later revisions, not definitions.
  - The deficit in Polish public debate is often the cash state-budget deficit (central budget only, cash basis; about PLN 210 bn in 2024). It leaves out the extra-budgetary funds run by BGK (COVID-19 Response Fund, Armed Forces Support Fund), the social security fund (FUS), the health fund (NFZ) and local government. It is definitionally different from the general government balance. A citizen-facing note would help.

## Plausibility (2024 unless noted)

- **Revenue groups.** The seven groups sum to TR (364,594 vs 364,600).
  - VAT is 7.9 % of GDP. That is high for the EU and plausible for Poland, which relies on indirect taxes.
  - Social contributions are 15.1 % of GDP, as expected for a ZUS/NFZ contribution-funded system.
  - Personal income tax is 5.0 % of GDP: low, because of the 2019 youth exemption and the 2022 "Polski Ład" reform (tax-free allowance PLN 30k, PIT rate cut from 17 % to 12 %). The 2022 dip (30.8 to 29.5 bn EUR) is real.
  - Corporate tax is 2.4 % of GDP, which is plausible.
- **COFOG L1 shares of the COFOG total.**
  - Social protection is 37.0 % (18.2 % of GDP). Old age (GF1002) alone is 10.8 % of GDP: pensions-heavy, as expected. Family and children (GF1004) rose from 5.6 bn EUR (2015) to 26.0 bn: this is the "Rodzina 500+" child benefit from 2016, raised to 800+ in 2024.
  - Health is 12.4 % (6.1 % of GDP), economic affairs 12.4 %, education 11.3 % and general public services 10.5 %. Within general public services, debt interest (GF0107) is 20.4 bn EUR (2.4 % of GDP).
  - Defence is 5.9 % (2.93 % of GDP), up from 1.1 % of GDP in 2022. Poland reports about 4.1 % of GDP to NATO for 2024. The NATO figure is wider and partly on a payment basis (advance payments for equipment), while ESA records military equipment on delivery. The difference is definitional and worth a footnote on the page.
  - GF0203 (foreign military aid) is 2.2 bn EUR in 2022: military aid to Ukraine.
- **Visible one-offs, all real events.**
  - 2020: economic affairs is 46.8 bn EUR (8.8 % of GDP), and the deficit is 6.9 %. These are the COVID "anti-crisis and financial shields" (PFR loans recorded as subsidies and capital transfers).
  - 1996: transfers received are 4.8 bn EUR (D92_D99REC 4.37 bn), against 0.3 bn in 1995 and 0.2 bn in 1997, while economic affairs spending is 8.1 bn (3.7 bn in 1995). A one-off capital transfer recorded on both sides. It is plausibly debt-related (restructuring or debt assumption), but I did not identify it (see issues).
  - 2005 onward: transfers rise to 4–12 bn EUR a year, which reflects EU funds after accession in 2004.
- **Sub-functions.** L2 starts in 2001, as the pipeline report says. L2 sums to L1, and COFOG TOTAL equals TE in 1995–2023. In 2024 they differ by +14 m EUR (0.003 %), within tolerance.
- **Magnitudes.**
  - GDP in 2024 is 852 bn EUR, about PLN 3.67 trn, which is correct.
  - Price level (PLI EU27 = 100) is 71.9 in 2024, which is plausible. HICP 2015 = 100 to 148.7 in 2024 matches the 2022–23 inflation episode.
  - Population is 38.58 m (1995) to 36.50 m (2025). Flags: `b` in 2000 and 2010 (census rebases), and `bep` in 2021, where it drops by 885k. Eurostat's figure from 2021 is the usual-resident population after the 2021 census. GUS's national figures are higher: the census counted 38.04 m on 31 March 2021, and national 2024 figures are about 37.5 m. Per-person amounts on the page are therefore about 2–3 % higher than the national per-capita figures. This is definitional (residence concept), not an error.

## Households

- The data are an EU-LFS count (`lfst_hhnhtych`) for 2006–2025, and for 2005 an estimate: population ÷ EU-SILC average size 2.8 = 13.63 m.
- The step from 2005 to 2006 is -921k (-6.8 %), from estimate to count, and it is an artefact of mixing the two sources.
- The LFS count implies an average size of 3.00 in 2006, 2.73 in 2015 and 2.35 in 2024. EU-SILC (`ilc_lvph01`) gives 2.8–2.9 throughout, and GUS household budget survey regional tables give about 2.6 in 2021. The 2.35 implied for 2024 is low for Poland. The LFS series has breaks flagged in 2010, 2019 (+562k) and 2021, plus an unflagged +598k in 2023. The lower usual-resident population denominator also pulls it down.
- Per-household figures are usable but carry a few-percent uncertainty and visible steps. See issues.

## Verdict

Totals are correct. Revenue, spending and balance match Eurostat's % of GDP and PLN figures exactly in all three years checked, and the 2025 balance matches GUS to the million. Currency conversion is correct. Revenue groups and COFOG shares are plausible, and every spike has a real-world explanation except the 1996 transfer, which is a genuine Eurostat value. Issues are minor: the household series (source mix and LFS breaks), the undocumented use of the taxag income-tax fallback, and notes citizens would need (state-budget vs general government deficit, NATO vs COFOG defence, population concept).

## Issues

1. **Households (medium).** The 2005 estimate (SILC size 2.8) sits about 7 % above the 2006 LFS count. LFS counts imply a size of 2.35 in 2024 against SILC 2.9, with breaks in 2019, 2021 and 2023. Suggested: start PL households at the first LFS year (2006) instead of estimating 2005, or rescale the estimate to the first counted year. Add a note on the LFS breaks.
2. **Income-tax split source (low).** PL uses the `gov_10a_taxag` D51A_C1/D51B_C2 fallback (`gov_10a_main` has no D51A_C1REC for PL), but the docs say the fallback is "used for ES". The same is true for AT, CH, FI, IE, NO and SI. Suggested: update `docs/government-finances.md`, and optionally add a page note when the fallback is used.
3. **1996 transfers spike (low).** D92_D99REC is 4.37 bn EUR in 1996 only, mirrored in economic affairs spending. The value is genuine, but citizens will see a spike. Suggested: a footnote, once it is identified.
4. **Citizen notes (low).** The page needs three notes: the state-budget cash deficit vs the general government balance; COFOG defence (2.9 %) vs NATO (about 4.1 %); and Eurostat's usual-resident population (36.6 m) vs GUS (about 37.5 m).
