# IT (Italy): verification

Checked 2026-12-17 against the committed `sources/countries/IT.json`, the IT entry in `summary.json` and `detail/IT.json`. Source plan: Eurostat ESA 2010, S13 general government (all levels: central, regional, local and social security funds). Eurostat vintage: `gov_10a_main` updated 2026-10-21, which is the October 2026 EDP notification.

## Sources checked

- Eurostat `gov_10a_main`, PC_GDP (live API): https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=IT&sector=S13&unit=PC_GDP&na_item=TR&na_item=TE&na_item=B9
- Eurostat `gov_10a_main`, MIO_NAC (live API, euro at the irrevocable 1999 rate for the lira years): https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?geo=IT&sector=S13&unit=MIO_NAC&na_item=TR&na_item=TE&na_item=B9
- Istat, EDP notification of October 2026 (2025 deficit EUR 69,736 m, 3.1 % of GDP), as reported by Teleborsa: https://www.teleborsa.it/DettaglioNews/97_2026-10-21_TLB/Istat-notifica-Ue-nel-2025-deficit-al-31-del-Pil-debito-al-1367-25-punti.html
- Istat press releases on the notification (2022-2025): https://www.istat.it/comunicato-stampa/notifica-dellindebitamento-netto-e-del-debito-delle-amministrazioni-pubbliche-secondo-il-trattato-di-maastricht-anni-2022-2025/
- Istat archive, net borrowing: https://www.istat.it/tag/indebitamento/
- Camera dei deputati, net borrowing of the public administrations (historical series): https://temi.camera.it/leg19/infoanimata/Infografiche_indicatori_economici_finanziari/indebitamento-pa.html

## Compared figures

The page values are MIO_EUR from `IT.json` and `summary.json`. The page % of GDP is computed against `nama_10_gdp` B1GQ in MIO_EUR.

| Year | Item | Page (EUR m) | Page % GDP | Eurostat % GDP | Eurostat MIO_NAC | Istat (national) |
|---|---|---|---|---|---|---|
| 2025 | Revenue (TR) | 1,087,503 | 48.0 | 48.0 | 1,087,503 | n/a |
| 2025 | Spending (TE) | 1,157,239 | 51.1 | 51.1 | 1,157,239 | n/a |
| 2025 | Balance (B9) | -69,736 | -3.08 | -3.1 | -69,736 | -69,736 (-3.1 %) |
| 2024 | Balance (B9) | -74,835 | -3.39 | -3.4 | -74,835 | -3.4 % |
| 2015 | Revenue | 795,017 | 47.9 | 47.9 | 795,017 | n/a |
| 2015 | Spending | 835,983 | 50.3 | 50.3 | 835,983 | n/a |
| 2015 | Balance | -40,966 | -2.47 | -2.5 | -40,966 | -2.6 % in the April 2016 vintage (from memory, not re-fetched) |
| 1995 | Revenue | 398,399 | 44.2 | 44.2 | 438,289 | n/a |
| 1995 | Spending | 463,212 | 51.4 | 51.4 | 509,592 | n/a |
| 1995 | Balance | -64,813 | -7.20 | -7.2 | -71,303 | n/a |

The 2020-2023 page ratios also match Eurostat to one decimal: balance -9.4, -8.9, -8.1 and -7.1 % of GDP.

- **National vs international.** Istat compiles the ESA S13 accounts and sends them to Eurostat, so the 2024 and 2025 balances are identical, with no reservation from Eurostat. The 2015 gap between -2.6 % (2016 vintage) and -2.5 % now comes from later revisions, mainly the 2019 benchmark revision of GDP and the accounts. It is not a definitional difference. In Italian debate, the *fabbisogno* (cash borrowing requirement of the state sector) and the state budget balance are definitionally different from ESA net borrowing (*indebitamento netto*). The page shows net borrowing, the Maastricht figure.
- **Currency.** Italy adopted the euro on 1 January 1999 (EUR 1 = ITL 1,936.27). For 1995-1998, Eurostat MIO_EUR converts lire at each year's ECU rate. In 1995 the lira was weaker than its later fixed rate, so MIO_EUR is 9.1 % below MIO_NAC (spending 463,212 against 509,592). Shares and % of GDP are unaffected because GDP uses the same basis. "Today's euros", however, deflates ECU-converted values with the Italian HICP, so it understates 1995 in real terms by about 9 % and overstates real growth over 1995-1998. This is the same cross-country issue noted in GR.md.

## Plausibility (2024 unless noted)

- **Revenue groups.** The seven groups sum to TR (1,036,871 against 1,036,862 after rounding).
  - Income tax on people is 12.4 % of GDP: IRPEF plus regional and municipal surcharges and substitute taxes. It is high, as expected for Italy.
  - Social contributions are 12.6 % of GDP. VAT is 6.6 % of GDP, a low ratio for a 22 % standard rate, which fits Italy's large VAT gap.
  - Corporate tax is 2.7 % of GDP. It rises in 2022-2023 (35 to 53-59 bn) with energy-sector profits and the windfall levies.
  - **1998 break.** Corporate tax falls from 43.4 to 27.1 bn, social contributions fall from 158.0 to 137.9 bn, and other taxes rise from 85.7 to 111.8 bn. This is the IRAP reform: IRAP (a regional production tax, D29 in other taxes) replaced ILOR, the health contributions and several smaller taxes. The change is real, but the page has no flag or note for it (see issues).
  - EU funds and other transfers rise to 39-47 bn in 2022-2023 (D9REC from S212 up to 21 bn). These are Recovery and Resilience Facility grants, which is plausible.
- **COFOG L1 shares of the COFOG total.**
  - Social protection is 42.2 %, of which old age (GF1002) is 306 bn, 13.9 % of GDP. Italy is the most pensions-heavy country in the EU, as expected. In 2020, unemployment (GF1005) doubles to 41 bn: the COVID wage-supplement scheme (Cassa integrazione).
  - General public services are 15.4 %, mostly public-debt interest (GF0107, 87.8 bn, about 4 % of GDP). In 2001 they were 22.6 %, in line with Italy's interest burden.
  - Health is 13.2 % (6.6 % of GDP), education 8.0 % (4.0 % of GDP) and economic affairs 10.1 %.
  - Defence is 2.6 % of spending (1.28 % of GDP). NATO reports about 1.5 % for Italy in 2024 because its definition is wider: it includes part of the Carabinieri, military pensions and equipment by delivery. The difference is definitional and worth a footnote on the page.
- **Visible one-offs, all real events.**
  - 2021-2023: housing and community amenities jump from 9.7 bn (2020) to 45.0, 65.9 and 95.0 bn, then fall to 17.0 bn in 2024. GF0601 alone is 38.6, 58.3 and 87.1 bn. This is the Superbonus and other building-renovation tax credits. After the 2024 reclassification, Istat records them as capital-transfer expenditure when the credit accrues. They also explain most of the 7-9 % deficits of 2021-2023, after COVID in 2020.
  - 2020-2023: economic affairs rises to 99-130 bn (GF0401 up to 34 bn), from COVID business support and energy-price subsidies.
  - 2006: economic affairs spikes at 77.1 bn. Government took over the debt of the high-speed rail company (TAV/ISPA, about 13 bn), recorded as a capital transfer.
  - 1995-1996: deficits of 7.2 % and 6.6 %, then about 3 % from 1997, during the fiscal consolidation for euro entry.
- **Sum check.** COFOG TOTAL (`gov_10a_exp`) equals TE in most years and is 0.03 % lower in 2015 (835,694 against 835,983) and 0.23 % lower in 2024 (1,109,154 against 1,111,697). Both are within tolerance, and IT has no sum-check exception.
- **Flags.** The `b` on revenue, spending and balance in 2010 is Eurostat's own break flag and is passed through. COFOG L2 starts in 2001 and L1 ends in 2024; revenue and spending run to 2025. There are no gaps.
- **Magnitudes.**
  - GDP is 900 bn EUR in 1995 (ECU basis), 1,661 bn in 2015 and 2,211 bn in 2024, consistent with Istat after the 2024 benchmark revision.
  - Population is 56.8 m (1995) to 60.3 m (2015, the peak) and 58.9 m (2025). The `b` in 2019 is the switch to the permanent census, which removed registry overcounts. Per-person values before 2019 are therefore about 1 % too low against later years. This is small and is flagged in the data.
  - The price level (PLI EU27 = 100) is 95.7 in 2024 and the HICP is 122.3 (2015 = 100). Both are plausible.

## Households

- Real counts come from Eurostat `lfst_hhnhtych` (LFS) for 2006-2025: 23.4 m in 2006, 25.8 m in 2015 and 26.3 m in 2024. 2004 and 2005 are estimated as population ÷ EU-SILC household size (2.5), giving 23.0 m and 23.2 m, which joins smoothly onto 2006.
- The implied average size is population ÷ households: 2.49 in 2006, 2.34 in 2015 and 2.24 in 2024. That fits Istat's figure of about 2.2-2.3 members per household. The `b` flags in 2018 and 2021 are LFS breaks; neither causes a visible jump (25.73 to 25.76 m in 2018, 25.79 to 26.15 m in 2021).
- The summary note says "Households are estimated in some years", which is correct for 2004-2005.

## Verdict

The data is correct. Totals match Eurostat's % of GDP and Istat's notification exactly for 2024 and 2025, and they match Eurostat for 1995 and 2015. The revenue and COFOG structure is plausible for Italy, and the large swings (IRAP in 1998, rail debt in 2006, COVID in 2020, Superbonus in 2021-2023, RRF from 2021) are real events. There are two low-severity issues, both about presentation.

## Issues

1. **(low, other) 1998 IRAP reform shifts money between revenue groups with no flag or note.** Corporate tax -16 bn, social contributions -20 bn and other taxes +26 bn from 1997 to 1998. Readers will read this as a collapse in corporate tax. Suggested fix: add an IT note: "From 1998 the regional tax on productive activities (IRAP) replaced local income tax (ILOR) and health contributions, so money moves from corporate tax and social contributions to other taxes."
2. **(low, units) 1995-1998 values are ECU-converted** (9 % below the fixed-rate euro series in 1995), so "today's euros" understates 1995 in real terms. This is the cross-country issue already raised in GR.md. Suggested fix: the same fix as for the other euro adopters (use MIO_NAC for pre-adoption years in real-terms views, or add a note).
3. **(note, no fix needed) Superbonus spike in housing (2021-2023)** and defence below NATO figures. Both are real or definitional. They would benefit from a short page note.
