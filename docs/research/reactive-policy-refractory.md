# Research note: refractory rule on the full record (C1d)

- **Status:** design fixed in v0.21.0 before any C1d model was fitted. Results are
  added in section 6 afterwards.
- **Origin:** the rule was defined post hoc in C1c on 2009–2026 (13 at-risk years).
  C1d tests it out of that sample, on 1948–2026, with the C1 machinery.
- **Rule:** after parliament adopts a financing measure that is later in force, the
  years after the decision up to and including its entry-into-force year are
  refractory: a new financing attempt is not expected while a decided measure awaits
  implementation.

## 1. Refractory indicator Ref_t

- Ref_t = 1 for t in (decision year, effective year], for every adopted financing
  attempt (C1 §3 definition) with an effective date.
- Constitutional enabling votes (V1993_CASINO, V1993_VAT) are excluded, as in the C1
  lag submodel: their implementing laws carry the financing.
- Rejected measures create no refractory years.
- Computed from `data/metadata/policy_measures.csv` only; no outcome data from the
  year being scored enter it (the indicator for year t depends on decisions before t).

## 2. Models (Bayesian logistic; C1 priors, sampler and seed)

| Model | Linear predictor |
|---|---|
| M0 | α (reused from the C1 primary backtest: same data, priors, seed) |
| R1 | α + β_ref Ref_t |
| R2 | α + β_ref Ref_t + β_D D_{t−1} |
| R3 | α + β_ref Ref_t + β_S D_t (same-year deficit; 2026 excluded) |

Prior for β_ref: Normal(0, 1.5), as for all slopes.

## 3. Criterion (as C1 §6)

Rolling-origin backtest, origins 1979–2025, one-step log scores. A model is adopted if
it beats M0 by more than 2 SE of the paired difference; among qualifying models the
simplest within 1 SE of the best is chosen. R3 is compared with M0 on its own scored
years (2026 excluded for both).

## 4. Expected sign

β_ref < 0. The rule is contradicted if P(β_ref > 0) > 0.9 in the full-sample fit.

## 5. Known limits

- The rule was suggested by 2009–2026 data, which are part of the backtest period;
  the out-of-sample element is 1948–2008 (refractory years 1964, 1969, 1973, 1978–1979,
  1999–2000 among others).
- Few refractory years: about 13 in 78.

## 6. Results (added after fitting)

Outputs: `data/reference/policy_model/c1d_backtest_scores.csv`, `c1d_decision.csv`,
`c1d_posterior_summary.csv`.

### 6.1 Raw pattern

12 refractory years in 1948–2026 (1964, 1969, 1973, 1978–1979, 1999–2000, 2019–2020,
2022–2024): 0 financing attempts. Other years: 13 attempts in 66 (20%).

### 6.2 Backtest (47 one-step forecasts, 1980–2026)

| Model | vs M0 | SE | Beats M0 by 2 SE |
|---|---|---|---|
| R1 refractory | +0.79 | 0.29 | **yes** |
| R2 refractory + lagged deficit | +0.32 | 0.46 | no |
| R3 refractory + same-year deficit (46 years) | +0.92 | 1.34 | no |

**Decision under §3: R1 is adopted** as the reactive component's timing model: a
constant hazard outside refractory years, sharply reduced inside them.

### 6.3 Full-sample estimates

- R1: β_ref = −1.62 (90% interval −3.37 to −0.10), P(β_ref > 0) = 0.04; α = −1.50
  (yearly probability about 18% outside refractory years, about 4% inside).
- R3: same-year deficit β_S = 1.13 (0.20 to 2.10), P(> 0) = 0.97, again associated in
  sample without forecasting gain.
- All fits converged (R-hat ≤ 1.002, no divergences).

### 6.4 Where the gain comes from (honesty check)

| Period | Scored years | Gain vs M0 | SE |
|---|---|---|---|
| 1980–2008 (rule not defined there) | 29 | +0.09 | 0.15 |
| 2009–2026 (rule defined there) | 18 | +0.70 | 0.23 |

Most of the gain comes from the period in which the rule was suggested. Outside it, the
evidence is consistent but weak: 7 refractory years, 0 attempts, against about 1.4
expected at the base rate (probability of none about 0.21). The rule is adopted under
the pre-set criterion, with this limitation stated; it is mechanically plausible (a
decided measure removes the need for a new one until it takes effect) and costs one
parameter.

### 6.5 Consequence for the forecasting model

Reactive mode now draws: a financing attempt with probability about 18% a year outside
refractory years (about 4% inside), ballot adoption with θ ≈ 0.55 when a vote is
required, a lag of about 1.5 years, and a size from the C2 predictive distribution
(median 3.7% of expenditure).
