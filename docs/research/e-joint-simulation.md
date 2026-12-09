# Research note: joint stochastic simulation of the fund (stage E)

- **Status:** design fixed in v0.27.0 before any joint path is simulated or scored.
  Results are appended in §10.
- **Required by:** ADR 0003 (roadmap E–G), ADR 0004 (policy modes), ADR 0005 (products),
  ADR 0006 (dated information).
- **Inputs adopted earlier:** C3c with and without its contraction regime (C3c note
  §8, both non-inferior; run as two ensemble members), the investment-return model
  (C3, Student-t), the reactive-policy evidence of C1, C1d and C2.

## 1. Identity

F_t = F_{t−1} + U_t + ρ_t F_{t−1} + X_t, reported as the fund ratio R_t = 100 F_t / E_t.

- U_t = u_t E_t / 100 from the C3c paths, plus the revenue of policy measures that enter
  into force after the origin (§3).
- ρ_t: investment return on the opening fund (Student-t, §2).
- X_t: capital transfers decided by law (2007 SNB gold +7 038, 2011 DI −5 000, 2025
  IPSAS restatement +470). Not simulated: no transfer is assumed after the origin.

## 2. Components

- **u_t** from C3c (both members), law held at the origin, horizon up to the end of
  the demographic input. Demographic drivers: the cohort-ratio forecast of C3 for the
  historical validation (§5); the FSO scenarios for the forecast (§6).
- **Investment return:** Student-t on the regime available at the origin: 1976–T for
  origins up to 2004 (book valuation), 2000–T from 2005; in the forecast 2000–2025.
- Returns are drawn independently of u. Correlation between the business cycle and
  market returns is not modelled (see §9).

## 3. Policy modes (ADR 0004)

All modes act only through new financing measures; benefit cuts and capital transfers
are outside the simulated policy.

- **P0 no further policy:** the law at the origin stays.
- **P1 reactive as estimated:** each year an attempt to raise financing occurs with
  probability p_out, or p_in during a refractory period (from the year after an adopted
  decision to its entry into force; C1d, model R1). The attempt goes to the ballot with
  probability b (share of attempts decided at the ballot) and is then adopted with
  probability θ; otherwise it is adopted. An adopted measure enters into force after a
  lag L ~ Poisson(λ) years and adds s % of expenditure to revenue every year from then
  on, with log s ~ Normal(μ_s, σ_s) (C2). The attempt probability does not depend on the
  fund or the deficit: that is what the evidence supports (C1, C1b, C1d).
- **P2 rule (scenario, not estimated):** an attempt happens in every non-refractory year
  in which the fund ratio at the end of the previous year is below R* = 100 % (the legal
  threshold of Art. 107 para. 3 AHVG); adoption, lag and size as in P1. It represents
  the hypothesis that politics reacts to the state of the fund; it is reported as a
  scenario, never as an estimate.

**Real-time policy parameters.** In the historical validation every policy parameter
is estimated from data up to the origin only, with conjugate forms of the C1d and C2
models: p_out, p_in ~ Beta(1 + attempts, 1 + years without) counted outside and inside
refractory years since 1949; b and θ ~ Beta(1 + k, 1 + n − k); λ ~ Gamma(2 + Σ lags,
1 + n) (C1's Gamma(2, 1) prior); (μ_s, σ_s²) Normal–inverse-gamma with μ_s ~ N(log 4, 1)
and σ_s² ~ InvGamma(2, 0.5), on the measured sizes of financing increases since 1975
that entered into force by the origin (C2 primary data). The forecast uses the same
estimators on all data to 2026.

## 4. Law in force for the forecast (end of 2026)

- Contribution rate 8.7 %, federal share 20.2 % of expenditure, VAT points 1.4
  (2025 values; no change decided).
- **13th old-age pension** from December 2026: expenditure rises by one twelfth of the
  annual old-age pensions, κ₁₃ = (monthly old-age pension sum, CH and abroad) / annual
  expenditure, from the 2025 data (about 7.8 %), held constant as a share. The federal
  share applies to it (parliament kept 20.2 %). Its VAT financing was rejected at the
  ballot on 29 November 2026; no financing is in the law.
- **Women's reference age** 64.25 (2025), 64.5 (2026), 64.75 (2027), 65 (2028): women
  aged 64 lose entitlement step by step. Expenditure falls by the not-yet-entitled
  fraction (relative to 2025) × women aged 64 × the average old-age pension (CH),
  as a share of expenditure. The 65+ driver of C3c never counted them, so this is an
  explicit adjustment. The transitional supplements for the cohorts 1961–1969 are not
  modelled (they reduce the saving).
- 2026 is simulated (the 2026 accounts are not yet published); December 2026 carries the
  first full 13th payment, so κ₁₃ applies in full from 2026.

## 5. Historical validation (before any forecast is reported)

- **Origins** T = 1985, …, 2020 (h = 5, targets to 2025) and T ≤ 2015 for h = 10.
- **Paths:** 4 000 per origin and member; C3c refitted per origin with the C3c
  procedure (refit rule included); simulation to h = 10 with the cohort-ratio drivers.
- **Targets:**
  - (V1) **P1 vs the realised fund ratio**, capital transfers after T removed
    (R_obs adjusted = (F_{T+h} − Σ X) / E_{T+h});
  - (V2) **P0 vs the policy-held fund ratio**: F_held = F_held,t−1 (1 + ρ_t) +
    u_t(T) E_t / 100 with the realised returns and the policy-held u of C3, from
    F_held,T = F_T.
- **Criteria (fixed now):** coverage of the 50 % and 90 % central intervals of R at
  h = 5 and 10. The simulation is called **calibrated** if 90 % coverage ≥ 75 % for V1
  and V2 at both horizons. Log score (robust KDE) against a random walk with drift on
  R (fitted on 1976–T) is reported, not used as a criterion: the baseline cannot carry
  scenarios. A calibration failure does not stop the forecast but is stated in every
  product.
- **Ensemble:** the two C3c members are pooled with equal weight; each is also reported.

## 6. Forecast 2026–2050

- **Demography:** the FSO scenarios A-00-2025 (reference), B-00-2025 ("high"),
  C-00-2025 ("low") give o_t (65+) and d_t (20–64) and the women aged 64 for §4. They are
  dated information from 2025 (ADR 0006), not truth; results are reported per scenario,
  never pooled across scenarios.
- **Design matrix:** 3 demographic scenarios × 3 policy modes × 2 ensemble members,
  4 000 paths each.
- Horizon 2050 (the scenarios end in 2055; the 2051–2070 window of the boundary note
  is not covered).

## 7. Products (ADR 0005)

- **Fan charts** of R_t 2026–2050 (5–95 %, 25–75 %, median) per scenario and mode.
- **Boundary probabilities** (boundary-thresholds note): P(R < 100 % at least once),
  P(R < 79.1 %), P(R < 50 %), P(F ≤ 0), within 2026–2035 and 2036–2050; and the year in
  which each probability first exceeds 50 %. Language of ADR 0005 (likely 66–100 %, …).
- **Reserve needed and idle capital (U1/U2):** R*(α = 10 %, h = 10 y) is the smallest
  starting ratio for which P(min R over the next 10 years < 50 %) ≤ 10 % under P0,
  found by scaling F_2025 on the same paths (u does not depend on F). Idle capital =
  max(0, R_2025 − R*); carrying cost (g − r) × idle capital with g the simulated
  expenditure growth and r the simulated return. This answers the motivating question
  in the model's own terms, per scenario.
- **Policy potential:** the distribution of the year-by-year deficit at P0 expressed as
  "measures needed": the number of C2-size measures (median 3.7 %) required to keep
  R ≥ 100 % to 2035 and 2050.

## 8. Checks

- Identity check per path and year (F recomputed from components, tolerance 1e-6).
- The P0 median path of u in 2027 is compared, descriptively, with the latest official
  financial perspective (ADR 0006: dated record, never calibration).
- Seeds fixed (20261202 + origin / scenario index).

## 9. Limits known in advance

- Returns independent of the economy; no fund-allocation change.
- Policy only adds financing: no benefit cuts, age increases or capital transfers in
  P1/P2, although they occurred (AHV21, 2011 DI).
- Demographic uncertainty enters only through the three FSO scenarios, not as a
  distribution (C4 would replace this).
- C3c is validated to five years; ten-year validation is done here; beyond ten years
  the results rest on the model structure and the scenarios.
- IPSAS from 2025: a structural accounting break between 2024 and 2025 (EV049).

## 10. Results, part 1: historical validation (added after computing)

Run: `scripts/run_component_backtests.sh e full` and `... e no_regime` (the full member
was split over two processes, origins ≥ 2006 in a second part file; duplicates are
dropped in `summarize`), then `analysis/models/e_validation.py summarize | figures`.
C3c was refitted at every origin with the C3c procedure.

### 10.1 Criterion (§5)

| Member | Test | h = 5: 90 % / 50 % coverage | h = 10: 90 % / 50 % coverage |
|---|---|---|---|
| with regime | V1: P1 vs realised | 97 % / 64 % (n 36) | 94 % / 61 % (n 31) |
| with regime | V2: P0 vs policy-held | 94 % / 67 % | 97 % / 74 % |
| without regime | V1 | 97 % / 64 % | 97 % / 68 % |
| without regime | V2 | 94 % / 75 % | 97 % / 71 % |

**The simulation is calibrated under the criterion fixed in advance** (90 % coverage
≥ 75 % for V1 and V2 at both horizons, both members). It over-covers: the bands are
wide, about 85 pp of the fund ratio at five years and 190–230 pp at ten.

### 10.2 What the coverage hides

- **Optimistic centre.** The P1 median exceeds the realised fund ratio by 6.8 pp at five
  years and 28.7 pp at ten (with regime); P0 against the policy-held ratio by 3.6 and
  14.3 pp. The C3c centre bias of the 1980s–1990s origins (C3c note §8.2) accumulates in
  the fund. The forecast from 1990 is the extreme: median 243 % after ten years against
  82 % realised, outside the 90 % band (figure `e_validation_fans.png`).
- **Against a random walk with drift on the fund ratio** (descriptive, not a criterion)
  the simulation scores worse: −0.24 ± 0.23 log points at five years and −0.84 ± 0.25 at
  ten (P1, with regime). The random walk has narrower bands and no structural drift. It
  cannot represent a law change, demography or the 13th pension, so it is not a forecast
  alternative; the gap measures how much the simulation's width costs.
- **Policy modes** (paired log scores against the realised fund, descriptive):
  P1 − P0: +0.05 ± 0.09 (five years), −0.06 ± 0.11 (ten); the estimated reactive
  component neither helps nor hurts. P2 − P1: +0.09 ± 0.05 (five years, both members),
  +0.10 ± 0.13 (ten). The scenario rule "act when the fund is below 100 %" fits the
  realised paths slightly better than the state-independent estimate, at about 2 SE at
  five years. That is weak support for a reaction to the state of the fund, the family
  of your hypothesis (C1c tested the expenditure forecast directly and was inconclusive).
  It is descriptive and was not registered as a test.
- **Ensemble members** behave alike; the member without the regime is marginally better
  on every score.
- Simulated attempt frequency under P1: 0.17 per year (C1d: about 0.18 outside
  refractory years).

### 10.3 Reading

The joint simulation passes its calibration test: realised fund ratios fall inside its
bands as often as they should. Its weaknesses are the ones known from C3c, amplified by
accumulation: the centre is too high after booms and the bands are very wide at ten
years. For the products that follows: probabilities of crossing a boundary are usable
(coverage holds), but medians are likely optimistic, so boundary probabilities are more
likely to be under- than over-stated. This is stated with every product.
