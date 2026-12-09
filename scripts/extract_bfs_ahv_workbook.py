"""Extract BFS AHV annual financial observations without silent harmonisation."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import openpyxl
import pandas as pd

ROW_MAP = {
    8: "total_revenue_including_investment_result",
    9: "insured_and_employer_contributions",
    10: "public_contributions",
    11: "federal_contributions",
    12: "vat_and_casino_levies",
    13: "capital_income_as_reported_in_total_revenue",
    14: "other_revenue",
    16: "total_expenditure",
    17: "social_benefits",
    18: "administrative_and_implementation_costs",
    19: "other_expenditure",
    21: "annual_account_result",
    22: "investment_result",
    23: "current_capital_income",
    24: "capital_value_changes",
    25: "distribution_result_without_investment_result",
    27: "change_in_capital",
    29: "closing_capital",
    30: "public_contributions_share_of_expenditure_percent",
}


def extract(workbook: Path, output: Path) -> None:
    wb = openpyxl.load_workbook(workbook, data_only=True)
    core_rows, long_rows, sheets = [], [], []
    for ws in wb.worksheets:
        year_columns = [
            (col, int(ws.cell(5, col).value))
            for col in range(2, ws.max_column + 1)
            if isinstance(ws.cell(5, col).value, (int, float))
        ]
        sheets.append({
            "sheet": ws.title,
            "first_year": min(year for _, year in year_columns),
            "last_year": max(year for _, year in year_columns),
            "year_count": len(year_columns),
            "rows": ws.max_row,
            "columns": ws.max_column,
        })
        for col, year in year_columns:
            row = {"year": year, "source_id": "S08", "source_sheet": ws.title}
            for excel_row, variable in ROW_MAP.items():
                label = ws.cell(excel_row, 1).value
                value = ws.cell(excel_row, col).value
                numeric = isinstance(value, (int, float)) and not isinstance(value, bool)
                row[variable] = float(value) if numeric else ""
                if label is not None:
                    long_rows.append({
                        "year": year,
                        "source_id": "S08",
                        "source_sheet": ws.title,
                        "source_row": excel_row,
                        "source_label_de": str(label).strip(),
                        "variable_code": variable,
                        "raw_value": value,
                        "value": float(value) if numeric else "",
                        "unit": "percent" if excel_row == 30 else (
                            "million CHF, current prices" if numeric else "source marker/non-numeric"
                        ),
                    })
            core_rows.append(row)

    output.mkdir(parents=True, exist_ok=True)
    pd.DataFrame(core_rows).sort_values("year").to_csv(
        output / "bfs_oasi_annual_financial_accounts_1948_2025.csv",
        index=False, encoding="utf-8-sig", float_format="%.12g",
    )
    pd.DataFrame(long_rows).sort_values(["year", "source_row"]).to_csv(
        output / "bfs_oasi_financial_line_items_long_1948_2025.csv",
        index=False, encoding="utf-8-sig", float_format="%.12g",
    )
    digest = hashlib.sha256(workbook.read_bytes()).hexdigest()
    inventory = {
        "source_id": "S08",
        "table_id": "T 13.04.01.01",
        "source_filename": workbook.name,
        "sha256": digest,
        "file_size_bytes": workbook.stat().st_size,
        "sheets": sheets,
        "coverage": "1948-2025",
        "extraction_method": "openpyxl cell extraction; no accounting harmonisation",
        "note": "The original XLSX remains authoritative for formatting and footnotes.",
    }
    (output / "workbook_inventory.json").write_text(
        json.dumps(inventory, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook", type=Path)
    parser.add_argument("--output", type=Path, default=Path("data/reference/bfs_extracted"))
    args = parser.parse_args()
    extract(args.workbook, args.output)


if __name__ == "__main__":
    main()
