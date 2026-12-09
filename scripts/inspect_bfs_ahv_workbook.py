"""Inspect and preserve raw worksheets from the official BFS AHV workbook.

This utility deliberately does not infer a curated schema. It inventories the
workbook, writes each worksheet as a loss-minimising CSV staging extract, and
records the source file checksum. Human-reviewed mapping is a separate step.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pandas as pd


SOURCE_ID = "S08"
TABLE_ID = "je-d-13.04.01.01"
SOURCE_URL = "https://statistik.admin.ch/de/asset/36530134"


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def inspect_workbook(workbook: Path, output_dir: Path) -> dict[str, Any]:
    if not workbook.is_file():
        raise FileNotFoundError(workbook)

    output_dir.mkdir(parents=True, exist_ok=True)
    xls = pd.ExcelFile(workbook, engine="openpyxl")
    sheets: list[dict[str, Any]] = []

    for index, sheet_name in enumerate(xls.sheet_names):
        frame = pd.read_excel(
            workbook, sheet_name=sheet_name, header=None, dtype=object,
            engine="openpyxl",
        )
        safe_name = "".join(
            char if char.isalnum() or char in "-_" else "_" for char in sheet_name
        ).strip("_") or f"sheet_{index + 1}"
        output_path = output_dir / f"sheet_{index + 1:02d}_{safe_name}.csv"
        # Preserve cell positions and source text; no header promotion or numeric coercion.
        frame.to_csv(output_path, index=False, header=False, encoding="utf-8-sig")
        sheets.append({
            "index": index,
            "name": sheet_name,
            "rows": int(frame.shape[0]),
            "columns": int(frame.shape[1]),
            "staging_csv": output_path.name,
        })

    metadata = {
        "source_id": SOURCE_ID,
        "table_id": TABLE_ID,
        "source_url": SOURCE_URL,
        "publisher": "Swiss Federal Statistical Office (BFS), source: Federal Social Insurance Office (FSIO)",
        "workbook_filename": workbook.name,
        "file_size_bytes": workbook.stat().st_size,
        "sha256": sha256_file(workbook),
        "retrieved_at_utc": datetime.now(timezone.utc).isoformat(),
        "extraction_method": "pandas/openpyxl worksheet cell export; no semantic mapping",
        "sheets": sheets,
        "limitations": [
            "Worksheet exports are raw staging extracts, not curated annual observations.",
            "Merged cells, formatting, formulas, footnotes and display metadata may not be fully represented in CSV.",
            "Review the original XLSX alongside staging extracts before mapping values.",
            "No annual values are inferred, interpolated, or harmonised by this utility.",
        ],
    }
    (output_dir / "workbook_inventory.json").write_text(
        json.dumps(metadata, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return metadata


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook", type=Path, help="Downloaded official BFS XLSX")
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("data/staging/bfs_ahv_workbook"),
        help="Raw worksheet staging directory",
    )
    args = parser.parse_args()
    metadata = inspect_workbook(args.workbook, args.output)
    print(json.dumps(metadata, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
