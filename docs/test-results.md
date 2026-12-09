# Test Results: how it works

The details behind `/test-results`. Set how common a condition is among the people tested (prevalence), and the test's sensitivity and specificity. The page says, in counts of people, what a positive or negative result means. It is educational, not a diagnosis.

## Model

With prevalence _p_, sensitivity _se_ and specificity _sp_, out of everyone tested:

|                   | Tests positive                   | Tests negative         |
| ----------------- | -------------------------------- | ---------------------- |
| Has the condition | _p·se_ (found)                   | _p·(1 − se)_ (missed)  |
| Healthy           | _(1 − p)·(1 − sp)_ (false alarm) | _(1 − p)·sp_ (cleared) |

- PPV, the chance a positive is right: _p·se / (p·se + (1 − p)(1 − sp))_.
- NPV, the chance a negative is right: _(1 − p)·sp / ((1 − p)·sp + p·(1 − se))_.
- Likelihood ratios: LR+ = _se / (1 − sp)_, LR− = _(1 − se) / sp_; post-test odds = pre-test odds × LR (Deeks & Altman 2004).

`src/lib/test-results/bayes.ts` holds the maths; `bayes.spec.ts` checks it against hand-computed values: PPV 9.02 % for a 99 %/99 % test at 1 in 1,000, PPV = 50 % exactly when sensitivity = specificity = 1 − prevalence, the Casscells (2 %) and Gigerenzer & Hoffrage (7.8 %) answers, and the published mammography PPV1 of 4.4 %.

## Presets

Each preset's numbers are exactly as its source gives them (`src/lib/test-results/presets.ts`); the note under the picker gives the setting and the interval.

| Preset                                       | Sensitivity     | Specificity | Prevalence                                | Source                                                                            |
| -------------------------------------------- | --------------- | ----------- | ----------------------------------------- | --------------------------------------------------------------------------------- |
| Screening mammogram (US, digital, 2007–2013) | 86.9 %          | 88.9 %      | 0.59 % (5.1 found + 0.8 missed per 1,000) | Lehman et al. 2017, Radiology, doi:10.1148/radiol.2016161174 — gives PPV1 4.4 %   |
| Rapid COVID antigen, with symptoms           | 73.0 %          | 99.1 %      | 5 % (the review's example)                | Dinnes et al. 2022, Cochrane, doi:10.1002/14651858.CD013705.pub3                  |
| Rapid COVID antigen, no symptoms             | 54.7 %          | 99.7 %      | 0.5 % (the review's example)              | same                                                                              |
| PSA, 4.1 ng/mL cut-off                       | 20.5 %          | 93.8 %      | left to the reader                        | Thompson et al. 2005, JAMA, doi:10.1001/jama.294.1.66                             |
| Rapid HIV, Determine Ag/Ab Combo             | 88.5 %          | 99.1 %      | left to the reader                        | Smallwood et al. 2016, PLOS ONE, doi:10.1371/journal.pone.0149592                 |
| Classic puzzle: Casscells                    | 100 % (assumed) | 95 %        | 0.1 %                                     | Casscells et al. 1978, NEJM, doi:10.1056/NEJM197811022991808                      |
| Classic puzzle: mammography                  | 80 %            | 90.4 %      | 1 %                                       | Gigerenzer & Hoffrage 1995, Psychological Review, doi:10.1037/0033-295X.102.4.684 |

PSA and HIV keep the prevalence the reader set: the PSA cohort's 21.9 % is among biopsied men, not a screening rate, and HIV prevalence depends on who is tested. The picker shows a preset whenever the numbers match it, so a shared link names its test.

## Deliberate choices

- **Natural frequencies first** (owner: lay-first). The headline counts people ("Only 5 of 115 positives have it"), then gives PPV and NPV as percentages and "1 in N". Formulas and likelihood ratios sit in the "For clinicians" fold. Counts of people make Bayesian answers far more often right than percentages (Gigerenzer & Hoffrage 1995).
- **Population.** Auto picks the smallest of 1,000, 10,000, 100,000 and 1 million in which at least 5 people are expected to have the condition and at least 5 to test positive rightly (owner decision). Counts are the expected counts rounded to whole people by largest remainder, so they add up; the percentages use the exact values, so "5 of 115" can differ slightly from the PPV. When the counts' share is off from the PPV (or NPV) by more than 2 points and more than 20 % of it, or shows none or all of a group where the exact chance is neither (as at 1 in a million, where "1 of 2 positives" stands for 35 % and "0 of 40" for 0.12 %), a line under the result names the result and gives its exact chance (the positive one when both are off).
- **Separate sensitivity and specificity.** The notebooks this replaces used one "accuracy" for both; at low prevalence the PPV depends almost only on specificity.
- **Sliders.** Prevalence on a log scale (1 in a million to 1 in 2), specificity on a "nines" scale (−log10(1 − sp), 50 % to 99.9999 %); the text boxes take any value, and prevalence also takes "1 in 200".
- **Picture.** A frequency tree (branch widths grow with the square root of the count) and an icon array of one square per person, grouped by outcome, up to 10,000 squares. "Only those who test positive" redraws just the positives.
- **Map.** PPV over prevalence × specificity at the current sensitivity, with dashed lines at 50 % and 90 %: PPV = _t_ where 1 − sp = _p·se·(1 − t) / (t·(1 − p))_.
- **Not yet:** repeat testing (it needs a conditional-independence caveat), uncertainty bands on PPV (the preset notes give the intervals instead), pooled testing.
