"""Shared pytest configuration.

Tests marked ``raw_data`` read the immutable source captures under ``data/raw``.
Those files are stored with Git LFS. When they are absent, or present only as LFS
pointer files (a checkout without ``git lfs pull``), the tests are skipped with an
explicit reason instead of failing on a missing file.

Set ``REQUIRE_RAW_DATA=1`` to turn those skips into failures. The CI raw-data job
does this, so integrity checks cannot pass silently by being skipped.
"""

from __future__ import annotations

import os
from pathlib import Path

import pytest

RAW = Path(__file__).resolve().parents[1] / "data" / "raw"
# One representative capture per source family; if these are real files the raw
# store has been fetched.
SENTINELS = (
    RAW / "bfs" / "je-d-13.04.01.01.xlsx",
    RAW / "bfs" / "pxweb" / "D01_raw.json",
    RAW / "bfs" / "macro" / "je-f-03.02.01.01.xlsx",
    RAW / "bsv" / "AHV_AVS_2.xlsx",
)
LFS_POINTER_PREFIX = b"version https://git-lfs.github.com/spec/"


def _is_real_file(path: Path) -> bool:
    if not path.is_file():
        return False
    with path.open("rb") as stream:
        return not stream.read(len(LFS_POINTER_PREFIX)).startswith(LFS_POINTER_PREFIX)


def raw_data_status() -> tuple[bool, str]:
    missing = [p for p in SENTINELS if not _is_real_file(p)]
    if not missing:
        return True, ""
    names = ", ".join(str(p.relative_to(RAW.parents[1])) for p in missing)
    return False, f"raw captures not available ({names}); run `git lfs pull`"


def pytest_configure(config: pytest.Config) -> None:
    config.addinivalue_line(
        "markers", "raw_data: test reads source captures under data/raw (Git LFS)")


def pytest_collection_modifyitems(config: pytest.Config,
                                  items: list[pytest.Item]) -> None:
    available, reason = raw_data_status()
    if available:
        return
    if os.environ.get("REQUIRE_RAW_DATA") == "1":
        raise pytest.UsageError(f"REQUIRE_RAW_DATA=1 but {reason}")
    skip = pytest.mark.skip(reason=reason)
    for item in items:
        if "raw_data" in item.keywords:
            item.add_marker(skip)
