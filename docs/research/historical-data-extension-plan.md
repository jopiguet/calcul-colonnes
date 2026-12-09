# Historical OASI data extension plan

**Status:** Active data acquisition plan; source-inspection tooling added in v0.6.0. The official XLSX remains pending capture.  
**Principle:** extend the observation record without manufacturing continuity or harmonising away historical differences.

## 1. Coverage achieved in v0.5.0

- 2000–2025: existing annual aggregate extract retained.
- 1975–1999: annual aggregate observations transcribed from the compenswiss historical results table.
- 1948–1974: source-published cumulative period aggregate retained in a separate file. It is not annualised or split into invented yearly observations.
- 2021: OASI-specific investment result and return observations added to the partial detailed financial dataset.

The official BFS/FSIO table `je-d-13.04.01.01` is identified as a machine-readable annual source for 1948–2025. Its workbook should be ingested next to recover annual observations before 1975 and to cross-check the compenswiss transcription. The official portal records annual frequency, current prices, CHF millions, publication date 26 May 2026, and OPEN-BY attribution terms.

## 2. Data acquisition workstreams

### Workstream A — annual aggregate history (1948–2025)

1. Download and preserve the original BFS/FSIO XLSX workbook for table `je-d-13.04.01.01`.
2. Record source URL, retrieval date, publisher, table identifier, workbook filename, file size and SHA-256 checksum.
3. Inspect workbook sheets, headers, units, footnotes, missing-value codes and revision notes before extraction.
4. Extract each annual observation into a raw-source staging table without changing labels or values.
5. Compare 1975–2025 with the compenswiss annual series, flagging all discrepancies rather than choosing a preferred value silently.
6. Recover annual observations for 1948–1974 if the workbook supplies them. If not, search the digitised historical AHV annual reports and contemporary social insurance statistical publications.
7. Keep the cumulative compenswiss 1948–1974 aggregate as a separate validation/control record.

### Workstream B — detailed insurance and investment flows

1. Build an inventory of compenswiss annual reports and detailed OASI account pages.
2. Start with years where the reports provide OASI-specific insurance result, allocated investment result, DI-loan interest, investment costs and total result.
3. Extract each reported item with its exact source label, page/section, unit, sign convention, accounting basis and extraction status.
4. Store annual portfolio return percentages separately from CHF investment results.
5. Do not infer investment returns from annual CHF result divided by closing capital.
6. Continue backwards in time only while the source definitions and OASI allocation can be identified. Where definitions change, create a new reporting segment and crosswalk rather than forcing a single continuous series.

### Workstream C — asset positions and portfolio composition

1. Collect opening and closing fund assets, liquidity, receivables, payables and investment positions where published.
2. Capture portfolio scope and allocation method: OASI-specific allocated assets versus consolidated compenswiss portfolios.
3. Recover asset-class allocations, currency exposures, valuation basis and risk/hedging information where available.
4. Keep stock observations (balance-sheet positions) separate from flow observations (income, gains, contributions, costs).
5. Preserve valuation date and whether values are book, market, or another reported basis.

### Workstream D — contextual event record

Create a dated event table for legal changes, contribution-rate changes, benefit reforms, transfers between funds, accounting changes, changes in investment mandate and major institutional reorganisations. Record events as observations with sources; do not encode causal effects at ingestion time.

## 3. Data-management process

Every extracted value must pass through the same pipeline:

1. **Immutable source capture:** retain original PDF/XLSX/HTML snapshot where licensing permits; otherwise preserve URL, retrieval timestamp, checksum where possible, and relevant page/section reference.
2. **Raw transcription:** source labels and values copied without normalisation; one record per source item.
3. **Metadata:** source ID, publisher, publication date, retrieval date, page/section, currency, unit, sign convention, accounting basis, coverage and extraction method.
4. **Curated observation:** parsed numeric value with explicit missingness and quality status. Never overwrite the raw value.
5. **Crosswalk:** optional provisional category plus mapping rationale and version. Keep source labels intact.
6. **Validation:** type/range checks, duplicate checks, arithmetic identities where appropriate, continuity checks only where accounting definitions justify them, and comparison against independent sources.
7. **Discrepancy register:** record conflicting values, rounding residuals, restatements and unexplained differences as issues. Do not silently resolve.
8. **Release:** version data extracts, update source register and extraction manifest, add tests, and record all changes in `CHANGELOG.md`.

## 4. Proposed raw and curated directory structure

```text
data/
  raw/
    bfs/
    bsv/
    compenswiss/
  staging/
    source_transcriptions/
  reference/
    curated_annual_series/
    detailed_financial_flows/
    asset_positions/
    investment_performance/
  metadata/
    sources.csv
    extraction_manifest.csv
    discrepancies.csv
    events.csv
```

The current repository may keep small curated CSVs under `data/reference/`; original reports should not be committed wholesale if they are large or redistribution is restricted. Record immutable URLs and checksums, and preserve local copies in the research archive.

## 5. Historical comparability rules

- No annualising a multi-year aggregate.
- No interpolation of missing accounting observations.
- No assuming the same accounting perimeter across decades.
- No mixing OASI-only values with consolidated AHV/IV/EO compenswiss portfolio values without an explicit allocation bridge.
- No treating an investment result, investment income, return percentage and change in asset value as synonyms.
- No back-calculating portfolio returns from closing capital.
- No using an accounting residual as an unexplained balancing item without recording it.
- Historical series must carry source-defined segments and transition metadata.

## 6. Prioritised next actions

1. Ingest the BFS/FSIO XLSX for 1948–2025 and cross-check 1975–2025.
2. Obtain annual observations for 1948–1974 from that workbook or digitised annual reports.
3. Verify the 2021 detailed OASI row against the full annual report PDF and clarify its 4.94% performance method.
4. Audit the current 2017–2025 detailed series, especially 2024 where accounting-basis differences are visible.
5. Recover the earliest consistent OASI-specific investment-flow and asset-position series.
6. Extend the detailed series backwards by source segment, stopping where definitions cannot be reconciled transparently.

## 7. Definition of completion

The historical extension is not complete merely because every year has a number. It is complete when each observation has traceable provenance, clear units and accounting basis, documented missingness, reproducible extraction, and explicit comparability status.


## 8. v0.6.0 implementation status and immediate hand-off

The official BFS asset page is confirmed and the source register identifies it as
S08. The workbook binary could not be retrieved in the current execution
environment: the portal exposes the XLSX download, but the download endpoint
rejects the available browser fetch path and the execution container has no
outbound DNS/network access. Consequently, this release does **not** claim to
have ingested or inspected the workbook.

Once the XLSX is available locally:

1. Save the unmodified file under `data/raw/bfs/`.
2. Run:

   ```bash
   python scripts/inspect_bfs_ahv_workbook.py \
     data/raw/bfs/je-d-13.04.01.01_1948-2025.xlsx
   ```

3. Review `data/staging/bfs_ahv_workbook/workbook_inventory.json` and every
   worksheet CSV against the original workbook, including footnotes and
   formatting.
4. Define an explicit column/row mapping only after identifying the workbook's
   actual layout. Do not infer the meaning of columns from position alone.
5. Produce a source-faithful raw transcription and then a curated annual
   observation table with source labels, units, missingness and segment tags.
6. Compare the overlapping 1975–2025 observations with S06 and the existing
   2000–2025 extract. Populate `data/metadata/discrepancies.csv` for every
   conflict; do not silently overwrite the existing curated series.
7. Only after review should the annual 1948–1974 observations replace the
   current grouped-period record as the annual source dataset. Retain the
   grouped-period total as a control observation.

The inspector exports worksheet cell values to CSV for review. It does not
preserve all Excel presentation semantics, merged-cell layout, formulas,
comments or footnote formatting. The original workbook remains authoritative
for interpreting the raw worksheet exports.
