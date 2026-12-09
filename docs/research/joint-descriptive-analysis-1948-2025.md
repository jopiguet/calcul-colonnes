# Joint descriptive analysis, 1948–2025 (v0.13.0)

**Status:** Step 2 of the research plan: describing the accounts together with
populations, prices, wages and events. Changes of units and accounting identities
only; no estimated relationship, causal attribution or projection.
**Code:** `src/oasi_model/deflators.py`, `analysis/exploratory/describe_joint_1948_2025.py`
**Outputs:** `data/reference/oasi_joint_indicators_1948_2025.csv`,
`data/reference/oasi_benefit_growth_decomposition_by_decade.csv`,
`data/reference/old_age_pensions_residence_mix_1948_2025.csv`,
`data/reference/distribution_result_runs_event_windows.csv`,
`docs/research/figures/joint_*.png`

## 1. Units and the deflator question

Nominal amounts across 77 years are not comparable without a unit choice. The
project offers three deflators side by side and does not select one:

| Deflator | Source | Coverage | Average annual change 1948–2025 | What it measures |
|---|---|---|---|---|
| CPI | E04, 1914 base, annual | 1914– | 2.10% | consumer purchasing power |
| Nominal wages | E03, total, 1939 = 100 | 1942– | 3.44% | amounts relative to earnings |
| GDP deflator | chained from E01 nominal and real changes | 1948– | 2.34% | prices of domestic output (retropolated before 1995) |

The choice changes the answer materially. Expenditure in 2025 units is 85 times
its 1948 value deflated by the CPI, 71 times by the GDP deflator and 31 times by
wages. Each is correct for its own question:

- Purchasing power of benefits points to the CPI.
- Benefits relative to the earnings that finance them points to wages.
- Shares of the economy point to GDP.

Shares of GDP are given in addition, as a unit that needs no deflator.

## 2. Observations

### 2.1 Flows relative to GDP

| Year | 1948 | 1968 | 1972 | 1976 | 1980 | 2000 | 2020 | 2025 |
|---|---|---|---|---|---|---|---|---|
| Expenditure, % GDP | 0.55 | 2.25 | 2.66 | 5.18 | 5.15 | 5.81 | 6.48 | 6.05 |
| Insured and employer contributions, % GDP | 1.81 | 1.82 | 2.32 | 4.09 | 4.14 | 4.30 | 4.81 | 4.46 |
| Public contributions, % GDP | 0.69 | 0.38 | 0.54 | 0.72 | 0.93 | 1.56 | 1.75 | 1.80 |

Expenditure roughly doubled relative to GDP between 1972 and 1976, the period of
the 8th revision (1973/1975) in the event register. Contributions relative to GDP
rose in the same window, with contribution-rate increases in 1973 and 1975. Since
1980, expenditure has moved within 4.9–6.5% of GDP, and the public share has
doubled. GDP before 1995 is retropolated (MB04), so pre-1995 shares inherit that
caveat.

### 2.2 The average pension relative to prices and wages

Relative to 1980, the year the mixed index was introduced, the average monthly
old-age pension in Switzerland in 2025 is:

- 28% higher relative to consumer prices;
- 1.6% higher relative to nominal wages.

The wage-relative level peaked at 108.9 (2001) and has declined slowly since. Over
the whole period, the average pension broadly tracked wages and outgrew prices.
This is consistent with indexation rules that average price and wage growth, but
that rule is a documented feature to test, not something these series establish.

### 2.3 Per-person flows relative to wages since 2000

Indexed to 2000 and deflated by wages:

- **Contributions per contributor:** flat to 2019 (99.8), then a step to 104.4 in
  2020, the year of the STAF rate increase, reaching 106.9 in 2025.
- **Benefits per beneficiary:** fell to 86.7 (2010) and 83.0 (2025).

The second fall is mostly composition, not lower pensions (§2.4).

### 2.4 The residence mix of old-age pensions (shift-share identity)

The share of old-age pensions paid to residents abroad rose from 7.9% (1980) to
21.8% (2000) and 30.7% (2010), and has stayed near 31% since. Average pensions
abroad are about a third of those in Switzerland (CHF 702 vs 1,969 a month in
2025), consistent with partial contribution careers.

Holding residence shares at their 1980 values, the all-residence average old-age
pension in 2025 would be CHF 1,870 rather than the published 1,576. Over
2000–2010, the published average grew 0.62% a year, against 1.36% a year with the
2000 mix held constant.

Aggregate per-beneficiary measures therefore mix two different populations.
Interpretations of benefit generosity, or of the link between benefits and
domestic wages, should use the residence split.

### 2.5 Benefit growth decomposition

Annual average log growth of social benefits splits exactly into beneficiaries
(old-age plus survivors, all residences) and benefits per beneficiary:

| Period | Benefits | Beneficiaries | Per beneficiary | CPI | Wages |
|---|---|---|---|---|---|
| 1950–1960 | 14.8% | 8.3% | 6.5% | 1.4% | 3.2% |
| 1980–1990 | 5.4% | 1.5% | 3.9% | 3.3% | 4.1% |
| 1990–2000 | 4.1% | 1.9% | 2.2% | 1.9% | 2.1% |
| 2000–2010 | 2.8% | 2.7% | 0.1% | 0.9% | 1.5% |
| 2010–2020 | 2.3% | 2.1% | 0.2% | −0.1% | 0.7% |
| 2020–2025 | 3.0% | 1.6% | 1.4% | 1.3% | 1.2% |

The 1960s and 1970s are absent because beneficiary counts for 1970–1974 are
published as not available. Since 2000, the number of beneficiaries accounts for
almost all nominal benefit growth. The near-zero growth per beneficiary in
2000–2020 reflects the residence mix (§2.4) and the decline of supplementary
pensions after the 10th revision. It is an identity, not a finding about
causes.

### 2.6 Negative distribution-result runs and their event windows

Each of the six runs is listed in `distribution_result_runs_event_windows.csv`
with the events dated from two years before the run to one year after it:

| Run | Years | Lowest, % of expenditure | Events in window (IDs) |
|---|---|---|---|
| 1964 | 1 | −1.6 | EV009–EV010 |
| 1967–1969 | 3 | −3.4 | EV011–EV013 |
| 1975–1980 | 6 | −10.8 | EV015–EV021 |
| 1984–1986 | 3 | −2.5 | EV022 |
| 1993–1999 | 7 | −8.8 | EV023–EV029 |
| 2014–2019 | 6 | −2.6 | EV037–EV041 |

Each run ends at or near a recorded financing or parameter change, with one
exception:

- **1964:** the 6th revision raised the public contribution, but also raised
  pensions and lowered the women's age.
- **1967–1969:** the contribution rate rose from 4.0% to 5.2% in 1969.
- **1975–1980:** the 9th revision (1979/1980) raised federal and self-employed
  contributions.
- **1993–1999:** VAT revenue first appears in the OASI accounts in 1999 (CHF
  1,250m; derived from B01).
- **2014–2019:** STAF in 2020 raised the contribution rate and allocated the full
  VAT demography percentage.
- **1984–1986:** the exception, with no OASI legal or financing event in its
  window.

This is a candidate pattern for objective 3, not a finding. It does not show that
legislation responds to deficits, or that deficits end because of legislation.
Both directions remain open, as do common drivers and selection: events are
recorded because they are notable, and financing changes are frequent.

## 3. What this does not establish

- Causes of any trend, ratio or run.
- Whether any deflator is the right one for a sustainability question.
- Contributor-based ratios free of estimation (OB03 years).
- Anything about future balances.

## 4. Candidate questions for objective 3

1. Do distribution-result runs and legislative events have a stable temporal
   ordering, and is it distinguishable from coincidence given the number of
   events?
2. How much of benefit growth since 1997 is the residence mix, the end of
   supplementary pensions, the women's reference-age steps and cohort size? This
   needs pensions by type and residence over time, which B06 provides.
3. Is the post-2001 decline of the average pension relative to wages visible
   within Switzerland-resident pensions by age (R02), or is it a cohort and
   composition effect?
4. Does the post-2000 regime in capital-value changes align with the 1997
   portfolio change (K04)? This needs the Ausgleichsfonds annual reports.
