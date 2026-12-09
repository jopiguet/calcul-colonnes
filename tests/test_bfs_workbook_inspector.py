from pathlib import Path

import pandas as pd

from scripts.inspect_bfs_ahv_workbook import inspect_workbook, sha256_file


def test_inspector_exports_raw_sheet_values(tmp_path: Path) -> None:
    workbook = tmp_path / "synthetic.xlsx"
    with pd.ExcelWriter(workbook, engine="openpyxl") as writer:
        pd.DataFrame([["Year", "Value"], [1948, 12.5]]).to_excel(
            writer, sheet_name="AHV data", index=False, header=False
        )
    output = tmp_path / "staging"
    metadata = inspect_workbook(workbook, output)

    assert metadata["table_id"] == "je-d-13.04.01.01"
    assert metadata["sha256"] == sha256_file(workbook)
    assert metadata["sheets"][0]["name"] == "AHV data"
    exported = pd.read_csv(output / "sheet_01_AHV_data.csv", header=None)
    assert str(exported.iloc[1, 0]) == "1948"
    assert str(exported.iloc[1, 1]) == "12.5"
    assert (output / "workbook_inventory.json").is_file()
