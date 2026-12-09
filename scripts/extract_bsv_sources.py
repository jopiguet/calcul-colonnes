"""Extract BSV/FSIO statistics tables and the OASI pension PXWeb tables (v0.12.0).

Run from the repository root:

    python scripts/extract_bsv_sources.py

Inputs (unmodified user-supplied captures, 2026-12-02):

    data/raw/bsv/AHV_AVS_2.xlsx       B01 SVS AHV 2: finances in detail (1948-2025)
    data/raw/bsv/AHV_AVS_3.xlsx       B02 SVS AHV 3: insured, contributors, pensioners
    data/raw/bsv/AHV_AVS_4.xlsx       B03 SVS AHV 4: reference age
    data/raw/bsv/AHV_AVS_5.1.xlsx     B04 SVS AHV 5.1: pension amounts
    data/raw/bsv/AHV_AVS_5.2.xlsx     B05 SVS AHV 5.2: contribution parameters
    data/raw/bsv/AHV_Bez_RentSum_RentDurch_D.xlsx  B06 pensions since 1948
    data/raw/bsv/VW_EC_2.xlsx         B07 SVS VW 2: population structure (incl. scenario)
    data/raw/bfs/pxweb/R01, R02       PXWeb px-x-1305000000_101 / _103 (captured as BFS9/BFS10)

Two layers are written:

1. ``data/reference/bsv/bsv_cells_long.csv``: every value cell of every SVS
   sheet, with sheet, row, column, period, source labels, the raw string and a
   parsed value plus flag. Nothing is interpreted beyond the period header.
2. Curated series in ``data/reference/oasi_system/``, built only from the
   explicit crosswalk ``CROSSWALK`` below. Every mapped row's German label is
   asserted, so a layout change fails instead of silently shifting.

Placeholder conventions in BSV tables are kept distinct:
``–`` = not applicable (``value_flag = not_applicable``),
``…``/``...`` = not available (``not_available``). Neither becomes zero.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import warnings
from dataclasses import dataclass
from pathlib import Path

import openpyxl
import pandas as pd

try:
    from scripts.extract_bfs_pxweb import flatten_jsonstat, validate_manifest
except ModuleNotFoundError:  # run as `python scripts/extract_bsv_sources.py`
    import sys

    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    from scripts.extract_bfs_pxweb import flatten_jsonstat, validate_manifest

RAW_BSV = Path("data/raw/bsv")
RAW_DOCS = Path("data/raw/documents")
RAW_PX = Path("data/raw/bfs/pxweb")
OUT_CELLS = Path("data/reference/bsv")
OUT_SYSTEM = Path("data/reference/oasi_system")
META = Path("data/metadata")
CAPTURED_AT = "2026-12-02"
REFERENCE_YEAR = 2025  # last observed account year; later periods are flagged

SVS_FILES = {
    "B01": "AHV_AVS_2.xlsx",
    "B02": "AHV_AVS_3.xlsx",
    "B03": "AHV_AVS_4.xlsx",
    "B04": "AHV_AVS_5.1.xlsx",
    "B05": "AHV_AVS_5.2.xlsx",
    "B07": "VW_EC_2.xlsx",
}
B06_FILE = "AHV_Bez_RentSum_RentDurch_D.xlsx"
DOCUMENTS = {
    "K01": "chronologie_der_ahv-revisionen.pdf",
    "K02": "Entwicklung_Beitragssaetze_2026.pdf",  # original name uses "ä"
    "K03": "ahv_stat_2025_d.pdf",
    "K04": "ko-au-pvk-ahv-d.pdf",
    "K05": "Schweizerische_Sozialversicherungsstatistik_2025.pdf",
}
PENSION_PX = {"R01": "BFS9", "R02": "BFS10"}  # source_id -> capture label

NOT_APPLICABLE = {"–", "-"}
NOT_AVAILABLE = {"…", "..."}
TITLE_RE = re.compile(r"^(AHV|VW|AVS|EC)\s+\d")
FOOTNOTE_REF_RE = re.compile(r"^\d{1,2}(,\d{1,2})*$")


# --------------------------------------------------------------------- helpers


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_rows(path: Path, sheet: str) -> list[tuple]:
    with warnings.catch_warnings():
        warnings.filterwarnings("ignore", message="Workbook contains no default style")
        wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    ws = wb[sheet]
    ws.reset_dimensions()
    rows = list(ws.iter_rows(values_only=True))
    wb.close()
    return rows


def sheet_names(path: Path) -> list[str]:
    with warnings.catch_warnings():
        warnings.filterwarnings("ignore", message="Workbook contains no default style")
        wb = openpyxl.load_workbook(path, read_only=True)
    names = list(wb.sheetnames)
    wb.close()
    return names


def parse_value(raw: object) -> tuple[float | None, str]:
    """Return (value, flag) for one cell.

    Flags: '' (numeric), not_applicable (–), not_available (…), range_text (e.g. an
    age range "63/64" or "65.25–69.25"), spreadsheet_error (#REF! etc.), unparsed.
    """
    if raw is None:
        return None, "empty"
    if isinstance(raw, int | float):
        return float(raw), ""
    text = str(raw).strip().replace("’", "").replace("'", "")
    if text in NOT_APPLICABLE:
        return None, "not_applicable"
    if text in NOT_AVAILABLE:
        return None, "not_available"
    if text.startswith("#"):
        return None, "spreadsheet_error"
    if re.fullmatch(r"[\d.]+\s*[–/-]\s*[\d.]+", text):
        return None, "range_text"
    try:
        return float(text), ""
    except ValueError:
        return None, "unparsed"


@dataclass(frozen=True)
class Period:
    label: str  # as published
    year: int
    period_type: str  # annual | opening_balance
    marker: str  # trailing '*' or footnote digits


def parse_periods(row: tuple) -> dict[int, Period] | None:
    """Detect a period header row and map column -> Period.

    Accepted cells: ``1948``, ``1980*``, ``1.1.2025`` (opening balance) and a year
    with a run-in footnote digit (``20259`` = 2025 + note 9) when the four-digit
    prefix continues the sequence. Requires at least ten annual periods, strictly
    increasing, and that at least 80% of the row's numeric-looking cells beyond the
    label area are periods (this rejects amount rows such as 2000..8400).
    """
    periods: dict[int, Period] = {}
    numeric_cells = 0
    previous: int | None = None
    for col, cell in enumerate(row):
        if cell is None or col < 1:
            continue
        text = str(cell).strip()
        if not re.match(r"^[\d.*]+$", text):
            continue
        numeric_cells += 1
        if m := re.fullmatch(r"1\.1\.(\d{4})", text):
            periods[col] = Period(text, int(m.group(1)), "opening_balance", "")
            continue
        if m := re.fullmatch(r"(\d{4})(\**)", text.split(".")[0] if "." in text and
                             text.endswith(".0") else text):
            year = int(m.group(1))
            marker = m.group(2)
        elif (m := re.fullmatch(r"(\d{4})(\d{1,2})", text)) and previous is not None \
                and int(m.group(1)) in (previous + 1, previous):
            year, marker = int(m.group(1)), m.group(2)
        else:
            continue
        if not 1900 <= year <= 2100 or (previous is not None and year <= previous):
            continue
        periods[col] = Period(text, year, "annual", marker)
        previous = year
    annual = [p for p in periods.values() if p.period_type == "annual"]
    if len(annual) < 10 or numeric_cells == 0 or len(periods) / numeric_cells < 0.8:
        return None
    return periods


def _german_title_col(row: tuple) -> int | None:
    for col, cell in enumerate(row):
        if isinstance(cell, str) and re.match(r"^(AHV|VW)\s+\d", cell.strip()):
            return col
    return None


# --------------------------------------------------------------------- SVS sheets


def extract_svs_sheet(path: Path, source_id: str, sheet: str) -> pd.DataFrame:
    rows = read_rows(path, sheet)
    records: list[dict] = []
    table_id = ""
    de_col = 1
    periods: dict[int, Period] | None = None
    block = 0
    label_rows: list[str] = []
    for r_idx, row in enumerate(rows, start=1):
        if not row or all(c is None for c in row):
            continue
        title_col = _german_title_col(row)
        if title_col is not None and any(
            isinstance(c, str) and TITLE_RE.match(c.strip()) for c in row
        ):
            table_id = " ".join(str(row[title_col]).split())
            de_col = title_col
            label_rows = []
            continue
        header = parse_periods(row)
        if header:
            periods = header
            block += 1
            label_rows = []
            continue
        if periods is None:
            continue
        first_period_col = min(periods)
        label_cells = [(c, str(v).strip()) for c, v in enumerate(row[:first_period_col])
                       if v is not None and str(v).strip()]
        refs = [t for _, t in label_cells if FOOTNOTE_REF_RE.match(t)]
        texts = [(c, t) for c, t in label_cells if not FOOTNOTE_REF_RE.match(t)]
        label_de = " | ".join(t for c, t in texts if c >= de_col)
        label_fr = " | ".join(t for c, t in texts if c < de_col)
        values = {c: row[c] for c in periods if c < len(row) and row[c] is not None}
        if not values:
            if label_de or label_fr:
                label_rows.insert(0, label_de or label_fr)
                del label_rows[3:]
            continue
        for col, raw in values.items():
            value, flag = parse_value(raw)
            p = periods[col]
            records.append({
                "source_id": source_id, "sheet": sheet, "table_id": table_id,
                "block": block, "row": r_idx, "col": col,
                "label_de": label_de, "label_fr": label_fr,
                "context_de": " < ".join(label_rows),
                "footnote_refs": ",".join(refs),
                "period_label": p.label, "year": p.year, "period_type": p.period_type,
                "period_marker": p.marker,
                "beyond_reference_year": p.year > REFERENCE_YEAR,
                "raw_value": str(raw), "value": value, "value_flag": flag,
            })
    return pd.DataFrame(records)


def extract_svs_all() -> pd.DataFrame:
    frames = []
    for source_id, name in SVS_FILES.items():
        path = RAW_BSV / name
        for sheet in sheet_names(path):
            frame = extract_svs_sheet(path, source_id, sheet)
            if len(frame):
                frames.append(frame)
    return pd.concat(frames, ignore_index=True)


# --------------------------------------------------------------------- B06


def extract_b06(path: Path = RAW_BSV / B06_FILE) -> pd.DataFrame:
    rows = read_rows(path, sheet_names(path)[0])
    records = []
    years: dict[int, int] = {}
    for r_idx, row in enumerate(rows, start=1):
        if not row:
            continue
        if row[0] == "Domizil":
            years = {c: int(v) for c, v in enumerate(row) if c >= 4 and v is not None}
            continue
        if not years or row[1] is None:
            continue
        for col, year in years.items():
            raw = row[col] if col < len(row) else None
            if raw is None:
                continue
            value, flag = parse_value(raw)
            records.append({
                "source_id": "B06", "row": r_idx, "residence": str(row[0]).strip(),
                "measure": str(row[1]).strip(), "pension_type": str(row[2]).strip(),
                "sex": str(row[3]).strip() if row[3] is not None else "",
                "year": year, "raw_value": str(raw), "value": value, "value_flag": flag,
            })
    frame = pd.DataFrame(records)
    # The source spells the total residence both "Wohnsitzstaat - Total" and
    # "Wohnsitzstaat-Total"; harmonise the label, keep the original.
    frame["residence_source_label"] = frame["residence"]
    frame["residence"] = frame["residence"].str.replace(" - ", "-", regex=False)
    return frame


# --------------------------------------------------------------------- PXWeb


def extract_pension_px(source_id: str, raw_root: Path = RAW_PX) -> pd.DataFrame:
    source_dir = raw_root / source_id
    issues = validate_manifest(source_dir)
    if issues:
        raise ValueError(f"{source_id} manifest errors: {issues[:5]}")
    manifest = json.loads((source_dir / "download_manifest.json").read_text())
    rows: list[dict] = []
    for entry in manifest["chunks"]:
        document = json.loads((source_dir / entry["filename"]).read_text())
        rows.extend(flatten_jsonstat(document, source_id))
    frame = pd.DataFrame(rows)
    frame["capture_label"] = PENSION_PX[source_id]
    return frame


# --------------------------------------------------------------------- crosswalk


@dataclass(frozen=True)
class Series:
    series_id: str
    source_id: str
    sheet: str
    row: int
    label_de: str  # asserted (prefix match on the source label)
    unit: str
    description: str


CROSSWALK: tuple[Series, ...] = (
    # B02 AHV 3.3
    Series("insured_resident_population_thousands", "B02", "AHV_AVS_3.3", 4,
           "Versicherte (Wohnbevölkerung", "thousand persons",
           "Insured persons (resident population), as published by BSV"),
    Series("contributors_thousands", "B02", "AHV_AVS_3.3", 5, "Beitragszahlende",
           "thousand persons", "Contributing persons"),
    Series("old_age_pensions_beneficiaries", "B02", "AHV_AVS_3.3", 6,
           "Altersrenten, Beziehende", "persons", "Old-age pension beneficiaries, total"),
    Series("supplementary_pensions_beneficiaries", "B02", "AHV_AVS_3.3", 7,
           "Zusatzrenten, Beziehende", "persons", "Supplementary pension beneficiaries"),
    Series("survivors_pensions_beneficiaries", "B02", "AHV_AVS_3.3", 8,
           "Hinterlassenenrenten, Beziehende", "persons",
           "Survivors' pension beneficiaries, total"),
    Series("old_age_ch_women_beneficiaries", "B02", "AHV_AVS_3.3", 12, "Bezügerinnen",
           "persons", "Old-age pensions in Switzerland, women"),
    Series("old_age_ch_women_monthly_chf", "B02", "AHV_AVS_3.3", 13, "Monatsrente in Fr.",
           "CHF per month", "Average monthly old-age pension in Switzerland, women"),
    Series("old_age_ch_men_beneficiaries", "B02", "AHV_AVS_3.3", 15, "Bezüger",
           "persons", "Old-age pensions in Switzerland, men"),
    Series("old_age_ch_men_monthly_chf", "B02", "AHV_AVS_3.3", 16, "Monatsrente in Fr.",
           "CHF per month", "Average monthly old-age pension in Switzerland, men"),
    Series("old_age_ch_all_beneficiaries", "B02", "AHV_AVS_3.3", 18, "Beziehende",
           "persons", "Old-age pensions in Switzerland, all"),
    Series("old_age_ch_all_monthly_chf", "B02", "AHV_AVS_3.3", 19, "Monatsrente in Fr.",
           "CHF per month", "Average monthly old-age pension in Switzerland, all"),
    # B03 AHV 4.1
    Series("reference_age_men", "B03", "AHV_AVS_4", 4, "Männer", "years",
           "Ordinary reference age, men"),
    Series("reference_age_women", "B03", "AHV_AVS_4", 5, "Frauen", "years",
           "Ordinary reference age, women"),
    # B04 AHV 5.1
    Series("old_age_pension_min_chf", "B04", "AHV_AVS_5.1", 4, "Minimum", "CHF per month",
           "Minimum full old-age pension"),
    Series("old_age_pension_max_chf", "B04", "AHV_AVS_5.1", 5, "Maximum", "CHF per month",
           "Maximum full old-age pension"),
    # B05 AHV 5.2
    Series("contribution_rate_employees_total", "B05", "AHV_AVS_5.2", 4, "Arbeitnehmende",
           "fraction of earnings",
           "OASI contribution rate for employees (employee and employer halves combined)"),
    Series("contribution_rate_self_employed", "B05", "AHV_AVS_5.2", 5,
           "Selbstständigerwerbende", "fraction of earnings",
           "Maximum OASI contribution rate for the self-employed"),
    Series("non_employed_contribution_min_chf", "B05", "AHV_AVS_5.2", 7,
           "Nichterwerbstätige", "CHF per year", "Non-employed: minimum contribution"),
    Series("non_employed_contribution_max_chf", "B05", "AHV_AVS_5.2", 8, "bis",
           "CHF per year", "Non-employed: maximum contribution"),
)


def build_curated(cells: pd.DataFrame) -> pd.DataFrame:
    out = []
    for s in CROSSWALK:
        sel = cells[(cells["source_id"] == s.source_id) & (cells["sheet"] == s.sheet)
                    & (cells["row"] == s.row) & (cells["block"] == 1)]
        if sel.empty:
            raise ValueError(f"{s.series_id}: no cells at {s.sheet} row {s.row}")
        labels = set(sel["label_de"])
        if not any(lbl.startswith(s.label_de) or s.label_de in lbl for lbl in labels):
            raise ValueError(f"{s.series_id}: label {labels} does not match {s.label_de!r}")
        frame = sel[["year", "period_label", "period_marker", "period_type", "value",
                     "value_flag", "raw_value", "beyond_reference_year"]].copy()
        frame.insert(0, "series_id", s.series_id)
        frame.insert(1, "source_id", s.source_id)
        frame["unit"] = s.unit
        frame["description"] = s.description
        frame["source_ref"] = f"{s.sheet}!row{s.row}"
        out.append(frame)
    result = pd.concat(out, ignore_index=True)
    # Reference ages after the reference year are a legislated schedule, not data.
    result["legislated_schedule"] = result["beyond_reference_year"] & result[
        "series_id"].str.startswith("reference_age")
    return result


# --------------------------------------------------------------------- main


def manifest_frame() -> pd.DataFrame:
    rows = []
    for source_id, name in {**SVS_FILES, "B06": B06_FILE}.items():
        path = RAW_BSV / name
        rows.append({"source_id": source_id, "path": str(path), "bytes": path.stat().st_size,
                     "sha256": sha256(path), "captured": CAPTURED_AT,
                     "capture_method": "manual download by project owner; uploaded unmodified"})
    for source_id, name in DOCUMENTS.items():
        path = RAW_DOCS / name
        rows.append({"source_id": source_id, "path": str(path), "bytes": path.stat().st_size,
                     "sha256": sha256(path), "captured": CAPTURED_AT,
                     "capture_method": "manual download by project owner; uploaded unmodified"})
    return pd.DataFrame(rows).sort_values("source_id")


def run(out_cells: Path = OUT_CELLS, out_system: Path = OUT_SYSTEM,
        meta_dir: Path = META) -> dict[str, pd.DataFrame]:
    for d in (out_cells, out_system, meta_dir):
        d.mkdir(parents=True, exist_ok=True)
    cells = extract_svs_all()
    tables = {
        "bsv_cells_long": cells,
        "b06_pensions_since_1948_long": extract_b06(),
        "r01_pensions_by_type_long": extract_pension_px("R01"),
        "r02_old_age_pensions_by_age_long": extract_pension_px("R02"),
    }
    curated = build_curated(cells)
    for name, frame in tables.items():
        frame.to_csv(out_cells / f"{name}.csv", index=False)
    curated.to_csv(out_system / "oasi_system_series_long.csv", index=False)
    manifest_frame().to_csv(meta_dir / "bsv_capture_manifest.csv", index=False)
    tables["oasi_system_series_long"] = curated
    return tables


def main() -> None:
    argparse.ArgumentParser(description=__doc__).parse_args()
    for name, frame in run().items():
        print(f"{name}: {len(frame)} rows")


if __name__ == "__main__":
    main()
