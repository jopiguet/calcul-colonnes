# BFS PXWeb demographic data ingestion

## Scope and capture

Four registered BFS PXWeb tables were supplied as `pxweb.zip` and ingested without modifying their source responses. The original upload is preserved at `data/raw/bfs/pxweb/pxweb_user_upload.zip`; the extracted responses, metadata and manifests are preserved alongside it.

| Source ID | Subject | Annual coverage | Dimensions | Curated cells |
|---|---|---:|---:|---:|
| D01 | Permanent resident population by sex and age | 1860–2025 | Year, sex, age | 50,298 |
| D02 | Live births and fertility indicators | 1803–2025 | Year, indicator | 5,352 |
| D03 | Deaths and mortality indicators | 1803–2025 | Year, indicator | 5,129 |
| D04 | Demographic balance by age | 1971–2025 | Year, citizenship, sex, age, component | 706,860 |

Curated long-form CSVs are in `data/reference/demographic/`. They retain source dimension labels and codes, values, and any PXWeb status field. Missing cells remain null; no interpolation or imputation has been applied.

## Integrity checks

- D01: 1 manifest chunk, SHA-256 and byte-count checks pass.
- D02: all 223 annual chunks pass manifest SHA-256 and byte-count checks. The concatenated chunk values match the separately supplied full response exactly.
- D03: all 223 annual chunks pass manifest SHA-256 and byte-count checks. The concatenated chunk values match the separately supplied full response exactly.
- D04: all 55 annual chunks pass manifest SHA-256 and byte-count checks.
- Every JSON-stat2 response has a value-array length equal to the product of its declared dimension sizes.
- Extracted cell counts: D01 50,298; D02 5,352; D03 5,129; D04 706,860.

## Important interpretation cautions

1. **Overlapping aggregates:** D01 contains total-sex and total-age categories alongside detailed sex and age categories. D04 likewise contains totals alongside detailed citizenship, sex and age categories. These are alternative aggregation levels; do not sum all rows indiscriminately.
2. **Structural blanks:** D02 has 1,920 null cells and D03 has 1,598. These are preserved as supplied. They should not automatically be interpreted as zero or as random missing observations. Their meaning must be assessed indicator by indicator and period by period before constructing annual series.
3. **Metadata labels:** The D01 JSON-stat response label says `1860-2021`, while its table metadata title and year dimension cover 1860–2025. The captured dimension and values include 2022–2025. The discrepancy is recorded; no values have been discarded. It should be checked against the live BFS table description.
4. **Historical comparability:** The long coverage does not establish a homogeneous statistical definition over time. Population estimates span different statistical regimes and source systems. Birth, death and mortality indicators may also have definition, registration, territorial or calculation changes. Those breaks need a separate source-based review before modelling.
5. **Units and definitions:** PXWeb dimension labels and numeric values are retained. The API metadata does not, by itself, justify assuming that every indicator has the same unit or interpretation. Indicator-specific units and definitions must be documented before combining them.
6. **No demographic balancing imposed:** D04 components are preserved as published. No population accounting identity has been forced across components; their precise definitions and treatment of statistical adjustments, changes of population type, citizenship acquisition and gender-register changes require source documentation.
7. **No causal interpretation:** These are descriptive demographic observations. This ingestion does not infer effects on OASI revenue, expenditure or sustainability.

## Reproducibility

Run:

```bash
python scripts/extract_bfs_pxweb.py
```

The script validates manifest chunk counts, file sizes and SHA-256 hashes, validates JSON-stat cell counts, and cross-checks D02/D03 annual chunks against the supplied full responses before writing the curated CSVs.

The source-level ingestion inventory is `data/metadata/pxweb_demographic_ingestion_inventory.csv`.
