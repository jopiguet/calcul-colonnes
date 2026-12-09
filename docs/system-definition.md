# OASI system definition and accounting specification

**Status:** Draft — to be completed before forecasting implementation.

## 1. Purpose

Define the institutional boundary, accounting perimeter, stocks and flows required for a historically reconcilable OASI model.

## 2. System boundary

Initial scope is the Swiss OASI first pillar. Occupational pensions (second pillar) and individual private pensions (third pillar) are outside the model boundary.

The boundary must nevertheless include all cash flows legally attributable to OASI, regardless of the payer or recipient. This institutional boundary is a scope decision, not a claim that the system should be explained through a conventional set of economic subsystems.

## 3. Accounting categories to investigate

The following are candidate source-line families to inspect, not a predetermined explanatory taxonomy. Preserve the published statement lines and their definitions first. Map or aggregate them only when the source documentation supports the mapping. Do not force a source line into a category merely to fit this list.

### Potential revenue lines
- Employee and employer contributions.
- Contributions from self-employed persons.
- Contributions from persons without gainful employment, where applicable.
- VAT revenues allocated to OASI.
- Federal contributions.
- Other legally allocated revenues and reimbursements.

### Potential expenditure lines
- Old-age pensions.
- Survivors' pensions.
- Other OASI benefits and legally relevant payments.
- 13th old-age pension payment, according to applicable rules.
- Administrative and operating expenses.

### Potential financial-result and balance-sheet lines
- Investment income and valuation changes.
- Investment expenses and management costs.
- Invested assets.
- Liquid assets and receivables.
- Payables and other balance-sheet items.
- Reported reserve / fund balance.

## 4. Core reconciliation identity

A provisional annual flow identity is:

`Closing net assets = Opening net assets + operating revenues - benefit and operating expenditure + net investment result + other balance-sheet adjustments`

This identity must be mapped to the actual published accounting definitions before implementation. Do not assume that the accounting reserve equals the market value of invested assets or that all assets earn the same return.

## 5. Required distinctions

Keep separate:
- Pay-as-you-go result before investment performance.
- Investment result.
- Total operating result.
- Cash and liquid assets.
- Invested assets and their valuation basis.
- Accounting reserve / fund balance.

Document timing conventions, accruals, valuation changes, transfers and any reconciliation items.

## 6. Open questions

- Exact definition and composition of the reported OASI reserve.
- Reconciliation between fund accounts and compenswiss investment reporting.
- Treatment of accrued contributions and benefits.
- Timing of VAT and federal transfers.
- Treatment of valuation gains and losses.
- Treatment of cross-border contributors and beneficiaries.
- Historical accounting breaks and changes in legal definitions.

## 7. Acceptance criteria

The system definition is ready for implementation only when:
1. Every material revenue and expenditure category has a documented definition.
2. Historical annual accounts can be reconciled within documented tolerances.
3. Stock and flow variables are clearly distinguished.
4. Data sources and accounting breaks are recorded.
5. Unresolved items are explicitly listed rather than silently approximated.
