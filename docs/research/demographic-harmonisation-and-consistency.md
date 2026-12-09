# Demographic harmonisation and consistency (v0.10.0)

**Status:** Data-integrity layer for D01–D04. Descriptive only; no demographic
model, projection or link to OASI flows is introduced.
**Code:** `src/oasi_model/demography.py`, `scripts/check_demographic_consistency.py`
**Outputs:** `data/metadata/demographic_consistency_summary.csv`,
`data/metadata/demographic_consistency_residuals.csv`,
`data/metadata/demographic_breaks.csv`,
`data/metadata/vital_statistics_indicator_catalogue.csv`,
`data/reference/demographic/d04_balance_age_total_harmonised.csv`

## 1. Purpose

v0.9.0 ingested the PXWeb tables faithfully but left three questions open:
which published relationships actually hold, where the series break, and which
published values are not observations. This release answers those questions
empirically and records every answer as a check that can be rerun. It follows
steps 3–6 of the acquisition pipeline (definition metadata, curated
observations, break register, cross-source comparison).

## 2. Harmonisation rules

- Source CSVs in `data/reference/demographic/*_long.csv` are not modified.
- Typed loaders map BFS labels to stable codes (`sex`, `citizenship`,
  `component`) and parse age labels into `age_kind` (`total`, `single`,
  `open_upper`, `unknown`) plus integer `age`. Unrecognised labels raise errors
  rather than being dropped.
- A published value known not to be an observation keeps its source `value`;
  the harmonised layer sets `value_harmonised = NaN` and a `quality_flag`.
- Identities are evaluated and their residuals stored. Nothing is balanced.
- Age bands are always supplied by the caller. `population_by_age_band` rejects
  overlapping bands and any closed band that reaches the open `99+` category.

## 3. Checks and results

| Check | Relationship | Result |
|---|---|---|
| C01 | D01 sum of single ages = age total | exact, all 498 year×sex cells |
| C02 | D01 male + female = total | exact, all 16,766 cells |
| C03 | D04 natural change = births − deaths | exact |
| C04 | D04 net migration = immigration − emigration | exact from 1981; 1971–1980 not evaluable (see B005) |
| C05 | D04 population change = 31 Dec − 1 Jan | exact |
| C06 | D04 population change = natural change + net migration + statistical adjustment + citizenship acquisition + gender change (entry − exit) | exact for every citizenship × sex × year |
| C07 | D04 1 Jan (t+1) = 31 Dec (t), all ages | breaks only in 1990, 2000, 2010 |
| C16 | D04 cohort continuity by age | breaks only in 1990, 2000, 2010; otherwise only single-person reclassifications (residual ±1) in 1973–1981 |
| C08/C09 | D04 31 Dec = D01 31 Dec | exact except 2010 |
| C10 | D02 12 monthly births = annual total | exact except 1931 (−1,657) and 1932 (−307) |
| C11 | D03 12 monthly deaths = annual total | exact |
| C12 | D02 natural change = D02 births − D03 deaths | exact except 1931 (+1,606) |
| C13 | D02 natural change male + female = total | exact |
| C14 | D04 births = D02 births | exact 1971–2025 |
| C15 | D04 deaths = D03 deaths | exact except 2010 (−96) |

The D04 accounting identity (C06) is complete. In the total-citizenship series,
citizenship acquisition and gender change net to zero. In the Swiss/foreign
split, acquisitions carry opposite signs; in the male/female split, gender
changes carry opposite signs. D04 can therefore be used as a closed stock-flow
account within each year.

## 4. Findings that change how the data may be used

**Gross migration 1971–1980 is not zero (B005).** D04 publishes immigration and
emigration as `0` in every cell for 1971–1980 while net migration is non-zero
(for example −57,847 in 1975). These zeros are absences, not observations.
Taken at face value they would make gross flows appear to start in 1981 and
would silently corrupt any rate computed over the full period. The harmonised
layer blanks them; `gross_migration_observed` is `False` for those years.
Detection is data-driven (`flag_d04_unavailable_gross_migration`).

**D04 uses a cohort age convention for the 1 January stock (B007).** The
31 December stock carries completed age and agrees with D01. The 1 January
stock is labelled by the age reached during the year: a person aged *a* on
31 December appears at age *a+1* on the following 1 January, and age 0 on
1 January is always empty. A naive age-by-age comparison of the two stocks
shows differences of up to ~85,000 persons per age in ordinary years. Aligned
by cohort (C16), the stocks match exactly outside the three break years.
Births also appear at ages above 0 in D04 (for example 418 at age 1 in 2015).
The convention for flow components is not yet documented; late registration
is one possibility, but it is unconfirmed.

**Year-end stock breaks in 1990, 2000 and 2010 (B004).** The 1 January stock of
the following year differs from the 31 December stock by +6,495, −6,417 and
+6,122 persons. These are not small rounding effects, and their composition
differs by episode. In 1990 the gap is entirely in the Swiss population; in
2000 and 2010 the Swiss and foreign gaps have opposite signs and exceed the net
total. The years coincide with the 1990 and 2000 censuses and the
ESPOP-to-STATPOP change. That is a temporal coincidence, not a documented
explanation.

**D01 and D04 place the 2010 break differently (B006).** D01's 31 December 2010
population equals D04's 1 January 2011 population in every sex and age cell
(after cohort alignment), not D04's 31 December 2010. Any series joining the
two tables across 2010 must choose a side explicitly.

**D02 1931 births are internally inconsistent (B008).** Annual births exceed the
monthly sum by 1,657, and births minus deaths exceeds published natural change
by 1,606. Which figure is correct is unknown. 1932 has a smaller monthly gap.

**2010 deaths differ by 96 between D03 and D04 (B009).** All other overlapping
years agree exactly.

## 5. Indicator catalogue for D02/D03

`vital_statistics_indicator_catalogue.csv` classifies each indicator by
frequency (monthly/annual), measure type, sex and coverage. Units are
**inferred from labels** and carry the status
`inferred_from_label_requires_bfs_definition`. They must be confirmed against
BFS indicator definitions before indicators are combined.

## 6. Open questions

1. BFS documentation for the 1990/2000/2010 stock adjustments, and for how
   "Statistical adjustment" relates to them.
2. Age convention of D04 flow components.
3. Source of the 1931 births inconsistency (original vital-statistics
   publication).
4. Live BFS description for the D01 coverage label (1860–2021 vs 1860–2025).
5. Whether D01's 2010 value is a deliberate STATPOP-based restatement.

## 7. Reproduce

```bash
python scripts/check_demographic_consistency.py
python scripts/build_discrepancy_register.py
pytest tests/test_demography.py
```
