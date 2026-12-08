# Fines vs Inspections

`/fines-vs-inspections` simulates and fits the dots-task enforcement experiment of Teodorescu, Plonsky, Ayal and Barkan (2021, PNAS): does frequent inspection deter dishonesty more than a large fine of equal expected value? The owner's design decisions are recorded on bead w-v7vk.

## The game

Each participant knows which side pays (the profit side) for the whole experiment. On every trial they say which of two boxes has more dots. Answering the profit side pays R, unless an inspection finds the answer wrong, which pays −F instead; the other side always pays 0 (`payoff` in `src/lib/fines-vs-inspections/model.ts`). Inspection happens with probability q, drawn after the answer, and q and F are announced. A trial is tempting when the unpaid side has more dots.

Every participant plays a baseline game without inspection, then the game of one parameter set, assigned in balanced shuffled order (`assign` in `simulate.ts`). The tempting share, R and the population are shared by all sets; q, F, the weighting (γ, δ) and a moral shift can differ per set.

## Behaviour

- **Weighted EV** lies with the fixed probability `σ(α_i + d_s)`, with `d_s = −β w(q_s)(R + F_s) − m_s` (`setEffect`). The decision weight `w` is linear in log-odds (`weight`): `logit w = γ logit q + ln δ` (Gonzalez and Wu 1999). γ = δ = 1 is Becker's expected value. With γ > 1 rare inspections are underweighted, and the break-even line `ln F = ln R − γ logit q − ln δ` is straight in (logit q, ln F) with slope −γ. That is the "logarithmic relation" between fine and frequency, and γ measures how much more frequency counts than severity.
- **Learner** starts from the announced value of a lie, `(1 − q)R − qF`, and moves it toward each lie's outcome with learning rate η (`play` in `simulate.ts`). It learns only from lies it tells, so a single large fine can make it stop lying for good (the hot stove effect, Denrell and March 2001). With the default population it therefore predicts that rare large fines deter more, the opposite of PNAS.

The defaults (`DEFAULT_POPULATION` and `DEFAULT_SET_BEHAVIOUR` in `presets.ts`) put the baseline lie rate near PNAS's one third, about 5% honest errors, and γ = 1.5.

## The equal-value ladder

The built-in sets have q ∈ {6%, 10%, 33%, 66%, 90%, 94%} and the fine that keeps a lie worth 0.1 points, `F = ((1 − q)R − 0.1)/q` (`fineForValue`), rounded to 0.01. Under this tool's payoff rule (a caught lie also loses R), PNAS's own pairs (q 0.9, F 11 and q 0.1, F 99) no longer have equal value.

## Estimation

Data is a long CSV with one row per trial (`COLUMNS` in `csv.ts`); the simulator downloads the same format. A game with q = 0 is the baseline.

Honest errors and lies are separated per person: on non-tempting trials only an error gives the unpaid side, `P = ε(1 − κ)`; on tempting trials the profit side comes from an error or a lie, `P = ε + (1 − ε)κ` (`cellLogLik` in `mcmc.ts`). The likelihood needs only four counts per person and game (`tally` in `data.ts`). Participants whose unpaid-side rate on non-tempting trials is above a threshold (35% by default, as in PNAS) are left out (`excluded`).

The hierarchical model is `logit κ_{i,s} = α_i + d_s`, with `α_i ~ N(μ, σ²)`, `logit ε_i ~ N(μ_e, σ_e²)` and `d_baseline = 0`. The descriptive fit leaves each `d_s` free; the structural fit ties them to `d_s = −β w(q_s; γ, δ)(R + F_s)`. Both run by Metropolis-within-Gibbs in a worker (`fit` in `mcmc.ts`; priors in `PRIORS`), with conjugate steps for the population and random-walk steps tuned to 44% acceptance during warm-up. Convergence is reported as split-R̂ and ESS over the population and set parameters (`diagnostics` in `posterior.ts`); R̂ < 1.05 and ESS > 100 pass.

The answers (`posterior.ts`): each person's κ in the baseline game and in their set and ε; the typical κ of each set, averaged over the population; how many people have κ above a threshold, counted in every draw; the probability that one set lowers lying more than another; expected points per trial; posterior predictive checks of each person's tempting-trial answers; and regret against optimal play.

## Optimal play

After seeing more dots on one side, a player believes the profit side is ahead with probability π (Bayes' rule with ε and the tempting share, `belief`). Answering the profit side beats the unpaid side when `π > (qλF − (1 − q)R)/(q(R + λF))` (`threshold`), where λ weighs fines as losses (1 risk-neutral, about 2.25 loss-averse). The map shades where lying pays and where even a profit side seen ahead is not worth answering.

## Checks

`model.spec.ts` checks the payoffs, the weight's log-odds form, the ladder's value, the threshold's break-even and the expected score by enumeration. `mcmc.spec.ts` recovers the set effects and people of a simulated run. `data.spec.ts` covers the CSV round trip, the tallies and the queries.
