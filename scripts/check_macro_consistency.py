"""Internal and cross-source consistency checks for the macro sources (v0.11.0).

Run from the repository root after scripts/extract_macro_sources.py:

    python scripts/check_macro_consistency.py

Writes data/metadata/macro_consistency_summary.csv and
data/metadata/macro_consistency_residuals.csv. Each check states its tolerance:
published values rounded to one decimal can legitimately differ by up to 0.05
from a value recomputed from other rounded figures (more when two rounded
inputs are combined). Residuals beyond tolerance are reported, never repaired.
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd

MACRO = Path("data/reference/macro")
META = Path("data/metadata")
CPI_CONVENTION_SWITCH = 1994  # established empirically in v0.11.0 (break register MB03)
COLUMNS = ["check_id", "description", "sources", "tolerance", "evaluated",
           "beyond_tolerance", "max_abs_residual", "years_beyond_tolerance"]


def _summary(check_id: str, description: str, sources: str, tolerance: float,
             frame: pd.DataFrame, key: str = "year") -> tuple[dict, pd.DataFrame]:
    valid = frame.dropna(subset=["residual"])
    beyond = valid[valid["residual"].abs() > tolerance + 1e-9]
    row = {
        "check_id": check_id, "description": description, "sources": sources,
        "tolerance": tolerance, "evaluated": len(valid), "beyond_tolerance": len(beyond),
        "max_abs_residual": round(float(valid["residual"].abs().max()), 6) if len(valid) else
        np.nan,
        "years_beyond_tolerance": " ".join(str(v) for v in sorted(beyond[key].unique())),
    }
    detail = beyond.copy()
    detail.insert(0, "check_id", check_id)
    return row, detail


def run(macro: Path = MACRO, meta: Path = META) -> pd.DataFrame:
    def _load(name: str) -> pd.DataFrame:
        return pd.read_csv(macro / f"{name}.csv")

    e01 = _load("e01_gdp_long_series").set_index("year")
    e02 = _load("e02_national_accounts_indicators_long")
    e03 = _load("e03_wages_cpi_long")
    e04y = _load("e04_cpi_annual_all_bases_long")
    e04m = _load("e04_cpi_monthly_all_bases_long")
    f01 = _load("f01_snb_rates_daily_long")

    rows, details = [], []

    def add(*args: object, **kwargs: object) -> None:
        row, detail = _summary(*args, **kwargs)  # type: ignore[arg-type]
        rows.append(row)
        details.append(detail)

    # M01 E01 published nominal change vs change recomputed from published levels.
    lvl = e01["gdp_current_prices_mio_chf"]
    m01 = pd.DataFrame({"year": e01.index,
                        "residual": (e01["gdp_current_prices_change_pct"]
                                     - 100 * lvl.pct_change()).to_numpy()})
    add("M01", "E01 nominal GDP change minus change recomputed from levels", "E01", 1e-6, m01)

    # M02/M03 E01 vs E02 GDP growth (1996-2025).
    for check_id, unit, col in (("M02", "AC", "gdp_current_prices_change_pct"),
                                ("M03", "ACPP", "gdp_prices_of_preceding_year_change_pct")):
        b = e02[(e02["classification"] == "B1GQ") & (e02["unit_meas"] == unit)].set_index(
            "year")["value"]
        frame = pd.DataFrame({"year": b.index,
                              "residual": (b - e01[col].reindex(b.index)).to_numpy()})
        add(check_id, f"E02 B1GQ {unit} minus E01 {col}", "E02; E01", 1e-6, frame)

    # M04 E03 CPI change vs E04 annual CPI change.
    cpi3 = e03.groupby("year")["cpi_change_pct"].agg(["min", "max"])
    if (cpi3["min"] != cpi3["max"]).any():
        raise ValueError("E03 CPI change differs across sex/wage rows")
    cpi4 = e04y.groupby("year")["annual_change_pct"].first()
    m04 = pd.DataFrame({"year": cpi3.index,
                        "residual": (cpi3["min"] - cpi4.reindex(cpi3.index)).to_numpy()})
    add("M04", "E03 CPI change minus E04 annual-average change, 1994 onward", "E03; E04",
        0.0, m04[m04["year"] >= CPI_CONVENTION_SWITCH])
    # Before 1994 E03's CPI column follows the October year-on-year change.
    october = e04m[e04m["month"].str.endswith("-10")].assign(
        year=lambda f: f["month"].str[:4].astype(int))
    oct_change = october.groupby("year")["change_m12_pct"].first()
    m10 = pd.DataFrame({"year": cpi3.index,
                        "residual": (cpi3["min"] - oct_change.reindex(cpi3.index)).to_numpy()})
    add("M10", "E03 CPI change minus E04 October year-on-year change, before 1994",
        "E03; E04", 0.0, m10[m10["year"] < CPI_CONVENTION_SWITCH])

    # M05 E04: each base's index, linked to the 1914 base via the base's own first
    # year, reproduces the 1914-base index (relative deviation, percent).
    wide = e04y.pivot(index="year", columns="index_base", values="index_value")
    ref = wide["1914-06"]
    m05_rows = []
    for base in wide.columns.drop("1914-06"):
        series = wide[base].dropna()
        anchor = series.index[0]
        linked = series * ref.loc[anchor] / series.loc[anchor]
        rel = 100 * (linked / ref.reindex(series.index) - 1)
        m05_rows.append(pd.DataFrame({"year": series.index, "index_base": base,
                                      "residual": rel.to_numpy()}))
    m05 = pd.concat(m05_rows, ignore_index=True)
    add("M05", "E04 index on base b linked at its first year, relative deviation from the "
        "1914 base (percent)", "E04", 0.5, m05)

    # M06 E04 published annual change vs change of the 1914-base annual index.
    m06 = pd.DataFrame({"year": ref.index,
                        "residual": (cpi4.reindex(ref.index) - 100 * ref.pct_change()
                                     ).to_numpy()})
    add("M06", "E04 published annual change minus change of 1914-base annual index",
        "E04", 0.1, m06)

    # M07 E04 annual index (latest complete base per year) vs mean of 12 months.
    m07_rows = []
    monthly = e04m.assign(year=e04m["month"].str[:4].astype(int))
    for base, group in monthly.groupby("index_base"):
        if base not in wide.columns:  # newest base has no annual column yet
            continue
        counts = group.groupby("year")["index_value"].agg(["mean", "count"])
        full = counts[counts["count"] == 12]
        annual = wide[base].reindex(full.index)
        m07_rows.append(pd.DataFrame({"year": full.index, "index_base": base,
                                      "residual": (annual - full["mean"]).to_numpy()}))
    m07 = pd.concat(m07_rows, ignore_index=True)
    add("M07", "E04 annual index minus mean of 12 monthly indices, same base", "E04", 0.1, m07)

    # M08 E03 real wage change vs nominal change deflated by E03 CPI change.
    piv = e03.pivot_table(index=["year", "sex"], columns="wage_type",
                          values="wage_change_pct").reset_index()
    cpi = e03.groupby("year")["cpi_change_pct"].first()
    implied = 100 * ((1 + piv["nominal"] / 100) / (1 + piv["year"].map(cpi) / 100) - 1)
    m08 = pd.DataFrame({"year": piv["year"], "sex": piv["sex"],
                        "residual": (piv["real"] - implied).to_numpy()})
    add("M08", "E03 real wage change minus nominal change deflated by CPI change",
        "E03", 0.15, m08)

    # M09 SNB: Swiss 2y/10y spot rates appear in two charts.
    ch = f01[f01["chart_id"] == "rendeidgeurch"].pivot(index="date",
                                                       columns="series_label_source",
                                                       values="value_percent")
    lf = f01[f01["chart_id"] == "rendeidglfzch"].pivot(index="date",
                                                       columns="series_label_source",
                                                       values="value_percent")
    m09_rows = []
    for a, b in (("CH: 2 years", "2 years"), ("CH: 10 years", "10 years")):
        joined = pd.concat([ch[a], lf[b]], axis=1, keys=["a", "b"]).dropna()
        m09_rows.append(pd.DataFrame({"year": joined.index.str[:4].astype(int),
                                      "date": joined.index, "series": b,
                                      "residual": (joined["a"] - joined["b"]).to_numpy()}))
    m09 = pd.concat(m09_rows, ignore_index=True)
    add("M09", "SNB rendeidgeurch CH yields minus rendeidglfzch yields, same date and "
        "maturity", "F01; F01", 0.0, m09)

    summary = pd.DataFrame(rows, columns=COLUMNS)
    meta.mkdir(parents=True, exist_ok=True)
    summary.to_csv(meta / "macro_consistency_summary.csv", index=False)
    pd.concat(details, ignore_index=True).to_csv(meta / "macro_consistency_residuals.csv",
                                                 index=False)
    return summary


def main() -> None:
    summary = run()
    with pd.option_context("display.width", 220, "display.max_colwidth", 70):
        print(summary.drop(columns=["description", "sources"]).to_string(index=False))


if __name__ == "__main__":
    main()
