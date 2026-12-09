# Exploratory analysis, 1948–2025: OASI accounts and demographic observations

**Status:** Descriptive extension of the 2000–2025 first pass
(`exploratory-data-analysis.md`). Not a model, causal analysis or forecast.
**Scripts:** `analysis/exploratory/describe_accounts_1948_2025.py`,
`analysis/exploratory/describe_demography.py`
**Derived data:** `data/reference/oasi_annual_derived_indicators_1948_2025_bfs.csv`,
`data/reference/demographic/derived_age_structure_d01.csv`
**Figures:** `docs/research/figures/accounts_1948_2025_*.png`,
`docs/research/figures/demography_*.png`

## 1. Scope and limits

The account analysis uses the BFS/FSIO workbook (S08) only, so that every year
comes from one source. Its 2024 values are on the workbook basis and differ
from the compenswiss IPSAS-recast 2024 (discrepancy register X042–X047).
Values are nominal. Ratios use same-year expenditure as the denominator, which
makes them scale-free but not interpretable as returns, liquidity or solvency.

The demographic analysis uses D01–D04 as harmonised in
`demographic-harmonisation-and-consistency.md`. Source regimes and breaks are
shown in the figures, not smoothed away. No relationship between the two
domains is estimated or implied in this note.

## 2. OASI accounts, 1948–2025

### 2.1 Distribution result

The distribution result (revenue excluding investment result minus
expenditure) was very large relative to expenditure in the founding years,
falling from 357% in 1948 to just over 100% in 1954. Since 1965 it has stayed between −10.8% (1977) and +7.9% (1991) of
expenditure.

Negative distribution results are not limited to 2014–2019. They occur in six
separate runs: 1964, 1967–1969, 1975–1980, 1984–1986, 1993–1999 and 2014–2019.
Each run ends, so the sign is recurrent rather than trending. This is a
description of sign changes, not evidence about their causes. Contribution
rate changes, benefit revisions and public-contribution rules (event register,
still sparse) are candidate observations to place alongside these runs, but
they are not established explanations.

### 2.2 Composition of the investment result

S08 splits the investment result into current capital income and
capital-value changes from 1948. Relative to expenditure:

- Current capital income dominated through the 1960s (21% of expenditure on
  average in the 1950s) and then declined to a few per cent as the fund shrank relative
  to expenditure.
- Capital-value changes were almost absent from the 1960s to the 1990s. The
  mean absolute value by decade was 0.25% (1960s), 0.07% (1970s), 0.03% (1980s)
  and 0.09% (1990s) of expenditure. Since 2000 it has been 2–4% (2000s 4.19%,
  2010s 2.30%, 2020s 3.88%), with large negative values in 2002, 2008, 2018 and
  2022.

The shift around 2000 is the largest structural change in the composition of
the account. It could reflect valuation practice (book vs market), investment
mandate and asset allocation, institutional change, or a combination. The
accounts alone cannot distinguish these. Recovering the accounting and
investment-policy history for 1995–2005 is therefore a priority for the event
register and for Workstream C (asset positions).

### 2.3 Fund size relative to expenditure

Closing capital peaked at 10.8 years of expenditure in 1953. It fell
continuously to about one year by 1977 and has stayed between 0.79 (1999) and
1.22 (2007) since. The 2007 and 2011 movements are capital transfers (SNB gold
proceeds; transfer to the DI fund), visible as the only non-zero differences
between change in capital and annual result across all 78 years.

### 2.4 Revenue composition

Insured-person and employer contributions provide 71–88% of revenue
excluding the investment result; public contributions provide 12.5–28.7%. The
public share was lowest in 1963 (12.5%), stepped up to 22.1% in 1964, and rose
again in 1999–2000 (21.9% in 1998 to 26.6% in 2000). It is currently at its series high, 28.7% in 2025. These
steps line up with known financing changes, but those changes are not yet
encoded in the event register and are not asserted here.

## 3. Demographic observations

### 3.1 Population and age structure

Resident population grew from 2.52m (1860) to 4.61m (1948) and 9.13m (2025).

The share aged under 20 fell from about 40% before 1910 to 19.8% in 2025. The
share aged 65+ rose from 5–6% before 1920 to 19.8% in 2025, so the two shares
are equal for the first time in the series.

Threshold sensitivity is substantial and grows over time. In 2025 the older-age
share ranges from 17.5% (67+) to 26.6% (60+), a 9.1-point spread, against 4.3
points in 1860. Any older-age indicator therefore depends materially on its
threshold, and the threshold should be justified for each research question
rather than inherited. The derived file carries all thresholds 60–67 and the
corresponding ratios to the 20–(T−1) population.

### 3.2 Vital rates

- Life expectancy at 65 rose from 9.5 (women) and 9.3 (men) years in 1876 to 23.2
  (women) and 20.7 (men) in 2025. The female–male gap widened to 4.3 years in 1991 and
  has narrowed to 2.5 since. The series' definitions over time are not yet
  documented.
- The total fertility rate fell from above 4 in the 1870s to below 2 by 1932
  (low 1.74 in 1937). It rebounded to 2.68 in 1964, fell below 1.6 by 1976, and reached 1.28 in 2025, its lowest published value.
- Net migration (from 1971) is highly variable, negative in 1975–1978
  and 1996–1997, with peaks of 98,000 (2008) and 139,000 (2023).

## 4. What this does not establish

- Any causal connection between demographic change and the OASI distribution
  result.
- The reason for the post-2000 shift in capital-value changes.
- Real (price-adjusted) growth of any account item; CPI and wage series (E03,
  E04) are not yet captured.
- Whether threshold-based age ratios are relevant to OASI finances at all,
  rather than, for example, contributor and beneficiary counts by legal status.

## 5. Questions opened

1. What explains the post-2000 regime in capital-value changes: valuation
   basis, mandate, allocation or institutional change?
2. What financing and benefit events coincide with each negative
   distribution-result run?
3. Which observable populations map to OASI contributors and beneficiaries? Do
   BSV statistics on insured persons and pensioners exist as series that would
   replace threshold-based proxies?
4. How do nominal account movements look once a documented price or wage
   deflator is available?
