# ADR 0004: Policy is represented in two modes, reactive and scenario-driven

- **Status:** Accepted
- **Date:** 2026-12-02
- **Scope:** Model architecture (stages C–G of ADR 0003)
- **Resolves:** the open question in ADR 0003
- **Supersedes:** the scope statement "political interventions are exogenous"

## Context

The original scope treated policy as exogenous. H001b and H001c suggest the opposite:
financing measures are decided in deficit years (6 of 7, p = 0.026), and growth does
not explain the timing (p = 0.009). A model with exogenous policy alone would describe
a system that has never existed: one that never reacts to its own deficits. A model
with reactive policy alone could not answer "what if parliament does X".

## Decision

The model supports two policy modes, which can be combined.

1. **Reactive mode (the model acts by itself).** Policy is a stochastic component
   estimated from the historical record:
   - probability that a financing measure is decided, as a function of the system's
     state (deficit, reserve ratio, run length, …; candidate predictors to be tested,
     not fixed);
   - probability that it passes the ballot when one is required (failures observed:
     2004, 2017, 2026);
   - lag from decision to entry into force;
   - size and type of the measure (contribution rate, VAT, federal share, benefits,
     retirement age).
   Estimated in a Bayesian model from the decision register, including rejected
   attempts. With roughly ten events the posterior will be wide, and that width is
   reported, not hidden.
2. **Scenario mode (the model waits for input).** The user specifies policy paths:
   which lever, when, how much. The model simulates their consequences under all other
   uncertainties.
3. **Hybrid.** Some levers fixed by the user, the rest left to the reactive component.
4. **Reference paths.** Every forecast is shown against two references: current law
   with no reaction ("no further policy") and the reactive mode. The gap between them
   measures how much the system's stability has depended on political correction.

## Consequences

- The decision register becomes a model input: it must cover all financing
  *and benefit* measures, adopted and rejected, with decision, vote and entry-into-
  force dates. The 29 November 2026 rejection is added as a new observation.
- Policy levers are defined in a lever catalogue with their legal meaning, effective
  date convention, magnitude unit and accounting channel (methodology §7).
- The reactive component is tested like any other submodel: backtests must show it
  forecasts decision timing better than a constant-rate baseline, or it is not used.
- README and methodology no longer state that policy is exogenous.
