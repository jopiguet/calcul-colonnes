# Validation and model-risk plan

The validation strategy must not presuppose a single explanatory model. It should test data integrity, descriptions, predictions and explanations as distinct claims.

## 1. Data and measurement checks

- Record source, definition, unit, coverage, revision history and transformation for each series.
- Inspect missingness, breaks, changes in collection or accounting standards, and population/eligibility definitions.
- Preserve source values and flag inconsistencies; do not silently repair them.
- Distinguish measurement uncertainty from variation in the underlying process.

## 2. Accounting checks

- Reconcile historical OASI accounts using documented accounting definitions.
- Check stock-flow relationships only where the reporting perimeter and timing are understood.
- Keep opening balances, closing balances, operating results, investment results and transfers conceptually distinct.
- Record unexplained residuals and accounting regime changes explicitly.

An accounting identity can validate arithmetic consistency. It cannot validate an economic explanation of the quantities in that identity.

## 3. Descriptive assessment

Before fitting an explanatory model, inspect the observed data on their own terms:
- levels, rates, changes and distributions;
- temporal dependence and possible cycles;
- cross-series associations and lag structures;
- discontinuities, outliers and regime changes;
- sensitivity to definitions, transformations and aggregation;
- patterns that do not fit current hypotheses.

Exploratory findings should be labelled as exploratory. Reusing the same data to discover and confirm a relationship does not provide independent confirmation.

## 4. Predictive assessment

Where a model makes predictive claims, use time-respecting evaluation such as rolling-origin tests when data length permits. Assess calibration, interval coverage, tail behaviour and performance across horizons. Compare against transparent descriptive baselines, not only against institutional projections.

A predictive success does not establish a causal mechanism. A failure may indicate a poor model, a regime change, measurement problems or irreducible uncertainty; investigate rather than automatically retune.

## 5. Explanatory assessment and falsification

For each explanatory hypothesis:
- state the mechanism and its observable implications;
- identify competing explanations;
- specify evidence that would support or weaken it;
- test whether the proposed mechanism distinguishes itself from alternatives;
- examine residual structure and observations it cannot explain;
- document where causal identification is unavailable.

Do not describe a relationship as causal merely because it improves fit or forecast accuracy.

## 6. Structural uncertainty

Compare materially different representations, including alternatives that do not share the same variable set or conventional subsystem boundaries. Report results by specification and explain why they diverge. Avoid averaging models whose meanings or target quantities are not genuinely comparable.

## 7. Sensitivity and robustness

Test sensitivity to data definitions, transformations, aggregation, temporal resolution and substantive assumptions. Use global sensitivity methods only when their input assumptions are appropriate. For dependent inputs, do not interpret standard variance-based indices as if inputs were independent. Stress tests should be clearly distinguished from probability statements.

## 8. Long-horizon interpretation

Do not infer long-term predictive validity from short-horizon backtesting. Long-range outputs are conditional on data, assumptions, mechanisms and policy paths. Report structural sensitivity and avoid false precision, especially for probabilities of distant events.

## 9. Acceptance gate

A model specification is not accepted until its purpose, assumptions, alternatives, data basis, observable implications, diagnostics, limitations and revision criteria are documented. Reproducing an official projection or producing plausible trajectories is not an acceptance criterion.
