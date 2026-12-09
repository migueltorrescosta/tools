# Liar's Game

Play a money-elimination game against bots, or run tournaments between bots. Ported from a 2025 notebook; no paper analyses this exact game.

## Rules

n players start with ¥100 each. Each round every player still in gives an amount c_i from 0 to their wealth w_i, in secret. The smallest giver is out (an exact tie is drawn at random from the seed). Their whole wealth replaces their gift in the pot P, and P is split equally among the n − 1 survivors. The game lasts exactly n − 1 rounds.

Money is in integer cents (`src/lib/liars-game/engine.ts`). P rarely divides by n − 1: each survivor gets ⌊P/(n − 1)⌋ and the leftover cents (fewer than n − 1) go one each to survivors drawn at random, so the total stays exactly 100n yen.

## Analysis

Let k_i = w_i − c_i (what i kept). After a round, survivor wealth is w_i' = k_i + P/(n − 1), the same share for all, so:

1. Money is conserved, and the gap between two survivors equals the gap in what they kept (up to the 1¢ leftover). Giving everything makes you the poorest survivor.
2. With 2 left, the bigger gift wins, so all in is weakly dominant and the richer player wins.
3. With 3 equal players, the smallest giver is out and the one who kept more wins the final: the middle giver wins. Any common gift is a pure equilibrium.
4. Giving min_{j≠i} w_j + 1¢ guarantees survival (nobody can give more than they have) and is the cheapest guaranteed survival. If everyone does this and the poorest goes all in, wealth ranks freeze and the richest after round 1 wins, so round 1 becomes "be the second-smallest giver". It is a best response on that path, not a dominant strategy.
5. Lasting long is not winning: in the notebook's field, "Everything" has mean position 0.64 but never wins.

`engine.spec.ts` checks 1, 2, 3 and 4 on simulated games.

## Bots

A bot is a function of a frozen snapshot (round, players in, players at start, own seat, wealth and who is in, a seeded random source) returning a share of its own wealth; the engine clamps it to [0, 1], turns NaN, non-numbers and exceptions into 0, and rounds to the cent. The notebook's bots are presets of 8 families (`bots.ts`): fixed share, random share, random then all in, ramp to all in (1 − (n − 2)/n0), exponential approach (1 − rate^r), just above the poorest, just below the poorest, and low early then above the poorest ("Hrna ox").

Deliberate differences from the notebook:

- "Slightly less" and "Hrna ox" returned amounts in yen, which the notebook clamped to 1, so both played "Everything". They now return shares.
- The ε of 1e-8 (relative to own wealth) is a margin of 1¢.
- Bots get a snapshot, not the live game, and copies of one bot are separate seats (the notebook keyed players by class name).

## Tournaments

The same roster plays G games (100 to 100,000) in a module worker (`tournament.worker.ts`, no eval; it takes the generic `/_app/immutable/workers/*` policy in `_headers`). The ranking is by win rate per copy (wins ÷ (games × copies)), with mean position (0 = first out, 1 = winner) second; ± is one standard error, treating copy-games as independent. The survival chart shows the share of each bot's copies still in after each round; its last point is the win rate.

With the notebook's eleven bots, 20,000 games, seed 0, the win rates are 42.1% (Bold slightly more), 37.5% (Slightly more), 14.7% (Hrna ox), 5.7% (Two over n) and 0 for the rest, matching a Python port of the fixed notebook (41.7%, 37.9%, 14.7%, 5.7%).

## Sources

- Fujishima, McAdams and Shoham (1999), survival auctions, IJCAI-99.
- Baye, Kovenock and de Vries (1996), all-pay auctions, doi:10.1007/BF01211819.
- Bulow and Klemperer (1999), the generalized war of attrition, doi:10.1257/aer.89.1.175.
- Cinyabuguma, Page and Putterman (2005), expulsion in public goods games, J. Public Econ. 89.

## Later

A strategy code editor (a sandboxed eval worker with its own `_headers` entry) is a separate bead.
