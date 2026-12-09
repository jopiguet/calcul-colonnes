# ADR 0002: Explanatory openness and minimal initial commitments

- **Status:** Accepted
- **Date:** 2026-11-30
- **Scope:** Research methodology and model architecture
- **Clarified by:** ADR 0003 (2026-12-02). This decision governs the source of model
  structure, to avoid inheriting the framework and biases of existing models. It does
  not restrict Bayesian inference, stochastic simulation or forecasting, which are
  the project's target.

## Context

The project aims to investigate OASI's financial dynamics independently. Structuring the model around established actuarial or economic frameworks from the outset risks importing their variable choices, causal assumptions, disciplinary boundaries and blind spots. A technically sophisticated implementation could then reproduce the limitations of those frameworks while appearing independent.

The objective is not to reject existing knowledge. It is to preserve the possibility that the system may be understood through relationships or mechanisms that existing models do not represent.

## Decision

The initial research representation will be deliberately naive in the sense of having minimal explanatory commitments. It will start from traceable observations and unavoidable constraints, not from an inherited explanatory architecture.

The project will:

1. Separate empirical constraints, descriptive representations, explanatory hypotheses and formal model commitments.
2. Avoid a fixed canonical list of explanatory variables, causal relationships, subsystem boundaries, functional forms or stochastic processes.
3. Treat established models and scientific literature as external references and sources of candidate hypotheses, not as implementation blueprints.
4. Preserve competing explanations where evidence does not discriminate between them.
5. Introduce structure incrementally, with explicit rationale, alternatives, falsifiable implications and revision criteria.
6. Keep descriptive analysis and data access independent of any one explanatory model.
7. Preserve accounting identities and documented legal constraints while distinguishing them from causal explanations.

## Consequences

- The current list of demographic, labour-market, macroeconomic, financial, revenue and benefit domains is a set of possible investigative lenses, not a committed architecture.
- Early work should prioritise data quality, accounting reconciliation, exploratory analysis and the identification of patterns and anomalies.
- Software interfaces must not force different hypotheses into a common scientific ontology merely for implementation convenience.
- More structured models may be developed later, but their commitments must be documented and testable.
- Existing literature remains important for comparison and critical examination, but cannot define the boundaries of what the project is allowed to discover.

## Risks and safeguards

**Risk: apparent theory-free work hides assumptions.**  
Safeguard: document choices about data selection, transformations, aggregation, temporal resolution and statistical representation.

**Risk: exploratory analysis produces spurious patterns.**  
Safeguard: label exploratory findings, account for multiple testing where relevant, seek independent data or temporal confirmation, and distinguish discovery from confirmation.

**Risk: openness becomes an excuse for lack of structure or progress.**  
Safeguard: require every hypothesis and model to state a precise question, evidence, observable implications and criteria for revision.

**Risk: conventional explanations are rejected merely because they are conventional.**  
Safeguard: retain them as candidate explanations and assess them on the same evidential basis as novel alternatives.

## Rejected alternatives

- **Adopt a conventional integrated actuarial model as the initial architecture:** rejected because it would prematurely constrain the explanatory space.
- **Treat the literature review as a model specification:** rejected because the review should map existing explanations, not prescribe the new model.
- **Avoid all prior theory or domain knowledge:** rejected because this would be neither possible nor scientifically useful. Prior knowledge is admitted as a source of hypotheses, not as an unquestioned design authority.
