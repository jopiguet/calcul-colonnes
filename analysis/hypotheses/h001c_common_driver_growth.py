"""H001c: does economic growth explain why financing decisions fall in deficit years?

Run from the repository root:
    python analysis/hypotheses/h001c_common_driver_growth.py

Writes:
    data/reference/hypotheses/h001c_results.csv
    data/reference/hypotheses/h001c_annual_panel.csv
    docs/research/figures/h001c_growth_deficits_decisions.png

The test design, primary specification and the readings of each outcome were fixed
in docs/hypotheses/H001c-common-driver-growth.md before any growth figure was
computed.

Tests:
    I1  deficit years grow less than surplus years (circular shift of deficit pattern)
    I2  decision years grow less than chance (circular shift of decision years)
    I3  decisions favour deficit years among years of similar growth (stratified
        resampling within growth strata)  <- primary, terciles, growth in t
    I4  decision years grow less among years of the same deficit status (stratified
        resampling within deficit/surplus)
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))
sys.path.insert(0, str(ROOT / "analysis/exploratory"))

from oasi_model.permutation import (  # noqa: E402
    circular_shift_years,
    lower_p,
    stratified_resample,
    upper_p,
)

INDICATORS = ROOT / "data/reference/oasi_joint_indicators_1948_2025.csv"
E01 = ROOT / "data/reference/macro/e01_gdp_long_series.csv"
E03 = ROOT / "data/reference/macro/e03_wages_cpi_long.csv"
REGISTER = ROOT / "data/metadata/event_decision_dates.csv"
OUT = ROOT / "data/reference/hypotheses/h001c_results.csv"
OUT_PANEL = ROOT / "data/reference/hypotheses/h001c_annual_panel.csv"
FIGURE = ROOT / "docs/research/figures/h001c_growth_deficits_decisions.png"

FIRST, LAST = 1949, 2025
DRAWS, SEED = 100_000, 20261202
PRIMARY = {"growth": "gdp_t", "strata": 3}
GROWTH_MEASURES = ("gdp_t", "gdp_t_minus_1", "gdp_mean_t_minus_1_t", "real_wage_t")
STRATA = {2: "halves", 3: "terciles", 4: "quartiles"}


def panel() -> pd.DataFrame:
    ind = pd.read_csv(INDICATORS).set_index("year")
    e01 = pd.read_csv(E01).set_index("year")
    e03 = pd.read_csv(E03)
    real_wage = e03[(e03["sex"] == "total") & (e03["wage_type"] == "real")].set_index(
        "year")["wage_change_pct"].astype(float)
    g = e01["gdp_prices_of_preceding_year_change_pct"].astype(float)
    years = pd.Index(range(FIRST, LAST + 1), name="year")
    p = pd.DataFrame(index=years)
    p["distribution_result_mio_chf"] = ind["distribution_result_mio_chf"]
    p["deficit"] = p["distribution_result_mio_chf"] < 0
    p["gdp_t"] = g
    p["gdp_t_minus_1"] = g.reindex(years - 1).to_numpy()
    p["gdp_mean_t_minus_1_t"] = (p["gdp_t"] + p["gdp_t_minus_1"]) / 2
    p["real_wage_t"] = real_wage
    p["gdp_retropolated"] = e01["retropolated_pre_1995"].reindex(years)
    reg = pd.read_csv(REGISTER, keep_default_na=False)
    dec = reg["parliament_decision_date"].str[:4].astype(int)
    p["n_parliament_decisions"] = dec.value_counts().reindex(years, fill_value=0)
    if p[["distribution_result_mio_chf", "gdp_t"]].isna().any().any():
        raise ValueError("panel has missing deficit or growth values")
    return p


def decision_years(p: pd.DataFrame) -> list[int]:
    return [int(y) for y, n in p["n_parliament_decisions"].items() for _ in range(n)]


def strata_for(series: pd.Series, k: int) -> dict[int, int]:
    s = series.dropna()
    return {int(y): int(q) for y, q in pd.qcut(s, k, labels=False).items()}


def evaluate(p: pd.DataFrame) -> pd.DataFrame:
    dec = decision_years(p)
    deficit = p["deficit"]
    rows = []

    def add(test, growth, strata, observed, null, p_value, tail, n_years):
        rows.append({
            "test": test, "growth_measure": growth, "strata": strata,
            "observed": round(float(observed), 4), "null_mean": round(float(null.mean()), 4),
            "p_value": round(p_value, 4), "tail": tail, "n_years": n_years,
            "primary": test == "I3" and growth == PRIMARY["growth"]
            and strata == STRATA[PRIMARY["strata"]],
        })

    for growth in GROWTH_MEASURES:
        g = p[growth]
        ok = g.notna()
        years = p.index[ok]
        first, last = int(years.min()), int(years.max())
        if len(years) != last - first + 1:
            raise ValueError(f"{growth}: coverage is not contiguous")
        gv, dv = g[ok], deficit[ok]
        dec_in = [y for y in dec if first <= y <= last]

        # I1: surplus minus deficit mean growth, deficit pattern shifted cyclically.
        dyears = [int(y) for y in dv.index[dv]]
        shifted = circular_shift_years(dyears, first, last)
        null = np.array([gv.drop(row).mean() - gv.loc[row].mean() for row in shifted])
        add("I1", growth, "none", null[0], null, upper_p(null, null[0]), "upper", len(years))

        # I2: mean growth in decision years, decision years shifted cyclically.
        shifted = circular_shift_years(dec_in, first, last)
        null = gv.loc[shifted.ravel()].to_numpy().reshape(shifted.shape).mean(axis=1)
        add("I2", growth, "none", null[0], null, lower_p(null, null[0]), "lower", len(years))

        # I3: deficit hits holding each decision's growth stratum fixed.
        observed = int(dv.loc[dec_in].sum())
        for k, name in STRATA.items():
            draws = stratified_resample(dec_in, strata_for(gv, k), DRAWS, SEED)
            null = dv.loc[draws.ravel()].to_numpy().reshape(draws.shape).sum(axis=1)
            add("I3", growth, name, observed, null, upper_p(null, observed), "upper",
                len(years))

        # I4: mean decision-year growth holding each decision's deficit status fixed.
        status = {int(y): bool(v) for y, v in dv.items()}
        draws = stratified_resample(dec_in, status, DRAWS, SEED)
        null = gv.loc[draws.ravel()].to_numpy().reshape(draws.shape).mean(axis=1)
        observed = float(gv.loc[dec_in].mean())
        add("I4", growth, "deficit_status", observed, null, lower_p(null, observed),
            "lower", len(years))
    return pd.DataFrame(rows)


def figure(p: pd.DataFrame) -> None:
    import _style as st

    st.apply()
    fig, ax = st.plt.subplots(figsize=(10, 4.2))
    for y in p.index[p["deficit"]]:
        ax.axvspan(y - 0.5, y + 0.5, color=st.BAND, linewidth=0, zorder=0)
    ax.axhline(0, color=st.MUTED, linewidth=0.8, zorder=1)
    ax.plot(p.index, p["gdp_t"], color=st.SERIES[0], linewidth=2, zorder=2,
            label="Real GDP growth")
    dec = sorted(set(decision_years(p)))
    ax.plot(dec, p.loc[dec, "gdp_t"], marker="s", markersize=8, linestyle="",
            color=st.SERIES[1], markeredgecolor="white", markeredgewidth=2, zorder=3,
            label="Parliamentary financing decision")
    ax.set(title="Real GDP growth, deficit years and financing decisions, 1949–2025",
           xlabel="Year", ylabel="Real GDP growth, %", xlim=(1948, 2026))
    ax.legend(loc="lower left", fontsize=8)
    st.note(ax, "Shaded: years with a negative distribution result. Growth before 1995 is a "
                "BFS retropolation. Sources: E01, BFS/BSV accounts, event_decision_dates.csv.")
    st.save(fig, FIGURE)


def main() -> None:
    p = panel()
    results = evaluate(p)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    results.to_csv(OUT, index=False)
    p.to_csv(OUT_PANEL)
    figure(p)
    with pd.option_context("display.width", 200, "display.max_rows", 100):
        print(results.to_string(index=False))
        print(p.groupby("deficit")[list(GROWTH_MEASURES)].mean().round(2))
        print(p.loc[decision_years(p), ["deficit", *GROWTH_MEASURES]])


if __name__ == "__main__":
    main()
