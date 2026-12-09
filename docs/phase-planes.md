# Phase Planes: how it works

The definitions behind `/phase-planes`, a phase-portrait tool for autonomous planar systems $\dot x = f(x, y)$, $\dot y = g(x, y)$. The page's "How it works" gives the short version. The logic is in `src/lib/phase-planes/`.

## Input

The right-hand sides are typed as formulas (`formula/`), a trimmed fork of Information Pricing's Pratt parser: `+ - * / ^` (also `**`), parentheses, `sin cos tan asin acos atan sinh cosh tanh exp ln log sqrt abs sign` (one argument each; `log` is the natural log) and the constants `pi` and `e`. Every other name except `x` and `y` becomes a parameter with a slider (presets set its range; new names get $[-5, 5]$ starting at 1). `t` is refused: the system must be autonomous. Errors point at the character that caused them, and the portrait keeps the last system that parsed.

Formulas compile to nested closures (`compile.ts`), never `new Function`, so the page keeps its strict CSP. The Jacobian is exact: `diff.ts` differentiates the tree symbolically and folds constants so it also reads well in TeX. The Jacobian fold renders only while open, and shows "Too long to show" when the TeX passes 5,000 characters (the derivative of a long product grows quadratically).

Matrix mode edits $A = \begin{pmatrix} a & b \\ c & d \end{pmatrix}$ and writes the formulas `a*x + b*y`, `c*x + d*y`, so both modes share one pipeline. Switching to Equations keeps that text; switching an affine system without parameters to Matrix reads $A$ off its Jacobian.

## Classification (`linear.ts`)

With $\tau = \operatorname{tr} A$, $\Delta = \det A$ and $D = \tau^2 - 4\Delta$ (Strogatz §5.2):

| Case                                | Type                                                              |
| ----------------------------------- | ----------------------------------------------------------------- |
| $\Delta < 0$                        | saddle                                                            |
| $\Delta > 0$, $D > 0$               | node, stable if $\tau < 0$                                        |
| $\Delta > 0$, $D < 0$, $\tau \ne 0$ | spiral, stable if $\tau < 0$; turns anticlockwise if $A_{21} > 0$ |
| $\Delta > 0$, $\tau = 0$            | centre                                                            |
| $D = 0$, $A = \lambda I$            | star node                                                         |
| $D = 0$, $A \ne \lambda I$          | degenerate node (one eigenvector)                                 |
| $\Delta = 0$, $\tau \ne 0$          | line of equilibria, attracting if $\tau < 0$                      |
| $\Delta = 0$, $\tau = 0$, $A \ne 0$ | shear flow                                                        |
| $A = 0$                             | every point fixed                                                 |

"Zero" means within a tolerance relative to the matrix: $10^{-9}\max(1, \lVert A\rVert)$ for $\tau$ and $10^{-9}\max(1, \lVert A\rVert^2)$ for $\Delta$ and $D$, so slider steps that land on a border are named correctly. Equilibria of nonlinear systems are only known to about $10^{-8}$ (a double root, such as two tangent nullclines, cannot be located more closely in double precision), so their Jacobians use $10^{-6}$. Affine systems keep $10^{-9}$.

Saddles, nodes, spirals, stars and degenerate nodes are hyperbolic. For a nonlinear system the page names a type only for those (Hartman 1960). Centres and the $\Delta = 0$ cases are non-hyperbolic: the page says "linearisation inconclusive" because the nonlinear terms decide. Stars and degenerate nodes get a note that their stability is certain but they may become spirals.

Eigenvalues use the cancellation-free form $q = (\tau + \operatorname{sgn}\tau \sqrt{D})/2$, $\lambda_{1,2} = q, \Delta/q$. Eigenvectors are taken orthogonal to the larger row of $A - \lambda I$, normalised with their first non-zero component positive.

## Equilibria (`equilibria.ts`)

Seeds come from the cells of a 24-cell grid over the view where both $f$ and $g$ change sign, plus a 7 × 7 lattice. Each seed runs damped Newton with the exact Jacobian, switching to Levenberg–Marquardt where the Jacobian is singular, and halving the step until the residual falls. A point is kept when the residual reaches rounding level, it lies in the view (2% margin), and no earlier point is within $10^{-6}$ of the view size. When more than three non-isolated equilibria (lines, shears) are found, they fill a curve, and one marker near the centre stands for them with a note. At most 50 are kept.

The notebook this tool replaces called $(1, 0)$ of $\dot x = (1 - x^2)(x + y)$, $\dot y = x^2 + y^2 - 1$ a stable node. Its Jacobian is $\begin{pmatrix} -2 & 0 \\ 2 & 0 \end{pmatrix}$, with $\lambda = 0, -2$: it is non-hyperbolic, and on the invariant line $x = 1$ the system is $\dot y = y^2$, so orbits just above it escape. The "Semi-stable point" preset shows this, and `equilibria.spec.ts` holds all four of its equilibria.

## Drawing

- **Arrows** (`arrows.ts`): 20 across, all the same length, so direction reads cleanly; colour encodes speed on a log scale in five levels of `--data-1` mixed into the background, with the range in the key.
- **Nullclines** (`nullclines.ts`): marching squares over a 120-cell grid (Lorensen and Cline 1987, 2D case). Each edge crossing is refined by 10 bisection steps; if $|f|$ grows instead of shrinking, the sign change is a pole (like $-x/y$ at $y = 0$) and is dropped.
- **Equal aspect**: the view is a square, stored as centre and half-width.

## Trajectories (`ode.ts`, `portrait.ts`)

Dormand–Prince 5(4) with FSAL and a PI step controller (Hairer, Nørsett and Wanner, §II.4: $h \leftarrow 0.9\,h\,\mathrm{err}^{-0.17}\,\mathrm{err}_\mathrm{old}^{0.04}$), relative tolerance from the Accuracy line (default $10^{-6}$) and absolute tolerance $10^{-9}$ of the view width. A step moves at most 1/150 of the view, so polylines stay smooth. Each direction stops at the first of: the time limit (default 50), leaving a box three view-widths out, a non-finite value, a step below $10^{-12} \max(1, t)$ (blow-up), a speed below $10^{-7}$ of the fastest arrow (an equilibrium), coming back within 1/400 of the view of the start after leaving it (a closed orbit), or 20,000 steps. The line under the time plot says which. The closed-orbit test only measures distance to the start, so a slowly decaying spiral whose next turn passes within 1/400 of the view of its start also stops as "closed into a loop"; zooming in shrinks that distance. Backward integration negates the field; the time plot puts the start at $t = 0$.

Separatrices start $10^{-4}$ of the view from each saddle along its eigenvectors: the unstable ones forward, the stable ones (dotted) backward, with a time limit of at least $15/|\lambda|$.

Only DP45 is offered (decided on rec): fixed-step RK4 visibly spirals on centres, and stiff presets (Van der Pol) cap $\mu$ at 10.

## Trace–determinant plane (`tracedet.ts`)

Each equilibrium's Jacobian is a dot; selecting one selects the equilibrium. In matrix mode the single dot can be dragged (it snaps to $\tau = 0$, $\Delta = 0$ and the parabola within 6 pixels) or moved with the arrow keys (0.1 a press, 1 with Shift). The new matrix keeps $A$'s shape: write $A = \tfrac{\tau}{2} I + M$ with $M = \begin{pmatrix} p & q + r \\ q - r & -p \end{pmatrix}$, so $\Delta = \tau^2/4 + r^2 - p^2 - q^2$. On the same side of the parabola, $M$ is scaled, which keeps every eigenvector. Across or onto it, $p$ and $q$ stay and the rotation $r$ changes; if even $r = 0$ is not enough, $(p, q)$ is stretched.

## Share links

`state.ts` encodes mode (`m`), the formulas (`f`, `g`) or matrix (`a`), parameters as `name_value_min_max` joined by `*` (`p`), the view (`v`), trajectory starts (`s`, at most 40), direction (`d`), layers (`l`), tolerance (`rt`) and time limit (`tm`). The same string is saved in localStorage under `phase-planes:state`.

## Not yet

Animated particles (would need a canvas exception), evenly spaced streamlines, side-by-side linearised portraits, limit-cycle detection, bifurcation diagrams and a stiff solver are left for later beads.

## Sources

- S. H. Strogatz, _Nonlinear Dynamics and Chaos_, 3rd ed., CRC Press, 2024: ch. 5–7.
- M. W. Hirsch, S. Smale and R. L. Devaney, _Differential Equations, Dynamical Systems, and an Introduction to Chaos_, Academic Press, 2013, [doi:10.1016/C2009-0-61160-0](https://doi.org/10.1016/C2009-0-61160-0).
- P. Hartman, "A lemma in the theory of structural stability of differential equations", Proc. AMS 11 (1960), [doi:10.1090/S0002-9939-1960-0121542-7](https://doi.org/10.1090/S0002-9939-1960-0121542-7).
- J. R. Dormand and P. J. Prince, "A family of embedded Runge–Kutta formulae", J. Comput. Appl. Math. 6 (1980), [doi:10.1016/0771-050X(80)90013-3](<https://doi.org/10.1016/0771-050X(80)90013-3>).
- W. E. Lorensen and H. E. Cline, "Marching cubes", ACM SIGGRAPH Computer Graphics 21 (1987), [doi:10.1145/37402.37422](https://doi.org/10.1145/37402.37422).
