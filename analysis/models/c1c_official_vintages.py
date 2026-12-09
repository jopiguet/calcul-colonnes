"""Stage C1c: official projection vintages and financing decisions; vintage errors.

Design fixed in docs/research/reactive-policy-official-vintages.md before extraction.

Run from the repository root:
    python analysis/models/c1c_official_vintages.py

Writes to data/reference/policy_model/:
    c1c_panel.csv            years 2009-2026: predictors and attempts
    c1c_tests.csv            exact permutation and circular-shift tests (design)
    c1c_tests_posthoc.csv    same tests on at-risk years only (post hoc, labelled)
    c1c_forecast_errors.csv  vintage x horizon errors (projected - realised u)
    c1c_error_summary.csv    by horizon
and docs/research/figures/c1c_vintages_decisions.png.
"""

from __future__ import annotations

import itertools
import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))
sys.path.insert(0, str(ROOT / "analysis/exploratory"))

from oasi_model import policy as P  # noqa: E402

VINTAGES = ROOT / "data/reference/projections/bsv_vintages_long.csv"
INDICATORS = ROOT / "data/reference/oasi_joint_indicators_1948_2025.csv"
OUT = ROOT / "data/reference/policy_model"
FIGURE = ROOT / "docs/research/figures/c1c_vintages_decisions.png"
FIRST, LAST = 2009, 2026
MAX_H = 5


def realised() -> pd.DataFrame:
    ind = pd.read_csv(INDICATORS).set_index("year")
    return pd.DataFrame({
        "u_realised": 100 * ind["distribution_result_mio_chf"] / ind["expenditure_mio_chf"],
        "reserve_ratio": 100 * ind["closing_capital_mio_chf"] / ind["expenditure_mio_chf"]})


def panel() -> pd.DataFrame:
    v = pd.read_csv(VINTAGES)
    proj = v[(v["kind"] == "projection") & (v["horizon"].between(1, MAX_H))]
    real = realised()
    att = set(P.attempts()["decision_year"])
    rows = []
    for t in range(FIRST, LAST + 1):
        g = proj[proj["vintage"] == t - 1].set_index("horizon")["u_pct_of_expenditure"]
        if len(g) < MAX_H:
            raise ValueError(f"vintage {t - 1} lacks {MAX_H} projected years")
        rows.append({"year": t, "vintage_in_force": t - 1,
                     "attempt": int(t in att),
                     "F_mean_projected_u": g.loc[1:MAX_H].mean(),
                     "F3_projected_u_h3": g.loc[3],
                     "u_realised_lag": real.loc[t - 1, "u_realised"],
                     "reserve_ratio_lag": real.loc[t - 1, "reserve_ratio"]})
    return pd.DataFrame(rows)


def exact_p(values: np.ndarray, attempts: np.ndarray, tail: str) -> tuple[float, float, int]:
    k = int(attempts.sum())
    obs = values[attempts == 1].mean()
    means = np.array([values[list(c)].mean()
                      for c in itertools.combinations(range(len(values)), k)])
    if tail == "lower":
        p = float((means <= obs + 1e-12).mean())
    else:
        dev = np.abs(means - means.mean())
        p = float((dev >= abs(obs - means.mean()) - 1e-12).mean())
    return float(obs), p, len(means)


def circular_p(values: np.ndarray, attempts: np.ndarray, tail: str) -> float:
    n = len(values)
    means = np.array([values[np.roll(attempts, s) == 1].mean() for s in range(n)])
    obs = means[0]
    if tail == "lower":
        return float((means <= obs + 1e-12).mean())
    dev = np.abs(means - means.mean())
    return float((dev >= abs(obs - means.mean()) - 1e-12).mean())


def tests(p: pd.DataFrame) -> pd.DataFrame:
    a = p["attempt"].to_numpy()
    spec = [("F_mean_projected_u", "lower", True), ("F3_projected_u_h3", "lower", False),
            ("u_realised_lag", "lower", False), ("reserve_ratio_lag", "two-sided", False)]
    rows = []
    for col, tail, primary in spec:
        x = p[col].to_numpy(float)
        obs, pe, n_perm = exact_p(x, a, tail)
        rows.append({"predictor": col, "tail": tail, "primary": primary,
                     "n_years": len(x), "n_attempts": int(a.sum()),
                     "mean_attempt_years": round(obs, 4),
                     "mean_other_years": round(float(x[a == 0].mean()), 4),
                     "p_exact": round(pe, 4), "n_placements": n_perm,
                     "p_circular": round(circular_p(x, a, tail), 4)})
    out = pd.DataFrame(rows)
    pf = out.loc[out["predictor"] == "F_mean_projected_u", "p_exact"].iloc[0]
    pu = out.loc[out["predictor"] == "u_realised_lag", "p_exact"].iloc[0]
    pr = out.loc[out["predictor"] == "reserve_ratio_lag", "p_exact"].iloc[0]
    out["reading"] = ""
    out.loc[out["predictor"] == "F_mean_projected_u", "reading"] = (
        "supported (exploratory)" if pf <= 0.10 and pf < pu
        else "not supported" if pf > 0.2 else "inconclusive")
    out.loc[out["predictor"] == "reserve_ratio_lag", "reading"] = (
        "consistent with no fund effect" if pr > 0.2 else "fund level associated")
    return out


def forecast_errors() -> tuple[pd.DataFrame, pd.DataFrame]:
    v = pd.read_csv(VINTAGES)
    real = realised()["u_realised"]
    proj = v[(v["kind"] == "projection") & (v["horizon"].between(1, MAX_H))].copy()
    proj = proj[proj["year"].isin(real.index)]
    proj["u_realised"] = proj["year"].map(real)
    proj["error_pp"] = proj["u_pct_of_expenditure"] - proj["u_realised"]
    err = proj[["vintage", "year", "horizon", "u_pct_of_expenditure", "u_realised",
                "error_pp"]].rename(columns={"u_pct_of_expenditure": "u_projected"})
    summ = err.groupby("horizon").agg(
        n_vintages=("error_pp", "size"), mean_error_pp=("error_pp", "mean"),
        median_error_pp=("error_pp", "median"),
        share_negative=("error_pp", lambda e: (e < 0).mean()),
        min_error_pp=("error_pp", "min"), max_error_pp=("error_pp", "max")).reset_index()
    return err.round(4), summ.round(4)


def decided_not_in_force() -> list[int]:
    """Years after a financing decision and before its entry into force (refractory)."""
    a = P.attempts()
    a = a[(a["outcome"] == "adopted") & (a["effective_date"] != "")]
    years = set()
    for r in a.itertuples(index=False):
        years.update(range(r.decision_year + 1, int(r.effective_date[:4]) + 1))
    return sorted(y for y in years if FIRST <= y <= LAST)


def figure(p: pd.DataFrame, err: pd.DataFrame) -> None:
    import _style as st
    from matplotlib.ticker import MaxNLocator

    st.apply()
    fig, axes = st.plt.subplots(2, 1, figsize=(10, 7))
    for ax in axes:
        ax.xaxis.set_major_locator(MaxNLocator(integer=True))
    ax = axes[0]
    for y in decided_not_in_force():
        ax.axvspan(y - 0.5, y + 0.5, color=st.BAND, linewidth=0, zorder=0)
    ax.axhline(0, color=st.MUTED, linewidth=0.8)
    ax.plot(p["year"], p["F_mean_projected_u"], color=st.SERIES[0], linewidth=2,
            marker="o", markersize=5, label="Official projection in force (mean of next 5 years)")
    ax.plot(p["year"], p["u_realised_lag"], color=st.SERIES[2], linewidth=2,
            label="Realised result, previous year")
    for y in p.loc[p["attempt"] == 1, "year"]:
        ax.axvline(y, color=st.SERIES[1], linewidth=1.5, alpha=0.8)
    ax.set_ylabel("Distribution result, % of spending", fontsize=8)
    ax.set_title("What decision-makers were shown, and when they decided, 2009–2026")
    ax.legend(loc="lower left", fontsize=8)
    ax = axes[1]
    ax.axhline(0, color=st.MUTED, linewidth=0.8)
    for h, color in zip((1, 3, 5), (st.SERIES[0], st.SERIES[2], st.SERIES[3]), strict=True):
        g = err[err["horizon"] == h]
        ax.plot(g["vintage"], g["error_pp"], color=color, linewidth=2, marker="o",
                markersize=4, label=f"Horizon {h} year{'s' if h > 1 else ''}")
    ax.set_ylabel("Projected minus realised, pp", fontsize=8)
    ax.set_xlabel("Vintage", fontsize=8)
    ax.set_title("Forecast error of each vintage (below zero: too pessimistic)", fontsize=11)
    ax.legend(loc="lower left", fontsize=8)
    st.note(axes[0], "Vertical lines: financing attempts. Shaded: a decided measure not yet in "
                     "force. Projection: BSV current-law reference, previous year's vintage.")
    st.save(fig, FIGURE)


def tests_posthoc(p: pd.DataFrame) -> pd.DataFrame:
    """POST HOC (defined after seeing the primary results): years in which a decided
    financing measure is not yet in force are not at risk of a new decision."""
    excluded = decided_not_in_force()
    q = p[~p["year"].isin(excluded)].reset_index(drop=True)
    t = tests(q).drop(columns=["reading"])
    t.insert(0, "analysis", "post hoc: at-risk years only")
    t["excluded_years"] = " ".join(map(str, excluded))
    return t


def main() -> None:
    p = panel()
    t = tests(p)
    tests_posthoc(p).to_csv(OUT / "c1c_tests_posthoc.csv", index=False)
    err, summ = forecast_errors()
    OUT.mkdir(parents=True, exist_ok=True)
    p.round(4).to_csv(OUT / "c1c_panel.csv", index=False)
    t.to_csv(OUT / "c1c_tests.csv", index=False)
    err.to_csv(OUT / "c1c_forecast_errors.csv", index=False)
    summ.to_csv(OUT / "c1c_error_summary.csv", index=False)
    figure(p, err)
    with pd.option_context("display.width", 220, "display.max_columns", 20):
        print(p.round(2).to_string(index=False))
        print(t.to_string(index=False))
        print(summ.to_string(index=False))


if __name__ == "__main__":
    main()
