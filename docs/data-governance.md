# Data governance and provenance

## Principles

Data harmonisation must not silently impose an explanatory model. Preserve source-native variables and definitions alongside any harmonised representation. Every aggregation, recoding, deflation, normalisation or derived variable must be documented as an analytical choice, with its rationale and alternatives where material.

- Prefer primary statistical and administrative sources.
- Record the original publisher, dataset title, URL or retrieval reference, access date, unit, population, frequency and revision status.
- Preserve raw source files unchanged where licensing permits.
- Store transformations as reproducible code.
- Record all corrections, exclusions, interpolations and definitional breaks.
- Do not silently splice series with different definitions.
- Keep restricted, licensed or personal data out of version control.

## Suggested dataset manifest

Each dataset should have a manifest containing:

| Field | Description |
|---|---|
| `dataset_id` | Stable internal identifier |
| `publisher` | Original data publisher |
| `title` | Dataset or table title |
| `source_url` | Source location |
| `retrieved_at` | Retrieval timestamp |
| `reference_period` | Covered dates |
| `frequency` | Annual, quarterly, monthly, etc. |
| `unit` | CHF, persons, percent, index, etc. |
| `population` | Statistical population / coverage |
| `definition` | Variable definition |
| `revision_status` | Preliminary, revised, final |
| `transformations` | Code or procedure applied |
| `limitations` | Known caveats |

## Initial source families

- Federal Statistical Office (FSO/OFS): population, mortality, fertility, migration, labour market and national accounts.
- Federal Social Insurance Office (FSIO/OFAS): OASI accounts, legislation, administrative statistics and institutional documentation.
- compenswiss: fund assets, allocation, investment performance and annual reports.
- Swiss National Bank (SNB/BNS): macroeconomic and financial series.
- State Secretariat for Economic Affairs (SECO): labour market and economic indicators.

These are source families, not endorsements of their forecasts. Forecast outputs are not empirical observations.
