# Exploratory analysis of aggregate OASI accounts, 2000–2025

**Status:** First descriptive pass; not a model and not a causal analysis.  
**Data:** `data/reference/oasi_annual_accounts_2000_2025.csv`  
**Reproducibility:** Run `python analysis/exploratory/describe_accounts.py` from the repository root.

## 1. Purpose and limits

This analysis asks what can be seen in the currently available aggregate annual accounts without imposing an explanatory architecture. It does not estimate demographic, labour-market, macroeconomic, behavioural, investment or policy mechanisms.

The dataset contains 26 annual observations and nine source columns. Monetary amounts are nominal CHF millions. The series is not homogeneous across the full period: 2000–2023 is the published pre-IPSAS series, 2024 is an IPSAS-recast comparative year, and 2025 is the first IPSAS reporting year. The 2005 distribution-result arithmetic discrepancy is retained as published.

These limitations are substantive. In particular, nominal growth is not real growth; correlations between trending nominal levels can be spurious; the source-defined financial result is not a pure portfolio return; and the annual aggregate data cannot identify the mechanisms producing revenue or expenditure.

## 2. Direct observations

### 2.1 Revenue and expenditure

Between 2000 and 2025:

- nominal total revenue rose from CHF 27.91bn to CHF 55.18bn;
- nominal total expenditure rose from CHF 27.72bn to CHF 53.33bn;
- the corresponding endpoint compound annual growth rates are approximately 2.76% and 2.65%.

These are nominal endpoint summaries only. Without a separately sourced price index and a justified deflator, they should not be described as real growth. Nor do these aggregate figures reveal whether growth came from population, earnings, contribution rates, tax allocations, transfers, benefit levels, coverage or other factors.

### 2.2 Distribution result

The distribution result is negative in every year from 2014 through 2019, and positive in the other years in this extract. Its lowest reported value is -CHF 1.170bn in 2019; its highest is CHF 2.929bn in the 2024 recast series.

This is a descriptive sequence, not evidence for a persistent regime or a particular cause. The change in sign after 2019 deserves investigation using detailed source components and contextual data rather than an assumed explanation.

### 2.3 Financial and annual results

The financial result varies substantially, including negative values in 2002, 2008, 2018 and 2022. Its minimum is -CHF 4.337bn in 2022 and its maximum is CHF 2.852bn in 2019.

The annual result is negative in 2002, 2008, 2015, 2018 and 2022. The annual result combines the distribution and source-defined financial results, but the latter must not be interpreted as a homogeneous investment-return series. Its composition needs to be reconstructed from detailed accounts before financial mechanisms can be investigated.

### 2.4 Closing capital

Closing capital rose from CHF 22.72bn in 2000 to CHF 60.36bn in 2025. This nominal series contains two explicitly documented exceptional movements:

- 2007: CHF 7.0377bn transfer associated with the Confederation's share of SNB gold-sale proceeds;
- 2011: CHF 5.000bn transfer to the separate disability-insurance fund.

A simple trend fitted to closing capital would therefore mix ordinary annual results with discrete balance-sheet transfers.

The descriptive ratio `closing capital / annual expenditure` ranges from approximately 0.79 in 2002 to 1.22 in 2007. It is an accounting scale comparison, not a liquidity measure, a solvency criterion, or a claim that the reserve is invested or immediately available in full.

## 3. Accounting reconciliation findings

For most years from 2001 to 2023, the change in reported closing capital equals the reported annual result at the displayed precision, except for the known 2007 and 2011 transfers.

The transition years require a different treatment:

- For 2024, compenswiss reports restated opening capital of CHF 50,335.8m. This is CHF 444.0m above the 2023 closing capital of CHF 49,891.8m. Adding the 2024 annual result of CHF 5,632.2m gives the 2024 closing capital of CHF 55,968.0m.
- For 2025, the reported opening capital is CHF 55,914.3m, CHF 53.7m below the 2024 recast closing figure of CHF 55,968.0m. Adding the 2025 annual result of CHF 4,445.2m gives the 2025 closing capital of CHF 60,359.5m.

These are explicit opening-balance adjustments in the published transition information, not unexplained annual operating results. The transition should be represented as a separate reconciliation item rather than silently attributed to an ordinary annual flow.

## 4. What the observations do not establish

The present dataset does **not** establish:

- what drives the growth of revenue or expenditure;
- whether the relationship between revenue and expenditure is stable;
- whether the distribution-result sequence reflects a structural change, cyclical effects, policy interventions, measurement changes or some combination;
- the rate of return on the reserve portfolio;
- the reserve's liquidity or risk exposure;
- the causal effect of demographic, labour-market, economic or political variables;
- the long-term sustainability of OASI.

A correlation matrix of nominal levels would be dominated by shared time trends and would be particularly easy to misinterpret. It is therefore not used as evidence of explanatory relationships in this first pass.

## 5. Questions opened by the data

The following are research questions, not assumptions or preselected model components:

1. What detailed revenue items account for the observed changes in total revenue?
2. Which expenditure components account for the changes in total expenditure, and do they move together?
3. What exactly is included in the historical financial result in each accounting period?
4. Which events or accounting items explain the annual variation in the distribution result?
5. How do annual flows relate to the evolution of the fund balance once transfers, restatements and other balance-sheet adjustments are separated?
6. Which patterns persist when nominal values are expressed in alternative, explicitly documented units or compared with external observations?
7. Are there temporal relationships or discontinuities not visible in annual aggregates?

These questions should guide data acquisition and further observation, not predetermine a causal diagram.

## 6. Recommended next empirical step

The aggregate series has now served its first purpose: it reveals broad temporal patterns and, importantly, where its own accounting structure prevents interpretation.

The next step should be a **source-level expansion of observations**, not stochastic model construction:

- ingest detailed annual account line items while preserving source labels;
- obtain opening and closing balance-sheet items and the movement/reconciliation notes;
- separate portfolio income, realised/unrealised valuation changes, fees, loan interest and other components wherever the source permits;
- collect candidate external time series in a separate, provenance-rich layer without presuming their explanatory role;
- record legal, institutional, statistical and accounting events as dated observations, not as preassigned causal effects.

Only after these data are assembled should we explore whether particular variables, transformations, temporal structures or mechanisms deserve formal investigation.

## 7. Reproducible outputs

The script `analysis/exploratory/describe_accounts.py` derives the descriptive indicators and regenerates the figures. Derived indicators are stored separately from the source transcription in `data/reference/oasi_annual_derived_indicators_2000_2025.csv`.

Figures:

- `figures/revenue_expenditure.png`
- `figures/annual_results.png`
- `figures/closing_capital.png`
- `figures/capital_expenditure_ratio.png`
- `figures/nominal_growth.png`

The derived file is a convenience layer. The source CSV remains unchanged and authoritative for the transcribed historical values.
