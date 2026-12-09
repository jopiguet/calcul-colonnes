import csv
import json
from pathlib import Path


def test_demographic_macro_source_register_and_pxweb_endpoints() -> None:
    root = Path(__file__).resolve().parents[1]
    register = list(csv.DictReader(
        (root / "data/metadata/macro_demographic_source_register.csv").open(encoding="utf-8")
    ))
    ids = {row["source_id"] for row in register}
    assert {"D01", "D02", "D03", "D04", "L01", "E01", "E02", "E03", "E04", "F01"} <= ids

    endpoints = json.loads(
        (root / "data/metadata/pxweb_endpoints.json").read_text(encoding="utf-8")
    )
    assert set(endpoints) == {"D01", "D02", "D03", "D04"}
    assert "pxweb.bfs.admin.ch/api/v1" in endpoints["D03"]["endpoint"]
    assert "pxweb.bfs.admin.ch/api/v1" in endpoints["D04"]["endpoint"]
