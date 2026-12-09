# Research note: reactive policy component, first version (stage C1)

- **Status:** design fixed in v0.18.0 before any model was fitted. Results are added
  in section 9 afterwards; deviations from this design are listed there.
- **Required by:** ADR 0004 (policy in reactive and scenario modes), ADR 0003 (Bayesian
  estimation, out-of-sample validation).
- **Honesty note:** the outcome data overlap with H001b, whose results are known. The
  design below is fixed before fitting, but it is not blind to those data. Its
  validation therefore rests on the rolling-origin backtest, which scores each year
  only with a model fitted on earlier years.

## 1. What the component does

In a simulation year, given the state of the system, it draws whether a financing
measure is decided, whether it survives a popular vote if one is required, and when
it takes effect. The size of the measure is **not** part of C1. It needs a transcribed
revenue effect per measure and follows in C2.

## 2. Data

- **Measures:** `data/metadata/policy_measures.csv`.
- **State:** `data/reference/oasi_joint_indicators_1948_2025.csv`.
- **Unit:** calendar year t, 1949–2026. 2026 is included because predictors are
  lagged (§4) and the 2026 decision (FM2026) is observed.

## 3. Outcome: financing attempt

A_t = 1 if, in year t, parliament adopted in its final vote at least one measure that
raises OASI financing, whatever its later fate at the ballot.

- Counted: origin `parliament`, `mandatory_referendum` or `optional_referendum`; and
  direction `financing_up`, or `mixed` with a financing lever (contribution_rate,
  federal_contribution, public_contribution, vat, casino_levy, other_tax).
- Not counted: popular initiatives and counter-proposals (citizen-initiated, a
  different process); capital transfers (one-off; sensitivity S1 includes them);
  financing reductions.
- Year: year of the parliamentary final vote.

## 4. Predictors (state known when parliament decides)

Accounts for year t−1 are published in spring of year t, so predictors are lagged:

- D_{t−1}: 1 if the distribution result of t−1 is negative.
- R_{t−1}: reserve ratio at end of t−1 (capital in % of expenditure), used as
  (R − 100)/100.
- Y_{t−1}: years since the last financing attempt, log(1 + Y), capped at 20. Before
  the first attempt it is counted from 1948.

## 5. Candidate models (Bayesian logistic, Bernoulli likelihood)

| Model | Linear predictor | Role |
|---|---|---|
| M0 | α | constant rate, the baseline ADR 0004 requires |
| M1 | α + β_D D_{t−1} | deficit reaction |
| M2 | α + β_D D_{t−1} + β_R (R_{t−1} − 100)/100 | deficit and reserve level |
| M3 | α + β_D D_{t−1} + β_Y log(1 + Y_{t−1}) | deficit and time since last attempt |
| M4 | α + β_D D_{t−1} + β_R (R_{t−1} − 100)/100 + β_Y log(1 + Y_{t−1}) | all three |

**Priors** (fixed here; prior predictive check reported):

- α ~ Normal(−1.5, 1.5): base yearly probability around 18%, wide (1%–80% within
  ±2 sd).
- β_D, β_Y ~ Normal(0, 1.5).
- β_R ~ Normal(0, 1.5) per 100 points of reserve ratio.

No prior uses the outcome data.

**Inference:** NUTS (NumPyro), 4 chains × 1,000 draws after 1,000 warm-up, seed
20261202. Convergence: R-hat < 1.01, no divergences, or the fit is reported as
failed.

## 6. Validation and selection (primary criterion)

- **Rolling-origin backtest:** for each origin T = 1979, …, 2025, fit on years ≤ T
  and score year T+1 with the posterior predictive log probability of the observed
  A_{T+1}. That gives 47 one-step-ahead scores per model.
- **Primary criterion:** sum of log scores, compared with M0. A model **is adopted as
  the reactive component** if it beats M0 by more than 2 standard errors of the
  paired difference. If several do, the simplest of those within 1 SE of the best is
  chosen. If none does, the reactive component is **not** used, and the reactive
  mode falls back to M0 (a constant hazard).
- **Secondary:** WAIC on the full sample; calibration of backtest probabilities
  (observed rate in bins of predicted probability).

## 7. Ballot submodel

- **Data:** financing attempts that went to a popular vote.
- **Model:** adoption ~ Bernoulli(θ), θ ~ Beta(1, 1); posterior Beta. No covariates:
  n is too small. Reported with the list of votes.

## 8. Lag submodel

- **Data:** adopted financing attempts; lag L = effective year − decision year.
- **Model:** L ~ Poisson(λ), λ ~ Gamma(2, 1) (prior mean 2 years); posterior
  predictive distribution of L. Lags above 4 are pooled for reporting.

## Sensitivities (declared, not primary)

- **S1:** capital transfers counted as financing attempts.
- **S2:** same-year deficit D_t instead of D_{t−1}, as in H001b.
- **S3:** sample from 1975 (the period after the expansion era).

## 9. Results (added after fitting)

Outputs: `data/reference/policy_model/` (`c1_backtest_scores.csv`, `c1_decision.csv`,
`c1_posterior_summary.csv`, `c1_calibration.csv`, `c1_ballot_lag.csv`,
`c1_prior_predictive.csv`); figure `docs/research/figures/c1_attempt_probability.png`.

### 9.1 Data

- 16 financing measures adopted by parliament in 13 attempt years out of 78
  (1949–2026): 1963, 1968, 1972, 1975, 1977, 1992, 1993, 1998, 2003, 2017, 2018, 2021,
  2026. Four of the measures later failed at the ballot (2003, two in 2017, 2026).
- Raw rates: 5 of 26 years after a deficit year (19%) and 8 of 52 after a surplus year
  (15%). With the same-year deficit, 7 of the 12 classifiable attempts fall in deficit
  years.

### 9.2 Primary criterion: rolling-origin backtest (47 one-step forecasts, 1980–2026)

| Model | Sum of log scores | vs M0 | SE | Beats M0 by 2 SE |
|---|---|---|---|---|
| M0 constant | −21.89 | 0 | — | — |
| M1 lagged deficit | −22.39 | −0.50 | 0.30 | no |
| M2 + reserve | −23.35 | −1.46 | 0.84 | no |
| M3 + time since attempt | −22.83 | −0.94 | 0.35 | no |
| M4 all | −26.78 | −4.89 | 1.67 | no |

Sensitivities: no model beats M0 in S1 (capital transfers), S2 (same-year deficit) or
S3 (from 1975). The best non-baseline result is S2 M1 at +0.28 ± 1.11.

**Decision under §6: the reactive component is not adopted.** The reactive mode uses M0,
a constant yearly probability of a financing attempt. Posterior mean of the full-sample
M0: about 17% per year (α = −1.62). In the backtest M0 is well calibrated: 15% predicted
on average, 17% observed (8 attempts in 47 years).

### 9.3 Full-sample estimates (secondary)

- **Lagged deficit (primary M1):** β_D = 0.20 (90% interval −0.78 to 1.15). No detectable
  effect.
- **Same-year deficit (S2 M1):** β_D = 1.01 (0.04 to 1.95), odds ratio about 2.7,
  P(β_D > 0) = 0.96. WAIC prefers it to the S2 baseline by 0.9, far within one SE (5.5).
  This reproduces the H001b association, but it does not improve one-step-ahead
  prediction.
- **Reserve level:** negative in the full sample (β_R = −0.21 per 100 points,
  P(> 0) = 0.08). This is driven by the high-reserve early decades: from 1975 the sign
  reverses (S3: +1.31, wide). Not robust.
- **Prior predictive:** baseline yearly probability median 18%, 90% range 2–73%; odds
  ratio per predictor unit 0.08–11.7. Wide, as intended.
- All fits converged: R-hat ≤ 1.005, no divergences.

### 9.4 Ballot and lag submodels

- **Ballot:** 5 of 9 financing attempts put to a vote were adopted. θ ~ Beta(6, 5): mean
  0.55, 90% interval 0.30–0.78.
- **Lag:** lags 1, 1, 1, 0, 1, 2, 1, 2, 2, 3 years. λ ~ Gamma(16, 11): mean 1.45 years
  (0.91–2.10). The Poisson predicts 25% for lag 0 against 1 in 10 observed, and spreads
  too much. A shifted or ordinal model is a candidate for C2.

### 9.5 Reading

- Deficits and financing decisions are associated in the same year (H001b, S2), but the
  association is too weak and too irregular to predict when a decision comes. Several
  attempts fell in surplus years (1992, 2003, 2021, 2026), and many deficit years saw
  none (1984–86, 1994–97, 2014–16).
- The published accounts of the previous year carry no predictive information on
  timing. The 2026 decision came after a surplus year, in anticipation of the 13th
  pension's cost. This points to forward-looking information (published projections,
  reform calendars) as the next candidate predictor. Using published projections as a
  record of what decision-makers knew is a different role from treating them as truth,
  but it touches ADR 0001 and needs its own decision before use.
- **Consequence for forecasts (ADR 0005):** in reactive mode, policy timing enters as a
  near-constant hazard of about one financing attempt every six years, of which about
  half pass a ballot when one is required. The scenario mode carries more weight than
  planned: "what if a measure is decided in year X" is better specified by the user than
  predicted from the accounts.

### Deviations from the design

- **D1:** the two 1993 constitutional votes (casino levy, VAT percentage) are counted as
  attempts but excluded from the lag data. Their effective dates mark the
  constitutional basis, not the start of revenue, which the implementing laws L1999 and
  L2000 carry (lags 1 and 2 years).
- **D2 (technical, no effect on results):** backtests were run as one process per model
  after the first runs exceeded memory. Code, seeds and settings are unchanged.
