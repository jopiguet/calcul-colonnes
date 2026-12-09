# Research note: revenue effect of financing measures (C2)

- **Status:** design fixed in v0.21.0 after inspecting the account series around each
  entry into force, and before computing any effect. Results in section 6.
- **Required by:** ADR 0004 (size of reactive measures); C1c (separating policy from
  forecast error).

## 1. Quantity

The revenue effect of a measure in its first calendar year fully in force, in % of
OASI expenditure of that year, measured from our accounts and legal parameters, not
from official estimates. One row per measure and channel, with formula and inputs.

## 2. Channels and formulas

| Channel | Formula (year y = first calendar year fully in force) |
|---|---|
| Contribution rate | contributions_y × Δc / c_y ÷ expenditure_y (c: employee + employer rate, B05) |
| Federal / public share (percentage of expenditure) | share_y − share_{y−1} (public contributions ÷ expenditure, excluding VAT and casino levy) |
| Public fixed amount (before 1969) | Δ amount ÷ expenditure_y |
| VAT points | VAT and casino column_y × (added points ÷ total OASI points after the change) ÷ expenditure_y |

- Staged measures (9th revision: federal 13% in 1980, 15% in 1982) sum their stages.
- **VAT receipts lag** the legal change; the second calendar year is reported as
  sensitivity for VAT channels.
- **Casino levy (L2000)** cannot be separated from VAT in the BFS accounts; it is
  listed as not measured.
- **Self-employed rate changes** are not measured (no separate contribution series).
- Reductions (1975 federal cut, 1993 cut) are measured the same way, with negative sign.

## 3. Size submodel

- **Data (primary):** adopted financing attempts from 1975 on. Rationale fixed here:
  the earlier revisions (1964, 1969, 1973) financed large benefit expansions in the
  same law (H001b exceptions), a different process from deficit-driven financing.
  Pooled 1964–2024 as sensitivity.
- **Model:** log effect ~ Normal(μ, σ); μ ~ Normal(log 5, 1) (prior median 5% of
  expenditure), σ ~ HalfNormal(1). NumPyro NUTS, C1 settings. Posterior predictive
  distribution of the effect in % of expenditure.

## 4. Policy-adjusted forecast errors (C1c-B)

For vintages whose current-law table predates a measure, the realised distribution
result is reduced by the measure's effect (in % of expenditure, held constant after
entry into force):

- STAF (effect measured in 2020) for target years ≥ 2020 in vintages ≤ 2019;
- AHV 21 VAT (effect measured in 2024) for target years ≥ 2024 in vintages ≤ 2022 (the
  2023 vintage already contains AHV 21).

Report adjusted mean errors by horizon next to the unadjusted ones. Benefit-side
effects of AHV 21 (women's reference age from 2025) are not adjusted and are listed as
a limit.

## 5. Known limits

- Effects in the first year mix the measure with ordinary growth of the base; the
  formulas isolate the legal change but not behavioural responses.
- Holding effects constant as a share of expenditure after entry is an approximation.
- Rejected attempts have no realised effect; their intended size needs transcription
  from the messages (C2b).

## 6. Results (added after computation)

Outputs: `data/reference/policy_model/c2_measure_effects.csv`, `c2_measure_totals.csv`,
`c2_size_posterior.csv`, `c2_adjusted_errors.csv`.

### 6.1 Revenue effects, % of expenditure in the first year fully in force

| Measure | Year | Channels | Effect |
|---|---|---|---|
| R1964 6th revision | 1964 | public amount 160→350m | 11.8 |
| R1969 7th revision | 1969 | rate 4.0→5.2% (18.1) + public 350→572m (7.7) | 25.8 |
| R1973 8th revision | 1973 | rate 5.2→7.8% | 28.0 |
| D1975A federal cut | 1975 | public share 18.7→14.0% | −4.7 |
| D1975B immediate measures | 1976 | rate 7.8→8.4% | 5.6 |
| D1978 federal 9→11% | 1978 | public share | 2.1 |
| V1978 9th revision | 1980, 1982 | federal 11→13→15% | 4.0 |
| D1993 federal cut | 1993 | public share 20.0→19.6% | −0.4 |
| L1999 VAT percentage | 1999 | VAT 0.83 point | 4.6 (6.8 in 2000, receipt lag) |
| L2000 casino levy | — | not separable from VAT | not measured |
| STAF | 2020 | rate +0.3 (2.6) + federal 20.2% (0.65) + VAT 100% (1.2) | 4.4 |
| AHV 21 VAT | 2024 | VAT +0.4 point | 2.7 (2.7 in 2025) |

The STAF total of 4.4% of 2020 expenditure is about CHF 2.0bn, the order of magnitude
announced at the time.

### 6.2 Size submodel (lognormal)

| Data | n | Median effect | 90% predictive interval for a new measure |
|---|---|---|---|
| From 1975 (primary) | 6 | 3.7% | 1.5–8.9% |
| Pooled 1964–2024 | 9 | 6.4% | 1.0–34.6% |

No divergences. The expansion-era revisions are an order of magnitude larger; pooling
them widens the predictive interval fourfold, which supports keeping them out of the
primary submodel.

### 6.3 Policy-adjusted forecast errors

| Horizon | Mean error | Adjusted | Adjusted, target years ≤ 2019 | Adjusted, target years ≥ 2020 |
|---|---|---|---|---|
| 1 | −0.24 | −0.24 | −0.19 | −0.34 |
| 2 | −0.69 | −0.43 | −0.33 | −0.61 |
| 3 | −1.16 | −0.45 | +0.07 | −1.32 |
| 4 | −1.89 | −0.66 | +0.14 | −1.88 |
| 5 | −2.49 | −0.86 | +0.05 | −2.08 |

Removing STAF and the AHV 21 VAT increase cuts the 5-year mean error by about two
thirds. Up to 2019 the vintages were unbiased. For target years from 2020 a residual
of about −1.3 to −2.1 pp at 3–5 years remains: projections were too pessimistic net of
policy. Candidates, not tested here: the 2022–2025 wage and price surprises, which
raised contributions, and the unadjusted benefit side of AHV 21.

### 6.4 Reading

- A typical deficit-driven financing measure since 1975 adds about 4% of expenditure
  (range 2–6% observed). For the simulation: draw the size of a reactive measure from
  the primary predictive distribution.
- The apparent pessimism of recent vintages is mostly policy; a smaller, real
  pessimism remains for 2020–2025. Whether it reflects a model bias or one-off macro
  surprises cannot be told from five target years.

### Deviations from the design

None.
