# Research note: official projection vintages and financing decisions (C1c)

- **Status:** design fixed in v0.20.0 after inspecting the files' structure (sheet
  names, headers, price basis, data state) and **before** any projected value was
  extracted. Results are added in section 8 afterwards.
- **Hypothesis (project owner):** financing decisions respond to the expenditure
  forecast, not to the level of the fund.
- **Basis:** ADR 0006 (vintages as records of decision-makers' information).

## 1. Data

19 annual BSV vintages, 2008–2026 (`data/raw/bsv_projection_vintages/`), current-law
reference scenario. Sheet per vintage:

| Vintage | Sheet | Note |
|---|---|---|
| 2008 | g.O | no distribution-result column: U = total revenue − investment income − expenditure |
| 2009–2010 | g.O mittleres Szenario | |
| 2011–2013 | AHV_g.O A-17-2010_Str03 | middle scenario A-17-2010 |
| 2014 | AHV_gO_Abr13_A17_d | |
| 2015 | AHV_Abr14_gO_Sz2015_d | |
| 2016 | AHV_gO | |
| 2017–2018 | AHV_gO_d | |
| 2019 | go | |
| 2020 | Finanzperspektiven AHV nom | amounts in francs, not millions |
| 2021–2022 | Finanzperspektiven AHV | |
| 2023 | AHV 21 | current law after AHV 21 was adopted |
| 2024 | 13mr (Italian) | current law after the 13th-pension vote, without financing |
| 2025 | Referenzszenario | |
| 2026 | Referenzszenario (geltende Ordnung) | |

- **Price basis:** constant prices of the vintage year for 2008–2019, current prices
  from 2020. All quantities are used as **u = distribution result in % of expenditure of
  the same year and table**, which is free of the price basis.
- **Data state s:** the last accounts year of the vintage ("Abrechnung s"). Rows with
  year ≤ s are history; rows after s are projections.

## 2. Extraction checks (before use)

- **E1:** for the data-state year s, u from the vintage must match u from our accounts
  (`oasi_joint_indicators_1948_2025.csv`) within 0.3 percentage points. Failures are
  listed and the vintage is flagged.
- **E2:** where a total-revenue column exists, total revenue − expenditure must equal
  the distribution result within 2 (millions or table units).

## 3. Predictors for year t (2009–2026)

- **Vintage in force:** v = t − 1, the latest vintage available throughout year t.
  Publication dates where known lie between 16 June and 20 August.
- **F_t (primary):** mean of projected u over the first five projected years of
  vintage v (years s+1 … s+5).
- **F3_t (secondary):** projected u of year s+3 alone.
- **Comparators, same years:** realised u_{t−1} (our accounts) and reserve ratio
  R_{t−1}.

## 4. Outcome

Financing attempts as in C1 (`oasi_model.policy.attempts`). In 2009–2026: years with an
attempt are expected to be 2017, 2018, 2021 and 2026 (to be read from the register,
not assumed).

## 5. Tests (descriptive; n is small)

- **Statistic:** mean of the predictor in attempt years.
- **Exact permutation:** all placements of the k attempt years among the 18 years.
  One-sided p (lower mean = more pessimistic) for F, F3 and u_{t−1}. Two-sided p for R
  (the hypothesis predicts no association).
- **Circular shift:** 18 shifts of the attempt pattern (smallest attainable p = 1/18).
- **Readings fixed in advance:**
  - Forecast hypothesis supported (exploratory): p(F) ≤ 0.10 in the exact
    permutation, and p(F) < p(u_{t−1}).
  - Not supported: p(F) > 0.2.
  - Fund-level hypothesis consistent: two-sided p(R) > 0.2.
- **Not done:** no logistic fit or backtest; 4 events in 18 years cannot support one.

## 6. Forecast errors of the vintages (C1c-B)

- For each vintage v and horizon h = 1 … 5 with realised data (≤ 2025):
  error e = projected u(s+h) − realised u(s+h).
- **Report:** mean and median error by horizon, share of negative errors (pessimism),
  number of vintages. Vintages overlap, so errors are dependent; a sign count is
  reported, not a formal test.
- **Reading:** a mean error below zero at all horizons means projected results were
  systematically more negative than realised, as BSV itself acknowledged for earlier
  years.

## 7. Limits known in advance

- 18 years and about 4 attempts: low power; results are descriptive.
- Before 2008 no annual vintages exist; earlier decisions remain covered only by
  revision messages (not collected).
- Reference scenario only; scenario bands are ignored.

## 8. Results (added after extraction and testing)

Outputs: `data/reference/projections/bsv_vintages_long.csv` (357 rows),
`bsv_vintages_summary.csv`; `data/reference/policy_model/c1c_panel.csv`,
`c1c_tests.csv`, `c1c_tests_posthoc.csv`, `c1c_forecast_errors.csv`,
`c1c_error_summary.csv`; figure `docs/research/figures/c1c_vintages_decisions.png`.

### 8.1 Extraction

- All 19 vintages pass E1: u in the data-state year matches our accounts within
  0.003 percentage points. E2 residuals are at most 1 (rounding).
- The first run failed E1 for 2009–2013: there, printed total revenue includes
  investment income, so the identity search found the operating result. Those vintages
  are parsed by position (deviation D1). The check did its job.

### 8.2 Decision timing (primary, as designed)

Attempt years in 2009–2026: 2017, 2018, 2021, 2026.

| Predictor | Mean, attempt years | Mean, other years | p exact | p circular |
|---|---|---|---|---|
| F: projection in force, mean of next 5 years (primary) | −1.40 | −0.29 | 0.14 | 0.17 |
| F3: projection, 3 years ahead | −1.78 | −0.34 | 0.08 | 0.11 |
| Realised result, previous year | +0.13 | +1.32 | 0.23 | 0.28 |
| Reserve ratio, previous year (two-sided) | 106.6 | 107.2 | 0.87 | 0.94 |

**Readings fixed in advance:** forecast hypothesis **inconclusive** (0.10 < p ≤ 0.2;
direction as predicted, and p(F) < p(realised)). Fund-level hypothesis **consistent**
(p = 0.87).

### 8.3 Post hoc: years at risk only (labelled, not part of the design)

The most pessimistic projections (2019, 2020) came right after STAF was decided but
before it took effect; current-law projections exclude a decided measure until it is in
force, and a decision already taken cannot recur. Rule defined after seeing the
results: years with a decided financing measure not yet in force are not at risk
(2019–2020 STAF; 2022–2024 AHV 21 VAT).

| Predictor | Mean, attempt years | Mean, other years | p exact | p circular |
|---|---|---|---|---|
| F (13 years) | −1.40 | −0.24 | 0.04 | 0.15 |
| F3 | −1.78 | −0.48 | 0.03 | 0.08 |
| Realised result | +0.13 | +1.74 | 0.17 | 0.46 |
| Reserve ratio (two-sided) | 106.6 | 110.9 | 0.18 | 0.46 |

Under this rule the projection separates attempt years at p = 0.04 (exact), but the
circular test, which respects serial dependence, does not (0.15; the smallest attainable
value with 13 shifts is 0.077). The reserve ratio falls just below the 0.2 line
(p = 0.18): attempt years had somewhat lower reserves. This is post hoc and must be
confirmed with data not used to define the rule.

### 8.4 Forecast errors (C1c-B)

| Horizon | Vintages | Mean error, pp | Median | Share negative |
|---|---|---|---|---|
| 1 | 18 | −0.24 | −0.03 | 0.50 |
| 2 | 17 | −0.69 | −0.30 | 0.65 |
| 3 | 16 | −1.16 | 0.00 | 0.50 |
| 4 | 15 | −1.89 | −1.54 | 0.60 |
| 5 | 14 | −2.49 | −1.90 | 0.57 |

Post hoc decomposition by target year: for target years up to 2019, when no new
financing measure entered into force, mean errors lie between −0.33 and +0.14 pp at
horizons 1–5 (no systematic pessimism). For target years from 2020 they reach −3.2 to
−5.9 pp at horizons 3–5. Those years include STAF (2020) and the AHV 21 VAT increase
(2024), which current-law projections exclude by construction, as well as the
2022–2025 wage and price surprises. In this period the apparent pessimism is therefore
mostly policy, not a biased model. Separating policy from macro surprises needs the
revenue effect of each measure (C2).

### 8.5 Reading

- Decision-makers acted when the projection in force pointed to deficits, not when the
  accounts or the fund did. As designed, the evidence is inconclusive (p = 0.14); once
  decided-but-not-yet-effective years are set aside it strengthens (p = 0.04 exact),
  but that rule is post hoc and the serial-dependence test stays weak.
- The fund level shows no association in the designed test; under the post-hoc rule a
  weak one appears. The hypothesis "the fund does not matter" is not contradicted, but
  not proven either.
- For the forecasting model: (1) a refractory rule (no new attempt while a decided
  measure awaits entry into force) is adopted for the next version of the reactive
  component, to be tested on the longer 1948–2026 record where it was not defined;
  (2) the official projection is a candidate predictor only from 2008, so the reactive
  component needs a projection proxy that can be computed for the whole record.

### Deviations from the design

- **D1:** 2008–2013 parsed by position (printed total revenue includes investment
  income); found by check E1.
- **D2:** the date column holds dates found in the files (often version dates), not
  verified publication dates; renamed `date_found_in_file`.

## 9. Addendum (v0.22.0): projections in revision messages before 2008, descriptive

Not part of the design above (§7 listed pre-2008 decisions as not covered). Three
messages were downloaded manually and extracted with checks
(`scripts/extract_revision_message_projections.py`):

| Vintage | Message | Tables | Data state | Check |
|---|---|---|---|---|
| PV1976 | 9th revision, 7 Jul 1976 (BBl 1976 III 1) | Tabelle 10a: revision as proposed, wages 4% / prices 3%; no current-law table exists | accounts 1975 | hand transcription of the scan; all row identities exact |
| PV2000 | 11th revision, 2 Feb 2000 (BBl 2000 1865) | Tabelle 1 current law, Tabelle 2 revision; 1999 prices | accounts 1998 | fund % reproduced within 0.05 pp |
| PV2005 | New 11th revision, 21 Dec 2005 (BBl 2006 1957) | Anhangtabelle 1 current law, 2–3 revision parts; 2005 prices | accounts 2004 | fund % reproduced within 0.05 pp |

In all three, the data-state year matches our accounts within 0.004 pp.

### 9.1 Forecast errors of the current-law messages (projected − realised u, pp)

Realised values adjusted for the 2008 federal-share cut (−0.45 pp, measured as in C2)
and STAF (2020), which neither message contains.

| Vintage | 1–2 years | 3–5 years | 6–10 years | 11–16 years |
|---|---|---|---|---|
| PV2000 | −2.55 | −6.75 | −10.45 | −14.12 |
| PV2005 | −2.78 | −7.24 | −7.89 | −10.55 |

All 28 projected years with realised data were more pessimistic than the outcome. For
comparison, the annual BSV vintages for target years up to 2019 had mean errors between
−0.33 and +0.14 pp (§8.4). The messages before 2008 were systematically and strongly
pessimistic; the annual vintages from 2008 on were not, until the policy-related and
2020–2025 gaps. This fits BSV's own statement in 2011 that earlier projections had been
too pessimistic and that the model was revised. Two vintages are not enough to separate
model bias from the unexpected contribution growth of the 2000s. (Revised in §10: the
1990 message erred in the opposite direction.)

### 9.2 Projection in force at the covered decisions

| Decision | Date | Vintage in force | Projected u, next 5 years | Realised u, previous year |
|---|---|---|---|---|
| 9th revision (adopted) | 1977-06-24 | PV1976 (proposal) | −4.0 | −7.1 |
| Federal 9→11% (adopted) | 1977-12-16 | PV1976 (proposal) | −4.0 | −7.1 |
| VAT for OASI/DI (rejected at the ballot) | 2003-10-03 | PV2000 (current law, 3 years old) | −6.5 | +2.0 |

In 2003 parliament decided a financing measure while the accounts showed a surplus and
the projection in force showed deep deficits, the pattern the forecast hypothesis
predicts. In 1977 both pointed the same way. Descriptive only: n = 3, the 1976 table is
a proposal scenario, and annual BSV updates between messages are not captured.

## 10. Addendum (v0.23.0): the 1990 message (10th revision), descriptive

The message of 5 March 1990 (BBl 1990 I 1; the register had "II", the document's own
header reads Bd. I) was taken from Swissvotes 422, because the Federal Archives'
Amtsdruckschriften site was down. Its appendix has four financial tables for the
reference demographic scenario, each with current law and the proposal side by side:

| Table | Economic assumption (before/from 2006) | Recorded as |
|---|---|---|
| 4b | wages 4.1/3.9 %, prices 2.5 % | `current law` (primary), `proposal: 10th revision` |
| 2b | wages 5.0/4.8 %, prices 3.0 % | variant |
| 3b | wages 3.7/3.5 %, prices 2.5 % | variant |
| 1b | static: no wage or price growth after 1988 | variant (not a forecast) |

The message names no central variant. Tabelle 4b, the middle real-wage differential, was
chosen as primary after the tables were transcribed and an exploratory error run had shown
that the three dynamic variants share the same sign from 1993 to 2005. This is a choice
made with partial knowledge of the result; the variants are reported in full
(`c1c_message_pv1990_variants.csv`) so that it does not carry the finding.

**Extraction.** The PDF is a scan with an OCR text layer. The tables were transcribed
from that layer; one unreadable cell (Tabelle 2b, 1998 interest) was set to the only
value satisfying the identities. Check C3 holds in all 92 rows within CHF 1 mio
(printed rounding): expenditure components, revenue components, change, and fund
differences; public contributions equal 20 % of current-law expenditure in every row.
Data state 1988: current-law u 2.72 % vs 2.79 % in our accounts (0.07 pp, recourse
income printed with interest and left out). 1989 is already an estimate in the message.

**Policy adjustment.** The 1990 tables hold public contributions at 20 % of expenditure.
The realised value is restated on that rule, using the actual public share including VAT
and casino levies. This removes the 1993 federal cut, the 1999 VAT percentage, the casino
levy (2000) and the NFA cut (2008) in one step. The 10th revision, in force 1997, is
not removed: as proposed it raised expenditure by 3.2–3.9 % of current-law expenditure in
1997–1999, so under the 20 % rule it can explain at most about 3 pp of those years'
errors. The revision as enacted differed (women's retirement age, splitting).

### 10.1 Forecast errors, current law (projected − realised u, pp)

| Horizon (years after 1988) | 1–2 | 3–5 | 6–10 | 11–16 | 17–22 |
|---|---|---|---|---|---|
| Unadjusted, primary (4b) | −3.19 | +0.49 | +8.46 | +0.03 | −7.62 |
| Adjusted, primary (4b) | −3.19 | +0.37 | +8.31 | +6.46 | −0.24 |
| Adjusted, high growth (2b) | −2.82 | +1.93 | +10.14 | +8.91 | +2.65 |
| Adjusted, low growth (3b) | −3.35 | −0.26 | +7.02 | +4.43 | −2.87 |

Year by year (primary, adjusted): 1989–1992 −1.6 to −4.7 (the late-1980s boom was
underestimated); 1993–2005 positive in every year, from +2.9 to +12.3, peaking in
1997–1999 at +10 to +12 pp. After the most generous allowance for the 10th revision the
1997–1999 errors stay at or above +7 pp. In 1998 the contributions projected in 4b were
13 % above the realised ones: the 1990s recession, not the expenditure side, drives the
error.

### 10.2 What this changes

§9.1 read the 2000 and 2005 messages as "systematically and strongly pessimistic". With
1990 added, the pre-2008 record is not one-sided:

| Vintage | Data state | Adjusted error at 6–10 years | Sign |
|---|---|---|---|
| PV1990 | 1988 | +8.3 pp | optimistic |
| PV2000 | 1998 | −10.5 pp | pessimistic |
| PV2005 | 2004 | −7.9 pp | pessimistic |

Each message extrapolated the economic state it was written in: the 1990 message, at the
end of a boom, missed the recession; the 2000 message, written after the worst years
(u −8.8 % in 1998), missed the recovery and the strong contribution growth of the 2000s.
That is pro-cyclical error, not a fixed bias. Three vintages cannot separate the two, but
a model of forecast error for the reactive component (C1c-B) should allow error that
depends on the state at the data year, not only a constant offset.

### 10.3 Projection in force at decisions, 1992–1993

| Decision | Date | Projected u, next 5 years (1990 current law) | Realised u, previous year |
|---|---|---|---|
| Casino levy basis (enabling, adopted) | 1992-10-09 | +3.5 | +7.9 |
| VAT percentage basis (enabling, adopted) | 1993-06-18 | +3.8 | +4.9 |

Both decisions were taken while the projection in force and the accounts showed
surpluses; they were constitutional bases for later revenue (excluded from the timing
models as enabling acts) and were justified by the long-run demographic outlook, which
the 1990 message describes but does not tabulate beyond 2010. On the same day as the casino
basis, parliament cut the federal share (D1993). Descriptive only; n = 2.
