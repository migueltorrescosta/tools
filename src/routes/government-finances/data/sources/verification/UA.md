# Ukraine (UA): verification

Checked 2026-12-17 against the files built for w-zduz.1 (`sources/countries/UA.json`, the UA entry in `summary.json`, `detail/UA.json`). Plan: IMF GFS (GFSM 2014), general government (S13), national currency (UAH), converted to EUR with Eurostat `ert_bil_eur_a`.

## Sources checked

- IMF GFS_SOO and GFS_COFOG raw responses in the fetch cache (`c65bc456….json`, `63f8450b….json`). Every UA observation is on a **cash basis** (`BASES_OF_RECORDING_CASH_NON_CASH="CA"`), and 2021 and 2024 are marked provisional (`NATURE_OF_DATA="P"`).
- IMF WEO (October 2026 round, country update 2026-09-18), general government revenue, expenditure and net lending, in UAH and % of GDP:
  https://api.imf.org/external/sdmx/2.1/data/IMF.RES,WEO/UKR.GGR+GGX+GGXCNL+GGR_NGDP+GGX_NGDP+GGXCNL_NGDP.A?startPeriod=2000
- Consolidated budget of Ukraine (State Treasury execution data: state plus local budgets, without the Pension Fund and social insurance funds), revenue by item and spending by function, as republished by Minfin.com.ua (the Ministry of Finance site mof.gov.ua returned HTTP 403):
  - https://index.minfin.com.ua/ua/finance/budget/cons/income/2024/ (also /2023/ and /2015/)
  - https://index.minfin.com.ua/ua/finance/budget/cons/expense/2024/ (also /2023/ and /2015/)
  - That aggregator covers 2014 onwards only, so 2001 was checked against WEO alone.
- Not reachable: mof.gov.ua (403), ukrstat.gov.ua (no response), the IMF DataMapper API (blocked).

## Compared figures: general government totals (billion UAH, % of GDP)

GDP is WEO `NGDP` (2023: 6,628.0 bn UAH, the same as the State Statistics Service figure).

| Year | Item | Built (GFS) | % GDP | IMF WEO | % GDP | Diff |
|---|---|---:|---:|---:|---:|---:|
| 2024 (p) | Revenue | 4,136.3 | 54.0 | 4,140.3 | 54.0 | −0.1 % |
| 2024 (p) | Spending | 5,488.8 | 71.6 | 5,458.4 | 71.2 | +0.6 % |
| 2024 (p) | Balance | −1,352.5 | −17.7 | −1,318.0 | −17.2 | 0.5 pp |
| 2023 | Revenue | 3,580.8 | 54.0 | 3,583.3 | 54.1 | −0.1 % |
| 2023 | Spending | 4,872.4 | 73.5 | 4,865.2 | 73.4 | +0.1 % |
| 2023 | Balance | −1,291.6 | −19.5 | −1,281.9 | −19.3 | 0.2 pp |
| 2015 | Revenue | 831.8 | 41.8 | 832.9 | 41.9 | −0.1 % |
| 2015 | Spending | 847.1 | 42.6 | 855.9 | 43.0 | −1.0 % |
| 2015 | Balance | −15.3 | −0.8 | −23.1 | −1.2 | 0.4 pp |
| 2001 | Revenue | 71.8 | 34.0 | 68.4 | 32.4 | **+4.8 %** |
| 2001 | Spending | 73.7 | 34.9 | 74.6 | 35.3 | −1.2 % |
| 2001 | Balance | −1.9 | −0.9 | −6.2 | −2.9 | **2.0 pp** |

Balance equals revenue minus spending in every year (G1 − G2M = GNLB). The EUR figures in `summary.json` are the UAH values divided by the Eurostat annual rate. 2024: 4,136,288 / 43.469 = 95,154 M EUR, as built.

## Compared figures: national consolidated budget (billion UAH)

The consolidated budget leaves out the Pension Fund and the social insurance funds. General government includes them, so the GFS totals are higher.

| Year | Item | Consolidated budget | Built (GFS) | Main reason for the difference |
|---|---|---:|---:|---|
| 2024 | Revenue | 3,587.8 | 4,136.3 | + social contributions 555.2 (Pension Fund), grants recorded differently |
| 2024 | Spending | 4,944.0 | 5,488.8 | + Pension Fund pensions |
| 2024 | Balance | −1,356.2 | −1,352.5 | 0.3 % apart |
| 2023 | Revenue | 3,104.3 | 3,580.8 | as above |
| 2023 | Spending | 4,440.9 | 4,872.4 | as above |
| 2023 | Balance | −1,336.6 | −1,291.6 | 3 % apart |
| 2015 | Revenue | 652.0 | 831.8 | as above |
| 2015 | Spending | 679.9 | 847.1 | as above |
| 2015 | Balance | −27.8 | −15.3 | the social funds ran a small surplus |

Line-by-line matches, consolidated budget against GFS (million UAH):

| Year | Item | Consolidated | GFS |
|---|---|---:|---:|
| 2024 | Personal income tax | 583,625.7 | 583,625.7 (G1111) |
| 2024 | Corporate profit tax | 299,051.1 | 298,972.2 (G1112) |
| 2024 | VAT (domestic net + imports) | 734,455.4 | 734,455.4 (G11411) |
| 2015 | Personal income tax | 99,983.2 | 99,983.2 |
| 2015 | VAT | 178,452.3 | 178,452.4 |
| 2023 | Defence (0200) | 2,097,620.5 | 2,097,621.8 (GF02) |
| 2023 | Public order (0300) | 591,431.9 | 591,579.8 (GF03) |
| 2023 | Health (0700) | 217,419.5 | 217,419.4 (GF07) |
| 2023 | Education (0900) | 308,638.9 | 308,643.7 (GF09) |
| 2023 | Social protection (1000) | 514,130.7 | 960,671.6 (GF10): GFS adds Pension Fund pensions |
| 2015 | Defence | 52,015.8 | 52,015.9 |
| 2015 | Social protection | 176,339.8 | 368,555.0 (as above) |

## Plausibility

- **Revenue mix, 2024:** personal income tax 14 %, corporate tax 7 %, VAT 18 %, other taxes 10 %, social contributions 13 %, transfers 26 %, sales and property income 12 %. Before 2022, transfers are about 0.1 % of revenue. From 2022 they are foreign grants for budget support, mostly from the US and EU: 1,066 bn UAH in 2023, about 30 % of revenue. This is real and matches IMF programme documents. The label "EU funds and other transfers" fits only in part, since much of the money came from the US. VAT is missing for 2001 only and is counted in Other taxes (the note covers this).
- **Spending by function:** in 2015, social protection is 43 % (pensions), education 13 %, general public services 13 % (with 88 bn of interest) and defence 6 %. In 2023, defence is 43 %, social protection 20 % and public order 12 %. The wartime pattern is plausible. Defence covers cash spending only. Weapons donated in kind by partners are not in GFS, which a citizen may not expect.
- **L1 against total spending:** equal to within 0.05 % from 2012 to 2023. From 2001 to 2011, COFOG TOTOUT is 0.4–2.1 % above G2M; the exception covers 2001–10 and 2011 is within tolerance. From 2001 to 2013, sub-functions are published only for some groups; the exception covers this.
- **Magnitudes:** GDP in EUR (2023: 167.6 bn) is WEO `NGDP` divided by the Eurostat rate and matches Ukrstat. The exchange rates match NBU annual averages (2023: 39.54 UAH/EUR; 2024: 43.47).
- **Currency:** the hryvnia replaced the karbovanets in 1996, before the data starts (2001). There was no redenomination after that. The 2014–15 devaluation (EUR/UAH from 10.8 in 2013 to 24.2 in 2015) cuts the EUR series by about 40 % although UAH totals rose. This is real, but the page should explain it.
- **Population:** WEO `LP`, which is end-of-year (it equals Eurostat's 1 January figure for the next year). It has two breaks: 2014 (−5.5 %, Crimea and Sevastopol excluded) and 2022 (41.0 → 34.5 million, −16 %: occupation and refugees abroad). The 2022 break alone raises per-person figures by about 19 %. No flag or note marks either break.
- **Coverage breaks:** from 2014, fiscal data, GDP and population leave out Crimea, Sevastopol and the occupied parts of Donetsk and Luhansk; from 2022, all territory under occupation. No note says so.
- **Households:** none, because the UN file was not fetched. Ukrstat's household living-conditions survey publishes an average household size of about 2.5–2.6 persons.
- **Flags:** `flags` is `{}`. The IMF marks 2021 and 2024 as provisional, but the fetch does not read `NATURE_OF_DATA`. 2021 GFS net lending (−181.3 bn) differs from WEO (−216.5 bn) by 0.6 % of GDP.

## Verdict

**Issues, none blocking.** Totals match IMF WEO to within 1 % in 2015, 2023 and 2024. Tax lines and most function totals match the Treasury's consolidated-budget data to the decimal, and the differences from the consolidated budget are definitional (the social security funds). 2001 is less reliable: revenue is 4.8 % above WEO and the deficit 2 pp of GDP smaller. The fixes needed are metadata (notes and flags), not values.

## Issues

1. (medium) The IMF provisional flag (`NATURE_OF_DATA="P"`, 2021 and 2024) is not captured, so `flags` is empty. This affects every IMF country.
2. (medium) There is no note or break flag for the territorial coverage breaks in 2014 (Crimea, Donbas) and 2022 (full-scale invasion), or for the population drop in 2022. Per-person figures jump by about 19 % in 2022 because of the denominator.
3. (low) There is no note that UA GFS data are on a cash basis, unlike the accrual-based ESA data for EU countries.
4. (low) Defence leaves out military aid received in kind. Grants from 2022 (about 30 % of revenue) appear under "EU funds and other transfers", but much of the money came from the US.
5. (low) The 2001–2003 balance (GFS shows surpluses in 2002–03) differs from WEO by up to 2–3 pp of GDP. Early GFS data are a different compilation.
6. (low) Households are missing (known: UN file not fetched). Ukrstat publishes an average household size of about 2.5–2.6.

## National households (2026-12-18, bead w-zduz.3)

- Counts, typed into `manual.json` from the State Statistics Service (household living conditions survey; `zb_sdhdu2019.pdf`, `osdhdo2.pdf`): 2018 14,934.9, 2019 14,881.7, 2020 14,784.3, 2021 14,678.1, 2022 14,549.2 thousand.
- Sizes (same survey; `har2010_e.htm`, `Har2006_e.htm` and the PDFs): 1999 2.77, 2001 2.73, 2003 2.62, 2006-2009 2.60, 2010-2011 2.59, 2012-2014 2.58, 2015 2.59, 2016-2021 2.58, 2022 2.57; 2002, 2004 and 2005 interpolated.
- 2001-2017: Eurostat population ÷ size, scaled to the 2018 count (×1.10), estimated. Nothing from 2023 (no count, and the population ends on 1 January 2022 anyway).
- 2001-2022: 22 years, 5 counted, 17 estimated. Break flagged and noted in 2014 (Crimea, Sevastopol, occupied Donbas): households drop from 16.01 million (2014) to 15.07 million (2015) with the population.
- Per household is unavailable in 2023-2024, including the page's default year 2023 (falls back to % of GDP), by the owner's choice of no figures after 2022.
