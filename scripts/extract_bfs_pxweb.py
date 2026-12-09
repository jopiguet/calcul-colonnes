"""Extract curated long-form CSVs from captured BFS PXWeb JSON-stat2 responses.

Raw responses are never modified. The script validates download manifests and
writes one long-form CSV per source ID.
"""
from __future__ import annotations

import argparse
import hashlib
import itertools
import json
import math
from pathlib import Path

import pandas as pd


def _load_json(path: Path) -> dict:
    with path.open(encoding="utf-8") as stream:
        return json.load(stream)


def validate_manifest(source_dir: Path) -> list[str]:
    manifest = _load_json(source_dir / "download_manifest.json")
    issues: list[str] = []
    chunks = manifest.get("chunks", [])
    if len(chunks) != manifest.get("chunk_count_expected"):
        issues.append(
            f"chunk count {len(chunks)} != expected "
            f"{manifest.get('chunk_count_expected')}"
        )
    for entry in chunks:
        path = source_dir / entry["filename"]
        if not path.is_file():
            issues.append(f"missing chunk: {entry['filename']}")
            continue
        payload = path.read_bytes()
        if len(payload) != entry["bytes"]:
            issues.append(f"byte count mismatch: {entry['filename']}")
        if hashlib.sha256(payload).hexdigest() != entry["sha256"]:
            issues.append(f"SHA-256 mismatch: {entry['filename']}")
        if entry.get("http_status") != 200:
            issues.append(f"non-200 status: {entry['filename']}")
    return issues


def flatten_jsonstat(document: dict, source_id: str) -> list[dict]:
    dimension_ids = document["id"]
    sizes = document["size"]
    values = document["value"]
    if math.prod(sizes) != len(values):
        raise ValueError(
            f"{source_id}: declared dimensions {sizes} imply "
            f"{math.prod(sizes)} cells, found {len(values)}"
        )

    reverse_indices = {
        dimension_id: {
            index: code
            for code, index in document["dimension"][dimension_id]
            ["category"]["index"].items()
        }
        for dimension_id in dimension_ids
    }
    status = document.get("status")
    rows: list[dict] = []
    for flat_index, indices in enumerate(
        itertools.product(*(range(size) for size in sizes))
    ):
        row: dict = {"source_id": source_id}
        for dimension_id, index in zip(dimension_ids, indices):
            code = reverse_indices[dimension_id][index]
            category = document["dimension"][dimension_id]["category"]
            row[f"{dimension_id}_code"] = code
            row[dimension_id] = category["label"][code]
        row["value"] = values[flat_index]
        row["status"] = (
            status[flat_index] if isinstance(status, list) else None
        )
        rows.append(row)
    return rows


COMPRESSED = {"D04"}  # written as <id>_long.csv.gz


def extract(raw_root: Path, output_dir: Path) -> dict[str, int]:
    output_dir.mkdir(parents=True, exist_ok=True)
    counts: dict[str, int] = {}
    for source_id in ("D01", "D02", "D03", "D04"):
        source_dir = raw_root / source_id
        issues = validate_manifest(source_dir)
        if issues:
            raise ValueError(f"{source_id} manifest errors: {issues[:10]}")

        if source_id in ("D01", "D02", "D03"):
            document = _load_json(raw_root / f"{source_id}_raw.json")
            rows = flatten_jsonstat(document, source_id)
            if source_id in ("D02", "D03"):
                chunk_rows: list[dict] = []
                for entry in _load_json(
                    source_dir / "download_manifest.json"
                )["chunks"]:
                    chunk_rows.extend(
                        flatten_jsonstat(
                            _load_json(source_dir / entry["filename"]),
                            source_id,
                        )
                    )
                if [r["value"] for r in rows] != [
                    r["value"] for r in chunk_rows
                ]:
                    raise ValueError(
                        f"{source_id}: full response and chunks differ"
                    )
        else:
            rows = []
            manifest = _load_json(source_dir / "download_manifest.json")
            for entry in manifest["chunks"]:
                rows.extend(
                    flatten_jsonstat(
                        _load_json(source_dir / entry["filename"]),
                        source_id,
                    )
                )

        frame = pd.DataFrame(rows)
        if source_id in COMPRESSED:
            # Large table: gzip with a fixed timestamp so the file is byte-reproducible
            # and stays well below GitHub's file-size limits without Git LFS.
            frame.to_csv(
                output_dir / f"{source_id.lower()}_long.csv.gz",
                index=False,
                compression={"method": "gzip", "mtime": 0, "compresslevel": 9},
            )
        else:
            frame.to_csv(
                output_dir / f"{source_id.lower()}_long.csv",
                index=False,
            )
        counts[source_id] = len(frame)
    return counts


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--raw-root",
        type=Path,
        default=Path("data/raw/bfs/pxweb"),
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path("data/reference/demographic"),
    )
    args = parser.parse_args()
    print(extract(args.raw_root, args.output_dir))


if __name__ == "__main__":
    main()
