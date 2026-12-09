# ADR 0003: Bayesian inference and stochastic simulation for forecasting is the target

- **Status:** Accepted
- **Date:** 2026-12-02
- **Scope:** Research objective; clarifies the scope of ADR 0002
- **Relates to:** ADR 0001 (official projections), ADR 0002 (explanatory openness)

## Context

The original scaffold stated the goal as an independent, stochastic research model
using Bayesian inference, stochastic simulation and structural-uncertainty analysis.
When ADR 0002 was adopted, the README and methodology were rewritten around
explanatory openness and the forecasting goal dropped out of the front-page text.
Objective 6 even warned against presenting model outputs as predictions. This could
be read as abandoning forecasting or Bayesian methods. That was never the intent.

## Decision

1. **The end product is a Bayesian inference and stochastic simulation model that
   produces probabilistic forecasts** of OASI finances, in particular the reserve
   (capital in % of annual expenditure), with stated uncertainty.
2. **ADR 0002 governs the source of structure, not the method.** Its purpose is to
   avoid reproducing the implicit framework and biases of existing institutional and
   actuarial models: their choice of variables, causal assumptions, decompositions
   and blind spots. It does not restrict the use of Bayesian inference, stochastic
   processes or forecasting. Structure enters the model from observations, accounting
   identities and legal rules, and from hypotheses tested on the data (H001…), not
   from the architecture of the official projections.
3. **Forecasts are conditional and probabilistic.** Each forecast states its policy
   assumptions (exogenous scenarios or an estimated policy component, see open
   question below), its data vintage and its posterior predictive uncertainty,
   including parametric and structural uncertainty. Point forecasts alone are not
   reported.
4. **Validation is out of sample against realised data.** Rolling-origin backtests:
   fit on data up to year T, forecast T+1…T+h, compare with what happened. Past
   official projections may be compared with realised outcomes and with our backtests
   as objects of comparison (ADR 0001), never as targets.
5. **Structural uncertainty is handled by comparing models**, not by choosing one
   early: competing model structures are compared on predictive performance
   (e.g. LOO, backtest scores) and combined where none dominates.

## Roadmap (indicative)

| Stage | Content | Status |
|---|---|---|
| A | Data foundation, accounting identities, registers | largely done (v0.1–v0.16) |
| B | Exploratory hypotheses that justify structure (H001–H00x) | in progress |
| C | Submodels for the identity's components: contributions base, benefits (beneficiaries × average pension, legal indexation rule), public contributions, investment return, policy | next |
| D | Bayesian estimation of each submodel, priors documented in research notes | |
| E | Joint stochastic simulation of the capital identity; posterior predictive forecasts | |
| F | Rolling-origin backtests; comparison with past official projections | |
| G | Forecasts of the reserve under stated policy scenarios (e.g. unfinanced 13th pension) | |

## Policy representation and forecast products

Resolved in ADR 0004 (policy in two modes: reactive and scenario-driven) and ADR 0005
(forecast products, boundary-event identification, policy potential).

## Consequences

- README, methodology and working paper state the forecasting goal explicitly.
- Every exploratory result is evaluated also for what it implies for the model
  structure (stage C).
- Priors, return assumptions and scenario definitions still require a justifying
  research note before implementation, as stated in the original scaffold.
