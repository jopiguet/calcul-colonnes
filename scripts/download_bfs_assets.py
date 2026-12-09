"""Download official BFS direct assets and record immutable provenance."""
from __future__ import annotations

import argparse
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

import requests

ASSETS = {
    "E01_gdp_long_1948_2025": "https://dam-api.bfs.admin.ch/hub/api/dam/assets/36813457/master",
    "E02_national_accounts_1995_2025": "https://dam-api.bfs.admin.ch/hub/api/dam/assets/36813568/master",
    "E03_wages_prices_1939_2025": "https://dam-api.bfs.admin.ch/hub/api/dam/assets/36506632/master",
    "E04_cpi_1914_2026": "https://dam-api.bfs.admin.ch/hub/api/dam/assets/36970589/master",
    "L01_employment": "https://dam-api.bfs.admin.ch/hub/api/dam/assets/36890711/master",
}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("data/raw/bfs/assets"))
    parser.add_argument("--source", choices=sorted(ASSETS) + ["all"], default="all")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    selected = ASSETS if args.source == "all" else {args.source: ASSETS[args.source]}
    session = requests.Session()
    session.headers["User-Agent"] = "OASI-Sustainability-Research/0.8.0"
    manifest = []
    for source_id, url in selected.items():
        response = session.get(url, timeout=180)
        response.raise_for_status()
        content_type = response.headers.get("Content-Type", "")
        suffix = ".csv" if "csv" in content_type.lower() else (".xlsx" if "spreadsheet" in content_type.lower() or "excel" in content_type.lower() else ".bin")
        path = args.output / f"{source_id}{suffix}"
        path.write_bytes(response.content)
        manifest.append({
            "source_id": source_id, "url": url, "filename": path.name,
            "retrieved_at_utc": datetime.now(timezone.utc).isoformat(),
            "content_type": content_type, "bytes": len(response.content),
            "sha256": hashlib.sha256(response.content).hexdigest(),
        })
        print(source_id, path, len(response.content), content_type)
    (args.output/"download_manifest.json").write_text(
        json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8"
    )


if __name__ == "__main__":
    main()
