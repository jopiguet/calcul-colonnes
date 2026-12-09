# Research note: revised components (C3b)

- **Status:** design fixed in v0.25.0 after the C3 results (v0.24.0) and before fitting
  any C3b model. Results are appended in §8.
- **Revises:** `docs/research/c3-components.md` (C3), as its §8 requires: the failing
  blocks are revised in a new, separately registered design and judged by the same rule.
  The C3 scores stay as reported.
- **Unchanged from C3:** identity, policy-held target u_t(T), data, training window
  1976–T, origins 1985–2020, h = 1…5, baselines B0 (random walk) and B1 (AR(1)),
  log score with Gaussian KDE of 4 000 paths, Newey–West SE with lag h − 1, adoption
  rule, calibration and component PIT, investment-return model (Student-t, kept).

## 1. What failed in C3 and what changes

| C3 failure (C3 note §9.2) | Revision in C3b |
|---|---|
| Base volume q: fixed level fitted on the 1976–1989 boom | q gets a **local level** ℓ_t that can drift |
| Constant variances: over-dispersed π and v in calm years, too wide after 2000 | **Stochastic volatility** in all four correlated equations |
| Indexation discretion: the 1993 extra adjustment, the 2017 skip | **Skip and extra-adjustment probabilities**; the mixed index accumulates since the last actual adjustment |

Nothing else changes. In particular, no break date, regime split or period dummy is
introduced: the 1990s are not treated separately, and the volatility path is estimated,
not placed.

## 2. Equations

Notation as in the C3 note. For k = 1…4 (π, r, q, v):

- Errors: e_t ~ MVN(0, Σ_t), Σ_t = diag(τ_t) Ω diag(τ_t), Ω ~ LKJ(2) constant.
- Volatility: log τ_{k,t} = h_{k,t}, h_{k,t} = h_{k,t−1} + σ_{h,k} z_{k,t}, z ~ N(0, 1);
  h_{k,1976} ~ Normal(0.5, 1); σ_{h,k} ~ HalfNormal(0.2). The prior allows the scale to
  halve or double over about a decade; σ_{h,k} → 0 recovers constant variance.
- Base volume: q_t = ℓ_t + b_q d_t + φ_q (q_{t−1} − ℓ_{t−1} − b_q d_{t−1}) + e₃,
  ℓ_t = ℓ_{t−1} + σ_ℓ ζ_t, ℓ_{1976} ~ Normal(0.5, 1), σ_ℓ ~ HalfNormal(0.3).
  σ_ℓ → 0 recovers the C3 fixed level.
- π, r, v: as in C3 (AR(1) with mean for π and r; v = a_v + b_v o_t + e₄).
- **Indexation calendar.** Year t is *scheduled* if t = L + 2j (j ≥ 1), L the last
  actual adjustment before t. In a scheduled year an adjustment happens with probability
  1 − p_skip; in another year with probability p_extra. p_skip ~ Beta(1, 9),
  p_extra ~ Beta(1, 9). Estimated on 1981–T.
- **Indexation size.** g(M)_t = λ · m*_t + e₅, with m*_t = ½ Σ_{j=L+1}^{t} (w_j + π_j),
  the mixed-index growth accumulated since the last actual adjustment (two years in the
  regular case, one year in 1993, four years in 2019). Priors as in C3.
- VAT and investment return as in C3.

Parameterisation: non-centred for h and ℓ (cumulative sums of standard normals).
Years after T enter the latent paths with their prior only (masked likelihood), so one
compiled sampler serves all origins.

## 3. Forecast simulation

From the posterior at origin T: h_{k,T+j} and ℓ_{T+j} continue their random walks;
errors are drawn with Σ_{T+j}; the calendar is drawn with p_skip and p_extra and m*
accumulates over skipped years. Other steps as in C3.

## 4. Decision

- **Adoption rule (unchanged, fixed now):** C3b is adopted for the joint simulation if
  at every h = 1…5 its mean log-score difference against the better of B0 and B1
  exceeds −2 SE (Newey–West, lag h − 1). Superior at h if it exceeds +2 SE.
- **Calibration:** 90 % coverage below 75 % at any h is a calibration failure.
- **Convergence:** split R-hat < 1.01 for every backtest fit used; a fit that fails is
  refitted once with 1000/1000 draws, and if it still fails its origin is reported as
  failed and counted with the C3b score replaced by the worse baseline's score
  (conservative, so convergence trouble cannot help adoption).
- **Comparison with C3** (descriptive): paired log-score difference C3b − C3 by h.

## 5. Attribution (secondary, descriptive)

If time allows within the release, three ablations are run with the same backtest,
each removing one revision: (a) no stochastic volatility, (b) fixed q level,
(c) C3 indexation (no skip/extra, m over two years). They attribute any change; they do
not enter the decision. If not run, this is stated.

## 6. Outputs

`data/reference/component_model/`: `c3b_backtest_scores.csv`, `c3b_backtest_summary.csv`,
`c3b_calibration.csv`, `c3b_component_pit.csv`, `c3b_posterior.csv` (final fit
1976–2025, including the volatility path), `c3b_vs_c3.csv`; parts in
`backtest_parts/`. Figures `docs/research/figures/c3b_backtest_fans.png`,
`c3b_backtest_scores.png`, `c3b_volatility.png`.

## 7. Limits known in advance

- Random-walk volatility and level widen long-horizon intervals by construction; if the
  realised spread after 2000 is narrow, C3b can still lose to the mean-reverting AR(1).
- With one skip and one extra adjustment in 1981–2025, p_skip and p_extra are mostly
  prior; their role is to put discretion into the forecast distribution, not to
  estimate it precisely.
- The 1991 expenditure jump without an adjustment of the minimum pension stays
  unexplained; stochastic volatility can absorb it, at the cost of a wider v scale
  around 1991.
- All C3 limits (final data, benefit-side policy in the target, VAT timing) apply.

## 8. Results (added after fitting)

Run: `analysis/models/c3b_components.py` (backtest per configuration through
`scripts/run_component_backtests.sh c3b <config>`, final, summarize, rescore, figures).

**Implementation settings fixed before any score was seen** (sampler only, not the
model): NUTS target acceptance 0.98; initial values drawn within ±0.5 on the
unconstrained scale (with the default ±2 one chain could start and stay in an
implausible corner); one dense mass block for the random-walk scales and initial values
with φ_q and b_q; the refit uses a new seed and a sampler compiled once per process.
Backtests run in batches of six origins per process because memory grows with each fit
in one JAX process; results are written per origin and resumed. A first run with
neither of the last two fixes was killed by the memory limit before writing any score.

### 8.1 Decision

| h | C3b − best baseline | SE (NW) | z | Verdict |
|---|---|---|---|---|
| 1 | +0.03 (B0) | 0.08 | +0.4 | non-inferior |
| 2 | +0.01 (B0) | 0.04 | +0.2 | non-inferior |
| 3 | −0.09 (B1) | 0.11 | −0.9 | non-inferior |
| 4 | −0.46 (B1) | 0.26 | −1.8 | non-inferior |
| 5 | −1.29 (B1) | 0.44 | −2.9 | **inferior** |

**C3b is not adopted.** It is also worse than C3 at five years (−1.02, z = −2.2).

- **Convergence.** 28 of 36 origins needed the refit; 17 still had R-hat ≥ 1.01 and are
  scored with the worse baseline as §4 requires (1993, 1995, 2000, 2004–2007, 2009–2012,
  2014, 2016–2020). Most failures are marginal (1.01–1.04), a few are not (2000: 2.13).
  The final fit on 1976–2025 does not converge either (R-hat 1.015, 17 divergences);
  it is kept as `c3b_posterior.csv` for the record and not used.
- **Without the conservative replacement** (descriptive) the model's own scores are
  better than the baselines at h = 1 and 2 (+0.18 ± 0.08, +0.15 ± 0.05) and still
  inferior at h = 5.
- **Calibration:** 90 % coverage 97, 97, 94, 92, 92 %; mean 90 % width 8.5 pp (h = 1)
  to 24.0 pp (h = 5). Over-covering: the intervals are too wide at long horizons.

### 8.2 A scoring artefact, and what it changes

In eight cells (six for C3b, two for the variant without a drifting level) the outcome
lies inside the forecast's 90 % interval, yet its log score is that of a far-tail event
(−9 to −19). The cause is a few exploding paths: the random walk in log volatility,
with a posterior scale for expenditure-volume volatility of about 0.4 per year, lets a
handful of the 4 000 paths reach |u| of 3 × 10⁶ to 3 × 10¹⁰ % within four or five years.
Scott's bandwidth uses the standard deviation, which those paths inflate until the
density is flat. C3 has no such cell (checked with the same rule).

Sensitivity, defined after seeing this and labelled as such: the flagged origins were
re-run with the same seeds (the Scott scores reproduce the committed ones exactly, e.g.
2003 h = 5: −15.15; 2008 h = 5: −18.87) and scored with Silverman's robust bandwidth;
in unflagged cells the two bandwidths differ by less than 0.2. Replacing only the
flagged cells of converged origins (`c3b_backtest_summary_rescored.csv`; the two 1993
cells keep the conservative score):

| h | C3b rescored | z | Without drifting level, rescored | z |
|---|---|---|---|---|
| 1 | +0.03 ± 0.08 | +0.4 | +0.13 ± 0.08 | +1.6 |
| 2 | +0.01 ± 0.04 | +0.2 | +0.13 ± 0.06 | +2.2 |
| 3 | −0.09 ± 0.11 | −0.9 | +0.04 ± 0.10 | +0.4 |
| 4 | −0.21 ± 0.10 | −2.2 | −0.20 ± 0.14 | −1.4 |
| 5 | −0.32 ± 0.10 | −3.1 | −0.36 ± 0.14 | −2.5 |

The verdict holds, and becomes firmer: rescored, C3b fails at h = 4 and 5. The
exploding paths are themselves a defect of the model, not only of the score: a
predictive distribution that puts mass on a distribution result of 10⁶ % is not usable
for the boundary-event products of ADR 0005.

### 8.3 Attribution (§5)

| Configuration | Failed origins | Registered scoring, h = 5 | Rescored, h = 5 |
|---|---|---|---|
| C3b (all three revisions) | 17 | −1.29 ± 0.44, inferior | −0.32 ± 0.10, inferior |
| without stochastic volatility | 22 | −0.28 ± 0.11, inferior | no flagged cell |
| without drifting level | 0 | −0.59 ± 0.31, non-inferior | −0.36 ± 0.14, inferior |
| C3 indexation (no discretion) | stopped after 8 origins | not reported | — |

- **The drifting level of base volume is what breaks convergence.** Every
  configuration that has it fails at many origins; the one without it converges at all
  36 (4 refits). Its scale is poorly identified against the AR(1) part of q.
- **Stochastic volatility helps at short horizons and hurts at long ones.** Without the
  drifting level it is better than C3 at h = 1–3 (+0.17, +0.10, +0.19; z 1.8, 2.2, 2.2)
  and worse at h = 4–5 (not significant). It narrows the intervals in calm periods
  (2015 fan, figure) and the random walk widens them again, explosively in the tails.
- Under the registered scoring the variant without the drifting level would have passed
  every horizon; that came from the two flagged cells inflating its standard error. It
  does not pass once they are rescored. It is not a candidate on this evidence.
- The C3-indexation run was stopped after 8 origins: it keeps the drifting level, so its
  fits fail in the same way and each origin took several minutes; its
  partial scores are not kept. It can be resumed with the driver script.

### 8.4 Estimates (variant without drifting level, converged: R-hat 1.004, 0 divergences)

- Volatility (figure `c3b_volatility.png`): the inflation shock scale falls from about
  2.7 pp (1976) to 0.7–0.9 pp after 2000; expenditure volume spikes to 3.2 pp in 1992
  (the 1991–1992 swing) and falls to about 0.2 pp after 2015; real wages (1.4 to 1.0)
  and base volume (1.4 to 1.1) change little.
- Indexation: pass-through λ 1.00 (0.89–1.10) on the accumulated mixed index;
  p_skip and p_extra about 0.05 (0.01–0.15), mostly prior as expected.
- Real-wage and inflation shocks correlate at −0.79 (−0.87 to −0.66); expenditure
  volume rises 0.48 % per 1 % growth of the population 65+ (0.29–0.69).

### 8.5 Reading

What C3b established is negative but specific. The three revisions were the obvious
ones and none rescues the five-year horizon: a drifting base-volume level is not
identified by 50 annual observations; random-walk volatility fits the history well
(inflation calmed, expenditure became very regular) but extrapolates badly, because a
random walk in log scale has no reason to stay where it is. The short-horizon gain
from stochastic volatility is real. What the long horizon needs is volatility that can
change but reverts (a stationary log-volatility process, or a small number of variance
regimes), a base-volume level that is fixed or tied to an observed driver, and the C3b
calendar, which costs nothing. That would be C3c, registered separately and judged by
the same rule, with the robust KDE bandwidth fixed in advance for all models.
