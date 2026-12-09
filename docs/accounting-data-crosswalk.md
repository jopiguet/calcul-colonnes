# Historical OASI accounting data and crosswalk

**Status:** Initial source inventory and aggregate historical extract.
**Coverage:** 2000–2025.
**Not yet suitable for calibration:** detailed line-item crosswalk and
accounting transition reconciliation remain outstanding.

## 1. Primary sources

See [`../data/sources.md`](../data/sources.md) for the source register and URLs.

The primary historical series is compenswiss's annual results table. The
detailed income statement is available from compenswiss for 2024 and 2025.
OFAS annual statistics provide an independent official presentation and
highlight the 2025 accounting break.

## 2. Historical extract

`data/reference/oasi_annual_accounts_2000_2025.csv` contains, in CHF millions:

- total revenue;
- total expenditure;
- distribution result;
- financial result;
- annual result;
- closing capital;
- accounting segment and source notes.

The extract is transcribed at the precision shown in the source. It is not
intended to replace original annual reports.

## 3. Critical definition: financial result

The historical summary's `financial_result_mio_chf` is a source-defined
financial result. It must not be interpreted as a pure portfolio return.
Detailed compenswiss accounts show that the financial result can combine
investment result, investment-management costs and interest on the IV
(disability insurance) loan. The underlying components must be stored
separately when detailed accounts are ingested.

## 4. Accounting transition

The 2025 OFAS statistics state that IPSAS was introduced on 1 January 2025
and explicitly warn of a structural break between 2024 and 2025.

compenswiss publishes a recast 2024 comparative series under the new
presentation. It also reports separately adjusted opening capital at
1 January 2024 and 1 January 2025. The 2024 recast closing capital and the
reported 1 January 2025 opening capital are not identical in the summary
table. This difference must be traced to the first-application adjustment
and transition notes; it must not be silently absorbed into an unexplained
balancing item.

Accordingly:
- 2000–2023 are tagged `published_pre_IPSAS_series`;
- 2024 is tagged `IPSAS_recast_comparative`;
- 2025 is tagged `IPSAS_first_reporting_year`.

Do not fit one unbroken trend across these segments without a documented
bridge or sensitivity analysis.

## 5. Aggregate arithmetic checks

At the source's displayed precision:

\[
\text{distribution result} \approx \text{revenue} - \text{expenditure}
\]

\[
\text{annual result} \approx \text{distribution result}
+ \text{financial result}
\]

The approximate sign is intentional: the published figures are rounded to
CHF 0.1 million and may contain small display-rounding differences.

These checks validate transcription arithmetic only. They do not validate
the institutional accounting perimeter or prove that all balance-sheet
movements are captured.

## 6. Next work

1. Obtain and archive the detailed annual reports, retaining original files and
   publication metadata.
2. Extract detailed source line items for contributions, federal transfers,
   tax allocations, benefits and administrative costs.
3. Build a versioned source-to-model crosswalk; never overwrite the source
   labels.
4. Reconcile 2024 pre-transition accounts to the 2024 IPSAS-recast comparative.
5. Explain the 31 December 2024 / 1 January 2025 capital transition.
6. Extend detailed line-item coverage backwards only as far as definitions
   remain traceable.

## 7. Known source-level arithmetic exception

The compenswiss historical summary as transcribed reports for 2005:
revenue CHF 31,875.5m, expenditure CHF 31,327.7m and distribution result
CHF 548.3m. Revenue minus expenditure is CHF 547.8m, leaving a CHF 0.5m
difference, larger than display rounding can explain.

All three published values are retained unchanged in the CSV. The exception
is flagged in `source_notes` and tested explicitly. It must be checked against
the original annual account before the year is used for calibration or
accounting reconciliation.
