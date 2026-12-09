# ADR 0005: Forecast products, boundary-event identification and policy potential

- **Status:** Accepted
- **Date:** 2026-12-02
- **Scope:** What the model is used for (stages E–G of ADR 0003)
- **Model for the reporting approach:** IPCC assessment practice (scenario matrices,
  multi-model ensembles, calibrated likelihood language)

## Decision

The model(s) produce three kinds of results.

### 1. Probabilistic forecasts, reported as in climate assessment

- **Scenario matrix.** Background pathways (demography, wages, prices, returns,
  migration) crossed with policy pathways (ADR 0004). This mirrors the IPCC pairing
  of socio-economic pathways with forcing scenarios.
- **Ensembles of models.** Competing model structures are run side by side and
  combined by predictive weight; structural spread is shown separately from
  parametric spread.
- **Fan charts** of the reserve ratio, distribution result and capital, by horizon.
- **Calibrated language**, used only with the stated probability bands:

  | Term | Probability |
  |---|---|
  | virtually certain | 99–100% |
  | very likely | 90–100% |
  | likely | 66–100% |
  | about as likely as not | 33–66% |
  | unlikely | 0–33% |
  | very unlikely | 0–10% |
  | exceptionally unlikely | 0–1% |

  A statement is always conditional on its scenario and model ensemble.

### 2. Boundary events: what produces the extreme outcomes

Boundary outcomes are defined in advance, on both sides:

- **Lower:** reserve below 100% of expenditure (legal norm), below 50%, liquidity
  below a set number of months of benefits, depletion before a given year.
- **Upper:** reserve persistently above a set multiple of expenditure, the "idle
  capital" side of the protection-versus-waste question.

Methods:

- **Reverse stress testing:** condition the simulations on a boundary outcome and
  characterise the paths that lead there.
- **Scenario discovery:** find simple, interpretable conditions (for example "real
  return below x% for n years and net migration below y") that capture most boundary
  paths (PRIM- or tree-based box search).
- **Sensitivity decomposition:** which uncertainties drive the tails (variance-based
  indices), not only the centre.
- **Rare-event sampling** where boundary paths are too rare for plain Monte Carlo.

The output is a list of events and combinations, each with its estimated
probability and its contribution to the boundary outcome.

### 3. Policy potential

For each lever and combination:

- distribution of its effect on the reserve path, not a single number;
- change in the probability of each boundary outcome;
- **timing value:** how late the lever can be applied and still keep the probability
  of a boundary outcome below a stated level (the analogue of a remaining carbon
  budget: a remaining deficit budget);
- **robustness:** performance across the whole scenario matrix and model ensemble,
  not only the central case;
- **political feasibility** taken from the reactive component (ADR 0004), reported
  separately from technical effectiveness.

## Validation

- Rolling-origin backtests (ADR 0003).
- Calibration of predictive intervals: the share of realised outcomes inside the 50%
  and 90% intervals must match their nominal level (coverage, PIT histograms).
- Boundary-event findings are checked against history: past near-boundary episodes
  (1975–80, 1993–99) must appear among the identified mechanisms, or the
  discrepancy is explained.

## Consequences

- Boundary thresholds and the upper "idle capital" threshold must be justified in a
  research note before results are computed, as with hypotheses.
- Scenario definitions and lever magnitudes require a research note (scaffold rule).
- The protection-versus-waste question is answered through these products: the
  probability of lower-boundary events with and without the reserve, against the
  return foregone by holding it.
