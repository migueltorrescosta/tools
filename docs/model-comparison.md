# Model Comparison

`/model-comparison` fits several named curve models to the same (x, y) data and compares them: which model is more probable, which predicts better, what each says about its parameters, and how much of the data it takes to tell them apart. Everything runs in the browser, in Web Workers. It generalises a stub notebook on sigmoid versus exponential growth.

## Data

- **Generated from a model:** a true model and its parameters, n equally spaced x, Gaussian (σ of y) or multiplicative (σ of ln y) noise, and a seed. The default is a logistic curve (K = 1, r = 1, turning at x = 6) on x from 0 to 10 with σ = 0.02, so the sweep shows the models separating around the turn.
- **US population, 1790 to 1950:** resident population in millions, as each year's U.S. Census Bureau "Decennial Census Historical Facts" page states it (census.gov/programs-surveys/decennial-census/decade/decennial-facts.html). Works of the US government are public domain (17 U.S.C. §105). Pearl and Reed (1920) fitted a logistic curve to these counts. 1830 and 1840 follow census.gov (12,860,702 and 17,063,353); some tables print other counts.
- **Yeast growth (Carlson, 1913):** amount of yeast at hours 0 to 18, from Carlson, Biochemische Zeitschrift 57:313–334 (1913), as reproduced by Pearl (1927, doi:10.1086/394288); the table is copied from Lomen and Lovelock's data page (math.arizona.edu/~dsl/byeast.htm). Published before 1929, so public domain in the US; the counts are facts.
- **My data:** pasted or uploaded CSV, read with the Symbolic Regression parser (`src/lib/symbolic-regression/csv.ts`); the header row is optional, two columns are picked when there are more. At most 1,000 rows. Pasted data over 4,000 characters is saved on the device but left out of the share link.

## Models

Each model is a mean curve plus noise. Each fit standardises the points it uses (all of them, or the first m in the sweep): t = (x − x₀)/s_x runs from 0 to 1 (x₀ the first x, s_x the range), u = x / x_max for the power law, ỹ = y / s_y with s_y = max |y|. Parameters live on an unconstrained scale with normal priors (standard deviations below, times the "Prior width" factor):

| Model       | Formula (user units)       | Free parameters and prior sd |
| ----------- | -------------------------- | ---------------------------- |
| Linear      | a + b(x − x₀)              | ã 2, b̃ 4                     |
| Quadratic   | a + b(x − x₀) + c(x − x₀)² | ã 2, b̃ 4, c̃ 4                |
| Exponential | A e^{r(x − x₀)}            | ln Ã 3, r̃ 5                  |
| Logistic    | K / (1 + e^{−r(x − c)})    | ln K̃ 2, r̃ 5, c̃ ~ N(0.5, 1.5) |
| Gompertz    | K e^{−e^{−r(x − c)}}       | as logistic                  |
| Power law   | A x^b (every x > 0)        | ln Ã 2, b 3                  |

r means the same early growth rate in the exponential, logistic and Gompertz. Noise: ỹ ~ N(μ, σ²) (Gaussian) or ln y ~ N(ln μ, σ²) (multiplicative, y > 0), with ln σ ~ N(ln 0.1, 1.5²), not scaled by the prior width. Log-likelihoods, evidence and ELPD are reported in the user's units (the −ln s_y per point is added back; the multiplicative density includes −ln y).

## Inference (`src/lib/model-comparison/inference.ts`, `compare.ts`)

1. Mode of the log posterior by multi-start BFGS (`src/lib/minimise.ts`, finite-difference gradients), polished by Nelder–Mead and BFGS.
2. Laplace: ln Z ≈ ln p(y, θ̂) + (d/2) ln 2π − ½ ln det H, H from `deconvolution/fitcore.ts`'s `hessian`.
3. Importance sampling from a multivariate t (ν = 5) at the mode with covariance H⁻¹ (2,000 draws), Pareto smoothed (`psis.ts`: Zhang and Stephens' GPD fit with the `loo` package's weak prior). ln Z is the mean smoothed weight.
4. When k̂ > 0.7 (or H isn't positive definite): adaptive Metropolis from `deconvolution/bayes.ts` (4 chains, half warm-up), then bridge sampling (Meng and Wong's iterative estimator, normal proposal fitted to the first half of the draws, as in Gronau et al. 2017). R̂ and ESS are shown in Checks.

## Metrics

- **P(model | data):** softmax of ln Z, equal prior odds. The headline for generated data (one of the models made it).
- **ΔELPD-LOO ± SE:** PSIS-LOO from the same draws (raw importance ratios divided by each point's likelihood, smoothed per point); SE = √(n Var(differences)). The headline for the presets and pasted data, where none of the models is exactly true. LOO points with k̂ > 0.7 are counted in Checks, not refitted.
- **Stacking weights:** maximise Σᵢ ln Σₖ wₖ exp(elpdᵢₖ) by EM on the weights.
- **ΔAICc and ΔBIC,** labelled approximations, from the maximum likelihood (BFGS on the likelihood from the posterior mode); k counts σ.
- **R²** of the maximum-likelihood curve, for context only.
- **Prior flip:** the whole pipeline reruns with every curve prior half and twice as wide (starting from the base mode, 1,000 draws); when the most probable model changes, an alert says so.
- **Not pinned down:** a parameter whose posterior sd is above 0.8 of its prior sd, or whose posterior mean moves by more than its sd, or whose sd grows by half, when the priors are twice as wide. The second and third catch the logistic before its turn, where the prior holds K and c on a ridge even though the posterior looks narrow.

## The sweep

"When can you tell them apart?" refits every model to the first m points, at up to 10 cut-offs from max(6, n/5) points to all of them, on a pool of workers (all the data first). The chart plots P(model | data) (generated data) or the stacking weight (other data) against the last x fitted, with the true turning point for a generated logistic or Gompertz. The "Data fitted" slider shows any cut-off in the fit, table and parameters. Each cut-off standardises its own points, so its priors, like its fit, know nothing of the points after it; the curves still run over the whole dataset's x range.

## Deliberate choices

- Curve fitting only (owner's answer); count noise (Poisson, negative binomial), posterior predictive checks, distribution fitting, leave-future-out ELPD and a Richards model are later work.
- One noise model for all models, so their likelihoods are densities of the same y.
- No likelihood-ratio p-values: the exponential is a boundary case of the logistic (K → ∞), where χ² asymptotics fail.
- Inference seeds are fixed (Advanced), so a share link reproduces the numbers.
