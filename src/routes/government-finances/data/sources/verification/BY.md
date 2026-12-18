# BY (Belarus): verification

Checked 2026-12-17 against `sources/countries/BY.json`, the BY entry in `summary.json` and `detail/BY.json`.
Source: IMF GFS (GFSM 2014), general government (S13), national currency (BYN), 2003–2024. Denominators come from IMF WEO. Exchange rates come from Eurostat `ert_bil_eur_a` from 2016; earlier years use a rate implied by WEO.

## Sources checked

- Belstat, GDP by the production approach, 2024 (SDDS national summary data page): https://www.belstat.gov.by/en/ofitsialnaya-statistika/ssrd-mvf_2/natsionalnaya-stranitsa-svodnyh-dannyh/gdp-by-production-approach/2024
- Ministry of Finance, SDDS fiscal data page (defines the coverage: republican budget, Social Protection Fund and local budgets). The page timed out on fetch; the coverage definition comes from the search snippet. https://minfin.gov.by/en/sdds/d4da08b9f5e01b35.html
- 2024 consolidated budget surplus, 1.3 % of GDP. Trading Economics gives this figure and cites the Ministry of Economy. https://tradingeconomics.com/belarus/government-budget
- 2024 republican budget outturn: revenue BYN 44.6 bn, spending BYN 43.9 bn, surplus BYN 0.718 bn. This covers the republican budget only, not general government. https://myfin.by/article/economy/budzet-belarusi-za-2024-god-zakryli-s-plusom-do-etogo-zdali-deficita-38161
- BEROC fiscal review, which gives a 2023 consolidated budget surplus of 1.1 % of GDP: https://www.beroc.org/en/monitor/monetary/fiscal-environment-review-2023/
- IMF Article IV reports, 2016–2018: general government balance including the Social Protection Fund, and an augmented balance. https://www.imf.org/en/news/articles/2016/09/21/pr16143-republic-of-belarus-imf-executive-board-concludes-2016-article-iv-consultation and https://imf.org/-/media/Files/Publications/CR/2017/cr17383.ashx
- IMF 2018 technical assistance report on GFSM 2014 compliance: https://www.imf.org/-/media/files/publications/cr/2018/cr18261.pdf.md (HTTP 429; known only from the search snippet)

## Compared figures

Values are in BYN million; % of GDP uses WEO NGDP. WEO NGDP for 2024 is 255,124.2, which equals Belstat's production-approach GDP exactly.

| Year | Revenue (G1) | % GDP | Spending (G2M) | % GDP | Balance (GNLB) | % GDP | National / other reference |
|---|---|---|---|---|---|---|---|
| 2024 | 109,609.4 | 43.0 | 106,069.9 | 41.6 | +3,539.4 | +1.39 | Consolidated budget +1.3 % (Ministry of Economy via Trading Economics); agrees |
| 2023 | 93,946.2 | 43.5 | 91,271.6 | 42.2 | +2,674.6 | +1.24 | BEROC consolidated +1.1 %; agrees |
| 2015 | 37,666.5 | 41.9 | 35,629.9 | 39.6 | +2,036.6 | +2.27 | IMF Art. IV 2016: GG incl. SPF +1.9 % (a later vintage gives +0.8 %); differs by definition, see below |
| 2003 | 1,675.3 | 44.3 | 1,697.4 | 44.9 | −22.1 | −0.58 | No national GFS-basis figure found; plausible against IMF-era revenue of about 40–45 % of GDP |

Converted to EUR in the summary: 2024 revenue is EUR 31,131 m (109,609.4 / 3.5209), GDP EUR 72,460 m. In 2015 the implied rate is 1.771 BYN/EUR: 1.596 BYN/USD (WEO NGDP / NGDPD), which matches the NBRB average of about 15,926 old BYR per USD, times EUR/USD 1.1095. The 2003 implied rate is 0.2053 BYN/USD, which matches the actual average of about 2,050 old BYR per USD.

**National vs international.** National budget reports present the consolidated budget on a cash, budget-classification basis, which the IMF 2018 TA found still mixes in GFSM 1986 concepts; for example, privatisation proceeds are counted in non-tax revenue. IMF Article IV "overall" or augmented balances also include the nuclear power plant and off-balance-sheet operations. The IMF GFS series nets financial transactions out of revenue and spending. The gaps against the Article IV figures in 2015–2018 (for example 2018: GFS +4.1 % against the Article IV +0.4 %) are therefore definitional. The checks against narrower scopes, the 2023 and 2024 consolidated budget, agree within about 0.1 pp.

## Plausibility

- **Revenue mix, 2024** (shares of revenue): personal income tax 12.2 %, corporate tax 8.4 %, VAT 20.9 % (9.0 % of GDP), other taxes 16.0 % (excises, property and foreign-trade duties), social contributions 25.9 % (11.1 % of GDP; contributions to the Social Protection Fund, FSZN), transfers 3.6 %, sales and property income 13.1 %. All are plausible. The fall in corporate tax in 2011 (2.1 % of GDP against 3.4–3.7 %) is the hyperinflation and devaluation year, when profits were taxed with a lag. It is plausible.
- **Transfers group** ("EU funds and other transfers") holds IMF G13 grants: 0 before 2014, about 1.5 % of GDP in 2024. For Belarus these are not EU funds. They are most likely Russian payments, such as compensation for the oil "tax manoeuvre". The label is generic, but citizens may misread it.
- **COFOG L1, 2024** (shares of spending): social protection 31.5 %, economic affairs 15.1 %, education 12.8 %, health 12.7 %, general public services 8.7 %, housing 6.7 %, public order 6.1 %, defence 3.3 % (about 1.4 % of GDP, in line with SIPRI's 1.3–1.6 %), recreation 2.9 %, environment 0.3 %. Plausible.
- **COFOG L2 is not plausible in places** (this comes from the source classification, not the pipeline):
  - Social protection: L2 exists only for 2020–2024, and 87 % of it sits in GF1009 "n.e.c." (EUR 8.3 bn in 2024). Old age (GF1002) is only EUR 0.53 bn, so pensions, which the FSZN pays, cannot be seen.
  - Health: hospital services (GF073) and outpatient services (GF072) are 0 in every year from 2004 to 2024. From 2016, about 80 % of health spending sits in GF0740 "public health services". The page would show 0 spent on hospitals.
  - L2 is partial in 2003–2013, which `SUM_CHECK_EXCEPTIONS` covers, and GF10 has no L2 for 2014–2019.
- **Sum checks:** L1 against TOTOUT and G2M is off by up to 1 % in 2003–2010, which an exception covers. GF0180 has tiny negative values (−0.02 m), which is rounding.

## Gaps, currency, denominators

- Coverage is 2003–2024, with no internal gaps in the totals. GFS has no 2025 data yet.
- Currency: the BYN redenomination of 1 July 2016 (10,000:1) and the 2000 redenomination (1,000:1) are handled consistently. IMF GFS and WEO both publish current BYN for every year, so ratios carry across the breaks. The euro does not apply.
- Population (WEO): 9.13 m in 2024. Belstat gives 9.155 m on 1 Jan 2024 and 9.109 m on 1 Jan 2025, so this is fine. GDP magnitude: EUR 72 bn in 2024, fine.
- Households: none. The UN household-size fetch failed (HTTP 403); Belarus has 2019 census data on household size (about 2.5 people per household) that could fill this. The page note says "no household count is published", which is not accurate: the data exists but was not fetched.
- The `sources.gdp` list for BY (and for GE and MD) names `imf:weo` twice (`["imf:weo", "eurostat:ert_bil_eur_a", "imf:weo"]`). This is cosmetic.
- No flags are set. GFS 2024 may still be provisional, but nothing marks it.

## Verdict

The totals and balance agree with WEO and Belstat GDP and with consolidated-budget balances for 2023 and 2024 to within about 0.1 pp of GDP. The currency conversion is correct across both redenominations. Issues are limited to the L2 classification in the source (social protection, health), the misleading transfers label, the missing households and a duplicate source key.

## National households (2026-12-18, bead w-zduz.3)

- Size: UN DESA Database on Household Size and Composition, 2.67 (2005), 2.46 (2012), 2.34 (2019), read on statbase.ru and typed into `manual.json`; linear between them, flat outside.
- Households = WEO population ÷ size, unscaled, all estimated. 2003-2024: 22 years, all estimated (2024: 3.90 million). No break flags (size moves under 1.5 % a year).
