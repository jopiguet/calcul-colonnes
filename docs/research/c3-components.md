# Research note: economic and demographic components (C3)

- **Status:** design fixed in v0.24.0 after assembling and inspecting the input series, and
  before fitting any model or computing any score. Results are appended in §9.
- **Required by:** ADR 0003 roadmap step C (submodels) and E (joint simulation); ADR 0004
  (the "no further policy" reference path needs a law-held baseline).
- **Scope:** the parts of the capital identity that move without new legislation:
  contribution base, expenditure under the legal indexation rule, public contributions
  under the rules in force, and the investment return. Policy (C1/C1d timing, C2 size)
  is a separate component and is held fixed here.

## 1. Identity and target

Annual accounts, CHF mio: U_t = C_t + P_t − E_t (distribution result without investment
result), fund F_t = F_{t−1} + U_t + I_t. As in C1–C2 the forecast quantity is the
price-basis-free ratio u_t = 100 · U_t / E_t.

Under the law held at an origin T:

  u_t(T) = 100 · [ c_T · B_t + s_T · E_t + VAT_t · k_T / k_t − E_t ] / E_t

- B_t = C_t / c_t, the contribution base (c_t: employee + employer rate, B05);
- s_T = (public contributions − VAT and casino levy) / expenditure at T, the
  non-VAT public share in force at T (federal and, before 2008, cantonal);
- k_t = VAT points flowing to OASI (0 before 1999; 0.83 in 1999–2019; 1.0 in 2020–2023;
  1.4 from 2024; C2 channel table), so the VAT column is restated to the points of T.

The **policy-held realised value** u_t(T) is computable from the accounts for every
origin and target year. It removes financing changes after T (rates, public share, VAT
points). It does not remove benefit-side changes (10th revision 1997, women's
reference age 2001/2005 and from 2025); they stay in the target as unforecast policy
and are listed as a limit. Other revenue (recourse) is left out of both forecast and
target (about 0.05 pp).

## 2. Component equations

Growth rates are 100 × log differences.

| Block | Variable | Equation |
|---|---|---|
| Prices | π_t, CPI inflation (E03) | π_t = μ_π + φ_π (π_{t−1} − μ_π) + e₁ |
| Real wages | r_t = w_t − π_t, w: nominal wage index (E03) | r_t = μ_r + φ_r (r_{t−1} − μ_r) + e₂ |
| Base volume | q_t = g(B)_t − w_t | q_t = a_q + b_q d_t + φ_q (q_{t−1} − a_q − b_q d_{t−1}) + e₃, d: growth of population 20–64 |
| Expenditure volume | v_t = g(E)_t − g(M)_t, M: minimum old-age pension | v_t = a_v + b_v o_t + e₄, o: growth of population 65+ |
| Indexation | g(M)_t in adjustment years | g(M)_t = λ · m_t + e₅, m_t = ½[(w_{t−1} + w_t) + (π_{t−1} + π_t)] |
| VAT | g(VAT restated)_t − g(B)_t | e₆ ~ Normal(0, σ_vat), years 2001–T without point changes |
| Investment | ρ_t = I_t / F_{t−1} | Student-t(ν, μ_ρ, σ_ρ), i.i.d. |

- (e₁, e₂, e₃, e₄) ~ MVN(0, Σ), Σ = diag(τ) Ω diag(τ), Ω ~ LKJ(2): cross-correlation
  between the cycle in prices, wages, employment and expenditure is estimated, not
  assumed away.
- **Adjustment calendar** (law at T): the next adjustment is two years after the last
  observed one (Art. 33ter AHVG, biennial rule). g(M) = 0 in other years. This misses
  the 1992→1993 parity switch, the 2017 skip, and extraordinary annual adjustments; they
  remain in the residual of the target.
- m_t uses the adjustment year and the year before because the Federal Council sets
  the adjustment on its estimate of the mixed index for the adjustment year. The
  variant with (t−2, t−1) is reported as sensitivity only.
- **Demographic drivers** d_t and o_t at target years are forecast at the origin with a
  cohort ratio, not taken from realised data: pop_{≥65}(T+h) = pop_{≥65−h}(T) ·
  R_h, R_h the mean of pop_{≥65}(τ+h) / pop_{≥65−h}(τ) over the five latest τ with
  τ + h ≤ T (D01, both sexes); 20–64 likewise with ages 20−h..64−h. Net migration and
  mortality enter through R_h. Their forecast error is not propagated; it is absorbed by
  e₃ and e₄.
- **Investment return** uses 2000–T only: before 2000 the fund was valued mostly at
  book value and its returns (3.4–4.5 % in every year except 1997) are not comparable with market
  valuation. It does not enter u and is backtested separately (§5).

### Priors

| Parameter | Prior |
|---|---|
| μ_π, μ_r | Normal(2, 2), Normal(1, 1) |
| a_q, b_q | Normal(0.5, 1), Normal(1, 0.5) |
| a_v, b_v | Normal(0.5, 1), Normal(1, 0.5) |
| φ_π, φ_r, φ_q | 2 · Beta(2, 2) − 1 |
| τ₁…τ₄ | HalfNormal(2) |
| λ | Normal(1, 0.25) |
| σ₅, σ_vat | HalfNormal(1), HalfNormal(2) |
| μ_ρ, σ_ρ, ν | Normal(3, 3), HalfNormal(5), Gamma(2, 0.1) |

NumPyro NUTS, seed 20261202; backtest fits 4 chains × 500 warm-up / 500 draws, final
fits 1000/1000; split R-hat < 1.01 required for reporting a fit.

## 3. Estimation window

Training years 1976–T (after the 8th-revision expansion and the 1975 recession step).
The indexation equation uses adjustment years from 1980 (mixed index in force).
VAT from 2001.

## 4. Backtest of u (primary)

- **Origins** T = 1985, …, 2020; targets T + h, h = 1…5, up to 2025 (36 origins, 180
  origin–target pairs).
- **Forecast:** 4 000 simulated paths per origin from the posterior, starting from
  realised B_T, E_T, VAT_T and lagged values; u_{T+h}(T) per path; density by Gaussian
  KDE (Scott bandwidth).
- **Baselines** (fitted on the realised u series 1976–T, policy included as it
  happened):
  - B0 random walk: u_{T+h} ~ Student-t predictive from Δu with flat prior;
  - B1 AR(1) with mean, Bayesian normal regression, conjugate predictive simulated.
- **Score:** log predictive density of the policy-held realised u_{T+h}(T).
  Differences against the better baseline at each h; standard error Newey–West with
  lag h − 1 (overlapping targets).
- **Adoption rule (fixed now):** the component model is adopted for the joint
  simulation if at every h = 1…5 its mean log-score difference against the better
  baseline exceeds −2 SE (non-inferior). It is called superior at h if the difference
  exceeds +2 SE. Rationale: the long horizons of ADR 0005 need a structural model
  (demography, indexation) that the baselines cannot provide; the baselines check that
  structure does not cost short-run accuracy.
- **Calibration:** coverage of the 50 % and 90 % central intervals by h; 90 % coverage
  below 75 % is reported as a calibration failure regardless of the adoption rule.
- **Component check:** one-step PIT coverage for π, r, q, v and g(M), origins as above.

## 5. Investment return (secondary)

Origins 2005–2024, one-step log score of the Student-t model against a Normal model
with the same location and scale priors, training 2000–T. Descriptive: 20 scores
cannot discriminate tails well; the Student-t is used in the joint simulation unless
it is worse by more than 2 SE.

## 6. Outputs

- `data/reference/component_model/c3_panel.csv` (inputs per year),
- `c3_backtest_scores.csv` (origin × h × model), `c3_backtest_summary.csv`,
  `c3_calibration.csv`, `c3_component_pit.csv`,
- `c3_posterior.csv` (final fit, 1976–2025), `c3_return_scores.csv`,
  `c3_return_posterior.csv`.

## 7. Limits known in advance

- Final (revised) data, not real-time vintages: the backtest overstates what was
  knowable at T for wages and CPI.
- Benefit-side policy (1997, 2001, 2005, 2025) is in the target; it can only hurt the
  component model's score.
- Wage index (E03) measures wages per job; the base volume q absorbs employment,
  self-employed and non-employed contributions, and composition.
- VAT receipts lag legal changes; the points restatement is exact only in full years.
- The demographic ratio method has no explicit fertility or migration scenarios; those
  belong to the long-horizon simulation (ADR 0005), not to this five-year backtest.

## 8. What this does not decide

The equations are the first candidate structure, not a commitment. If the component
model fails the adoption rule, the failing block is identified from the component PIT
and revised in a new, separately registered design; the scores here stay as reported.

## 9. Results (added after fitting)

Run: `analysis/models/c3_components.py` (backtest m, backtest m_lag, returns, final,
summarize, figures). All primary backtest fits: split R-hat ≤ 1.007, no divergences.

Figures: `figures/c3_backtest_fans.png` (forecast fans from 1990, 1999, 2008 and 2015
against the policy-held outcome) and `figures/c3_backtest_scores.png` (adoption rule by
horizon; score difference by origin).

![C3 forecast fans](figures/c3_backtest_fans.png)

![C3 backtest scores](figures/c3_backtest_scores.png)

### 9.1 Backtest of u, primary (36 origins 1985–2020)

| h | Mean log score C3 | B0 random walk | B1 AR(1) | C3 − best | SE (NW) | z | Verdict |
|---|---|---|---|---|---|---|---|
| 1 | −2.26 | −2.22 | −2.26 | −0.04 (B0) | 0.13 | −0.3 | non-inferior |
| 2 | −2.57 | −2.60 | −2.63 | +0.04 (B0) | 0.04 | +0.9 | non-inferior |
| 3 | −2.98 | −2.85 | −2.84 | −0.15 (B1) | 0.14 | −1.0 | non-inferior |
| 4 | −3.11 | −3.00 | −2.96 | −0.15 (B1) | 0.11 | −1.4 | non-inferior |
| 5 | −3.28 | −3.11 | −3.00 | −0.27 (B1) | 0.13 | −2.1 | **inferior** |

**Decision under the rule of §4: the component model is not adopted.** It is
non-inferior at h = 1–4 and worse than the AR(1) baseline at h = 5 by more than 2 SE.
The indexation sensitivity (m over the two years before the adjustment) gives the same
verdict (h = 5: −0.26, z = −2.8; some fits reach R-hat 1.011).

Calibration (primary): 90 % intervals cover 92, 94, 92, 81 and 86 % at h = 1…5; 50 %
intervals 67, 50, 58, 58, 61 %. No calibration failure under §4. Mean width of the 90 %
interval grows from 8 pp (h = 1) to 19 pp (h = 5).

### 9.2 Where it fails

- **Two origins carry most of the loss.** Against B1, origin 1990 loses 2.7 and origin 1992
  1.8 log points on average over h (up to 4.8 at a single h). The model was 5–18 pp too optimistic, the same direction and size as the
  1990 revision message (C1c note §10): over 1991–1995 it expected cumulative base
  volume growth q of +8 % and realised −2 %; for 1993–1997, +7 % against −4 %.
  Indexation also exceeded the rule (the extra 1993 adjustment, when the calendar
  switched to odd years) and expenditure jumped by 7 % in 1991 with no adjustment of
  the minimum pension.
- **Post hoc, labelled, not part of the decision:** without origins 1990 and 1992, C3
  beats B1 at h = 1 and 2 (+0.17 ± 0.06, +0.11 ± 0.04), ties at h = 3, and is still worse
  at h = 5 (−0.13 ± 0.06). The long-horizon deficit is therefore not only the recession.
- **Bias by period:** median errors average +0.6 to +3.5 pp (h = 1…5) for origins
  1985–1999 and −0.1 to −0.2 pp for 2000–2020. After 2000 the model is unbiased but its
  intervals are wider than the realised spread, which costs log score against the
  mean-reverting AR(1).
- **Component PIT (one step):** π and v are over-dispersed (90 % coverage 100 % and
  94 %, 50 % coverage 75 % and 83 %); r and q are close to nominal; g(M) in adjustment
  years 15 of 16 inside the central 50 %. Constant variances fitted over 1976–T carry
  the high-inflation years and the 1991–1992 expenditure swing into calm periods.

Failing blocks for a revised, separately registered design (§8): base volume q (level
fitted on the 1976–1989 boom, weak link to working-age population: b_q 0.54, 90 %
interval −0.05 to 1.14), constant variances, and discretion in indexation (extra
adjustments, the 2017 skip).

### 9.3 Final fit 1976–2025 (posterior median, 90 % interval)

| Parameter | Value |
|---|---|
| Inflation mean μ_π, persistence φ_π | 1.34 (−0.22, 2.90); 0.78 (0.64, 0.90) |
| Real wage growth μ_r, persistence φ_r | 0.55 (0.28, 0.83); 0.11 (−0.07, 0.28) |
| Base volume a_q, b_q, φ_q | 0.88 (0.28, 1.48); 0.54 (−0.05, 1.14); 0.15 (−0.07, 0.36) |
| Expenditure volume a_v, b_v | 0.70 (−0.05, 1.48); 0.67 (0.23, 1.13) |
| Indexation pass-through λ | 0.92 (0.81, 1.03) |
| Error correlation real wage–inflation | −0.74 (−0.83, −0.60) |
| Other error correlations | all within ±0.14 at the median, intervals include 0 |
| VAT growth over base, σ_vat | 3.9 (3.2, 4.9) |

R-hat 1.004, no divergences. Real wages absorb inflation shocks: nominal wage growth
moves less than inflation in the same year, while the mixed index passes about 0.92
of half the wage and half the price growth into pensions at the next adjustment.

### 9.4 Investment return (2000–2025)

Student-t against Normal, one-step log score over origins 2005–2024: +0.07 (SE 0.04).
The Student-t is kept for the joint simulation (§5). Posterior: mean return 3.1 %
(1.7, 4.3), scale 3.4 (2.0, 5.0), ν median 7 (1.9, 34).

### 9.5 Reading

The structure works where it should and fails where it was expected to be fragile.
Under the law in force it forecasts the next one to two years as well as the
statistical baselines, after 2000 without bias, and it is calibrated. It is not yet
fit for the long horizons it was built for, because its uncertainty grows too fast in
calm periods and its base-volume level is wrong in regime changes. The AR(1) baseline
wins at five years by mean-reverting; it cannot carry demography or a law change, so
it is a benchmark, not a candidate for the simulation. The next step is C3b: a
registered revision of the three failing blocks, judged by the same rule.
