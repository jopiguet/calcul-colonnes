# BFS/FSIO annual AHV financial workbook: extraction and reconciliation

## Source and capture

Source S08 is the BFS/FSIO workbook `je-d-13.04.01.01.xlsx`, table
T 13.04.01.01, *Alters- und Hinterlassenenversicherung (AHV): Finanzen der AHV*.
It reports current prices in millions of CHF. The uploaded original is preserved
unchanged under `data/raw/bfs/`; its SHA-256 and workbook inventory are recorded
in `data/staging/bfs_ahv_workbook/workbook_inventory.json`.

The six sheets cover 1948–1979, 1980–1989, 1990–1999, 2000–2009,
2010–2019 and 2020–2025. The extraction contains 78 unique annual observations.
The source-native annual table is `data/reference/oasi_annual_accounts_1948_2025_bfs.csv`.
The source-labelled long table is
`data/reference/bfs_oasi_financial_line_items_long_1948_2025.csv`.

## Crosswalk

The workbook's German labels are retained in the long table. The principal
crosswalk is:

| Workbook row | German label | Interpretation retained in dataset |
|---:|---|---|
| 8 | Total Einnahmen | Total revenue including the investment result |
| 9 | Beiträge Versicherte und Arbeitgebende | Insured-person and employer contributions |
| 10 | Beiträge öffentliche Hand | Public contributions |
| 13 | Kapitalertrag | Investment result, also reported in row 22 |
| 16 | Total Ausgaben | Total expenditure |
| 21 | Rechnungssaldo | Annual account result |
| 22 | Anlageergebnis | Investment result |
| 23 | Laufender Kapitalertrag | Current capital income |
| 24 | Kapitalwertänderungen | Capital-value changes |
| 25 | Umlageergebnis (Saldo ohne Anlageergebnis) | Distribution result excluding investment result |
| 27 | Veränderung des Kapitals | Change in capital |
| 29 | Kapital | Closing capital |

For comparison with the older aggregate series, non-investment revenue is
calculated as workbook row 8 minus row 22. This is a derived crosswalk, not a
replacement of the source-native row 8 value. Rows 13 and 22 carry the same
investment-result value in this workbook.

## Internal accounting checks

Across all 78 years, the identity

`Rechnungssaldo = Anlageergebnis + Umlageergebnis`

holds to floating-point precision (maximum absolute residual approximately
7e-12 million CHF).

The difference between `Veränderung des Kapitals` and `Rechnungssaldo` is not
always zero. In 2007 it reflects the approximately CHF 7,038m SNB gold-sale
transfer; in 2011 it reflects the CHF 5,000m transfer to the disability
insurance fund. These are stock-flow events, not investment returns. The
workbook itself notes both transfers.

## Cross-source reconciliation, 1975–2025

The workbook was compared with the earlier compenswiss-derived 1975–1999 and
2000–2025 tables. Most overlapping observations agree within source rounding.
The complete variable-by-variable comparison is in
`data/metadata/bfs_cross_source_reconciliation_1975_2025.csv`.

Material differences requiring investigation:

- **2005 expenditure:** BFS workbook CHF 31,327.153m versus prior source
  CHF 31,327.7m (difference -CHF 0.547m). This is in addition to the previously
  flagged CHF 0.5m discrepancy in the older published distribution-result
  arithmetic. Preserve both values pending original annual-account review.
- **2024:** six core fields differ materially. The BFS workbook reports
  non-investment revenue CHF 53,718.683m, expenditure CHF 50,941.027m,
  distribution result CHF 2,777.656m, investment result CHF 2,774.970m,
  annual result CHF 5,552.626m and closing capital CHF 55,444.471m. The earlier
  2024 IPSAS-recast series reports CHF 53,846.5m, CHF 50,917.6m,
  CHF 2,928.9m, CHF 2,703.3m, CHF 5,632.2m and CHF 55,968.0m respectively.
  These are not interchangeable. The 2024 bridge remains unresolved; neither
  source is silently overwritten.

## 1948–1974 control against compenswiss period aggregate

The annual BFS observations have now replaced the data gap for 1948–1974 in the
BFS source-specific annual table. The older 1948–1974 compenswiss cumulative
row remains as an independent control record and is not annualised.

The annual BFS sum and compenswiss cumulative total agree for annual result and
1974 closing capital to approximately CHF 0.009m. They differ for expenditure
(-CHF 59.217m), distribution result (+CHF 1.571m) and investment result
(-CHF 1.580m). Revenue also differs materially: the older cumulative revenue
figure does not map cleanly to either the BFS total-revenue measure or the
derived non-investment revenue measure. The exact reconciliation is in
`data/metadata/bfs_early_period_control_1948_1974.csv`.

This is a real source-definition/reconciliation issue, not a reason to force
the series to agree. The grouped-period control remains intact until its
underlying definition and construction can be recovered.

## Consequence for the fund analysis

The workbook provides annual observations of current capital income and
capital-value changes from 1948 onward. It therefore makes it possible to
describe the investment contribution separately from the distribution result.
It does **not** by itself provide a consistent annual investment-return rate:
the return denominator, intra-year asset exposure, allocation conventions and
portfolio scope still need to be established. In particular, do not divide
the investment result by year-end capital and call the result a portfolio
return.

The next research task is to recover annual opening/closing asset positions,
OASI-specific investment allocation methodology, and the 2024 accounting
bridge. The current extraction is descriptive and does not infer causality or
project future returns.


## Reproducing the extraction

From the repository root, run:

```bash
python scripts/extract_bfs_ahv_workbook.py \
  data/raw/bfs/je-d-13.04.01.01.xlsx \
  --output data/reference/bfs_extracted
```

The script recreates the source-native wide table, the source-labelled long
table, and a workbook inventory with the source checksum. The committed
curated outputs in `data/reference/` are the reviewed extraction used in this
release; the script does not perform cross-source reconciliation or overwrite
older datasets.
