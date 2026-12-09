# ADR 0001: Treatment of official OASI projections

- **Status:** Accepted
- **Refined by:** ADR 0006 (2026-12-03): dated projection vintages may serve as records of decision-makers' information in the policy component; they remain excluded as truth, calibration targets or priors.
- **Date:** 2026-11-30

## Context

Official OASI projections are produced for institutional purposes and rely on assumptions, definitions and modelling choices that require independent examination. Using them as ground truth or calibration targets would compromise the independence of this research.

## Decision

Official projections, including those published by the Federal Social Insurance Office (FSIO/OFAS), are not ground truth, priors, calibration targets or validation benchmarks.

They may be used to:
- document institutional assumptions, methods and policy scenarios;
- provide comparison points after independent analyses have been produced;
- identify discrepancies that warrant investigation;
- clarify official definitions and conventions, without assuming those conventions are the only useful representation.

Historical observations and official accounting records may be used as empirical data, subject to independent assessment of provenance, definitions, quality, coverage and revisions.

Reproducing an official projection does not validate its assumptions.

## Consequences

- Model parameters and priors must be justified independently of official forecast outputs.
- Differences from official projections are findings to investigate, not errors to eliminate automatically.
- The project must retain the freedom to represent the system differently from official models.
