# Symbolic Regression: how it works

The details behind `/symbolic-regression`. The page's "How it works" gives the short version.

## Data

Load a CSV: comma, semicolon and tab delimiters are detected. Pick the column to predict and how each other column enters: Exclude leaves it out, Include uses its values as numbers, and Categorical treats each distinct value as a level, so equations can use 1_A(column): 1 when the row's level is in the set A, else 0. A categorical column has 2 to 32 levels; past 10 the page warns that the search slows and may overfit. Rows with a missing or non-numeric value in the target or an Include column are dropped. A random share of the rows, set by Validation (%) and picked by the seed, is held back to score each equation; constants are never fitted to them.

## Search

A genetic search after PySR (Cranmer 2023, [arXiv:2305.01582](https://doi.org/10.48550/arXiv.2305.01582)) runs on Web Workers for the time budget, combining the chosen operators and fitting constants to the training rows by Levenberg–Marquardt. It keeps a Pareto front: the equation with the lowest training MSE at each complexity, each then refitted on all training rows and scored on the validation rows. The equation marked **best** balances accuracy against simplicity (see Metrics). Select any equation or point on the Pareto plot to inspect it, or hover one to preview it in the plots.

Run starts a fresh search; while it runs, Run turns into Stop, and Continue resumes a stopped search. The run settings (time budget, seed, workers, validation share and operators) sit behind the Advanced line in the Run box, which names their current values.

The result shows the selected equation with its complexity and validation R²; More metrics holds the MSEs, the RMSE and the score. The list shows three equations: the simplest, the one marked best and the most accurate (plus the selected one, when you picked another); Show all lists the whole front. Copy copies the selected equation as text, LaTeX, Python or JavaScript, picked in the menu beside it. Download CSV saves your data with the selected equation's predictions and each row's split.

## Metrics

- **Complexity:** nodes in the expression tree; every constant, input, indicator and operator counts 1 (PySR's default).
- **Train MSE:** mean squared error on the training rows, after refitting the constants on them.
- **Validation MSE** and **RMSE:** the same on the held-out rows; the RMSE is in the target's own units.
- **Validation R²:** the share of the target's variance on the validation rows that the equation explains: 1 is a perfect fit, 0 no better than the mean, below 0 worse.
- **Score:** PySR's score, on validation MSE: −Δ ln(MSE) / Δ complexity against the next simpler equation on the front. High means the added terms pay off.
- **Best:** among the equations within 1.5× the lowest validation MSE, the one with the highest score, ties going to the simpler.
- **Colour:** 1 − √(1 − R²), clamped to 0 to 1: red at validation R² 0 or below, green at 1. It follows the share of the target's spread explained, so 0.99 and 0.9999 look alike.

## Privacy

Your data never leaves the browser. Datasets under about 2 MB and the last results are saved in local storage. The share link carries only the settings and, for an example, its name.
