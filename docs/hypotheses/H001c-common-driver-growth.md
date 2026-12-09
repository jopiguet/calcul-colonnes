# H001c: Does economic growth explain why financing decisions fall in deficit years?

- **Status:** exploratory. The design was written in v0.16.0 before any growth figure
  was computed; results and assessment were added afterwards.
- **Parent:** H001, H001b (`docs/hypotheses/H001-distribution-runs-and-events.md`)
- **Script:** `analysis/hypotheses/h001c_common_driver_growth.py`
- **Results:** `data/reference/hypotheses/h001c_*.csv`

## Question

H001b found that 6 of 7 (7 of 10 after the v0.17.0 correction) financing measures were decided by parliament in a year with a
negative distribution result. Interpretation (3) of H001, the common driver, says weak
economic growth could produce both the deficit and the decision. H001c asks whether
growth accounts for the association.

## Observable implications

- **I1, precondition.** If growth is the common driver, deficit years must be
  low-growth years. If they are not, growth cannot be the driver behind the
  deficit–decision link.
- **I2.** Decision years should be low-growth years.
- **I3, the discriminating test.** If growth explains the association, then among years
  with similar growth, decisions should no longer favour deficit years. If decisions
  still concentrate in deficit years once growth is held fixed, the deficit carries
  information beyond growth, which supports the policy-response reading (2).
- **I4, the reverse.** If growth itself prompts decisions, decision years should be
  low-growth even among deficit years only.

## Test design (fixed before computing)

- **Sample:** 1949–2025 (real GDP growth starts in 1949). Deficit year: negative
  distribution result. Decision timing: parliamentary decision year (the H001b
  primary), seven measures.
- **Growth measure (primary):** real GDP growth in the decision year t, from E01
  (change at prices of the preceding year). Before 1995 the series is a BFS
  retropolation (macro break MB04).
- **I1:** difference in mean real GDP growth, surplus years minus deficit years. Null:
  circular shift of the deficit pattern (preserves run lengths and autocorrelation).
  One-sided: deficit years grow less.
- **I2:** mean growth in decision years. Null: circular shift of decision years.
  One-sided: lower.
- **I3 (primary):** number of measures decided in a deficit year, under a null that
  reassigns each measure to a random year in the same growth tercile (terciles over
  1949–2025). Sampling is independent per measure, with replacement, because two
  measures share 1998. 100,000 draws, seed 20261202. One-sided: more hits than the
  null.
- **I4:** mean growth of decision years under a null that reassigns each measure to a
  random year with the same deficit status. One-sided: lower.
- **Sensitivities (declared, not primary):** growth in t−1 and the mean of t−1 and t;
  real wage growth (E03) in t; halves and quartiles instead of terciles.

## Readings fixed in advance

| I1 | I3 | Reading |
|---|---|---|
| deficit years not low-growth | — | growth is not the common driver |
| deficit years low-growth | p stays small (≤ 0.05) | deficits matter beyond growth; supports (2) |
| deficit years low-growth | p rises (> 0.2) | growth can account for the association; supports (3) |
| deficit years low-growth | in between | not separable with n = 7 |

## Results

> **Data correction, v0.17.0.** Three financing measures were missing from the event
> register (1964, 1978, 2024; see the H001 record). The decision set grew from 7 to
> 10 measures. Design, primary specification and readings are unchanged. v0.16.0
> values are given in brackets.

Primary row in bold. p-values one-sided as declared; I1 and I2 exact circular shift,
I3 and I4 Monte Carlo (100,000 draws).

| Test | Growth measure | Observed | Null mean | p |
|---|---|---|---|---|
| I1 surplus minus deficit growth, pt | GDP, t | 0.92 | 0 | 0.091 |
| I1 | GDP, t−1 | 1.45 | 0 | 0.066 |
| I1 | GDP, mean t−1 and t | 1.25 | 0 | 0.079 |
| I1 | real wages, t | 0.42 | 0 | 0.25 |
| I2 mean growth in decision years, % | GDP, t | 2.52 [1.67] | 2.48 | 0.56 [0.22] |
| **I3 decisions in deficit years, growth terciles** | **GDP, t** | **7/10 [6/7]** | **3.4** | **0.016 [0.009]** |
| I3, halves / quartiles | GDP, t | 7/10 | 3.1 / 3.5 | 0.012 / 0.021 |
| I3, terciles | GDP, t−1 | 7/10 | 3.9 | 0.038 |
| I3, terciles | GDP, mean t−1 and t | 7/10 | 3.5 | 0.022 |
| I3, terciles | real wages, t | 7/10 | 3.1 | 0.012 |
| I4 mean decision-year growth, same deficit status, % | GDP, t | 2.52 | 2.15 | 0.67 [0.32] |

Full grid (24 rows): `data/reference/hypotheses/h001c_results.csv`.

- **I1** is unchanged by the correction: deficit years grow about 0.9 points less
  than surplus years (1.5 points lagged), p 0.07–0.09 for GDP, 0.25 for real wages.
  The precondition is only weakly met.
- **I2:** decision years are not low-growth years. Nine of the ten measures were
  decided in years with growth above 2.3%; only 1975 (−6.7%) was a recession year.
- **I3:** holding growth fixed, decisions still concentrate in deficit years. p lies
  between 0.012 and 0.056 across the 12 growth-measure and strata combinations; 11 of
  12 are below 0.05 (the exception: real wages, quartiles, 0.056).
- **I4:** among years of the same deficit status, decision years do not grow less
  (p = 0.67; 0.25–0.68 in the sensitivities).

## Assessment

- Under the readings fixed in advance, both branches give the same answer, before
  and after the v0.17.0 correction. If I1 is
  read as not met (p > 0.05), growth is not the common driver. If it is read as met,
  I3 stays small, so deficits matter beyond growth. Either way, **annual growth does
  not account for the deficit–decision association.**
- This strengthens the policy-response reading (2) of H001 against the growth version
  of (3). Decisions follow the deficit, not the business cycle.
- **Not tested:** other common drivers. Examples are benefit decisions that cause the
  deficit and the financing debate together (the 1972 pattern in reverse), demographic
  pressure visible in projections, or the political calendar.
- **Limits:** n = 7; annual data cannot resolve within-year order; GDP before 1995 is
  retropolated; the deficit series is the one that suggested H001. Status: exploratory.
