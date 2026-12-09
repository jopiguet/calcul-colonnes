"""Evaluate internal and cross-table consistency of the BFS demographic tables.

Run from the repository root:

    python scripts/check_demographic_consistency.py

Outputs (all regenerated; nothing in data/reference/demographic/*_long.csv is
modified):

* data/metadata/demographic_consistency_summary.csv
* data/metadata/demographic_consistency_residuals.csv  (non-zero residuals only)
* data/metadata/vital_statistics_indicator_catalogue.csv
* data/reference/demographic/d04_balance_age_total_harmonised.csv
"""

from __future__ import annotations

import argparse
from pathlib import Path

import pandas as pd

from oasi_model import demography as dm

SUMMARY_COLUMNS = [
    "check_id", "description", "sources", "scope", "evaluated", "nonzero",
    "max_abs_residual", "nonzero_years",
]


def _summarise(check_id: str, description: str, sources: str, scope: str,
               frame: pd.DataFrame, residual: str) -> tuple[dict, pd.DataFrame]:
    valid = frame.dropna(subset=[residual])
    nonzero = valid[valid[residual].abs() > 1e-9]
    years = sorted(nonzero["year"].unique().tolist())
    row = {
        "check_id": check_id,
        "description": description,
        "sources": sources,
        "scope": scope,
        "evaluated": len(valid),
        "nonzero": len(nonzero),
        "max_abs_residual": float(valid[residual].abs().max()) if len(valid) else float("nan"),
        "nonzero_years": " ".join(str(y) for y in years),
    }
    detail = nonzero.copy()
    detail.insert(0, "check_id", check_id)
    detail = detail.rename(columns={residual: "residual"})
    keep = [c for c in ("check_id", "year", "citizenship", "sex", "age_label", "residual")
            if c in detail.columns]
    return row, detail[keep]


def run(directory: Path, metadata_dir: Path) -> pd.DataFrame:
    d01 = dm.load_d01(directory)
    d04 = dm.load_d04(directory)
    d02 = dm.load_vital("D02", directory)
    d03 = dm.load_vital("D03", directory)

    rows: list[dict] = []
    details: list[pd.DataFrame] = []

    def add(*args: object) -> None:
        row, detail = _summarise(*args)  # type: ignore[arg-type]
        rows.append(row)
        details.append(detail)

    add_d01 = dm.d01_additivity(d01)
    add("C01", "D01 sum of single ages minus published age total", "D01", "year x sex",
        add_d01[add_d01["check"] == "sum_of_ages_minus_age_total"], "residual")
    add("C02", "D01 male + female minus published sex total", "D01", "year x age",
        add_d01[add_d01["check"] == "male_plus_female_minus_total"], "residual")

    bal = dm.d04_balance_residuals(d04)
    add("C03", "D04 natural change minus (births - deaths)", "D04", "year x citizenship x sex",
        bal, "natural_change")
    add("C04", "D04 net migration minus (immigration - emigration); unobserved gross "
        "flows excluded", "D04", "year x citizenship x sex", bal, "net_migration")
    add("C05", "D04 population change minus (31 Dec - 1 Jan)", "D04",
        "year x citizenship x sex", bal, "population_change_stock")
    add("C06", "D04 population change minus sum of components (natural change, net "
        "migration, statistical adjustment, citizenship acquisition, gender change "
        "entry - exit)", "D04", "year x citizenship x sex", bal,
        "population_change_components")

    cont = dm.d04_year_end_continuity(d04)
    add("C07", "D04 population 1 Jan (t+1) minus 31 Dec (t)", "D04",
        "year x citizenship x sex", cont, "gap_next_1jan_minus_31dec")

    cohort = dm.d04_cohort_continuity(d04)
    add("C16", "D04 population 1 Jan (t+1) at age a+1 minus 31 Dec (t) at age a "
        "(cohort-aligned; 99+ absorbs 98 and 99+)", "D04",
        "year x citizenship x sex x age", cohort, "gap_1jan_minus_previous_31dec")

    cmp = dm.d01_d04_population_comparison(d01, d04)
    add("C08", "D04 minus D01 population on 31 December (all ages, both sexes)",
        "D01; D04", "year",
        cmp[(cmp["sex"] == "total") & (cmp["age_label"] == "Age - total")],
        "difference_d04_minus_d01")
    add("C09", "D04 minus D01 population on 31 December by sex and single age",
        "D01; D04", "year x sex x age",
        cmp[cmp["age_label"] != "Age - total"], "difference_d04_minus_d01")

    births_m = dm.monthly_vs_annual(d02, "Live births - Total", "Live births in ")
    add("C10", "D02 sum of 12 monthly births minus annual total", "D02", "year",
        births_m, "residual_months_minus_total")
    deaths_m = dm.monthly_vs_annual(d03, "Deaths - Total", "Deaths in ")
    add("C11", "D03 sum of 12 monthly deaths minus annual total", "D03", "year",
        deaths_m, "residual_months_minus_total")

    wide2 = d02.pivot(index="year", columns="indicator", values="value")
    wide3 = d03.pivot(index="year", columns="indicator", values="value")
    nat = pd.DataFrame({
        "year": wide2.index,
        "residual": (wide2["Live births - Total"] - wide3["Deaths - Total"].reindex(wide2.index)
                     - wide2["Natural change - Total"]).to_numpy(),
    })
    add("C12", "D02 natural change minus (D02 births - D03 deaths)", "D02; D03", "year",
        nat, "residual")
    sexnat = pd.DataFrame({
        "year": wide2.index,
        "residual": (wide2["Natural change - Male"] + wide2["Natural change - Female"]
                     - wide2["Natural change - Total"]).to_numpy(),
    })
    add("C13", "D02 natural change male + female minus total", "D02", "year", sexnat,
        "residual")

    top = d04[(d04["citizenship"] == "total") & (d04["sex"] == "total")
              & (d04["age_kind"] == "total")].pivot(index="year", columns="component",
                                                    values="value")
    for check_id, comp, vital, label in (
        ("C14", "births", wide2, "Live births - Total"),
        ("C15", "deaths", wide3, "Deaths - Total"),
    ):
        diff = pd.DataFrame({
            "year": top.index,
            "residual": (top[comp] - vital[label].reindex(top.index)).to_numpy(),
        })
        add(check_id, f"D04 {comp} minus {'D02' if comp == 'births' else 'D03'} annual total",
            f"D04; {'D02' if comp == 'births' else 'D03'}", "year", diff, "residual")

    summary = pd.DataFrame(rows, columns=SUMMARY_COLUMNS)
    residuals = pd.concat(details, ignore_index=True)
    metadata_dir.mkdir(parents=True, exist_ok=True)
    summary.to_csv(metadata_dir / "demographic_consistency_summary.csv", index=False)
    residuals.to_csv(metadata_dir / "demographic_consistency_residuals.csv", index=False)

    catalogue = []
    for source_id, frame in (("D02", d02), ("D03", d03)):
        for indicator, group in frame.groupby("indicator", sort=False):
            present = group.dropna(subset=["value"])
            catalogue.append({
                "source_id": source_id,
                "indicator": indicator,
                **dm.classify_vital_indicator(indicator),
                "first_year": int(present["year"].min()) if len(present) else None,
                "last_year": int(present["year"].max()) if len(present) else None,
                "available_years": len(present),
                "null_years": int(group["value"].isna().sum()),
            })
    pd.DataFrame(catalogue).to_csv(
        metadata_dir / "vital_statistics_indicator_catalogue.csv", index=False
    )

    harmonised = d04[d04["age_kind"] == "total"].pivot_table(
        index=["year", "citizenship", "sex"], columns="component", values="value_harmonised"
    )
    harmonised = harmonised[list(dm.D04_COMPONENT_CODES.values())].reset_index()
    flagged = set(d04.loc[d04["quality_flag"] != "", "year"])
    harmonised["gross_migration_observed"] = ~harmonised["year"].isin(flagged)
    harmonised.to_csv(directory / "d04_balance_age_total_harmonised.csv", index=False)
    return summary


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, default=dm.DEFAULT_DIR)
    parser.add_argument("--metadata", type=Path, default=Path("data/metadata"))
    args = parser.parse_args()
    summary = run(args.data, args.metadata)
    with pd.option_context("display.width", 200, "display.max_colwidth", 60):
        print(summary[["check_id", "evaluated", "nonzero", "max_abs_residual",
                       "nonzero_years"]].to_string(index=False))


if __name__ == "__main__":
    main()
