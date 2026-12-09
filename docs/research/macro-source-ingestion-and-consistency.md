# Macro source ingestion and consistency (v0.11.0)

**Status:** Source capture, extraction and consistency checks for L01, E01–E04
and three SNB charts (F01). No deflation, splicing, frequency conversion or link
to OASI flows is introduced.
**Code:** `scripts/extract_macro_sources.py`, `scripts/check_macro_consistency.py`
**Outputs:** `data/reference/macro/*.csv`, `data/metadata/macro_capture_manifest.csv`,
`data/metadata/snb_chart_inventory.csv`, `data/metadata/macro_consistency_summary.csv`,
`data/metadata/macro_breaks.csv`

## 1. Capture

The project owner downloaded the files manually on 2026-12-02 and uploaded them
unmodified. The original archive is preserved as
`data/raw/macro_user_upload_2026-12-02.zip`, and each file is stored under
`data/raw/bfs/macro/` or `data/raw/snb/` with its SHA-256 in
`macro_capture_manifest.csv`.

| ID | File | Content | Coverage |
|---|---|---|---|
| L01 | `je-f-03.02.01.01.xlsx` | Employed persons, domestic concept, annual average, thousands | 1900–1941 census points; 1948–2025 annual |
| E01 | `je-e-04.02.01.08.xlsx` | GDP at current prices (CHF m), nominal and real annual change | 1948–2025 |
| E02 | `ts-x-04.02.01.04.csv` | 12 ESA 2010 indicators (ratios, per-head values, growth) | 1995–2025 |
| E03 | `ts-x-03.04.03.02.01.csv` | Nominal and real wage index (1939 = 100) by sex, CPI change | 1942–2025 |
| E04 | `cc-e-05.02.08.xlsx` | CPI on 12 original bases, annual and monthly | annual 1914–2025; monthly 1921-01 to 2026-10 |
| F01 | `rendeidglfzch` | Swiss Confederation spot rates, 2/5/10/20 years, daily | 1988-01-04 to 2026-11-30 |
| F01 | `rendeidgeurch` | Swiss and euro-area 2y/10y spot rates, daily | CH from 1988; euro area from 2004-09-06 |
| F01 | `zimomach` | Target range, SNB policy rate, SARON, daily | 2000-01-03 to 2026-11-30 |

## 2. Source-format issues handled in extraction

- **E01** declares its sheet dimension as `A1` and references a drawing missing
  from the archive. It is read in read-only mode with the dimensions reset.
  Values are unaffected.
- **E03** is malformed CSV: each record is one quoted field with doubled inner
  quotes, and six records leave the CPI field unquoted. Because no field
  contains a comma, removing every quote character and splitting is lossless.
  Each record is checked to have exactly seven fields.
- **E02** carries ESA codes only. The `label_provisional` column holds my
  reading of the codes, marked as provisional. The sector for `B9_R_B1GQ` and
  the price basis of per-head values are not stated.
- **SNB** chart labels carry footnote digits ("SNB policy rate 1", "Target
  range 2"). These are split into `source_footnote_marker`; the footnote texts
  are not part of the export. The two target-range columns keep positional
  names `[1]` and `[2]`. Column [1] is always above column [2], but the file
  does not say which bound each column is.

## 3. Consistency checks

| Check | Relationship | Result |
|---|---|---|
| M01 | E01 nominal change = change of E01 levels | exact |
| M02 | E02 GDP nominal growth = E01 | exact, 1996–2025 |
| M03 | E02 GDP real growth (prices of preceding year) = E01 | exact, 1996–2025 |
| M04 | E03 CPI change = E04 annual-average change, from 1994 | exact, 32 years |
| M10 | E03 CPI change = E04 October year-on-year change, before 1994 | exact 1943–1993; 1942 departs |
| M05 | E04 bases linked at their first year reproduce the 1914 base | within 0.13% |
| M06 | E04 published annual change = change of 1914-base annual index | within 0.1 except 1950, 1953–1955 (≤0.14) |
| M07 | E04 annual index = mean of 12 monthly indices, same base | within 0.1 except 1940, 1973, 1974 (≤0.18) |
| M08 | E03 real change = nominal change deflated by E03 CPI | within 0.15 except six years, 1943–1955 (≤0.22) |
| M09 | Swiss 2y/10y identical in both SNB bond charts | exact, 20,302 date-maturity pairs |

M06–M08 exceedances are a few tenths of a point, confined to the 1940s–1970s,
and consistent with rounding of older published figures. They are registered
as minor discrepancies.

## 4. Findings that change how the data may be used

**E03's CPI column switches convention in 1994 (MB03).** For every year
1943–1993 it equals the published October year-on-year CPI change exactly; for
every year 1994–2025 it equals the annual-average change exactly. The column
label does not change. The difference is material: before 1994 the two
conventions differ by 0.66 points on average and by up to 2.8 points (1948:
E03 0.2% against an annual-average change of 3.0%). E03 real wages are consistent with nominal wages deflated by this
column (M08), so the real wage series inherits the switch. A plausible reading
is that the wage index was historically measured in October, so an October CPI
deflator was used. That is an inference, and BFS documentation should confirm
it. Practical consequence: the E03 CPI column is not a CPI series. Use E04 for
prices and treat E03 real wages as a source-defined construct.

**L01 is not a continuous series from 1900 (MB01, MB02).** It has five census
points (1900–1941), no observations for 1942–1947, estimates for 1948–1960,
unannotated values for 1961–1990, and SPEE from 1991 with a one-hour weekly
minimum (previously six hours). The 1990–1991 change is +5.4%, against a mean
absolute annual change of 1.5% elsewhere; only 1975 (−5.1%) comes close. The
definition effect cannot be separated from genuine change with this table
alone. This resolves the coverage question flagged in v0.8.0.

**The SNB instruments change in 2019 (MB06).** The target range ends on
2019-06-12 and the SNB policy rate starts on 2019-06-13; the two never overlap.
They are different instruments and are kept as separate series. SARON runs
continuously from 2000.

**E01 and E02 agree exactly where they overlap.** E02 adds no GDP level, so the
1948–2025 level series rests on E01 alone, including its pre-1995
retropolation (MB04).

## 5. Not done in this release

- No deflated OASI series. The choice of deflator (CPI annual average, wage
  index, GDP deflator) is a research decision and is deliberately left open.
- No annual aggregation of SNB daily series. Year-end, annual-mean and
  maturity choices each answer different questions.
- No splicing of CPI bases (E04 already provides every base back to its start).

## 6. Open questions

1. BFS confirmation of the E03 CPI convention and of the 1942 value.
2. Basis of L01 1961–1990 (no footnote) and the size of the 1991 definition
   effect.
3. SNB footnote texts for markers 1 and 2 (`zimomach` chart page).
4. ESA labels, sector and price basis for E02 indicators.

## 7. Reproduce

```bash
python scripts/extract_macro_sources.py
python scripts/check_macro_consistency.py
python scripts/build_discrepancy_register.py
pytest tests/test_macro_sources.py
```
