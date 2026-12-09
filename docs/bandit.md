# Multi-Armed Bandit: how it works

The model and choices behind `/bandit`. The logic is in `src/lib/bandit/`: `instance.ts` (arms, reward table, Beta helpers, Lai–Robbins), `policies.ts` (the algorithms), `simulate.ts` (the race and the game's scores) and `state.ts` (share links and input checks).

## The game

There are $K$ arms (2 to 10). Arm $i$ pays 1 with chance $\mu_i$, else 0. The seed draws each $\mu_i$ uniformly from $[0.1, 0.9]$, rounded to 2 decimals so the revealed chances are exact; "Chances by hand" replaces them. You get a budget of pulls (10 to 500, default 50) and see each arm's wins and pulls, with its Beta(1 + wins, 1 + losses) posterior as a small curve.

**Common random numbers.** The seed also fixes a reward table: `table[i][k]` is the reward of the $k$-th pull of arm $i$, drawn from that arm's own stream (`mix(seed, rewards, run, arm)`). Everyone who plays the game, you and every algorithm, reads the same table, so a difference in score comes from the choices made, not from luck. The table for a longer budget extends the shorter one.

**Regret.** The page reports pseudo-regret, $R_T = \sum_{t=1}^{T} (\mu^* - \mu_{a_t})$, with $\mu^* = \max_i \mu_i$. It has far less variance than the realised reward gap and is the quantity the bounds speak about (Lattimore and Szepesvári 2020, ch. 4). Wins are shown too.

After the last pull the page reveals the chances and scores the four algorithms on your table. Each algorithm's score is the mean over 200 replays of its own coin flips (`gameScores`), since a single replay of a randomised algorithm on 50 pulls is noisy. The strip under the table shows your pulls and one replay of Thompson sampling.

## The algorithms

All four see only each arm's pulls $n_i$ and wins $s_i$; argmax ties are broken at random, so arm A gets no edge.

- **Thompson sampling** (Thompson 1933): draw $\theta_i \sim \mathrm{Beta}(\alpha_0 + s_i, \beta_0 + n_i - s_i)$ and pull the largest. Beta draws are $X/(X+Y)$ for gamma draws $X, Y$ (`logGammaDraw` in `src/lib/variates.ts`), computed in log space so large counts don't overflow. Prior $(\alpha_0, \beta_0) = (1, 1)$ by default.
- **UCB1** (Auer, Cesa-Bianchi and Fischer 2002): pull the largest $\hat\mu_i + \sqrt{c \ln t / n_i}$, with $t$ the pulls so far; an unpulled arm ranks first. $c = 2$ is the paper's UCB1.
- **ε-greedy**: with chance $\varepsilon$ (default 0.1) a uniformly random arm, else the largest mean so far; an unpulled arm ranks first, so each is tried once.
- **Uniform**: a uniformly random arm every pull, the allocation of a plain A/B test.

Each algorithm has its own random stream per run (`mix(seed, policy, index, run, replay)`), so adding or removing one never changes another's run.

## The race

The race plays every algorithm on the game's arms for a horizon $T$ (default 1,000) over many runs (default 200). Run $r$ draws a fresh reward table, and all algorithms read that same table. Runs × horizon is capped at $10^6$, which keeps the race to a few seconds on the main thread, chunked over animation frames (about 14 ms each); a worker wasn't needed at that size.

The regret chart shows the mean over runs and a band from the 10th to the 90th percentile of runs, at about 240 checkpoints spaced both evenly and geometrically, so the linear and log pull axes both look smooth. The dashed line is the Lai–Robbins bound $\ln t \cdot \sum_{i: \Delta_i > 0} \Delta_i / \mathrm{kl}(\mu_i, \mu^\star)$, with $\Delta_i = \mu^\star - \mu_i$ and $\mathrm{kl}(p, q) = p \ln \frac{p}{q} + (1-p) \ln \frac{1-p}{1-q}$: any algorithm that is consistent on every instance has $\liminf R_T / \ln T$ at least this constant (Lai and Robbins 1985). It is asymptotic, so early on an algorithm can sit below it. Thompson sampling reaches it for Bernoulli arms (Kaufmann, Korda and Munos 2012); UCB1 grows like $\ln t$ with a larger constant; fixed ε-greedy grows linearly at about $\varepsilon \bar\Delta$ per pull and Uniform at $\bar\Delta$, where $\bar\Delta$ is the mean gap over all arms.

`simulate.spec.ts` checks this on two arms (0.7 and 0.3, seed 7, 40 runs of 10,000 pulls): Thompson sampling and UCB1 add no more over the decade 1,000 to 10,000 than twice what they added from 100 to 1,000, Thompson sampling ends within a factor 2 of the Lai–Robbins line, ε-greedy adds over six times as much in the later decade and pays $\varepsilon \Delta / 2 = 0.02$ per pull, and Uniform pays $\Delta / 2 = 0.2$.

The second chart shows the mean share of pulls so far on a best arm.

## Inside one run

The last panel steps one run (run 0, the game's table extended to the horizon) of one algorithm at a time. Each curve is an arm's Beta($\alpha_0 + s_i$, $\beta_0 + n_i - s_i$) density, scaled to its own peak so a sharp posterior doesn't flatten the others; the tick on the axis is the true chance. The dot on each curve is the value the algorithm ranks that arm by: the Thompson draw, the UCB1 bound (clamped to 1 on the chart; the table shows the value) or the mean so far. Uniform has none.

## Share links

`state.ts` writes the seed (`s`), arms (`k`), pulls (`n`), chances by hand (`m`, joined by `_`), horizon (`t`), runs (`r`), prior (`a`, `b`), ε (`e`), UCB scale (`c`), the log axis (`x=log`), the race view (`v=race`) and the stepped algorithm (`w`). The same string is saved in localStorage under `bandit:state`. Your pulls are not in the link, so a shared link gives a friend the same game, unplayed.

## Deliberate choices

- Bernoulli rewards only, and pseudo-regret only.
- The research notebook behind this tool was a Bayesian A/B posterior sketch, not a bandit, so nothing is ported from it. A/B framing, KL-UCB, drifting arms, Gaussian rewards and best-arm identification are left for later.
- The race uses the game's arms, so it shows their chances; it sits behind the Race step so the game comes first.
