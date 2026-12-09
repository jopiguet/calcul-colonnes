# OASI contributors, pensioners, parameters and event register (v0.12.0)

**Status:** Source capture, extraction, cross-source checks and a sourced event
register. Descriptive only; no model, causal attribution or projection.
**Code:** `scripts/extract_bsv_sources.py`, `scripts/build_event_register.py`,
`scripts/check_oasi_system_consistency.py`, `analysis/exploratory/describe_oasi_system.py`
**Registers:** `data/metadata/bsv_source_register.csv`, `data/metadata/events.csv`,
`data/metadata/oasi_system_breaks.csv`, `data/metadata/oasi_system_consistency_summary.csv`

## 1. What was added

| ID | Content | Coverage |
|---|---|---|
| B01 | SVS AHV 2: finances in detail, line items | 1948–2025, plus IPSAS-restated 2024 |
| B02 | SVS AHV 3: insured, contributors, pensioners, average pensions | 1948–2025 (gaps) |
| B03 | SVS AHV 4: reference ages | 1948–2028 (2026–2028 legislated) |
| B04 | SVS AHV 5.1: pension amounts | 1948–2026 |
| B05 | SVS AHV 5.2: contribution parameters | 1948–2026 |
| B06 | Pensions, totals and averages by type and residence | 1948–2025 |
| B07 | SVS VW 2: population structure and quotients | 1970–2025 observed; to 2045 scenario |
| R01 | PXWeb: pensions by type, residence, nationality, sex | 2001–2025 |
| R02 | PXWeb: old-age pensions in Switzerland by age 65+ | 2001–2025 |
| K01–K04 | Chronology of revisions; contribution-rate history; AHV-Statistik 2025; 1997 parliamentary audit of fund investments | documents |

## 2. Extraction design

The SVS workbooks share a layout (French label, German label, a row of period
headers, derived growth columns) but differ in label columns, block structure
and header formats. Extraction therefore has two layers:

1. **Cell layer** (`data/reference/bsv/bsv_cells_long.csv`): every value cell with
   sheet, row, column, table title, block, French and German labels, nearby
   section labels, footnote references, period label, year, period type and
   marker, the raw string, the parsed value and a flag.
2. **Curated layer** (`data/reference/oasi_system/oasi_system_series_long.csv`): 19
   series built only through an explicit crosswalk. Each mapped row's German label
   is asserted, so a layout change fails instead of shifting silently.

Format traps handled explicitly, each covered by a test:

- `–` (not applicable) and `…`/`...` (not available) stay distinct; neither becomes 0.
- Year headers carry `*` markers (`1980*`) and, in B01, a run-in footnote digit
  (`20259` = 2025, note 9). Both are parsed as years with a separate marker.
- B01 has a period column `1.1.2025`, typed `opening_balance`. It holds a full
  IPSAS restatement of 2024, not only a capital figure (§4.1).
- An amounts row (non-employed contributions 2000–8400) resembles a year header
  and is rejected by the header rules.
- Age ranges for early and deferred retirement (`63/64`, `65.25–69.25`) are kept as
  `range_text`; two Excel `#REF!` cells as `spreadsheet_error`.
- Periods after 2025 are flagged. B03 reference ages 2026–2028 are a legislated
  schedule. B07 values after 2025 are scenario A-00-2025, an official projection,
  and are excluded from curated series (ADR 0001).

## 3. Consistency checks

| Check | Relationship | Result |
|---|---|---|
| Y01 | B01 line items vs S08 BFS workbook, 8 variables, 1948–2025 | identical except 2001 investment split (±21.7m, total equal) |
| Y02 | B01 identities (distribution, annual result) | exact |
| Y03 | B01 capital change = annual result | exact except 2007 and 2011 transfers; 2025 closes exactly from the IPSAS opening balance |
| Y04 | B01 IPSAS-restated 2024 vs S01 compenswiss recast 2024 | revenue, expenditure, distribution within 0.1; investment +29.1, annual result +29.1, capital −53.7 |
| Y05 | B02 women + men = all, old-age pensions in Switzerland | exact |
| Y06 | B02 vs B06 old-age beneficiaries in Switzerland by sex, 1948–2025 | exact |
| Y07 | R01 vs B06 counts by residence, type and sex, 2001–2025 | exact, 675 cells |
| Y08 | R01 additivity over residence, nationality, sex | within rounding (max 1) |
| Y09 | R01 mean = sum/count within rounding | all 5,374 cells |
| Y10 | R02 age total = sum of ages 65–100+ | within rounding |
| Y11 | B07 population vs D01 | 19–26 thousand lower 1970–1996; identical 1997–2025 |
| Y12 | Derived parameter changes have a chronology event | all 17 matched |

## 4. Findings

### 4.1 The 2024 accounting bridge is mostly resolved (OB01, OB02)

B01 publishes 2024 twice: on the old basis (identical to S08) and, in the column
labelled `1.1.2025`, as an IPSAS restatement. The restatement reproduces the
compenswiss recast 2024 (S01) for revenue, expenditure and distribution result.
The six "material discrepancies" registered for 2024 in v0.7.0 are therefore
differences of accounting basis, not data errors, and are now classed as such in
the discrepancy register.

Two residuals remain between BSV's IPSAS view and compenswiss: the investment
result (+29.1m in BSV) and capital (−53.7m). The capital residual equals the
opening adjustment compenswiss reports for 1.1.2025. BSV appears to fold it into
the restated 2024 closing balance, whereas compenswiss books it at the start of
2025. With BSV's restated opening balance, 2025 capital change equals the 2025
annual result exactly.

### 4.2 Contributors exist as a series, with unlabelled estimate years (OB03)

B02 gives contributors and insured persons from 1948, with gaps in 1949–1959. The
published precision changes in ways the source does not label:

- integer thousands in 1948, 1950 and 1955;
- person-level counts in most of 1981–2022;
- full floating-point values in 1960–1980, 1983–1989, 1998 and 2023–2025.

AHV-Statistik 2025 dates contributor data from individual accounts to 2023 (K03
p.6), so 2024–2025 at least are likely estimates. Treat this as a quality
attribute until BSV confirms it.

Old-age pension beneficiaries per 100 contributors (published counts; residents
abroad included):

| Year | 1948 | 1960 | 1980 | 1990 | 2000 | 2010 | 2020 | 2025 |
|---|---|---|---|---|---|---|---|---|
| Ratio | 10.3 | 23.2 | 29.7 | 28.6 | 33.3 | 37.7 | 41.8 | 42.7 |

The ratio rose to the late 1970s, held roughly level through the 1980s while
contributors grew quickly, and has risen since 1991. This is a ratio of published
counts, not a financing ratio: contributions depend on earnings and rates, and
pensions are not persons.

### 4.3 Pensions to persons under 65 track the reference age (OB04)

R02 covers ages 65 and over only. R01 minus R02 gives old-age pensions in
Switzerland paid to persons under 65. For women this fell from 76,004 (2004) to
53,551 (2005), when the women's reference age rose from 63 to 64, and from 46,038
(2024) to 38,112 (2025) with the first AHV 21 step. A further drop from about
55,000 (2010) to 45,000 (2011) has no reference-age change in the register and is
an open question. For men, all such pensions are early drawings; they rose from
2,864 (2001) to about 7,300.

### 4.4 Event register

`data/metadata/events.csv` now has 45 sourced events:

- 28 transcribed from the chronology (K01), the 1997 audit (K04), AHV-Statistik
  2025 (K03) and the BFS workbook, each with a page reference;
- 17 derived automatically from changes in the reference-age (B03) and
  contribution-rate (B05) tables.

Every derived change matches a chronology entry (check Y12). Examples: the
women's reference-age steps of 1957, 1964, 2001 and 2005; contribution-rate
increases in 1969, 1973, 1975 and 2020.

### 4.5 A concrete lead on the investment-result regime (K04)

The 1997 parliamentary audit documents the transition behind the post-2000
change in capital-value changes identified in v0.10.0:

- **1996:** about 60% of long-term investments were direct loans, mostly to
  public bodies, and the rest was in non-tradable or illiquid paper (PDF p.15).
- **1 January 1997:** the revised Art. 108 AHVG allowed limited Swiss equity
  holdings for the first time (p.13).
- **Mid-1997:** the first CHF 500m in Swiss equities and CHF 500m in
  foreign-currency bonds were placed with external managers, with about CHF 6bn
  planned (p.16).

A portfolio of non-traded loans produces few valuation changes; a market-valued
portfolio does. The hypothesis is that the regime shift reflects this change in
asset composition and valuation. It is now testable against compenswiss annual
reports for 1997–2005, which are not yet captured.

## 5. Open questions

1. Footnote texts for B01 notes 8 and 9 and for the `*` year markers (in the SVS
   publication PDF, not the XLSX).
2. Which contributor years are estimates (OB03).
3. The 2011 drop in pensions to women under 65.
4. The population vintage BSV used for 1970–1996 (OB05).
5. The 29.1m investment-result difference between BSV's IPSAS restatement and
   compenswiss for 2024.
6. compenswiss annual reports 1997–2005, to test §4.5.

## 6. Reproduce

```bash
python scripts/extract_bsv_sources.py
python scripts/build_event_register.py
python scripts/check_oasi_system_consistency.py
python scripts/build_discrepancy_register.py
python analysis/exploratory/describe_oasi_system.py
```
