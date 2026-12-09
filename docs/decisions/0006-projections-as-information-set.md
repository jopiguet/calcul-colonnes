# ADR 0006: Official projections as records of decision-makers' information

- **Status:** Accepted
- **Date:** 2026-12-03
- **Scope:** Reactive policy component (ADR 0004); refines ADR 0001
- **Relates to:** ADR 0001 (official projections), ADR 0003 (validation)

## Context

C1 found that the published accounts do not predict when parliament decides financing
measures. The 2026 VAT decision came after a surplus year, in anticipation of the 13th
pension's cost. The project owner's hypothesis is that decisions respond to the
expenditure forecast, not to the level of the fund. BSV states that its projections
are the basis for monitoring the system and for legislative revisions, and has
acknowledged that past projections tended to be too pessimistic.

Testing this needs what decision-makers saw at the time: the projection vintage in
force when a decision was prepared. ADR 0001 forbids treating projections as ground
truth, calibration targets or validation benchmarks. It allows them as objects of
comparison and institutional documentation.

## Decision

1. **Official projections may enter the model as information-set records.** A vintage
   is an observed historical fact: on date D, the authorities published projection P.
   As such it may serve as a predictor of political behaviour.
2. **They remain excluded as truth.** No projection is used to calibrate, validate or
   set priors for the economic and demographic submodels. Our forecasts never inherit
   an official projection's numbers.
3. **Vintage discipline.** Every projection used carries its publication date, the
   data state it was based on, its scenario (current law or a proposal) and its source.
   A decision in year t may only use vintages published before the decision date.
4. **Forecast errors are a research object.** Comparing vintages with realised outcomes
   is allowed as comparison under ADR 0001, and is relevant here: if decisions follow
   forecasts, a systematic forecast error shapes the timing of policy.
5. **Proxies first.** Until vintages are collected, forward-looking pressure is proxied
   with indicators computed from data available at the time (C1b). The official-vintage
   test follows when the vintage register is complete enough.

## Consequences

- New register `data/metadata/projection_vintages.csv` (inventory and acquisition
  status).
- C1b tests the forward-looking hypothesis with proxies; C1c will test it with official
  vintages.
