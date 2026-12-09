"""Build data/metadata/discrepancies.csv from the project's reconciliation outputs.

Run from the repository root after scripts/check_demographic_consistency.py,
scripts/check_macro_consistency.py and scripts/check_oasi_system_consistency.py:

    python scripts/build_discrepancy_register.py

The register is derived, not hand-edited, so it cannot drift from the
reconciliation files. Items that only exist in prose sources are listed in
``MANUAL_ITEMS`` with a reference to where they are documented.

Severity classes for financial cross-source differences (values in CHF million,
compenswiss series published to 0.1):

* ``material``: status ``material_discrepancy`` or definition differences.
* ``minor``: absolute difference above 0.05 (half the published display unit)
  but classified as rounding by the reconciliation. These are consistent with
  derived fields computed from rounded components, but that is not verified.
* differences at or below 0.05 are not registered.
"""

from __future__ import annotations

from pathlib import Path

import pandas as pd

META = Path("data/metadata")
COLUMNS = [
    "issue_id", "domain", "severity", "source_a", "source_b", "period", "variable",
    "value_a", "value_b", "difference", "unit", "status", "reference", "notes",
]
HALF_DISPLAY_UNIT = 0.05

MANUAL_ITEMS: list[dict[str, object]] = [
    {
        "domain": "oasi_accounts", "severity": "minor", "source_a": "S01",
        "source_b": "S01 (internal arithmetic)", "period": "2005",
        "variable": "distribution_result", "value_a": 548.3, "value_b": 547.8,
        "difference": 0.5, "unit": "million CHF", "status": "open",
        "reference": "data/reference/oasi_annual_accounts_2000_2025.csv source_notes",
        "notes": "Published distribution result vs revenue minus expenditure in the same source.",
    },
    {
        "domain": "oasi_accounts", "severity": "material", "source_a": "S01 (2024 opening)",
        "source_b": "S01 (2023 closing)", "period": "2023/2024",
        "variable": "opening_capital", "value_a": 50335.8, "value_b": 49891.8,
        "difference": 444.0, "unit": "million CHF", "status": "documented_restatement",
        "reference": "docs/research/exploratory-data-analysis.md section 3",
        "notes": "Restated opening balance for the IPSAS-recast 2024 comparative year.",
    },
    {
        "domain": "oasi_accounts", "severity": "material", "source_a": "S01 (2025 opening)",
        "source_b": "S01 (2024 recast closing)", "period": "2024/2025",
        "variable": "opening_capital", "value_a": 55914.3, "value_b": 55968.0,
        "difference": -53.7, "unit": "million CHF", "status": "documented_restatement",
        "reference": "docs/research/exploratory-data-analysis.md section 3",
        "notes": "IPSAS first-reporting-year opening adjustment.",
    },
    {
        "domain": "demography", "severity": "metadata", "source_a": "D01 JSON-stat label",
        "source_b": "D01 title and year dimension", "period": "1860-2025",
        "variable": "coverage_label", "value_a": "1860-2021", "value_b": "1860-2025",
        "difference": "", "unit": "", "status": "open",
        "reference": "docs/research/pxweb-demographic-data-ingestion.md",
        "notes": "No values discarded; check live BFS table description.",
    },
]


# v0.12.0: B01 (BSV) publishes both the old-basis 2024 (= S08) and an IPSAS
# restatement of 2024 that matches S01 for revenue, expenditure and distribution
# result. See data/metadata/oasi_system_breaks.csv, OB01.
EXPLAINED_2024 = {
    "revenue_ex_investment_result": "explained_basis_difference",
    "expenditure": "explained_basis_difference",
    "distribution_result": "explained_basis_difference",
    "investment_result": "basis_difference_with_residual",
    "annual_result": "basis_difference_with_residual",
    "closing_capital": "basis_difference_with_residual",
}
EXPLAINED_2024_NOTE = (
    "S08 = old basis; S01 = compenswiss IPSAS recast. B01 column '1.1.2025' (BSV IPSAS "
    "restatement) matches S01 except investment (29.1) and capital (-53.7); see OB01")


def financial_cross_source() -> list[dict[str, object]]:
    rec = pd.read_csv(META / "bfs_cross_source_reconciliation_1975_2025.csv",
                      encoding="utf-8-sig")
    rows = []
    for item in rec.itertuples(index=False):
        diff = float(item.difference_bfs_minus_previous)
        if item.status == "material_discrepancy":
            severity = "material"
        elif abs(diff) > HALF_DISPLAY_UNIT:
            severity = "minor"
        else:
            continue
        rows.append({
            "domain": "oasi_accounts", "severity": severity, "source_a": "S08",
            "source_b": "S06/S01", "period": str(item.year), "variable": item.variable,
            "value_a": round(float(item.bfs_s08_value), 6),
            "value_b": float(item.previous_series_value), "difference": round(diff, 6),
            "unit": "million CHF", "status": "open",
            "reference": "data/metadata/bfs_cross_source_reconciliation_1975_2025.csv",
            "notes": item.notes if isinstance(item.notes, str) else (
                "Exceeds half display unit; likely derived-from-rounded, unverified"
                if severity == "minor" else ""),
        })
        if int(item.year) == 2024 and item.variable in EXPLAINED_2024:
            rows[-1]["status"] = EXPLAINED_2024[item.variable]
            rows[-1]["notes"] = EXPLAINED_2024_NOTE
    return rows


def financial_period_control() -> list[dict[str, object]]:
    ctl = pd.read_csv(META / "bfs_early_period_control_1948_1974.csv", encoding="utf-8-sig")
    rows = []
    for item in ctl.itertuples(index=False):
        if item.status.startswith("reconciles"):
            continue
        rows.append({
            "domain": "oasi_accounts", "severity": "material",
            "source_a": "S08 (annual sum)", "source_b": "S06 (period aggregate)",
            "period": item.period, "variable": item.variable,
            "value_a": round(float(item.bfs_annual_sum), 6),
            "value_b": float(item.compenswiss_period_aggregate),
            "difference": round(float(item.difference), 6), "unit": "million CHF",
            "status": "open", "reference": "data/metadata/bfs_early_period_control_1948_1974.csv",
            "notes": "Definition or source construction difference to investigate.",
        })
    return rows


def demographic_checks() -> list[dict[str, object]]:
    path = META / "demographic_consistency_summary.csv"
    if not path.is_file():
        raise FileNotFoundError(f"{path} missing; run scripts/check_demographic_consistency.py")
    summary = pd.read_csv(path)
    rows = []
    for item in summary[summary["nonzero"] > 0].itertuples(index=False):
        sources = str(item.sources).split("; ")
        rows.append({
            "domain": "demography",
            "severity": "material" if item.max_abs_residual >= 50 else "minor",
            "source_a": sources[0], "source_b": sources[-1],
            "period": item.nonzero_years, "variable": item.check_id,
            "value_a": "", "value_b": "", "difference": item.max_abs_residual,
            "unit": "persons (max abs residual)", "status": "open",
            "reference": "data/metadata/demographic_consistency_summary.csv; "
                         "data/metadata/demographic_breaks.csv",
            "notes": item.description,
        })
    return rows


def macro_checks() -> list[dict[str, object]]:
    path = META / "macro_consistency_summary.csv"
    if not path.is_file():
        raise FileNotFoundError(f"{path} missing; run scripts/check_macro_consistency.py")
    summary = pd.read_csv(path)
    rows = []
    for item in summary[summary["beyond_tolerance"] > 0].itertuples(index=False):
        sources = str(item.sources).split("; ")
        rows.append({
            "domain": "macro",
            "severity": "material" if item.max_abs_residual >= 1 else "minor",
            "source_a": sources[0], "source_b": sources[-1],
            "period": item.years_beyond_tolerance, "variable": item.check_id,
            "value_a": "", "value_b": "", "difference": item.max_abs_residual,
            "unit": "percentage points (max abs residual)", "status": "open",
            "reference": "data/metadata/macro_consistency_summary.csv; "
                         "data/metadata/macro_breaks.csv",
            "notes": f"{item.description} (tolerance {item.tolerance})",
        })
    return rows


def oasi_system_checks() -> list[dict[str, object]]:
    path = META / "oasi_system_consistency_summary.csv"
    if not path.is_file():
        raise FileNotFoundError(f"{path} missing; run scripts/check_oasi_system_consistency.py")
    summary = pd.read_csv(path, keep_default_na=False)
    explained = {"Y03": "explained_capital_transfers", "Y04": "basis_difference_with_residual",
                 "Y11": "observed_vintage_difference", "Y01": "open"}
    rows = []
    for item in summary[summary["beyond_tolerance"].astype(int) > 0].itertuples(index=False):
        sources = str(item.sources).split("; ")
        rows.append({
            "domain": "oasi_system",
            "severity": "material" if float(item.max_abs_residual) >= 1 else "minor",
            "source_a": sources[0], "source_b": sources[-1],
            "period": item.keys_beyond_tolerance, "variable": item.check_id,
            "value_a": "", "value_b": "", "difference": item.max_abs_residual,
            "unit": "source units (max abs residual)",
            "status": explained.get(item.check_id, "open"),
            "reference": "data/metadata/oasi_system_consistency_summary.csv; "
                         "data/metadata/oasi_system_breaks.csv",
            "notes": f"{item.description} (tolerance {item.tolerance})",
        })
    return rows


def build() -> pd.DataFrame:
    rows = (financial_cross_source() + financial_period_control() + MANUAL_ITEMS
            + demographic_checks() + macro_checks() + oasi_system_checks())
    frame = pd.DataFrame(rows)
    frame.insert(0, "issue_id", [f"X{i:03d}" for i in range(1, len(frame) + 1)])
    return frame[COLUMNS]


def main() -> None:
    frame = build()
    frame.to_csv(META / "discrepancies.csv", index=False)
    print(frame.groupby(["domain", "severity"]).size().to_string())


if __name__ == "__main__":
    main()
