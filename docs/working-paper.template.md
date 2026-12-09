# The financial dynamics of Swiss OASI: an observation-first study

*Working paper in bullet points · project version {{version}} · all figures generated
from the project data*

**Status:** exploratory. No explanatory model, forecast or sustainability conclusion
has been accepted.

## Summary

- **Aim:** to understand OASI's financial dynamics from observations and accounting
  constraints, without inheriting the architecture of existing actuarial or economic
  models.
- **Stage:** the empirical foundation is complete for 1948–2025. Joint description
  is done. The first pattern test (H001) has been run and followed up with
  decision dates (H001b) and a growth control (H001c).
- **Data:** {{n_sources}} registered sources, checked by {{n_checks}} consistency
  checks. {{n_discrepancies}} discrepancies are registered, {{n_discrepancies_open}}
  of them still open; {{n_breaks}} breaks and {{n_events}} dated events are
  recorded.
- **Main observations:**
  - Expenditure rose from {{exp_pct_gdp_1948}}% of GDP (1948) to
    {{exp_pct_gdp_1980}}% (1980) and {{exp_pct_gdp_2025}}% (2025).
  - Old-age beneficiaries per 100 contributors went from
    {{benef_per_100_contrib_1948}} to {{benef_per_100_contrib_2025}}.
  - The share of old-age pensions paid abroad rose from {{share_abroad_1980}}% to
    {{share_abroad_2025}}%, which changes the meaning of aggregate per-person
    measures.
- **First test (H001):** deficit runs end near financing changes more often than
  chance predicts (p = {{h001_p}}; adjusted p ≈ {{h001_p_adjusted}}).
- **Reactive policy (C1):** the accounts do not predict the timing of financing
  decisions better than a constant rate (about one attempt every six years); about half
  pass a ballot.
- **Follow-up (H001b):** {{h001b_dec_k}} of {{h001b_dec_n}} financing measures were
  decided by parliament in a deficit year (p = {{h001b_dec_p}}), but only
  {{h001b_eif_k}} of {{h001b_eif_n}} took effect in one. Deficits precede decisions;
  implementation lags. This favours a policy-response reading alongside the
  accounting one. Still exploratory.
- **Growth control (H001c):** holding real GDP growth fixed, decisions still
  concentrate in deficit years (p = {{h001c_i3_p}}). The business cycle does not
  explain the timing.

## 1. Introduction

- **Object:** the first pillar, OASI (AHV/AVS). Policy enters as a reactive
  component and as user scenarios (ADR 0004).
- **Uses (ADR 0005):** probabilistic forecasts with calibrated language, identification
  of the events behind boundary outcomes, and assessment of policy potential.
- **Motivation:** debates on OASI sustainability rest largely on official
  projections built on established model architectures. Reproducing that
  architecture risks reproducing its blind spots.
- **Goal (ADR 0003):** a Bayesian inference and stochastic simulation model producing
  probabilistic forecasts of OASI finances, especially the reserve.
- **Founding principle, explanatory openness (ADR 0002):** governs the source of
  structure, not the method.
  - empirical discipline (definitions, identities, provenance, uncertainty) is
    strict;
  - explanatory commitments (variables, causal structure, functional forms) are
    deferred until evidence justifies them.
- **Official projections** are objects of comparison, not ground truth, priors or
  calibration targets (ADR 0001).
- **Objectives:**
  1. traceable empirical foundation;
  2. description without premature causes;
  3. patterns, anomalies and candidate relationships;
  4. competing interpretations and their tests;
  5. incremental explanatory structure;
  6. Bayesian submodels and joint stochastic simulation, backtested out of sample;
  7. probabilistic forecasts of the reserve under stated policy scenarios.

## 2. Current stage

- **Objective 1 (foundation):** largely complete.
  - Accounts 1948–2025 on three accounting bases, reconciled.
  - Demography 1803/1860–2025.
  - Employment, GDP, wages, CPI and SNB rates.
  - Contributors, beneficiaries, reference ages and contribution rates.
  - Dated event register.
  - Open: investment-policy history 1997–2005 (Ausgleichsfonds reports requested)
    and decision dates of financing measures.
- **Objective 2 (description):** done for the aggregate system. Accounts, scale,
  prices, wages, populations and events have been described jointly.
- **Objective 3 (patterns):** started. H001 tested; further candidates listed in §7.
- **Objectives 4–6:** not started by design. No model is specified before patterns
  and competing interpretations are documented.

## 3. Data and methods (essentials)

- **Sources:** BFS/FSIO financial workbook (1948–2025), compenswiss results, BSV
  statistics (accounts, contributors, beneficiaries, parameters), BFS PXWeb
  (population, births, deaths, demographic balance, pensions), BFS macro tables,
  SNB rates, and official documents (chronology of revisions, the 1997
  parliamentary audit).
- **Capture:** original files preserved unmodified, with SHA-256 manifests. Raw
  binaries are versioned with Git LFS.
- **Extraction:** source labels kept. Placeholders (`–` not applicable, `…` not
  available) stay distinct and never become zero. Curated series come only from
  explicit, label-asserted crosswalks.
- **Integrity:** {{n_checks}} internal and cross-source checks with stated
  tolerances. Residuals are recorded, never repaired.
- **Breaks:** accounting bases, statistical regimes, definitions and coverage are
  recorded in break registers, not smoothed away.
- **Units:** three deflators side by side, plus shares of GDP. No single deflator
  is endorsed:
  - CPI, +{{growth_cpi}}% a year 1948–2025;
  - nominal wages, +{{growth_wages}}% a year;
  - GDP deflator, +{{growth_gdp}}% a year.
- **Decompositions:** accounting identities only (log-growth splits, shift-share).
  No estimated relationships.
- **Tests:** exact circular-shift permutation tests and Monte Carlo nulls. All
  specifications are reported, and exploratory status is stated.
- **Reproducibility:** every output is regenerated by scripts and checked by
  automated tests in a clean environment.

## 4. Results

### 4.1 Accounts and scale

- **Expenditure relative to GDP:** {{exp_pct_gdp_1972}}% in 1972 and
  {{exp_pct_gdp_1976}}% in 1976, during the 8th revision. Since 1980 it has stayed
  within {{exp_pct_gdp_min_since_1980}}–{{exp_pct_gdp_max_since_1980}}%.
- **Revenue relative to GDP (2025):** insured and employer contributions
  {{contrib_pct_gdp_2025}}%. Public contributions were {{public_pct_gdp_1980}}% in
  1980 and {{public_pct_gdp_2025}}% in 2025.
- **Choice of deflator:** 1948–2025 expenditure growth is ×{{exp_multiple_cpi}}
  (CPI), ×{{exp_multiple_gdp}} (GDP deflator) and ×{{exp_multiple_wages}} (wages).
  "Real growth" is not one number.
- **Negative distribution results:** {{n_negative_runs}} runs ({{negative_runs}}),
  not a single recent episode.

### 4.2 Fund and investment result

- **Fund size relative to expenditure:** peaked at {{cap_exp_peak}} years of
  expenditure ({{cap_exp_peak_year}}). It has stayed between
  {{cap_exp_min_since_1978}} and {{cap_exp_max_since_1978}} since 1978.
- **Capital-value changes:** mean absolute value {{cvc_1980s}}% of expenditure in
  the 1980s against {{cvc_2000s}}% in the 2000s. This is a regime change in what
  the investment result contains.
- **Lead from the 1997 audit:** in 1996 the fund was mostly non-traded
  public-sector loans; equities were permitted from 1997 and the first external
  mandates started that year. This fits a shift from book-valued to market-valued
  assets but is not yet tested.
- **2024 accounting bridge (mostly resolved):**
  - closing capital is CHF {{cap2024_old}}m on the old basis,
    {{cap2024_ipsas}}m in BSV's IPSAS restatement and {{cap2024_compenswiss}}m
    in the compenswiss recast;
  - residuals between the last two: {{bridge_residual_investment}}m in the
    investment result and {{bridge_residual_capital}}m in capital.

### 4.3 Demography

- **Population:** {{pop_1948}}m (1948) and {{pop_2025}}m (2025).
- **Age structure, 2025:** {{share_65_2025}}% aged 65+, equal to the share under 20
  ({{share_u20_2025}}%).
- **Threshold sensitivity:** the older-age share ranges from {{share_67_2025}}%
  (67+) to {{share_60_2025}}% (60+) in 2025. Any age threshold is a choice to
  justify.
- **Life expectancy at 65 (2025):** women {{le65_women_2025}} years, men
  {{le65_men_2025}}. Total fertility rate {{tfr_2025}}.
- **Data integrity:** the balance identity closes exactly. Found and handled:
  unobserved gross migration 1971–1980 published as zeros, a cohort age convention
  for 1 January stocks, and stock discontinuities in 1990, 2000 and 2010.

### 4.4 Contributors, beneficiaries and parameters

- **Old-age beneficiaries per 100 contributors:** {{benef_per_100_contrib_1948}}
  (1948), {{benef_per_100_contrib_1980}} (1980), {{benef_per_100_contrib_2025}}
  (2025). This is a ratio of published counts, not a financing ratio.
- **Average old-age pension in Switzerland (1980 = 100):** {{avg_pension_vs_cpi_2025}}
  relative to CPI and {{avg_pension_vs_wages_2025}} relative to wages in 2025; the
  wage-relative peak was in {{avg_pension_vs_wages_peak_year}}.
- **Residence mix:** {{share_abroad_2025}}% of old-age pensions are paid abroad
  (CHF {{avg_abroad_2025}} a month on average, against {{avg_ch_2025}} in
  Switzerland). At the 1980 mix, the 2025 average across residences would be CHF
  {{avg_all_2025_at_1980_mix}}, not {{avg_all_2025}}.
- **Reference-age changes:** every change in reference ages and contribution rates
  matches an entry in the official chronology of revisions.

### 4.5 First pattern test (H001)

- **Question:** do negative distribution-result runs end near financing or
  contribution-rate changes more often than chance?
- **Primary specification (declared in advance):** {{h001_observed}} of
  {{n_negative_runs}} runs end within ±1 year of a financing event, against
  {{h001_expected}} expected. p = {{h001_p}} (exact circular shift) and
  {{h001_p_uniform}} (uniform null).
- **Control:** run starts show no clustering ({{h001_start_observed}} of
  {{n_negative_runs}}, p = {{h001_start_p}}).
- **With legal revisions included:** {{h001_fl_observed}} of {{n_negative_runs}},
  p = {{h001_fl_p}}. Legal revisions are dense: {{h001_fl_coverage}}% of years have
  one within ±1 year.
- **Robustness:** across {{h001_n_specs}} run-end specifications, p ranges up to
  {{h001_p_max}}. Adjusted for multiplicity, the primary p is about
  {{h001_p_adjusted}}.

### 4.6 Decision timing (H001b)

- **Data:** decision dates for the {{n_decision_measures}} financing measures in the
  event register: Federal Council message, parliamentary final vote, popular vote,
  constitutional enabling vote. Sources: parlament.ch, Federal Gazette references,
  Swissvotes; every date Swissvotes carries is cross-checked.
- **Question:** are measures decided in deficit years more often than chance?
  {{h001b_share_deficit}}% of years are deficit years.
- **Primary (parliamentary decision):** {{h001b_dec_k}} of {{h001b_dec_n}} in a
  deficit year, against {{h001b_dec_expected}} expected. p = {{h001b_dec_p}}
  (circular shift) and {{h001b_dec_p_uniform}} (uniform).
- **Other timings:** binding decision {{h001b_bind_k}}/{{h001b_bind_n}}
  (p = {{h001b_bind_p}}); Federal Council message {{h001b_prop_k}}/{{h001b_prop_n}}
  (p = {{h001b_prop_p}}); entry into force {{h001b_eif_k}}/{{h001b_eif_n}}
  (p = {{h001b_eif_p}}).
- **Selection check:** adding the two financing measures rejected at the ballot
  (2004, 2017) gives {{h001b_rej_k}}/{{h001b_rej_n}} (p = {{h001b_rej_p}}).
- **Exceptions (surplus years):** the 1964 and 1973 measures (decided 1963 and 1972)
  financed large pension increases of the expansion era; AHV 21 (VAT 2024) was
  proposed inside the 2014–2019 run but decided in 2021, after STAF had ended it.
- **Correction (v0.17.0):** three financing measures were missing from the event
  register (1964, 1978, 2024). Before the correction the primary result was 6 of 7
  (p = 0.026). Event definitions and primary specifications are unchanged.

### 4.7 Growth as a common driver (H001c)

- **Question:** does weak growth cause both the deficit and the decision? Design and
  readings were fixed before any growth figure was computed.
- **Deficit years and growth:** deficit years grow {{h001c_i1_diff}} points less than
  surplus years (p = {{h001c_i1_p}}; {{h001c_i1_p_min_gdp}}–{{h001c_i1_p_max_gdp}}
  across GDP timings). Weakly in the direction the common driver needs.
- **Decision years and growth:** mean {{h001c_i2_mean}}% against {{h001c_i2_null}}%
  expected (p = {{h001c_i2_p}}). Only 1975 was a recession year.
- **Primary, decisions within growth terciles:** {{h001b_dec_k}} of {{h001b_dec_n}} decided in a deficit year,
  against {{h001c_i3_expected}} expected among years of similar growth.
  p = {{h001c_i3_p}}; {{h001c_i3_p_min}}–{{h001c_i3_p_max}} across
  {{h001c_i3_n_specs}} growth measures and strata.
- **Reverse check:** among years of the same deficit status, decision years do not
  grow less (p = {{h001c_i4_p}}).

### 4.8 Reactive policy component, first version (C1)

- **Question:** can the timing of financing decisions be predicted from the state of the
  accounts? Design, priors and the adoption rule were fixed before fitting
  (`docs/research/reactive-policy-component.md`).
- **Data:** {{c1_n_attempt_years}} years with a parliamentary financing attempt out of
  {{c1_n_years}} (1949–2026), rejected attempts included.
- **Models:** Bayesian logistic regressions (NumPyro): constant rate, lagged deficit,
  reserve level, time since the last attempt, and combinations.
- **Primary criterion:** {{c1_n_scored}} one-step-ahead forecasts, each fitted only on
  earlier years. Lagged deficit against constant rate: {{c1_m1_diff}} (SE
  {{c1_m1_se}}) in summed log score. {{c1_n_beating}} of {{c1_n_candidates}}
  model–specification combinations ({{c1_n_specs}} specifications) beat the constant
  rate.
- **Decision:** reactive component not adopted; reactive mode uses the constant rate
  ({{c1_chosen}}), well calibrated in the backtest ({{c1_m0_pred}}% predicted,
  {{c1_m0_obs}}% observed).
- **Same-year deficit:** associated in the full sample (coefficient {{c1_s2_beta}},
  90% interval {{c1_s2_q05}} to {{c1_s2_q95}}), but no forecasting gain
  ({{c1_s2_diff}}, SE {{c1_s2_se}}).
- **Ballot:** {{c1_ballot_k}} of {{c1_ballot_n}} financing measures put to a vote
  passed; adoption probability {{c1_ballot_mean}} ({{c1_ballot_q05}}–{{c1_ballot_q95}}).
- **Lag to entry into force:** mean {{c1_lag_mean}} years.

### 4.9 Forward-looking pressure (C1b)

- **Hypothesis (project owner):** financing decisions respond to the expected
  development of expenditure, not to the level of the fund. Design fixed before
  computing (`docs/research/reactive-policy-forward-looking.md`).
- **Proxies, from data known at the time:** the trend-projected result five years ahead,
  and the demographic pipeline (persons 60–64 per person 65+).
- **Forecasting:** neither beats the constant rate (projected gap {{c1b_e1_diff}}, SE
  {{c1b_e1_se}}; pipeline {{c1b_e2_diff}}, SE {{c1b_e2_se}}); {{c1b_n_adopted}} adopted
  across three specifications.
- **Fund level:** adding the reserve ratio does not improve the forecasts in
  {{c1b_fund_nothing_k}} of {{c1b_fund_nothing_n}} comparisons, and its coefficient is
  never distinguishable from zero.
- **Official projections:** ADR 0006 admits them as records of what decision-makers
  knew, never as truth. {{n_vintages}} vintages inventoried, {{n_vintages_located}}
  located.

### 4.10 Official projection vintages (C1c)

- **Data:** {{n_vintages_captured}} annual BSV vintages (2008–2026, current-law
  reference), extracted with checks: each vintage's last accounts year matches our
  accounts. Used as records of what decision-makers were shown (ADR 0006).
- **Designed test (2009–2026, 4 attempt years):** the projection in force averaged
  {{c1c_f_att}}% of spending in attempt years against {{c1c_f_oth}}% otherwise
  (p = {{c1c_f_p}}; reading fixed in advance: {{c1c_f_reading}}). The realised result
  did worse (p = {{c1c_u_p}}); the reserve ratio shows no association
  (p = {{c1c_r_p}}).
- **Post hoc (labelled):** setting aside years in which a decided measure was not yet
  in force, p = {{c1c_post_f_p}} (exact) but {{c1c_post_f_circ}} with serial
  dependence respected; reserve ratio p = {{c1c_post_r_p}}.
- **Forecast errors:** mean projected-minus-realised error from {{c1c_err_h1}} pp
  (1 year ahead) to {{c1c_err_h5}} pp (5 years). Up to 2019 the vintages were roughly
  unbiased; the large negative errors from 2020 coincide with STAF and the AHV 21 VAT
  increase, which current-law projections exclude by construction.

- **Before 2008 (revision messages 1976, 1990, 2000, 2005; descriptive):** all
  {{msg_n_years}} projected years of the 2000 and 2005 current-law tables were more
  pessimistic than the outcome; at 3–5 years by {{msg_err35_2000}} and
  {{msg_err35_2005}} pp. The 1990 message erred the other way: optimistic in
  {{msg_1990_n_pos}} years 1993–2005 after policy adjustment, by {{msg_err610_1990}} pp
  at 6–10 years (2000 message: {{msg_err610_2000}} pp). Each message extrapolated the
  economy of its data year, so the error looks pro-cyclical rather than a fixed bias.
  In 2003 parliament decided a VAT increase while the accounts showed
  {{msg_2003_real}}% and the projection in force {{msg_2003_proj}}%.

### 4.11 Refractory rule on the full record (C1d)

- **Rule:** while a decided financing measure awaits entry into force, no new attempt is
  expected. {{n_refractory_years}} such years in 1948–2026; none saw an attempt.
- **Backtest:** refractory model against constant rate {{c1d_r1_diff}} (SE
  {{c1d_r1_se}}): adopted ({{c1d_chosen}}). Coefficient {{c1d_beta}} (90% interval
  {{c1d_q05}} to {{c1d_q95}}).
- **Limit:** most of the gain comes from 2009–2026, where the rule was suggested;
  outside it the evidence is consistent but weak.

### 4.12 Size of financing measures (C2)

- **Measured from the accounts and legal parameters:** STAF added {{c2_staf}}% of
  expenditure in 2020, the AHV 21 VAT increase {{c2_vat24}}% in 2024; the expansion-era
  revisions of 1964–1973 added 12–28%.
- **Size submodel (since 1975):** median {{c2_median}}% of expenditure; 90% predictive
  interval {{c2_q05}}–{{c2_q95}}%.
- **Forecast errors net of policy:** the 5-year mean error falls from {{c2_err5}} to
  {{c2_err5_adj}} pp once STAF and the AHV 21 VAT increase are removed; for target years
  from 2020 a residual of {{c2_err5_adj_2020}} pp remains.

### 4.13 Economic and demographic components (C3)

- **Model:** contribution base (inflation, real wages, base volume linked to the
  working-age population), expenditure (volume linked to the population 65+, plus the
  biennial mixed-index adjustment), public contributions and VAT under the rules in
  force, all with correlated errors; investment return separately.
- **Backtest under the law held at each origin** ({{c3_n_origins}} origins 1985–2020):
  non-inferior to the best statistical baseline at 1–4 years; worse at 5 years
  ({{c3_diff5}} log points, z = {{c3_z5}}). Under the rule fixed in advance it is
  **not adopted** yet. 90% intervals cover {{c3_cov90_1}}% at one year and
  {{c3_cov90_5}}% at five.
- **Where it fails:** the 1990s recession (origins 1990 and 1992 were 5–18 pp too
  optimistic, like the 1990 message), over-dispersion in calm periods, and discretion in
  indexation. After 2000 the median error is {{c3_err5_post2000}} pp at five years.
- **Estimates 1976–2025:** indexation pass-through {{c3_lam}}; real wages and
  inflation errors correlate at {{c3_corr_rpi}}; expenditure volume rises
  {{c3_bv}}% per 1% growth of the population 65+. Investment return since 2000: mean
  {{c3_ret_mu}}%; Student-t kept, tail weight uncertain.
- **Figures:** `research/figures/c3_backtest_fans.png`,
  `research/figures/c3_backtest_scores.png`.

### 4.14 Revised components (C3b)

- **Revisions, registered after C3:** a drifting level for base volume, stochastic
  volatility in the four correlated shocks, and indexation discretion (skip and extra
  adjustments, mixed index accumulated since the last adjustment).
- **Decision:** not adopted. Five years ahead it is worse than the AR(1) baseline
  ({{c3b_diff5}} log points, z = {{c3b_z5}}) and worse than C3. {{c3b_failed}} of 36
  origins failed convergence and were scored conservatively.
- **Scoring artefact:** a few exploding volatility paths (|u| up to about 10¹⁰ %) made
  the kernel density flat in eight cells. Rescored with a robust bandwidth, the verdict
  holds ({{c3b_z5_rescored}} at five years) and the variant without the drifting level,
  which passed only through that artefact, fails too.
- **What was learned:** the drifting level breaks convergence; random-walk volatility
  improves one to three years (by about 0.1–0.2 log points against C3) and spoils five.
  Volatility estimates: inflation shocks fell from about 2.7 pp in 1976 to under 1 pp
  after 2000; expenditure volume became very regular after 2015.
- **Figures:** `research/figures/c3b_backtest_fans.png`, `c3b_backtest_scores.png`,
  `c3b_volatility.png`.

### 4.15 Components with bounded volatility (C3c), adopted

- **Model:** volatility that varies but reverts to a mean, a fixed base level with a
  contraction regime, and the C3b indexation calendar; robust density scoring fixed in
  advance.
- **Decision:** adopted. Non-inferior to the best baseline at every horizon (five
  years: {{c3c_diff5}} log points, z = {{c3c_z5}}); 90% coverage {{c3c_cov90_min}}–{{c3c_cov90_max}}%;
  all simulated paths bounded.
- **The 1990s:** the 1992 forecast now contains the outcome (−8% after five years); the
  1990 forecast still misses it, and both are centred too high.
- **Attribution:** the variant without the regime also passes and scores slightly
  better; the bounded volatility, not the regime, is what fixed C3b. The regime mostly
  separates weak from strong base growth (contraction probability {{c3c_pc2025}} in 2025).
- **Figures:** `research/figures/c3c_backtest_fans.png`, `c3c_backtest_scores.png`,
  `c3c_regime.png`.

### 4.16 Joint simulation of the fund (E), part 1: historical validation

- **Model:** fund = previous fund × (1 + return) + distribution result + revenue of new
  measures; C3c (two ensemble members), Student-t returns, policy modes P0 (none),
  P1 (reactive as estimated, real-time parameters) and P2 (rule: act below 100 %).
- **Validation from 36 origins (1985–2020):** calibrated under the criterion fixed in
  advance; 90% coverage of the realised fund ratio {{e_cov90_min}}–{{e_cov90_max}}% at
  five and ten years. The bands are wide and the centre optimistic: the P1 median
  exceeds the realised fund ratio by {{e_bias10}} pp at ten years, driven by the forecasts
  made after the 1980s boom.
- **Policy modes (descriptive):** the estimated reactive component adds nothing
  measurable; the rule "act when the fund is below 100 %" fits the realised paths
  slightly better (about 2 SE at five years).
- **Forecast 2026–2050:** pending the FSO population scenarios.
- **Figure:** `research/figures/e_validation_fans.png`.

## 5. Discussion

- **What the evidence supports:**
  - OASI's balance has alternated between surplus and deficit episodes since the
    1960s.
  - Its scale relative to the economy has been broadly stable since 1980.
  - Its per-person aggregates are strongly shaped by composition, notably
    residence abroad.
- **What it does not support yet:**
  - any causal statement;
  - any choice of a single real-terms measure;
  - any sustainability conclusion.
- **H001:** the end-specific clustering is consistent with an accounting mechanism
  (new revenue closes gaps), a policy response (measures adopted because of
  deficits), common drivers, or chance. The test argues against chance alone but
  cannot separate the others on its own.
- **H001b:** decisions tend to fall inside deficit runs, entry into force follows. Deficits
  appear to prompt financing decisions (policy response), and the new revenue then
  closes the gap (accounting). A common driver, such as a slowdown that causes both
  the deficit and the reform pressure, is not excluded. n is small and the deficit
  series is reused, so this stays a lead. The exceptions are expansion-era revisions
  where financing came with benefit increases, which points to benefit decisions as
  a covariate for the reactive policy component (ADR 0004).
- **H001c:** annual growth does not account for the association. Decisions follow the
  deficit, not the business cycle. Other common drivers remain untested: benefit
  decisions that open a gap and a financing debate at once, demographic pressure
  visible in projections, the political calendar.
- **C1:** the accounts do not predict when parliament acts. Attempts fall in surplus
  years too (1992, 2003, 2021, 2026) and many deficit years see none. Policy timing
  therefore enters forecasts as a near-constant hazard, and the scenario mode carries
  more weight. Forward-looking information, such as published projections, is the next
  candidate predictor; using it needs a decision under ADR 0001.
- **C1b:** the fund level does not drive financing decisions, consistent with every
  test so far. The expenditure-forecast half of the hypothesis is not shown by crude
  proxies, which follow the wage cycle and cannot see legislated changes such as the
  13th pension. The decisive test needs the official projections in force at each
  decision (C1c).
- **C1c:** decision-makers acted when the projection in force pointed to deficits,
  more than when the accounts or the fund did. The designed test is inconclusive;
  a post-hoc refractory rule strengthens it. The refractory rule is now part of the
  model design, to be tested on the 1948–2026 record where it was not defined. The
  apparent pessimism of recent vintages is mostly policy that current-law projections
  cannot contain.
- **C1d and C2:** the reactive component now has all four parts: timing (constant
  hazard with a refractory period), ballot adoption, lag and size. Its timing evidence
  outside the period that suggested the refractory rule is thin, which the forecasts
  must carry as uncertainty. Recent BSV projections were too pessimistic by about
  2 pp at five years even net of policy; up to 2019 they were unbiased; the revision
  messages of 2000 and 2005 were strongly pessimistic. If decisions follow
  projections, the projection model's bias is itself a driver of policy timing.
- **C3:** the economic and demographic structure forecasts one to four years ahead as
  well as statistical baselines and is calibrated, but its uncertainty grows too fast in
  calm periods and its base-volume level breaks in regime changes such as the 1990s.
  The baseline that wins at five years mean-reverts and cannot carry demography or a
  law change, so it is a benchmark, not a substitute. A registered revision (C3b) of
  the failing blocks comes before the joint simulation.
- **C3c:** bounded volatility is what the components needed. The model is now as good
  as the statistical baselines over five years and its tails stay plausible, but in
  regime breaks it is still centred too high, so reserve sizing must use the
  distribution, not the median path.
- **C3b:** the obvious repairs fail in instructive ways. Volatility did change over
  time, so a fixed variance is wrong, but a random walk in volatility extrapolates
  without limit. The next design needs mean-reverting volatility or few variance
  regimes, a fixed or observed-driver base level, and the discretionary calendar.
- **Composition effects:** the residence mix, the end of supplementary pensions and
  the reference-age steps can dominate aggregate per-beneficiary trends. Any later
  model must represent such composition or it will misattribute trends.
- **Accounting regimes:** the investment result is not one series across 1948–2025.
  Before roughly 2000 it is almost purely current income; after, it includes
  material valuation changes.

### 5.1 From hypotheses to the forecasting model

- **Goal (ADR 0003):** Bayesian inference and stochastic simulation producing
  probabilistic forecasts of the reserve.
- **Policy (ADR 0004):** a reactive component estimated from the policy-measure
  register ({{n_policy_measures}} measures since 1948, {{n_policy_rejected}} of them
  rejected), and user scenarios.
- **Uses (ADR 0005):** forecasts with calibrated language, identification of the
  events behind boundary outcomes, policy potential. Boundary thresholds were fixed
  in advance (`docs/research/boundary-thresholds.md`): legal norm 100%, historical
  minimum {{hist_min_ratio}}% ({{hist_min_year}}), 50%, provisional liquidity floor,
  depletion; upper "idle capital" level defined relative to the protection need.
- **Historical context for the thresholds:** since 1975 the reserve was below the
  legal norm in {{years_below_norm}} of {{years_since_1975}} years.

## 6. Methodological notes and limitations

- **Exploratory status:** patterns found and tested in the same data are labelled
  exploratory. Confirmation needs new data (future observations, out-of-sample periods).
- **Contributor series:** contains unlabelled estimate years (break register OB03).
- **GDP before 1995:** retropolated by BFS, so pre-1995 shares of GDP inherit that
  caveat.
- **Pension counts:** these count pensions, not persons. Some tables cover ages 65+
  only (R02).
- **Accounting bases:** 2024 exists on three bases and 2025 is the first IPSAS
  year. Series are flagged, not merged.
- **Scenario values:** official projections in source tables are excluded from
  curated series.
- **Event register:** dates are entry-into-force years at year precision. Events
  are observations, not coded effects. Decision dates for financing measures are
  kept separately at day precision (1968 at year precision).

## 7. Next steps

- **C2b:** intended size of rejected attempts (messages); refine the lag model.
- **Joint simulation (E):** capital identity with C3c (with and without the regime as
  ensemble members), the investment-return model and the reactive policy component;
  report how much of the tail the regime contributes; then the products of ADR 0005.
- **Revision messages before 2008:** 1953–1971 still to obtain (the Federal Archives'
  Amtsdruckschriften site was down); locations in `docs/research/projection-locations.md`.
- **H001 forward test:** the next deficit run, and whether a financing decision falls
  inside it. Open data points: Federal Gazette pages for 1975 and 2020.
- **H001d candidate:** test whether deficits follow benefit-increasing decisions, the
  remaining common-driver route (needs decision dates for benefit revisions).
- **H002 candidate:** decompose benefit growth since 1997 into residence mix, end of
  supplementary pensions, reference-age steps and cohort size.
- **H003 candidate:** test whether the post-2000 investment-result regime aligns
  with the 1997 portfolio change, once the Ausgleichsfonds reports are available.
- **H004 candidate:** test whether the post-2001 decline of the average pension
  relative to wages holds within Switzerland-resident pensions by age (R02).
- **Objective 4:** formulate competing interpretations for the patterns that
  survive. Only then specify the first formal representations (objective 5).
