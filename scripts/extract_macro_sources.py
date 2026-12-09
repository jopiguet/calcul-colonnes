"""Extract curated long tables from the captured BFS and SNB macro sources.

Run from the repository root:

    python scripts/extract_macro_sources.py

Inputs (unmodified user-supplied captures, 2026-12-02):

    data/raw/bfs/macro/je-f-03.02.01.01.xlsx   L01 employment
    data/raw/bfs/macro/je-e-04.02.01.08.xlsx   E01 GDP long series
    data/raw/bfs/macro/ts-x-04.02.01.04.csv    E02 main national-accounts indicators
    data/raw/bfs/macro/ts-x-03.04.03.02.01.csv E03 nominal/real wages and CPI change
    data/raw/bfs/macro/cc-e-05.02.08.xlsx      E04 CPI, all original bases
    data/raw/snb/snb-chart-data-*.xlsx         F01 SNB chart exports

Outputs go to data/reference/macro/ plus data/metadata/macro_capture_manifest.csv.
Source labels, codes, status flags and footnote markers are retained. No series
is spliced, rebased, deflated, interpolated or aggregated to another frequency.
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import re
import warnings
from pathlib import Path

import openpyxl
import pandas as pd

RAW_BFS = Path("data/raw/bfs/macro")
RAW_SNB = Path("data/raw/snb")
OUT = Path("data/reference/macro")
META = Path("data/metadata")
CAPTURED_AT = "2026-12-02"

SOURCE_FILES = {
    "L01": RAW_BFS / "je-f-03.02.01.01.xlsx",
    "E01": RAW_BFS / "je-e-04.02.01.08.xlsx",
    "E02": RAW_BFS / "ts-x-04.02.01.04.csv",
    "E03": RAW_BFS / "ts-x-03.04.03.02.01.csv",
    "E04": RAW_BFS / "cc-e-05.02.08.xlsx",
}

# L01 footnotes, transcribed from the workbook (French original retained in the
# research note). Note 1 is attached to the table title and applies from 1991.
L01_NOTES = {
    "2)": "Source: population census",
    "3)": "Estimate",
    "4)": "1991-2009 adjusted for the 2010-2016 SAKE/ESPA weighting revision",
    "5)": "IESS framework definition applied early to Q2-Q4 2020",
}

# E02 classification codes are ESA 2010 codes. The descriptions below are
# provisional readings of the codes; the CSV itself carries no labels.
E02_CODE_LABELS = {
    "B1GQ": "Gross domestic product",
    "P3_P51G": "Final consumption expenditure plus gross fixed capital formation",
    "B9_R_B1GQ": "Net lending/borrowing as share of GDP (sector not stated)",
    "B8G_R_B6G_D8": "Gross saving as share of disposable income plus D8 (households)",
    "D8_R_B6G_D8": "Adjustment for pension entitlements (D8) as share of B6G+D8",
    "B8GXD8_R_B6G_D8": "Gross saving excluding D8 as share of B6G+D8",
    "B8G_R_B5N": "Gross saving as share of net national income",
    "P3_R_H": "Final consumption expenditure per head",
    "P4_R_H": "Actual final consumption per head",
    "B6G_R_H": "Gross disposable income per head",
    "B7G_R_H": "Adjusted gross disposable income per head",
    "B11_R_B1GQ": "External balance of goods and services as share of GDP",
}
E02_UNITS = {
    "SHARE": "percent",
    "PCAP": "CHF per head (current prices; unverified)",
    "AC": "annual change, percent, current prices",
    "ACPP": "annual change, percent, prices of preceding year",
}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def _rows(path: Path, sheet: str | None = None) -> list[tuple]:
    """Read worksheet values robustly.

    read_only mode avoids a broken drawing relationship in je-e-04.02.01.08.xlsx;
    reset_dimensions() is required because that sheet declares dimension A1.
    """
    with warnings.catch_warnings():
        # SNB exports lack a default style; harmless for value extraction.
        warnings.filterwarnings("ignore", message="Workbook contains no default style")
        wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    ws = wb[sheet] if sheet else wb.worksheets[0]
    ws.reset_dimensions()
    rows = list(ws.iter_rows(values_only=True))
    wb.close()
    return rows


def _num(value: object) -> float | None:
    if value is None or value == "" or value == "...":
        return None
    return float(value)  # type: ignore[arg-type]


# ---------------------------------------------------------------- L01


def extract_l01(path: Path = SOURCE_FILES["L01"]) -> pd.DataFrame:
    records = []
    for row in _rows(path, "T 03.02.01.01"):
        cells = [c for c in row if c is not None]
        if not cells or not isinstance(cells[0], int):
            continue
        year, value = cells[0], float(cells[1])
        note = str(cells[2]).strip() if len(cells) > 2 else ""
        if year <= 1941:
            regime = "census_decadal"
        elif year <= 1990:
            regime = "pre_SPEE_min_6h_per_week"
        else:
            regime = "SPEE_min_1h_per_week"
        records.append({
            "source_id": "L01", "year": year, "employed_thousands": value,
            "source_note": note, "source_note_text": L01_NOTES.get(note, ""),
            "definition_regime": regime,
        })
    return pd.DataFrame(records)


# ---------------------------------------------------------------- E01


def extract_e01(path: Path = SOURCE_FILES["E01"]) -> pd.DataFrame:
    rows = _rows(path)
    header = next(r for r in rows if len(r) > 1 and r[1] and "GDP at current prices" in str(r[1]))
    if not str(header[1]).startswith("GDP at current prices, in million francs"):
        raise ValueError("unexpected E01 header layout")
    records = []
    for row in rows:
        if row and isinstance(row[0], int):
            records.append({
                "source_id": "E01", "year": row[0],
                "gdp_current_prices_mio_chf": _num(row[1]),
                "gdp_current_prices_change_pct": _num(row[2]),
                "gdp_prices_of_preceding_year_change_pct": _num(row[3]),
                "retropolated_pre_1995": row[0] < 1995,
            })
    return pd.DataFrame(records)


# ---------------------------------------------------------------- E02


def extract_e02(path: Path = SOURCE_FILES["E02"]) -> pd.DataFrame:
    raw = pd.read_csv(path, encoding="utf-8-sig", dtype={"PERIOD": int})
    unknown = set(raw["CLASSIFICATION"]) - set(E02_CODE_LABELS)
    if unknown:
        raise ValueError(f"unmapped E02 codes: {sorted(unknown)}")
    return pd.DataFrame({
        "source_id": "E02",
        "year": raw["PERIOD"],
        "classification": raw["CLASSIFICATION"],
        "label_provisional": raw["CLASSIFICATION"].map(E02_CODE_LABELS),
        "unit_meas": raw["UNIT_MEAS"],
        "unit_description": raw["UNIT_MEAS"].map(E02_UNITS),
        "value": raw["VALUE"],
        "status": raw["STATUS"],
    })


# ---------------------------------------------------------------- E03

E03_FIELDS = ["YEAR", "SEX", "WAGE_TYPE", "VALUE", "VALUE_P", "CPI", "OBS_STATUS_VALUE"]


def parse_e03_line(line: str) -> list[str]:
    """Parse one E03 record.

    The file wraps each record in one outer quoted field with doubled inner
    quotes, and some records leave the CPI field unquoted. No field contains a
    comma, so removing every quote character and splitting is lossless.
    """
    fields = line.replace('"', "").split(",")
    if len(fields) != len(E03_FIELDS):
        raise ValueError(f"E03 record has {len(fields)} fields: {line!r}")
    return fields


def extract_e03(path: Path = SOURCE_FILES["E03"]) -> pd.DataFrame:
    lines = path.read_text(encoding="utf-8-sig").splitlines()
    if parse_e03_line(lines[0]) != E03_FIELDS:
        raise ValueError("unexpected E03 header")
    rows = [parse_e03_line(line) for line in lines[1:] if line.strip()]
    frame = pd.DataFrame(rows, columns=E03_FIELDS)
    return pd.DataFrame({
        "source_id": "E03",
        "year": frame["YEAR"].astype(int),
        "sex": frame["SEX"].map({"T": "total", "M": "male", "W": "female"}),
        "wage_type": frame["WAGE_TYPE"].map({"N": "nominal", "R": "real"}),
        "wage_index_1939_100": pd.to_numeric(frame["VALUE"]),
        "wage_change_pct": pd.to_numeric(frame["VALUE_P"]),
        "cpi_change_pct": pd.to_numeric(frame["CPI"]),
        "obs_status": frame["OBS_STATUS_VALUE"],
    })


# ---------------------------------------------------------------- E04


def _cpi_bases(header: tuple) -> list[tuple[int, str]]:
    return [(i, v.strftime("%Y-%m")) for i, v in enumerate(header)
            if isinstance(v, dt.datetime) and i > 0]


def extract_e04(path: Path = SOURCE_FILES["E04"]) -> tuple[pd.DataFrame, pd.DataFrame]:
    annual_rows = _rows(path, "Index_y")
    header = next(r for r in annual_rows if r and r[0] == "Datum / Date")
    bases = _cpi_bases(header)
    pct_col = header.index("%")
    annual = []
    for row in annual_rows:
        if row and isinstance(row[0], int):
            for col, base in bases:
                value = _num(row[col])
                if value is not None:
                    annual.append({
                        "source_id": "E04", "year": row[0], "index_base": base,
                        "index_value": value, "annual_change_pct": _num(row[pct_col]),
                    })

    monthly_rows = _rows(path, "Index_m")
    header = next(r for r in monthly_rows if r and r[0] == "Datum / Date")
    bases = _cpi_bases(header)
    m1, m12 = header.index("% m-1"), header.index("% m-12")
    monthly = []
    for row in monthly_rows:
        if row and isinstance(row[0], dt.datetime):
            for col, base in bases:
                value = _num(row[col])
                if value is not None:
                    monthly.append({
                        "source_id": "E04", "month": row[0].strftime("%Y-%m"),
                        "index_base": base, "index_value": value,
                        "change_m1_pct": _num(row[m1]), "change_m12_pct": _num(row[m12]),
                    })
    return pd.DataFrame(annual), pd.DataFrame(monthly)


# ---------------------------------------------------------------- SNB


def extract_snb(path: Path) -> tuple[pd.DataFrame, dict[str, str]]:
    rows = _rows(path)
    meta: dict[str, str] = {}
    header_idx = None
    for i, row in enumerate(rows):
        if row and row[0] == "Chart ID":
            meta["chart_id"] = str(row[1])
        if row and row[0] is None and any(v is not None for v in row[1:]):
            header_idx = i
            break
    if header_idx is None:
        raise ValueError(f"no series header in {path}")
    text = [str(r[0]) for r in rows[:header_idx] if r and r[0]]
    meta["table"] = text[4] if len(text) > 4 else ""
    meta["chart_url"] = next((t for t in text if t.startswith("https://data.snb.ch/en/topics")),
                             "")
    labels = list(rows[header_idx][1:])
    # Trailing single digits are chart footnote markers ("SNB policy rate 1"); the
    # footnote texts are not included in the export. Duplicate labels (the two
    # columns of a target range) get positional suffixes [1], [2].
    seen: dict[str, int] = {}
    series = []
    markers: dict[str, str] = {}
    for label in labels:
        if label is None:
            series.append(None)
            continue
        match = re.match(r"^(.*\D)\s+(\d)$", str(label).strip())
        clean = match.group(1) if match else str(label).strip()
        if match:
            markers[clean] = match.group(2)
        seen[clean] = seen.get(clean, 0) + 1
        series.append(clean if seen[clean] == 1 else f"{clean} [{seen[clean]}]")
    for label, count in seen.items():
        if count > 1:
            series = [f"{label} [1]" if s == label else s for s in series]
    records = []
    for row in rows[header_idx + 1:]:
        if not row or not isinstance(row[0], str) or not re.match(r"\d{4}-\d{2}-\d{2}$", row[0]):
            continue
        for label, value in zip(series, row[1:], strict=False):
            if label is not None and value is not None:
                base = re.sub(r" \[\d\]$", "", label)
                records.append({"source_id": "F01", "chart_id": meta["chart_id"],
                                "date": row[0], "series_label_source": label,
                                "source_footnote_marker": markers.get(base, ""),
                                "value_percent": float(value)})
    return pd.DataFrame(records), meta


# ---------------------------------------------------------------- main


def manifest(snb_files: list[Path]) -> pd.DataFrame:
    rows = []
    for source_id, path in SOURCE_FILES.items():
        rows.append({"source_id": source_id, "path": str(path), "bytes": path.stat().st_size,
                     "sha256": sha256(path), "captured": CAPTURED_AT,
                     "capture_method": "manual download by project owner; uploaded unmodified"})
    for path in snb_files:
        rows.append({"source_id": "F01", "path": str(path), "bytes": path.stat().st_size,
                     "sha256": sha256(path), "captured": CAPTURED_AT,
                     "capture_method": "SNB data portal chart export (all, 2026-12-01 14:30); "
                                       "uploaded unmodified"})
    return pd.DataFrame(rows)


def run(out: Path = OUT, meta_dir: Path = META) -> dict[str, pd.DataFrame]:
    out.mkdir(parents=True, exist_ok=True)
    meta_dir.mkdir(parents=True, exist_ok=True)
    snb_files = sorted(RAW_SNB.glob("snb-chart-data-*.xlsx"))
    tables = {
        "l01_employment_annual": extract_l01(),
        "e01_gdp_long_series": extract_e01(),
        "e02_national_accounts_indicators_long": extract_e02(),
        "e03_wages_cpi_long": extract_e03(),
    }
    tables["e04_cpi_annual_all_bases_long"], tables["e04_cpi_monthly_all_bases_long"] = (
        extract_e04())
    snb_frames, snb_meta = [], []
    for path in snb_files:
        frame, meta = extract_snb(path)
        snb_frames.append(frame)
        snb_meta.append({**meta, "file": path.name, "rows": len(frame),
                         "first_date": frame["date"].min(), "last_date": frame["date"].max(),
                         "series": "; ".join(frame["series_label_source"].unique())})
    tables["f01_snb_rates_daily_long"] = pd.concat(snb_frames, ignore_index=True)
    for name, frame in tables.items():
        frame.to_csv(out / f"{name}.csv", index=False)
    pd.DataFrame(snb_meta).to_csv(meta_dir / "snb_chart_inventory.csv", index=False)
    manifest(snb_files).to_csv(meta_dir / "macro_capture_manifest.csv", index=False)
    return tables


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.parse_args()
    for name, frame in run().items():
        print(f"{name}: {len(frame)} rows")


if __name__ == "__main__":
    main()
