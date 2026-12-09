import json
import math
from pathlib import Path

import pytest

from scripts.extract_bfs_pxweb import flatten_jsonstat, validate_manifest


@pytest.mark.raw_data
def test_pxweb_manifests_are_complete_and_hash_valid():
    root = Path("data/raw/bfs/pxweb")
    for source_id in ("D01", "D02", "D03", "D04"):
        assert validate_manifest(root / source_id) == []


@pytest.mark.raw_data
def test_pxweb_jsonstat_cell_counts_match_dimensions():
    root = Path("data/raw/bfs/pxweb")
    for source_id in ("D01", "D02", "D03"):
        document = json.loads((root / f"{source_id}_raw.json").read_text())
        assert len(document["value"]) == math.prod(document["size"])
        assert len(flatten_jsonstat(document, source_id)) == math.prod(document["size"])


def test_demographic_curated_files_have_expected_rows():
    import pandas as pd

    expected = {"d01_long.csv": 50298, "d02_long.csv": 5352,
                "d03_long.csv": 5129, "d04_long.csv.gz": 706860}
    root = Path("data/reference/demographic")
    for filename, rows in expected.items():
        frame = pd.read_csv(root / filename)
        assert len(frame) == rows
