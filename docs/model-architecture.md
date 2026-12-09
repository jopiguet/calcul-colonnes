# Model architecture

**Status:** Deliberately unresolved. No explanatory model form or canonical subsystem decomposition has been accepted.

## 1. Architectural principle

The software architecture must not force the research into a conventional actuarial or macroeconomic model before the evidence warrants it. The initial implementation should support observation, data inspection, descriptive analysis, hypothesis testing and alternative representations without assuming in advance which variables or mechanisms will explain OASI's financial dynamics.

The architecture should be modular in the software-engineering sense, but it should not impose a fixed scientific decomposition. Technical separation of concerns is useful; a predetermined ontology of the system is not.

## 2. Separate empirical foundation from explanations

Keep the following concerns distinguishable:

1. **Source data:** original files and immutable source references.
2. **Harmonised observations:** documented transformations, units, dates, definitions and uncertainty.
3. **Descriptive analyses:** summaries, visualisations, temporal patterns, associations and anomalies.
4. **Hypotheses:** explicit candidate explanations and their observable implications.
5. **Model specifications:** one or more formal representations used to examine a hypothesis.
6. **Evaluation:** diagnostics, predictive tests, falsification attempts, sensitivity and comparison.

Do not make an explanatory model the only route through which data can be explored. Preserve access to observations and descriptive results independently of any chosen model.

## 3. No canonical explanatory variable list

Demography, labour-market conditions, wages, prices, GDP, financial returns, contribution flows, benefit flows and institutional rules are all potentially relevant. Their inclusion, aggregation and causal roles are not predetermined by this document.

They may be useful candidate lenses, but the project must remain open to:

- variables not represented in conventional models;
- alternative levels of aggregation;
- latent or indirectly observed processes;
- nonlinear, time-varying or regime-dependent relationships;
- delayed, reciprocal or common-driver relationships;
- mechanisms that cross conventional disciplinary boundaries.

No candidate should be included solely because it appears in an established model. No candidate should be excluded solely because it does not.

## 4. Model specifications as replaceable hypotheses

A model specification should be a self-contained, versioned hypothesis about some defined aspect of the observed system. It should declare its inputs, outputs, assumptions, dependencies, limitations and falsifiable implications.

Different specifications may coexist. The system should permit comparison without requiring them to share the same explanatory variables or internal structure. Common interfaces should express only what is needed for data exchange and evaluation, not force scientific equivalence.

## 5. Accounting constraints

Accounting relationships are an important starting point because they can constrain how reported quantities reconcile. Their definitions and scope must be established from source documentation before implementation. They do not, by themselves, explain why revenues or expenditures change.

Keep accounting reconciliation code separate from explanatory and forecasting code. Preserve source values and unexplained residuals rather than silently forcing data to balance.

## 6. Technical implementation principles

- Separate source ingestion, harmonisation, exploratory analysis, model execution and reporting.
- Keep transformations explicit and reproducible.
- Preserve raw observations and provenance.
- Make model specifications replaceable and independently testable.
- Avoid global assumptions hidden in shared abstractions.
- Keep policy inputs distinguishable from observed data and stochastic processes.
- Record units, nominal/real conventions, temporal resolution and population/accounting scope.
- Reproducibility must not be mistaken for scientific validity.

## 7. Evolution of the architecture

The architecture should become more structured only when a research need is demonstrated. Any new shared abstraction or canonical decomposition requires a decision record explaining why it is needed, what alternative representations it constrains, and how the design preserves the ability to test competing explanations.
