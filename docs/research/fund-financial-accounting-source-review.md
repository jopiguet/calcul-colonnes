# OASI fund financial accounting: source review and data specification

**Status:** Preliminary source review; partial extraction only.  
**Purpose:** Recover the fund's financial contribution as a distinct empirical phenomenon without imposing a model of its role.

## 1. Why the distinction matters

The project must not treat the OASI fund as a static reserve balance. Its financial activity can affect the annual result and the evolution of capital. At the same time, several different quantities are often compressed into a single "financial result":

- current investment income (interest, dividends and similar receipts);
- realised gains and losses;
- unrealised valuation changes;
- currency effects;
- costs of investment management;
- interest on the disability-insurance (DI/IV) loan;
- changes in fund assets and liquidity.

These categories are not interchangeable. In particular, investment income is a flow, investment performance is a return measure, valuation changes affect asset values, and closing capital is a stock.

## 2. Important distinction in official statistical presentations

The FSIO/OFAS description of the Total Social Insurance Accounts (TSIA) states that these accounts include current income from capital but exclude changes in the value of capital. The FSIO explicitly contrasts this with the official accounts of the individual social insurance schemes.

This is not merely a presentation detail. It means that a TSIA series and the OASI statutory/official annual accounts may answer different questions. They must not be joined or compared as if they shared the same income perimeter.

Source: FSIO statistics page, "Statistical basis on social security":
https://www.bsv.admin.ch/en/statistic

## 3. Source hierarchy identified

### A. compenswiss OASI annual accounts and performance pages

The compenswiss annual reports provide the most direct material for separating insurance activity from investment activity. Relevant pages include:

- 2019 OASI balance sheet, income statement and performance:
  https://www.compenswiss.ch/doc.cfm?doc_name=compenswiss+AHV+IV+EO+Annual+Report+Summary+2019.pdf&grp_name=avsLibFileListing
- 2020 annual report summary:
  https://www.compenswiss.ch/doc.cfm?doc_name=compenswiss_AHV+IV+EO_Annual+Report+Summary+2020.pdf&grp_name=avsLibFileListing
- 2022 activity report:
  https://ar.compenswiss.ch/2022/en_GB/pages/2022
- 2023 activity report:
  https://ar.compenswiss.ch/en_GB/pages/2023
- 2024 OASI accounts:
  https://ar.compenswiss.ch/2024/en_GB/accounts/ahv
- 2024 detailed overview:
  https://ar.compenswiss.ch/2024/de_CH/konten/ahv/uberblick-jahresrechnung-der-ahv
- 2025 OASI performance:
  https://ar.compenswiss.ch/en_GB/accounts/ahv/ahv-performance

The annual reports distinguish OASI's insurance operating result, allocated investment result, interest from the DI fund, and total result. They also report investment performance and portfolio/balance information. Definitions and accounting basis must be retained for every year.

### B. FSIO/OFAS annual OASI statistics

The 2025 OASI statistics explicitly decompose 2025 revenue into:
- insurance revenue (contributions, federal contribution, VAT and other income);
- investment result;
- DI-loan interest;
- fund management costs.

The same source explains the distinction between the distribution result and the comprehensive operating result.

Source:
https://www.bsv.admin.ch/dam/de/sd-web/mPTCwJdi8uqN/ahv_stat_2025_d.pdf

### C. Legal framework

The Federal Act on the Institution for the Compensation Funds specifies that social insurance funds have separate asset pools but that assets are generally invested jointly. Each fund has a separate investment and risk profile, and returns are allocated according to participation in individual investments. It also requires sufficient liquidity.

Source:
https://www.bsv.admin.ch/dam/bsv/en/dokumente/themenuebergreifend/ausgleichsfondsgesetz_2019_en.pdf.download.pdf/ausgleichsfondsgesetz_2019_en.pdf

This matters for data interpretation: the OASI allocation is not necessarily identical to the headline consolidated compenswiss portfolio return.

## 4. Partial extracted series

`data/reference/oasi_detailed_financial_results_partial_2017_2025.csv` contains a first extraction for years where the reviewed sources provide sufficiently explicit OASI-level values.

It is deliberately incomplete: 2021 is absent, and no interpolation has been performed. Values are in CHF millions and are transcribed at the source's displayed precision.

Columns distinguish:
- insurance operating result;
- investment result allocated to OASI;
- DI-loan interest;
- fund-management costs where separately disclosed;
- reported comprehensive result;
- accounting basis;
- source description;
- arithmetic reconciliation residual.

The 2024 figures come from the 2024 compenswiss report presentation; 2025 is the first IPSAS reporting year and is sourced from the FSIO's 2025 statistics. Do not assume the two accounting bases are directly comparable without a bridge.

## 5. Investment performance is not the same as investment result

compenswiss reports investment performance using time-weighted returns for most portfolios, with a different method for the treasury portfolio. Its net performance definition includes realised and unrealised gains/losses, income, transaction costs and external management fees.

That percentage is not interchangeable with the CHF investment result allocated to OASI. Differences can arise from:
- timing and cash-flow effects;
- average versus closing invested assets;
- liquidity held outside the market portfolio;
- the allocation of jointly managed assets;
- valuation and accounting rules;
- portfolio scope and performance methodology.

The data model must therefore store monetary investment results and percentage performance as separate observations with explicit denominators, valuation dates, and method metadata.

## 6. Proposed data schema for subsequent extraction

Do not force all information into one annual row. Use at least three related tables:

### `oasi_financial_flows`
One row per year and source-defined flow:
- `year`
- `flow_code_source`
- `flow_label_source`
- `flow_category_provisional`
- `amount_chf_mio`
- `sign_convention`
- `accounting_basis`
- `source_id`
- `source_page`
- `extraction_status`
- `notes`

### `oasi_asset_positions`
One row per valuation date and asset/claim category:
- `valuation_date`
- `asset_code_source`
- `asset_label_source`
- `amount_chf_mio`
- `valuation_basis`
- `liquidity_or_investment_status`
- `accounting_basis`
- `source_id`
- `source_page`

### `oasi_investment_performance`
One row per period and portfolio scope:
- `period_start`
- `period_end`
- `portfolio_scope_source`
- `performance_pct`
- `performance_method`
- `gross_or_net`
- `asset_base_or_denominator`
- `currency_basis`
- `source_id`
- `source_page`

The provisional category is an aid to exploration, never a replacement for the source label.

## 7. Immediate data gaps and cautions

1. Extract 2021 from the relevant compenswiss annual report.
2. Recover comparable OASI-level investment allocations and operating results further backwards, where source definitions permit.
3. Recover detailed annual portfolio performance and invested asset values.
4. Distinguish OASI's allocated result from the consolidated compenswiss result for all three schemes.
5. Trace DI-loan interest and the loan's balance/repayment history.
6. Reconcile pre-IPSAS and IPSAS presentations, including opening balances.
7. Do not infer investment return by dividing annual investment result by year-end capital without checking average exposure, liquidity, cash-flow timing and portfolio scope.
8. Do not assume a fixed asset base or a constant return. Those are hypotheses to investigate, not data conventions.

## 8. Research question opened

The empirical question is not simply "what return does the fund earn?" It is:

**How do OASI's insurance flows, investment income, valuation changes, liquidity requirements, allocated portfolio returns and asset positions jointly relate to the evolution of the fund's capital?**

This question remains open. The data work should precede any decision about how to represent these relationships mathematically.
