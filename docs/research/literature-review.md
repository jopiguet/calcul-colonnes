# Literature review and methodological comparison base

**Review date:** 30 November 2026  
**Status:** Focused initial review, not a systematic review or meta-analysis.

## 1. Purpose and scope

This review establishes a stable comparison base for an independent stochastic
model of Swiss Old-Age and Survivors' Insurance (OASI). It prioritises Swiss
OASI-specific research, then adds transferable research on stochastic
demography, mortality, unfunded pension design, fiscal capacity and projection
governance.

The sources do not all study the same object. Four concepts must remain
separate:

1. **Fund/accounting sustainability:** annual revenue, expenditure, result,
   net assets, liquidity and financing needs.
2. **Fiscal sustainability:** the capacity of the wider public sector and
   economy to finance taxes and transfers.
3. **Actuarial sustainability:** the present value of accrued pension
   liabilities relative to explicit and implicit assets.
4. **Intergenerational sustainability:** how costs, benefits and risks are
   distributed across cohorts.

A positive fund balance does not establish that accrued liabilities are fully
backed. An actuarial deficit does not by itself specify the timing of annual
cash-flow pressure. A deterministic forecast does not quantify the probability
of adverse outcomes.

The project's initial estimand remains the distribution of OASI annual
revenues, expenditures, annual results and fund/net-asset positions under
specified exogenous policies and alternative plausible stochastic models.
Fiscal-space and intergenerational analyses are complementary extensions.

## 2. Executive findings

### Swiss-specific evidence

**Martínez, Rathke and Walsh (2024), _A Parsimonious Model of AHV
Expenditures_,** is the closest recent Swiss expenditure-model comparator
identified. It separates the number of pensions from average payments and
distinguishes domestic male and female old-age pensions, pensions paid abroad
and non-old-age benefits. It tests scenario and model uncertainty. The authors
identify pensions abroad as difficult to model because the public data history
is short. This is a useful independent structural comparator, but it is not a
complete stochastic model of OASI revenues, investment and fund accounting.
Its good in-sample fit is not proof of long-horizon validity.

**Metzger (2018), _An actuarial balance sheet of the Swiss old-age pension
scheme_,** studies OASI using a Swedish-style actuarial balance sheet, comparing
accrued-to-date liabilities with explicit and implicit assets. It is important
because it exposes the difference between cash-flow projections and accrued
pension promises. Its results depend on the valuation perimeter, discounting
and treatment of implicit assets and liabilities. They must not be directly
compared with a reserve-depletion date without reconciling concepts.

### Stochastic methods

Alders, Keilman and Cruijsen (2007) construct stochastic population forecasts
for 18 European countries, including Switzerland, with predictive distributions
for fertility, mortality and migration. They discuss historical forecast
errors, model-based error estimates and expert judgement as ways to specify
uncertainty.

Auerbach and Lee (2011) use stochastic simulations to examine how alternative
PAYGO designs distribute demographic and economic shocks across generations.
This is directly relevant to policy comparisons and risk incidence.

The mortality literature supports stochastic models, but not one universal
specification. Lee–Carter is a foundational candidate; later reviews assess
extensions and forecast performance. Cairns, Blake and Dowd (2006) explicitly
incorporate parameter uncertainty in a two-factor mortality model.

### Institutional comparators

The European Commission's 2024 Ageing Report offers a transparent harmonised
framework for long-term pension expenditure projections, with common
assumptions, sensitivity tests and policy scenarios. It is useful for a
variable and scenario checklist, but it is not a fully probabilistic OASI model.

IOPS/OECD projection guidance emphasises transparent assumptions,
comparability and communication of uncertainty. Much of that guidance concerns
individual or funded pension projections; transfer general principles only.

## 3. Core literature

### A. Swiss OASI research

#### A1. Martínez, I. Z., Rathke, A. and Walsh, K. J. (2024)

**_A Parsimonious Model of AHV Expenditures_.** ETH Zürich, KOF Swiss Economic
Institute; Swiss Federal Social Insurance Office research series, October
2024.  
[Institutional PDF](https://www.bsv.admin.ch/bsv/en/home/publications-and-services/forschung/forschungspublikationen/_jcr_content/par/externalcontent.bitexternalcontent.exturl.pdf/aHR0cHM6Ly9mb3JzY2h1bmcuc296aWFsZS1zaWNoZXJoZWl0LW/Noc3Mvd3AtY29udGVudC91cGxvYWRzLzIwMjQvMTAvMjAy/NF9GaW5hbnpoYXVzaGFsdF9BSFZfS09GX25ldS5wZGY%3D.pdf)

- **Object:** OASI expenditure through 2040.
- **Method:** Disaggregated expenditure model; population, wage and price
  assumptions; scenario and model perturbations.
- **Contribution:** Models pension counts and average payments separately;
  distinguishes domestic male/female old-age pensions, pensions abroad and
  non-old-age benefits.
- **Caveat:** Short public data history for pensions abroad; strong sensitivity
  to wages, prices and demographic assumptions.
- **Use here:** Compare beneficiary segmentation, pension-abroad modelling and
  model-versus-scenario uncertainty. Do not use its forecast as a calibration
  target or validation truth.

#### A2. Metzger, C. (2018)

**_An actuarial balance sheet of the Swiss old-age pension scheme_.**
*International Social Security Review*, 71(1), 25–49.  
[DOI: 10.1111/issr.12160](https://doi.org/10.1111/issr.12160)

- **Object:** Medium-term actuarial sustainability of Swiss OASI.
- **Method:** Swedish-style actuarial balance sheet; accrued-to-date liabilities
  compared with explicit and implicit assets.
- **Contribution:** Highlights implicit pension liabilities that are not
  captured by a simple fund cash-flow projection.
- **Caveat:** Results depend on valuation and perimeter assumptions, including
  discounting and the treatment of implicit assets/liabilities.
- **Use here:** A separate actuarial-liability workstream. Record valuation
  date, discount rate, cohort perimeter and accrued-rights convention. Never
  combine actuarial liabilities with annual cash-flow balances.

### B. Stochastic demography and mortality

#### B1. Alders, M., Keilman, N. and Cruijsen, H. (2007)

**_Assumptions for long-term stochastic population forecasts in 18 European
countries_.** *European Journal of Population*, 23, 33–69.  
[DOI: 10.1007/s10680-006-9104-4](https://doi.org/10.1007/s10680-006-9104-4)

- **Object:** Probabilistic cohort-component forecasts for 18 European
  countries, including Switzerland.
- **Method:** Predictive distributions for fertility, mortality and migration.
- **Contribution:** Discusses historical forecast errors, model-based error
  estimates and expert judgement as sources for uncertainty assumptions.
- **Use here:** Foundation for a stochastic Swiss demographic module. Estimate
  uncertainty empirically where possible; preserve coherence across age, sex
  and time.

#### B2. Lee, R. D. and Carter, L. R. (1992)

**_Modeling and Forecasting U.S. Mortality_.** *Journal of the American
Statistical Association*, 87(419), 659–671.  
[DOI: 10.1080/01621459.1992.10475265](https://doi.org/10.1080/01621459.1992.10475265)

- **Object:** Age-specific mortality forecasting.
- **Method:** Latent period index and age-specific parameters.
- **Contribution:** Foundational stochastic mortality model.
- **Use here:** Baseline candidate only; compare with cohort and multi-factor
  alternatives.

#### B3. Cairns, A. J. G., Blake, D. and Dowd, K. (2006)

**_A Two-Factor Model for Stochastic Mortality with Parameter Uncertainty:
Theory and Calibration_.** *Journal of Risk and Insurance*, 73, 687–718.  
[DOI: 10.1111/j.1539-6975.2006.00195.x](https://doi.org/10.1111/j.1539-6975.2006.00195.x)

- **Object:** Older-age mortality and longevity risk.
- **Method:** Two-factor stochastic model with parameter risk.
- **Contribution:** Distinguishes process variation from uncertainty in
  estimated parameters.
- **Use here:** Alternative older-age mortality specification and reference
  for propagating parameter uncertainty.

#### B4. Basellini, U., Camarda, C. G. and Booth, H. (2023)

**_Thirty years on: A review of the Lee–Carter method for forecasting
mortality_.** *International Journal of Forecasting*, 39(3), 1033–1049.  
[DOI: 10.1016/j.ijforecast.2022.11.002](https://doi.org/10.1016/j.ijforecast.2022.11.002)

- **Object:** Review and ex-post evaluation of Lee–Carter and extensions.
- **Contribution:** Surveys model extensions, limitations and forecast
  evaluation.
- **Use here:** Literature map for mortality model candidates and validation;
  Lee–Carter should not be treated as a universal default.

### C. Stochastic pension sustainability and intergenerational risk

#### C1. Auerbach, A. J. and Lee, R. (2011)

**_Welfare and Generational Equity in Sustainable Unfunded Pension Systems_.**
*Journal of Public Economics*, 95(1–2), 16–27.  
[DOI: 10.1016/j.jpubeco.2010.09.008](https://doi.org/10.1016/j.jpubeco.2010.09.008)

- **Object:** PAYGO design and risk allocation across generations.
- **Method:** Stochastic simulations of US, Swedish NDC and German pension
  designs under demographic and economic shocks.
- **Use here:** Policy comparison and intergenerational incidence, not Swiss
  institutional accounting.

#### C2. Heer, B., Polito, V. and Wickens, M. R. (2026)

**_Pension Systems (Un)sustainability and Fiscal Constraints: A Comparative
Analysis_.** *Oxford Bulletin of Economics and Statistics*, first published
19 May 2026.  
[DOI: 10.1111/obes.70093](https://doi.org/10.1111/obes.70093)

- **Object:** Fiscal capacity to finance public pensions across 13 advanced
  economies.
- **Method:** Overlapping-generations model; proposes pension space and
  pension-space exhaustion probability.
- **Contribution:** Adds fiscal capacity to the sustainability discussion.
- **Caveat:** The exhaustion probability focuses on demographic uncertainty;
  it does not quantify all economic and political risks.
- **Use here:** Complementary fiscal-space metric; a warning against defining
  sustainability solely as fund reserve depletion.

#### C3. (2025)

**_Public pensions reforms: Financial and political sustainability_.**
*European Economic Review*, 175, 104988.  
[DOI: 10.1016/j.euroecorev.2025.104988](https://doi.org/10.1016/j.euroecorev.2025.104988)

- **Object:** Financial sustainability and reform design in Spain.
- **Method:** Calibrated overlapping-generations model with incomplete
  insurance markets.
- **Use here:** Comparative policy-design literature. Since this project treats
  political adoption as exogenous, use the economic transition analysis but
  do not import its political mechanism without a scope decision.

### D. Projection standards and institutional comparators

#### D1. European Commission / Economic Policy Committee (2024)

**_2024 Ageing Report: Economic and Budgetary Projections for the EU Member
States (2022–2070)_.** Institutional Paper 279, April 2024.  
[DOI: 10.2765/022983](https://doi.org/10.2765/022983)

- **Object:** Harmonised long-term projections of public age-related spending.
- **Method:** Common demographic, labour-market and macroeconomic assumptions;
  sensitivity tests and policy scenarios.
- **Use here:** Variable and scenario checklist; compare definitions and
  mechanisms, not headline numbers or assumptions as ground truth.

#### D2. International Organisation of Pension Supervisors (2022)

**_Good Practices for Designing, Presenting and Supervising Pension
Projections_.** IOPS, March 2022.  
[PDF](https://www.oecd.org/content/dam/iops/en/iops-principles-and-guidelines/IOPS-Good-practices-for-designing-presenting-and-supervising-pension-projections-2022.pdf)

- **Contribution:** Transparency of methodology and assumptions,
  standardisation where appropriate, and clear communication of uncertainty.
- **Scope caveat:** Much guidance concerns individual/funded pension
  projections. Transfer general principles only.

#### D3. OECD (2023)

**_Mortality and the Provision of Retirement Income_.**  
[OECD chapter](https://www.oecd.org/en/publications/mortality-and-the-provision-of-retirement-income_a10a6c09-en/full-report/component-6.html)

- **Contribution:** Practical overview of mortality projection approaches,
  including Lee–Carter and age-period-cohort models.
- **Use here:** Review of actuarial practice, not a substitute for peer-reviewed
  model comparison.

## 4. Comparison matrix

| Source | Main object | Uncertainty represented | Relevance to OASI | Not established |
|---|---|---|---|---|
| Martínez et al. (2024) | Swiss OASI expenditure | Scenarios, model perturbations | Beneficiary segmentation; pensions abroad | Whole-system stochastic solvency |
| Metzger (2018) | Accrued liabilities | Actuarial valuation assumptions | Implicit liabilities | Annual reserve depletion probability |
| Alders et al. (2007) | Population | Predictive distributions | Swiss fertility, mortality, migration | Economic and policy uncertainty |
| Lee & Carter (1992) | Mortality | Stochastic period index | Baseline mortality candidate | Universal best model |
| Cairns et al. (2006) | Older-age mortality | Process and parameter risk | Longevity and parameter uncertainty | Full demographic system |
| Basellini et al. (2023) | Mortality methods | Ex-post evaluation and model comparison | Model selection and validation | Swiss-specific best specification |
| Auerbach & Lee (2011) | PAYGO design | Demographic/economic shocks | Policy comparison and risk sharing | Swiss OASI accounting |
| Heer et al. (2026) | Fiscal pension capacity | Demographic exhaustion probability | Complementary fiscal-space metric | Full economic/political risk |
| European Commission (2024) | Public pension expenditure | Sensitivity and policy scenarios | Projection variables and comparability | Fully probabilistic uncertainty |
| IOPS (2022) | Projection governance | Transparency and standardisation | Documentation and communication | National PAYGO model specification |

## 5. Methodological implications

### 5.1 Keep sustainability lenses separate

The initial software should implement fund/accounting sustainability. Fiscal
capacity and actuarial/intergenerational sustainability should be separate
analytical extensions.

### 5.2 Model benefit counts and mean benefit separately

For each material segment:

\[
E_{g,t}=N_{g,t}\times\bar b_{g,t}
\]

where \(N\) is the number of pensions/beneficiaries and \(\bar b\) the mean
benefit. The segmentation should reflect data and legal rules, not convenience.

### 5.3 Treat migration and pensions paid abroad as first-class components

Resident population alone is not an adequate denominator for Swiss OASI
contributors and beneficiaries. Model insured persons, contributors and
beneficiaries separately, including cross-border and foreign-resident cases
where the data permit.

### 5.4 Distinguish uncertainty classes

- **Process:** future demographic, economic and financial innovations.
- **Parameter:** uncertainty in estimated parameters.
- **Structural:** uncertainty over model form and causal structure.
- **Measurement/accounting:** incomplete, revised or changing definitions.
- **Policy:** future legislation and implementation. Initially policy remains
  an exogenous scenario input, not a random political forecast.

Do not collapse structural alternatives into one Monte Carlo distribution
unless model probabilities can be justified.

### 5.5 Use controlled comparisons

To isolate model differences, align initial states, legal policy path and
exogenous paths. Then run a separate exercise allowing model-specific
stochastic processes and assumptions. Use common random numbers where
appropriate for policy comparisons within a model.

### 5.6 Validate by component and horizon

Require historical accounting reconciliation, demographic backtesting by age
and sex, expenditure decomposition checks, revenue checks against contributors
and covered earnings, rolling-origin evaluation at multiple horizons,
posterior predictive checks, interval coverage, structural sensitivity and
stress tests. In-sample fit is not enough; short-horizon validation does not
establish 40–50-year validity.

## 6. Stable comparison protocol

For every study or institutional projection, record:

1. Authors/institution, publication date and source type.
2. System boundary: first pillar, whole public pension system or wider public
   finances.
3. Accounting perimeter and stock/flow definitions.
4. Initial state and reference year.
5. Forecast horizon and time step.
6. Demographic assumptions and probabilistic treatment.
7. Labour-market and macroeconomic assumptions.
8. Benefit formula, indexation and policy path.
9. Contributions, transfers, investment income and costs.
10. Uncertainty classes represented and omitted.
11. Validation/backtesting.
12. Outputs and sustainability definition.
13. Sensitivity/model comparison design.
14. Known limitations and legal/accounting breaks.

No headline forecast should be compared until these fields are populated.

## 7. Priority reading order

1. Martínez, Rathke and Walsh (2024): closest Swiss expenditure-model
   comparator.
2. Alders, Keilman and Cruijsen (2007): stochastic demography, including
   Switzerland.
3. Metzger (2018): actuarial balance-sheet view of Swiss OASI.
4. Auerbach and Lee (2011): stochastic PAYGO policy and intergenerational risk.
5. Basellini, Camarda and Booth (2023): mortality model review and evaluation.
6. Heer, Polito and Wickens (2026): fiscal-space and exhaustion-probability
   framework.
7. European Commission (2024): institutional projection architecture.
8. Cairns, Blake and Dowd (2006): mortality parameter uncertainty.
9. IOPS (2022): transparency and projection governance.

## 8. Preliminary research gaps

The initial review suggests useful opportunities:

- A transparent stochastic whole-system model integrating contributions,
  benefits, transfers, investment and accounting reconciliation.
- Explicit separation of resident population, contributors, insured persons
  and beneficiaries, including persons abroad.
- Treatment of accounting-regime changes, notably the 2025 IPSAS transition.
- Joint modelling of macroeconomic variables and dependence.
- Separate reporting of process, parameter, structural and measurement
  uncertainty.
- Model-specific reporting before any model averaging.
- Common-random-number comparisons to isolate policy mechanics.
- Sustainability outputs beyond one reserve threshold, including financing
  needs and dependence on fiscal transfers.

These are provisional gaps, not proof that no comparable work exists. A
second review should systematically search German- and French-language Swiss
research, dissertations, working papers, official technical appendices and
international public-social-security stochastic models.

## 9. Review limitations

This is a focused initial review, not a PRISMA-style systematic review. It is
weighted toward English-language publications and accessible institutional
documents. It may omit relevant German- or French-language Swiss research,
dissertations, unpublished technical reports and older actuarial literature.
Bibliographic metadata should be rechecked before formal publication.

No parameter values, forecast paths, priors or official projection
assumptions are endorsed by this review.
