# Research note: forward-looking pressure as predictor of financing decisions (C1b)

- **Status:** design fixed in v0.19.0 before any predictor value was computed. Results
  are added in section 7 afterwards.
- **Hypothesis (project owner):** financing decisions respond to the expected
  development of expenditure, not to the level of the fund.
- **Required by:** ADR 0004, ADR 0006 (proxies before official vintages).
- **Honesty note:** the outcome (13 attempt years) and C1's results are known. The
  predictors below were specified before their values were computed. Validation rests
  on the rolling-origin backtest.

## 1. Outcome and sample

Same as C1: financing attempt A_t (design note C1 §3), years 1949–2026. Years without a
predictor value are excluded from fit and scoring.

## 2. Predictors: what could be foreseen at the time, from data known at t−1

- **G_t, projected gap (primary):** with the accounts of years t−5 … t−1, fit
  log-linear trends to expenditure and to revenue without investment income, and
  extrapolate both to year t+4. G_t is the projected distribution result of t+4 in % of
  projected expenditure. Negative values mean an expected deficit. Available from 1954 (corrected after computation: 1953, the first year with five prior years of accounts; see deviations).
- **P_t, demographic pipeline (expenditure side):** persons aged 60–64 divided by
  persons aged 65 and over, at the end of t−1 (D01, single years). They are tomorrow's
  pensioners, already alive. Age 65 is used throughout as a fixed demographic boundary,
  not the legal age.
- **R_{t−1}:** reserve ratio, as in C1.

Scaling: G in units of 10 percentage points; P in units of 0.1; R as in C1.

## 3. Models (Bayesian logistic, C1 priors and sampler settings)

| Model | Linear predictor |
|---|---|
| M0 | α |
| E1 | α + β_G G_t |
| E2 | α + β_P P_t |
| E3 | α + β_G G_t + β_R (R_{t−1} − 100)/100 |
| E4 | α + β_P P_t + β_R (R_{t−1} − 100)/100 |

The expected sign of β_G is negative: a deeper expected deficit gives more attempts.
The expected sign of β_P is positive.

## 4. Criteria (fixed)

- **Backtest:** origins T = 1979, …, 2025; score year T+1.
- **Forward-looking adoption:** E1 or E2 is adopted if it beats M0 by more than 2 SE of
  the paired log-score difference (C1 rule). If both qualify, the one with the higher
  score is preferred, unless the other is within 1 SE.
- **"Fund adds nothing":** the hypothesis is supported if E3 does not beat E1 and E4
  does not beat E2 (difference below 1 SE), and the posterior of β_R in E3/E4 has a 90%
  interval including 0. It is contradicted if adding R improves the score by more than
  2 SE.
- **Sign check:** a forward-looking model is not adopted if its coefficient has the
  wrong sign with P(sign) > 0.9, even if it scores better.

## 5. Sensitivities (declared)

- **S4:** projected gap from a 10-year window (t−10 … t−1).
- **S5:** G_t projected to t+9 instead of t+4.

## 6. Limits known in advance

- Trend extrapolation is a crude stand-in for official projections; it ignores known
  legislated changes and demographic detail.
- P_t ignores mortality, migration and changes in the legal age.
- The strong test of the hypothesis needs official vintages (C1c, ADR 0006).

## 7. Results (added after fitting)

Outputs: `data/reference/policy_model/c1b_backtest_scores.csv`, `c1b_decision.csv`,
`c1b_posterior_summary.csv`; figure `docs/research/figures/c1b_forward_predictors.png`.

### 7.1 Forward-looking adoption (47 one-step forecasts, 1980–2026)

| Model | Spec F: vs M0 (SE) | S4: 10-year window | S5: horizon t+9 |
|---|---|---|---|
| E1 projected gap | −0.18 (0.22) | −0.93 (0.61) | −0.70 (0.72) |
| E2 demographic pipeline | −0.06 (0.04) | −0.04 (0.06) | −0.06 (0.04) |

**Neither proxy is adopted.** No model beats the constant rate in any specification.
The projected-gap coefficient has the opposite of the expected sign in all three
specifications (P(β_G > 0) = 0.61, 0.69, 0.85), below the 0.9 exclusion threshold,
which is irrelevant since no model qualifies on score. The pipeline coefficient is
centred on zero.

### 7.2 "The fund adds nothing"

| Comparison | Spec F | S4 | S5 |
|---|---|---|---|
| E3 vs E1 (adding R to the gap) | −1.16 (0.77) | −0.45 (0.61) | −0.80 (0.42) |
| E4 vs E2 (adding R to the pipeline) | −1.25 (0.68) | −0.84 (0.29) | −1.25 (0.68) |
| β_R 90% interval, E3 | −0.48 to 0.04 | −0.44 to 0.43 | −0.47 to 0.12 |

**Supported in all six comparisons:** adding the reserve level never improves the
forecasts, and its coefficient's 90% interval includes zero. The C1 results point the
same way (reserve level not robust across samples).

### 7.3 Reading

- The second half of the hypothesis (the fund level does not drive decisions) is
  consistent with every test so far.
- The first half (decisions follow the expenditure forecast) is **not shown by these
  proxies**. That does not refute it: a trend extrapolation follows the wage cycle and
  cannot see legislated changes. Several attempts came when the trend projected a
  surplus (1963, 1972, 1992, 2003), and in 2026 the proxy projected +7% while the
  official projections showed the cost of the 13th pension. The demographic pipeline
  moves slowly and carries no timing information.
- The decisive test is with the projections decision-makers actually had (C1c,
  ADR 0006). The vintage inventory (`data/metadata/projection_vintages.csv`) lists 26
  vintages, 12 located online, 14 to locate.

### Deviations from the design

- **D1:** G_t is available from 1953 (five prior years 1948–1952), not 1954 as written.
  No effect on the backtest, which starts in 1980.
- **D2:** the full-sample fit of S4 E2 has R-hat 1.015, above the 1.01 threshold, and is
  reported as failed. Its backtest scores (which decide adoption) and the conclusions
  are unaffected; S4 E2 did not qualify in any case.
