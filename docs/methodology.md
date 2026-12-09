# Research methodology

**Status:** Founding protocol, version 0.2.0  
**Scope:** Swiss Old-Age and Survivors' Insurance (OASI), first pillar.

## 1. Research objective

Investigate the financial dynamics and long-term sustainability of OASI through an independent empirical and modelling programme, leading to a Bayesian inference and stochastic simulation model that produces probabilistic forecasts (ADR 0003). The project is not committed in advance to a particular actuarial, economic or demographic explanation of those dynamics.

The central methodological objective is to discover which descriptions and explanations are supported by observations, which depend on modelling choices, and which remain robust across materially different interpretations.

## 2. Explanatory openness

The initial model must be conceptually permissive. It must not inherit its explanatory architecture from existing institutional projections, actuarial models or the dominant categories of the scientific literature.

Openness concerns the source of structure, not the method: Bayesian inference and stochastic simulation are the intended formal tools (ADR 0003). This is not a rejection of prior knowledge. It is a rule about when and how prior knowledge enters the model. Existing approaches can suggest questions, candidate variables, mechanisms and diagnostic comparisons. They must not silently determine what the system is allowed to explain.

The project therefore distinguishes:

- **Empirical constraints:** observed values, documented definitions, legal rules and accounting identities that can be independently checked.
- **Descriptive representations:** summaries of what is observed, including temporal patterns, associations, distributions, anomalies and changes.
- **Explanatory hypotheses:** proposed mechanisms or causal relationships that could account for observations.
- **Model commitments:** choices of variables, state representations, causal structure, functional forms, distributions and parameterisations used to formalise a hypothesis.

These categories must not be conflated. An accounting identity is not a behavioural explanation. A correlation is not a causal mechanism. A conventional variable decomposition is not necessarily a natural decomposition of the system.

## 3. Exploratory sequence

The research should progress through the following stages, without treating them as a rigid one-way pipeline:

1. **Establish observations and constraints.** Assemble source-traceable data; inspect definitions, coverage, revisions, breaks, missingness and accounting relationships.
2. **Describe before explaining.** Explore levels, changes, temporal structure, associations, dependencies, anomalies and stability. Preserve findings that do not yet have an interpretation.
3. **Generate hypotheses.** Use observed patterns, domain knowledge and the literature to formulate multiple possible explanations, including explanations outside conventional model structures.
4. **Formalise selectively.** Add a mechanism or structure only when there is a clear question it addresses, an empirical or theoretical rationale, and a way to test or challenge it.
5. **Compare interpretations.** Retain materially different explanations where the evidence does not discriminate between them. Do not collapse them prematurely into a single preferred model.
6. **Revise the representation.** Allow the model's variables, relationships and structure to change when new observations or failed tests warrant it. Preserve a record of what changed and why.

Exploration can be iterative. A provisional model may help reveal data requirements or unexpected patterns, but its assumptions must remain visible and revisable.

## 4. Minimal initial commitments

The project should begin with only commitments required for empirical integrity or explicitly bounded research questions. Examples include:

- consistent units, dates and population/accounting definitions;
- source provenance and transformation history;
- accounting identities where supported by authoritative definitions;
- legal rules when modelling a specified historical or policy regime;
- explicit treatment of missingness, revisions and measurement uncertainty.

The following are not fixed in advance:

- the explanatory variable set or canonical subsystem decomposition;
- causal direction between observed quantities;
- linearity, additivity, stationarity or time-invariant relationships;
- normality, independence or any particular stochastic process;
- whether conventional demographic, labour-market or macroeconomic aggregates are sufficient explanatory variables;
- whether the system is best represented by a single integrated model, interacting modules, latent processes or another structure.

These are research questions, not architectural defaults.

## 5. Existing models and literature

Scientific literature, official projections and actuarial models form an external reference framework. Their role is to:

- identify explanations already proposed;
- expose assumptions, boundaries and omitted mechanisms;
- provide candidate hypotheses and alternative representations;
- offer comparison points after independent results exist;
- help interpret disagreements and identify where the project asks a different question.

They must not define the exploratory model's ontology or determine its architecture by default. A literature review is a map of existing explanations, not a blueprint.

Official projections, including those published by the Federal Social Insurance Office (FSIO/OFAS), are not ground truth, priors, calibration targets or validation benchmarks. They may document institutional assumptions and serve as comparison objects. Reproducing an official projection does not validate its assumptions.

## 6. Uncertainty and model plurality

Distinguish at least:

- **Aleatoric uncertainty:** variability represented as intrinsic to the observed process.
- **Parametric uncertainty:** uncertainty conditional on a chosen model structure.
- **Structural uncertainty:** uncertainty about variables, relationships, mechanisms and model form.
- **Measurement uncertainty:** uncertainty in observations, definitions, revisions and data construction.
- **Interpretive uncertainty:** uncertainty about what an observed relationship means, including whether it is causal.
- **Policy uncertainty:** uncertainty about future political choices; represented by the reactive policy component and by scenarios (ADR 0004).

These categories should not be collapsed into a single prediction interval. In particular, parameter uncertainty conditional on one structure does not represent uncertainty about whether that structure is appropriate.

Where materially different explanations remain plausible, report them separately. Model averaging is not a substitute for understanding why models differ; it should be considered only where the candidate set and weighting rationale are defensible.

## 7. Political interventions

Policy enters in two modes (ADR 0004): a reactive component estimated from the decision record, and user-specified scenarios. In scenario mode, a policy experiment should specify its legal and operational meaning, effective date, magnitude, duration and affected accounting or behavioural channels. Whether a reform is adopted is modelled only in reactive mode, as a probability, never as a prediction of a specific vote.

Potential interventions may include contribution rates, VAT allocation, federal transfers, retirement-age rules, benefit formulas and indexation. These are candidate experiment dimensions, not a predetermined complete policy taxonomy.

## 8. Validation and falsifiability

Validation must match the type of claim being made:

- **Data validation:** provenance, definitions, coverage, revisions and measurement checks.
- **Accounting validation:** reconciliation of quantities governed by documented accounting identities.
- **Descriptive validation:** whether the representation captures observed patterns without hiding anomalies.
- **Predictive validation:** out-of-sample performance for explicitly stated targets and horizons.
- **Explanatory assessment:** whether a proposed mechanism has observable implications that distinguish it from alternatives.
- **Robustness assessment:** whether conclusions survive plausible changes in representation and assumptions.

Predictive performance does not by itself establish causal explanation. A short-horizon backtest does not establish 50-year predictive validity. Nor does agreement with an official projection establish validity.

A model component must state what evidence would count against it. Failed diagnostics and unexplained residuals are research results, not inconveniences to be removed through unrecorded adjustments.

## 9. Sustainability analysis

Sustainability is not reduced to one deterministic reserve threshold. Depending on the empirical and explanatory work, candidate outcomes may include reserve trajectories, reserve-to-expenditure ratios, probability and timing of reserve depletion, recurring operating deficits, cumulative financing requirements, downside risk, transfer dependence and intergenerational incidence.

The accounting meaning of each outcome must be explicit. Liquidity stress, accounting insolvency, persistent financing imbalance and broader fiscal capacity are distinct questions and should not be treated as interchangeable.

## 10. Reporting

Every substantive result should identify whether it is:

1. A direct empirical description.
2. A relationship that is observed but not causally interpreted.
3. An interpretation supported by specified evidence.
4. A model-dependent conditional result.
5. Robust across the specified alternative representations.

Report model-specific results before any aggregation. State the evidence, assumptions, alternatives considered, unresolved ambiguity and limits of inference. Do not present precision that exceeds the information content of the data or the strength of the explanatory argument.

## 11. Reproducibility and change control

Every result must be traceable to data versions, provenance, transformations, code version, model specification, assumptions, random seeds, simulation configuration and diagnostics.

Maintain an assumption register and decision records. Each substantive modelling commitment should record:

- the question it addresses;
- its empirical or theoretical rationale;
- alternatives considered;
- what it excludes or makes impossible to represent;
- tests or observations that could challenge it;
- conditions under which it should be revised or removed.

The model is not accepted merely because it runs, converges, reproduces an established forecast or produces plausible-looking trajectories.
