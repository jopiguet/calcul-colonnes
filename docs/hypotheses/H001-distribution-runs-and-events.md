# H001: Negative distribution-result runs end near financing changes

- **Status:** exploratory; suggestive, not established
- **Opened:** v0.13.0 (pattern noticed in the joint descriptive analysis)
- **Tested:** v0.14.0, `analysis/hypotheses/h001_runs_events_permutation.py`
- **Results:** `data/reference/hypotheses/h001_permutation_results.csv`

## Statement

The six runs of negative distribution results since 1948 (1964, 1967–1969,
1975–1980, 1984–1986, 1993–1999, 2014–2019) end within a year of a
contribution-rate or financing change more often than the timing of those changes
would produce by chance.

## Competing interpretations

These are not mutually exclusive, and the test below does not discriminate between
them:

1. **Accounting mechanism.** A higher contribution rate or a new revenue source
   (VAT 1999, STAF 2020) raises revenue and closes the gap arithmetically. Under
   this reading the coincidence is close to an identity, not a behavioural finding.
2. **Policy response.** Financing measures are adopted because deficits occur, so
   their timing follows the deficits.
3. **Common driver.** Economic conditions both end deficits and make financing
   reforms feasible.
4. **Selection.** Financing changes are frequent and are recorded because they are
   notable, so some coincidence is expected.

## Observable implications

- Under (1)–(3), event years should cluster at run ends more than at run starts.
- Under (4) alone, ends and starts should look alike, at the rate implied by
  event density.
- Separating (1) from (2) needs the **decision** dates of financing measures
  (parliamentary vote, referendum), not their entry into force. The register
  holds entry-into-force years only.

## Test

- **Statistic:** the number of the 6 runs with at least one event year in a window
  around the run end.
- **Exact circular-shift null:** all 78 cyclic shifts of the event years within
  1948–2025, keeping their number and spacing.
- **Second null:** run ends drawn uniformly from 1949–2025 (100,000 draws, seeded).
- **Control:** the same statistic at run starts.
- **Event sets:** defined by event type before computing results (financing;
  plus legal revisions; plus retirement age).
- **Windows:** same year, ±1, ±2, and the end year or the year after.
- **Primary specification,** declared in the code: financing events, ±1 year.

## Results

> **Data correction, v0.17.0.** The event register lacked three financing measures:
> the 1964 rise in public contributions (6th revision), the 1978 rise of the federal
> contribution (urgent decree of 16 December 1977) and the AHV 21 VAT increase of
> 2024. Three financing reductions (1975, 1993, 2008) were added under a separate
> type, outside the H001 event sets. Event definitions, windows and the primary
> specification are unchanged. The tables show corrected results; the v0.14.0
> values are kept in the CHANGELOG.

| Specification | Run ends with event | Expected (shift null) | p, shift | p, uniform | Run starts with event (p, shift) |
|---|---|---|---|---|---|
| Financing, ±1 (primary) | 5/6 | 1.9 | 0.013 | 0.013 | 2/6 (0.73) |
| Financing, same year | 3/6 | 0.8 | 0.013 | 0.026 | 2/6 (0.17) |
| Financing, ±2 | 5/6 | 2.7 | 0.077 | 0.056 | 3/6 (0.58) |
| Financing + legal, same year | 4/6 | 1.6 | 0.026 | 0.036 | 2/6 (0.50) |
| Financing + legal, ±1 | 5/6 | 3.5 | 0.17 | 0.20 | 2/6 (1.00) |
| Financing + legal + age, ±1 | 5/6 | 3.8 | 0.22 | 0.29 | 2/6 (1.00) |

The full grid has 12 run-end specifications; p for the circular-shift null ranges
from 0.013 to 0.56. 0.013 (1/78) is the smallest attainable value.

## Assessment

- With the narrow event set, run ends coincide with financing changes more than
  chance predicts, and run starts do not. This argues against interpretation (4)
  alone.
- Including legal revisions removes the effect. They cover 59% of years within ±1
  year, so "5 of 6" is unremarkable. The v0.13.0 wording "five of six runs" was
  descriptive and is not evidence.
- The pattern was found in the same data, and 12 specifications were examined.
  Adjusted for that (Bonferroni across 12), the primary p is about 0.15. Treat the
  result as a lead, not a finding.
- Interpretation (1) predicts the end-specific clustering without any behavioural
  content. The test cannot separate accounting from policy response.

## What would change this assessment

- **Strengthens (2):** decision dates of financing measures that precede their
  entry into force and fall within deficit runs. Also financing events
  concentrated in deficit years when timing is measured by decision date.
- **Weakens (2):** decision dates set years before the deficits they appear to
  end, for example as part of planned schedules.
- **Out-of-sample:** the next negative run, whenever it occurs, and whether it ends
  with a financing change. This is a genuine forward test that does not reuse the
  data that suggested the pattern.

## Decision timing (H001b, v0.15.0)

The decision dates requested above were collected and tested. The prediction under
"What would change this assessment" was written before collection.

- **Data:** `data/metadata/event_decision_dates.csv`, built by
  `scripts/build_decision_register.py`. Ten financing measures since v0.17.0 (1964,
  1969, 1973, 1975, 1978, 1979, 1999, 2000, 2020, 2024; seven in v0.15.0) with Federal Council message, parliamentary final vote,
  popular vote and constitutional enabling vote where they exist. Sources:
  parlament.ch business records, the Federal Gazette references they cite, and
  Swissvotes (V01, CC BY 4.0). Every date that Swissvotes also carries is checked
  against it.
- **Statistic:** number of measures whose step falls in a year with a negative
  distribution result. Null: circular shift of the deficit pattern over 1948–2025
  (78 shifts, so the smallest attainable p is 1/78 = 0.013); uniform Monte Carlo as
  second null. A third of the years are deficit years.
- **Primary (declared before computing):** parliamentary decision.

Corrected results (v0.17.0; v0.15.0 values in brackets):

| Timing | In deficit year | Expected | p, shift | p, uniform |
|---|---|---|---|---|
| Federal Council message | 7/9 [5/6] | 3.0 | 0.038 [0.051] | 0.005 |
| Parliamentary decision (primary) | 7/10 [6/7] | 3.3 | 0.038 [0.026] | 0.014 |
| Binding decision (vote or end of referendum period) | 7/10 [6/7] | 3.3 | 0.038 [0.013] | 0.014 |
| Entry into force | 6/10 [4/7] | 3.3 | 0.12 [0.21] | 0.063 |
| Earliest commitment | 8/10 [6/7] | 3.3 | 0.038 [0.026] | 0.002 |
| Parliamentary decision, with the 2004 and 2017 rejected VAT attempts | 8/12 [7/9] | 4.0 | 0.038 [0.026] | 0.011 |

- **Exceptions (decided in surplus years):** the 1964 public-contribution rise
  (decided 1963) and the 1973 rate increase (decided 1972) both financed large
  pension increases of the expansion era, not a gap. AHV 21 (VAT 2024) was proposed
  in 2019, inside the 2014–2019 run, but decided in 2021, after STAF had ended it.
- **The 2026 rejection** (parliament 19 June 2026) cannot be classified yet: the
  2026 accounts are not available.
- **Lag:** decisions mostly fall inside runs; entry into force follows up to two years
  later, often at or just after the run's end. This is the sequence the policy-
  response reading predicts and the pure accounting reading does not require.

### Revised assessment

- **Interpretation (2), policy response, is strengthened.** Financing measures are
  decided in deficit years more often than chance predicts (7 of 10; p = 0.038), and
  the selection check (adding rejected attempts) does not change this. The
  correction weakened the evidence (from p = 0.026); the expansion-era exceptions
  point to benefit decisions as the missing covariate (H001d).
- **Interpretation (1), accounting, still operates.** New revenue does close the gap
  once it takes effect. The two readings are complementary: deficits prompt
  decisions; implementation ends the run.
- **Interpretation (3), common driver, is not excluded.** Economic slowdowns could
  cause both the deficit and the political appetite for reform.
- **Limits:** n = 10 (12 with rejected attempts); the 1975 emergency decree also cut the federal contribution; the test reuses
  the deficit series that suggested H001. Status remains exploratory.
- **Growth control:** H001c holds real GDP growth fixed; decisions still
  concentrate in deficit years (p = 0.016 after the v0.17.0 correction; 0.009
  before). See
  `docs/hypotheses/H001c-common-driver-growth.md`.
- **Remaining forward test:** the next deficit run, and whether a financing decision
  falls inside it.

## Data needed

Collected in v0.15.0 and completed in v0.17.0 (1968 final-vote day from the law's
date, 4 October 1968). Benefit measures and rejected attempts are in
`data/metadata/policy_measures.csv`. Open: Federal Gazette page references for 1975
and 2020.
