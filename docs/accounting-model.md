# Deterministic accounting core

**Status:** Initial software specification; accounting categories remain provisional
until mapped to audited OASI annual accounts and the relevant fund/investment reports.

## Purpose

The accounting core provides a transparent, deterministic implementation of the
annual stock-flow arithmetic. It is deliberately separate from demographic,
macroeconomic, financial-return and policy models.

It does not yet claim that the categories below exactly reproduce the published
Swiss OASI accounting perimeter. This accounting code is a reconciliation aid,
not a canonical ontology or explanatory model. Source statement lines must be
preserved, and the provisional groupings may be split, combined or replaced
when the source evidence warrants it.

## Units and sign conventions

- Monetary inputs are integer CHF, not floating-point values.
- Revenue and expenditure categories are non-negative.
- Investment result is signed: gains are positive and losses negative.
- Other balance-sheet adjustments are signed.
- Opening and reported closing net assets are signed stocks.
- All flows refer to the same accounting year and perimeter.

If a source reports CHF thousands or CHF millions, convert to CHF explicitly in
the data-ingestion layer and retain the original source value and unit in the
source dataset. Do not silently round or mix units.

## Provisional categories

Revenue:
- employee and employer contributions (currently grouped);
- self-employed contributions;
- contributions from persons without gainful employment;
- VAT allocations;
- federal contribution;
- other revenues.

Expenditure:
- old-age pensions;
- survivors' pensions;
- other benefits;
- administrative expenses;
- other expenditure.

The grouping is a provisional accounting convenience, not a claim about official statement
presentation or a commitment about the explanatory structure of the wider OASI system. In particular, employee and employer contributions are grouped
until the source data and legal reporting definitions justify a split.

## Identities

Let:

- \(R_t\): total revenue before investment performance;
- \(E_t\): total benefit and operating expenditure;
- \(J_t\): net investment result;
- \(A_t\): other balance-sheet adjustments;
- \(N_t^o\): opening net assets;
- \(N_t^c\): reported closing net assets.

Pay-as-you-go result:

\[
P_t = R_t - E_t
\]

Total result implied by the provisional perimeter:

\[
T_t = P_t + J_t + A_t
\]

Calculated closing net assets:

\[
\widehat{N}_t^c = N_t^o + T_t
\]

Reconciliation residual:

\[
\epsilon_t = N_t^c - \widehat{N}_t^c
\]

A zero residual means the supplied categories reconcile arithmetically. A
non-zero residual is not to be hidden in an arbitrary balancing item. It must be
investigated and, if necessary, explained through a separately documented
accounting category or scope/timing adjustment.

## Important accounting distinctions

This core does not equate:
- the pay-as-you-go result with the total annual result;
- investment income with total investment performance;
- invested assets with total net assets;
- the accounting reserve with cash or immediately liquid assets;
- market valuation changes with realised cash income.

The actual published definitions, valuation bases and fund perimeter must be
verified before populating this model with historical observations.

## Software contract

The `oasi_model.accounting` module provides immutable `Revenue`,
`Expenditure` and `AnnualAccounts` dataclasses. It performs exact integer-CHF
arithmetic and exposes:
- `pay_as_you_go_result_chf`;
- `total_result_chf`;
- `calculated_closing_net_assets_chf`;
- `reconciliation_residual_chf`;
- `is_reconciled`.

It does not fetch data, infer missing values, apply policy rules or perform
forecasting.

## Next research tasks

1. Identify the authoritative annual OASI accounts and their accounting notes.
2. Map each source line to the model categories, retaining unmapped lines.
3. Establish whether investment result and balance-sheet changes are measured
   on a consistent perimeter.
4. Build a source-to-model reconciliation for several historical years.
5. Record changes in accounting presentation and legal definitions.
6. Only then decide whether the category structure needs refinement.
