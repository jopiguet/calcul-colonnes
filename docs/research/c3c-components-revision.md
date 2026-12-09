# Research note: components with bounded volatility and a recession regime (C3c)

- **Status:** design fixed in v0.26.0 after the C3b results (v0.25.0) and before fitting
  any C3c model. Results are appended in §8.
- **Revises:** C3 (`c3-components.md`) and C3b (`c3b-components-revision.md`). Both stay
  as reported.
- **Unchanged:** identity, policy-held target u_t(T), data, training window 1976–T,
  origins 1985–2020, h = 1…5, baselines B0 and B1, Newey–West SE with lag h − 1,
  adoption rule, calibration, component PIT, convergence rule (refit once with
  1000/1000 and a new seed; a fit still at R-hat ≥ 1.01 is scored with the worse
  baseline), investment-return model.

## 1. What C3 and C3b taught, and what changes

| Finding | C3c |
|---|---|
| Constant variance (C3) is wrong: inflation and expenditure volatility changed a lot | volatility varies over time ... |
| Random-walk volatility (C3b) explodes in the tails and spoils five years | ... but **reverts to a mean** (stationary AR(1) in log volatility) |
| A drifting base-volume level (C3b) is not identified and breaks convergence | **fixed level** as in C3 |
| The 1990s contraction was outside the C3 forecast range (C3 note §9.2; C3 discussion of 1992) | **recession regime** in base volume: a small yearly chance of entering a multi-year contraction |
| Discretion in indexation | **C3b calendar** (skip / extra adjustment, mixed index accumulated since the last adjustment) |
| Scott KDE fails when a few paths are extreme (C3b note §8.2) | **Silverman robust bandwidth** for every KDE score, fixed now, for C3c and B1 alike |

## 2. Equations

Notation as in the C3 note. For k = 1…4 (π, r, q, v):

- Errors: e_t ~ MVN(0, Σ_t), Σ_t = diag(τ_t) Ω diag(τ_t), Ω ~ LKJ(2).
- **Volatility:** log τ_{k,t} = h_{k,t}, h_{k,t} = μ_{h,k} + φ_{h,k} (h_{k,t−1} − μ_{h,k}) +
  σ_{h,k} z_{k,t}; h_{k,1976} from the stationary distribution N(μ_h, σ_h² / (1 − φ_h²)).
  Priors μ_{h,k} ~ Normal(0.3, 1), φ_{h,k} ~ Beta(5, 2), σ_{h,k} ~ HalfNormal(0.2).
  Non-centred.
- **Base volume with regime:** s_t ∈ {0 normal, 1 contraction}, first-order Markov with
  P(enter) = p_in ~ Beta(1, 9), P(stay) = p_stay ~ Beta(4, 2); s_1975 from the
  stationary distribution. q_t = a_q + δ s_t + b_q d_t + φ_q (q_{t−1} − a_q − δ s_{t−1}
  − b_q d_{t−1}) + e₃, δ ~ Normal(−2, 1) truncated to δ < 0. The states are summed out
  with the forward algorithm (the emission is the joint four-equation density, which
  depends on s_{t−1} and s_t). The priors say: about one contraction a decade, lasting
  about three years, lowering base-volume growth by about 2 pp. This is general
  business-cycle knowledge available before 1985, not a Swiss estimate; the data
  update it (the only Swiss episode in 1976–2025 is 1992–1997, with single weak years
  in 2002 and 2010; 1975 is the lag year).
- π, r, v as in C3; a_q ~ Normal(0.5, 1), other priors as in C3.
- Indexation: C3b calendar and size equation (p_skip, p_extra ~ Beta(1, 9),
  g(M) = λ m* + e₅).
- VAT and investment return as in C3.

## 3. Forecast simulation

At origin T: h continues its AR(1); the regime starts from its filtered probability
P(s_T = 1 | data to T) and follows the Markov chain; errors use Σ_{T+j}; the calendar
as in C3b.

## 4. Scoring and decision

- C3c and B1 are scored with a Gaussian KDE with Silverman's robust bandwidth
  0.9 · min(sd, IQR/1.349) · n^(−1/5); B0 keeps its analytic Student-t density.
- **Adoption rule (unchanged):** non-inferior to the better of B0 and B1 at every
  h = 1…5 (difference > −2 SE). Superior at h if > +2 SE.
- Calibration failure if 90 % coverage < 75 % at any h.
- Sampler settings carried over from C3b (target acceptance 0.98, initial values within
  ±0.5 on the unconstrained scale, one dense mass block for the volatility and regime
  hyperparameters with a_q, b_q, φ_q); batches of six origins per process, resumable.
- Descriptive comparison with C3 and C3b is limited: those were scored with Scott's
  bandwidth. The comparison is reported per h with that caveat.

## 5. Attribution (secondary)

One ablation, run in parallel: **no regime** (bounded volatility and C3b calendar only).
It attributes the effect of the regime and does not enter the decision.

## 6. Outputs

`c3c_backtest_scores.csv`, `c3c_backtest_summary.csv`, `c3c_calibration.csv`,
`c3c_component_pit.csv`, `c3c_posterior.csv`, `c3c_paths.csv` (volatility and
contraction probability by year); figures `c3c_backtest_fans.png`,
`c3c_backtest_scores.png`, `c3c_regime.png`.

## 7. Limits known in advance

- One Swiss contraction episode in the training data: δ, p_in and p_stay stay close to
  their priors. The regime puts contractions into the forecast distribution; it does
  not estimate their frequency precisely.
- For origins before 1991 there is no contraction in the training data, so the regime
  enters only through the prior: the 1990 and 1992 forecasts test whether that is
  enough.
- The regime is in base volume only; it does not move expenditure or inflation, except
  through the estimated error correlations.
- All C3 limits apply.

## 8. Results (added after fitting)

Run: `scripts/run_component_backtests.sh c3c full` and `... c3c no_regime`, then
`analysis/models/c3c_components.py final | summarize | figures`.

### 8.1 Decision

| h | C3c − best baseline | SE (NW) | z | Verdict |
|---|---|---|---|---|
| 1 | +0.09 (B0) | 0.08 | +1.0 | non-inferior |
| 2 | +0.08 (B0) | 0.05 | +1.5 | non-inferior |
| 3 | −0.03 (B1) | 0.12 | −0.3 | non-inferior |
| 4 | −0.05 (B1) | 0.10 | −0.5 | non-inferior |
| 5 | −0.16 (B1) | 0.12 | −1.4 | non-inferior |

**C3c is adopted for the joint simulation.** It is non-inferior to the better baseline
at every horizon and superior at none.

- **Convergence:** 21 of 36 origins needed the refit; 7 still had R-hat ≥ 1.01
  (1989, 2007, 2009, 2011, 2014, 2016, 2017; R-hat 1.011 to 1.030) and are scored
  with the worse baseline. On its own fits (descriptive) the model is +0.16 ± 0.09,
  +0.15 ± 0.05, +0.03, −0.03 and −0.13 ± 0.13 at h = 1…5.
- **Calibration:** 90 % coverage 92, 94, 97, 89, 94 %; 50 % coverage 53–64 %; mean
  90 % width 7.8 pp (h = 1) to 18.8 pp (h = 5), against 19 pp (C3) and 24 pp (C3b) at
  h = 5.
- **Bounded:** the most extreme of all simulated values is |u| = 4 698 % (C3b: 3 × 10¹⁰);
  no scoring cell needed attention.
- **Final fit 1976–2025:** R-hat 1.013 at 1000/1000; refitted once with 2000/2000 and a
  new seed: R-hat 1.002, 2 divergences (`c3c_posterior.csv`, column `draws`).
- **Bias:** median error at h = 5 averages +3.0 pp for origins 1985–1999 and −0.5 pp for
  2000–2020. Component PIT close to nominal (π, r, q at 94–97 % in the 90 % band; v 89 %).

### 8.2 The 1990s

| Origin | Outcome after 5 years | C3c 90 % interval | Inside? | C3 90 % interval |
|---|---|---|---|---|
| 1990 | −3.9 | 5.3 to 25.3 | no | 5.3 to 24.1 |
| 1992 | −8.0 | −8.5 to 27.0 | yes, at the edge | −0.7 to 22.9 |

The 1992 forecast now contains the outcome at every horizon (C3 missed it at every
horizon), because the volatility estimated through 1992 was high after the 1991–1992
expenditure swing (3.5 pp in the final fit) and the forecast gave a 55 % chance that
1993 would be a contraction year. The 1990 forecast still misses: with no contraction in the 1976–1990 data
the regime enters only through its prior (contraction share 14–28 % of paths over the
five years, δ about −1.9 pp a year), and that is not enough to reach a 9-point fall.
The model is centred too high in both cases: neither forecast puts the median below
+5 %.

### 8.3 Attribution: no regime

| h | No regime − best baseline | z | Full − no regime (paired) |
|---|---|---|---|
| 1 | +0.12 ± 0.08 | +1.4 | −0.03 ± 0.04 |
| 2 | +0.13 ± 0.05 | +2.6 (superior) | −0.06 ± 0.04 |
| 3 | +0.02 ± 0.10 | +0.1 | −0.05 ± 0.05 |
| 4 | −0.04 ± 0.11 | −0.3 | −0.02 ± 0.06 |
| 5 | −0.10 ± 0.11 | −0.9 | −0.06 ± 0.05 |

The variant without the regime also passes, converges at every origin (one refit) and
scores slightly better than the full model at every horizon (by about one SE, so not
distinguishable). **The decisive change from C3b is the bounded volatility, not the
regime.** In the backtest the regime costs convergence and buys nothing measurable.

### 8.4 What the regime learned (final fit)

δ = −1.8 pp (−2.5 to −1.0), p_in = 0.14 (0.01 to 0.35), p_stay = 0.71 (0.45 to 0.88):
close to the priors, as expected with one episode. The filtered probability
(figure `c3c_regime.png`) is above 0.75 in 1992–1997, which is the episode it was meant
to capture, but also near 0.5–0.7 in 2002–2005, 2010 and 2014–2017, years of weak but
positive base growth. In practice it separates strong from weak base growth more than
it identifies contractions. At the end of 2025 the probability is 0.55 (q −0.1 in
2025).

Other estimates: volatility mean-reverts with persistence 0.72–0.88; the shock scale of
expenditure volume varies the most (σ_h 0.48). Pass-through on the accumulated mixed
index 1.00 (0.89–1.11); expenditure volume 0.49 % per 1 % growth of the population 65+;
real-wage and inflation shocks correlate at −0.78; base volume and inflation at +0.28.

### 8.5 Reading and use

C3c is the first component model that meets the rule fixed before fitting: as good as
the statistical baselines up to five years, calibrated, and with a predictive
distribution that stays in a plausible range. That makes it usable for step E, the
joint simulation. Three points carry over into that design:

1. **The regime is a judgement call, not a result.** The backtest cannot distinguish the
   models with and without it. For the reserve question it matters, because multi-year
   contractions drive the deep draws. I propose to run both as members of an ensemble
   (ADR 0005), reporting how much of the tail comes from the regime.
2. **Centre in regime breaks.** Both 1990s forecasts were centred too high. Five-year
   bands are wide enough after 1991, but a reserve sized only on the median path would
   repeat the 1990 message.
3. **Beyond five years nothing is validated yet.** The backtest stops at h = 5; long
   horizons rest on the demographic drivers and on the stationarity built into C3c.
