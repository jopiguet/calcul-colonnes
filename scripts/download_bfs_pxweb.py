"""Download BFS PXWeb tables in small, auditable chunks.

The script first retrieves table metadata, identifies a year dimension, and
splits the data query by year to avoid oversized all-years requests. Each
JSON-stat2 response is saved independently. No data are silently merged or
harmonised.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import requests

TABLES = {
    "D01": "https://www.pxweb.bfs.admin.ch/api/v1/en/px-x-0102030000_101/px-x-0102030000_101.px",
    "D02": "https://www.pxweb.bfs.admin.ch/api/v1/en/px-x-0102020204_111/px-x-0102020204_111.px",
    "D03": "https://www.pxweb.bfs.admin.ch/api/v1/en/px-x-0102020206_111/px-x-0102020206_111.px",
    "D04": "https://www.pxweb.bfs.admin.ch/api/v1/en/px-x-0102020000_103/px-x-0102020000_103.px",
    # OASI pensions (BSV data published via BFS PXWeb); German only (English returns
    # HTTP 400). Captured 2026-12-02 under the labels BFS9 / BFS10.
    "R01": "https://www.pxweb.bfs.admin.ch/api/v1/de/px-x-1305000000_101/px-x-1305000000_101.px",
    "R02": "https://www.pxweb.bfs.admin.ch/api/v1/de/px-x-1305000000_103/px-x-1305000000_103.px",
    # FSO population scenarios 2025-2055: population and movements by scenario-variant,
    # nationality, sex and age (stage E, ADR 0006: dated demographic information).
    "S01": "https://www.pxweb.bfs.admin.ch/api/v1/de/px-x-0104000000_102/px-x-0104000000_102.px",
}

#: Optional value filters: (regex on the variable text, regex on the value text).
#: S01 keeps only the three basic scenarios A-00, B-00 and C-00 of 2025 (16 variants
#: in the table would exceed the cell limit per request).
FILTERS = {
    "S01": [(r"(?i)szenario|sc[ée]nario", r"[ABC]-00-2025")],
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def is_year_value(value: Any) -> bool:
    return bool(re.fullmatch(r"(18|19|20|21)\d{2}", str(value).strip()))


def find_year_dimension(variables: list[dict[str, Any]]) -> dict[str, Any] | None:
    """Identify a dimension whose values are predominantly four-digit years."""
    candidates = []
    for variable in variables:
        values = variable.get("values", [])
        if len(values) < 10:
            continue
        year_count = sum(is_year_value(value) for value in values)
        fraction = year_count / len(values)
        code_text = f"{variable.get('code', '')} {variable.get('text', '')}".lower()
        if fraction >= 0.8:
            # Prefer an explicit year-named dimension if several candidates match.
            score = fraction + (1.0 if any(x in code_text for x in ("jahr", "year", "annee", "anno")) else 0.0)
            candidates.append((score, variable))
    return max(candidates, key=lambda item: item[0])[1] if candidates else None


def request_json(
    session: requests.Session,
    method: str,
    url: str,
    *,
    payload: dict[str, Any] | None = None,
    timeout: int = 180,
    retries: int = 3,
) -> requests.Response:
    for attempt in range(retries):
        response = session.request(method, url, json=payload, timeout=timeout)
        if response.status_code in (429, 500, 502, 503, 504) and attempt < retries - 1:
            retry_after = response.headers.get("Retry-After")
            delay = float(retry_after) if retry_after and retry_after.isdigit() else 2 ** attempt * 3
            time.sleep(delay)
            continue
        if not response.ok:
            body = response.text[:3000].replace("\n", " ")
            raise requests.HTTPError(
                f"{method} {url} returned HTTP {response.status_code}. "
                f"Response body (first 3000 chars): {body}",
                response=response,
            )
        return response
    raise RuntimeError("Request retry loop ended unexpectedly")


def fetch_table(
    source_id: str,
    endpoint: str,
    output: Path,
    year_chunk_size: int = 1,
    delay: float = 1.0,
) -> None:
    table_dir = output / source_id
    table_dir.mkdir(parents=True, exist_ok=True)
    session = requests.Session()
    session.headers.update({
        "User-Agent": "OASI-Sustainability-Research/0.12.0 (research data acquisition)",
        "Accept": "application/json",
    })

    metadata_response = request_json(session, "GET", endpoint, timeout=60)
    metadata = metadata_response.json()
    (table_dir / "table_metadata.json").write_text(
        json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    variables = metadata.get("variables", [])
    year_dimension = find_year_dimension(variables)
    if year_dimension is None:
        year_chunks = [None]
    else:
        years = [str(value) for value in year_dimension["values"]]
        year_chunks = [
            years[i:i + year_chunk_size]
            for i in range(0, len(years), year_chunk_size)
        ]

    manifest = {
        "source_id": source_id,
        "endpoint": endpoint,
        "table_title": metadata.get("title"),
        "retrieved_at_utc": datetime.now(timezone.utc).isoformat(),
        "year_dimension_code": year_dimension.get("code") if year_dimension else None,
        "year_chunk_size": year_chunk_size,
        "chunk_count_expected": len(year_chunks),
        "chunks": [],
        "metadata_sha256": hashlib.sha256(
            (table_dir / "table_metadata.json").read_bytes()
        ).hexdigest(),
    }

    for index, years_in_chunk in enumerate(year_chunks, start=1):
        query = []
        for variable in variables:
            values = variable.get("values", [])
            if year_dimension and variable["code"] == year_dimension["code"]:
                selected_values = years_in_chunk
            else:
                selected_values = values
                for var_re, val_re in FILTERS.get(source_id, []):
                    if re.search(var_re, variable.get("text", "")):
                        texts = variable.get("valueTexts", values)
                        selected_values = [v for v, t in zip(values, texts, strict=True)
                                           if re.search(val_re, t)]
                        if not selected_values:
                            raise SystemExit(
                                f"{source_id}: filter {val_re!r} matched no value of "
                                f"{variable.get('text')!r}: {texts}")
            query.append({
                "code": variable["code"],
                "selection": {"filter": "item", "values": selected_values},
            })

        payload = {"query": query, "response": {"format": "json-stat2"}}
        response = request_json(session, "POST", endpoint, payload=payload)
        raw_name = f"chunk_{index:04d}.json"
        raw_path = table_dir / raw_name
        raw_path.write_bytes(response.content)
        manifest["chunks"].append({
            "chunk_index": index,
            "years": years_in_chunk,
            "filename": raw_name,
            "http_status": response.status_code,
            "content_type": response.headers.get("Content-Type"),
            "bytes": len(response.content),
            "sha256": sha256(raw_path),
        })
        print(f"{source_id}: saved {raw_name} ({len(response.content):,} bytes)")
        if delay:
            time.sleep(delay)

    manifest["completed_at_utc"] = datetime.now(timezone.utc).isoformat()
    (table_dir / "download_manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", choices=sorted(TABLES) + ["all"], default="all")
    parser.add_argument("--output", type=Path, default=Path("data/raw/bfs/pxweb"))
    parser.add_argument(
        "--year-chunk-size", type=int, default=1,
        help="Number of years per POST; default 1 for high-dimensional tables",
    )
    parser.add_argument("--delay", type=float, default=1.0)
    args = parser.parse_args()
    if args.year_chunk_size < 1:
        parser.error("--year-chunk-size must be at least 1")
    selected = TABLES if args.source == "all" else {args.source: TABLES[args.source]}
    for source_id, endpoint in selected.items():
        try:
            fetch_table(
                source_id, endpoint, args.output,
                year_chunk_size=args.year_chunk_size, delay=args.delay,
            )
        except requests.HTTPError as error:
            print(f"FAILED {source_id}: {error}", file=sys.stderr)
            raise


if __name__ == "__main__":
    main()
