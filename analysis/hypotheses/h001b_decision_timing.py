"""H001b: are financing measures decided during deficit runs?

Run from the repository root:
    python analysis/hypotheses/h001b_decision_timing.py

Writes:
    data/reference/hypotheses/h001b_decision_timing_results.csv
    data/reference/hypotheses/h001b_measure_timeline.csv
    docs/research/figures/h001b_decision_timeline.png

The H001 record (v0.14.0) stated before the decision dates were collected that
decisions falling within deficit runs would strengthen the policy-response
interpretation, and decisions set years earlier would weaken it. This script tests
that statement.

Statistic: the number of measures whose dated step (proposal, parliamentary
decision, binding decision, entry into force) falls in a year with a negative
distribution result. Reference distribution: every cyclic shift of the deficit-year
pattern over 1948-2025. This preserves the clustering of deficits in runs, which a
uniform null would ignore. The uniform null is reported for comparison only.
"""

from __future__ import annotations

import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))
sys.path.insert(0, str(ROOT / "analysis/exploratory"))

from oasi_model.permutation import (  # noqa: E402
    Window,
    circular_shift_null,
    hits,
    uniform_anchor_null,
    upper_p,
)

INDICATORS = ROOT / "data/reference/oasi_joint_indicators_1948_2025.csv"
REGISTER = ROOT / "data/metadata/event_decision_dates.csv"
OUT = ROOT / "data/reference/hypotheses/h001b_decision_timing_results.csv"
OUT_TIMELINE = ROOT / "data/reference/hypotheses/h001b_measure_timeline.csv"
FIGURE = ROOT / "docs/research/figures/h001b_decision_timeline.png"
FIRST, LAST = 1948, 2025
SAME_YEAR = Window(0, 0)
PRIMARY = "parliament_decision"
SWISSVOTES = ROOT / "data/reference/policy/swissvotes_oasi_related.csv"
# Financing measures adopted by parliament but rejected at the ballot (selection check):
# 2004 VAT increase for OASI/DI (Swissvotes 508) and 2017 VAT additional financing
# (Swissvotes 614, voted together with the AV2020 reform).
FAILED_FINANCING_ANR = (508.0, 614.0)


def deficit_years() -> set[int]:
    ind = pd.read_csv(INDICATORS).set_index("year")
    return set(ind.index[ind["distribution_result_mio_chf"] < 0].astype(int))


def runs() -> list[tuple[int, int]]:
    years = sorted(deficit_years())
    out, start, prev = [], None, None
    for y in years:
        if start is None:
            start = y
        elif y != prev + 1:
            out.append((start, prev))
            start = y
        prev = y
    out.append((start, prev))
    return out


def timeline() -> pd.DataFrame:
    reg = pd.read_csv(REGISTER, keep_default_na=False)

    def year(s: str) -> int | None:
        return int(s[:4]) if s else None

    tl = pd.DataFrame({
        "measure_id": reg["measure_id"],
        "proposal": reg["proposal_date"].map(year),
        "parliament_decision": reg["parliament_decision_date"].map(year),
        "binding_decision": reg["binding_decision_date"].map(year),
        "entry_into_force": reg["effective_year"].astype(int),
        "enabling_vote": reg["enabling_vote_date"].map(year),
    })
    # Earliest dated commitment: constitutional enabling vote if any, else proposal,
    # else the parliamentary decision.
    tl["earliest_commitment"] = tl["enabling_vote"].fillna(tl["proposal"]).fillna(
        tl["parliament_decision"])
    d = deficit_years()
    for col in ("proposal", "parliament_decision", "binding_decision", "entry_into_force",
                "earliest_commitment"):
        tl[f"{col}_in_deficit_year"] = tl[col].map(
            lambda y: None if pd.isna(y) else int(y) in d)
    return tl


def evaluate(tl: pd.DataFrame) -> pd.DataFrame:
    d = deficit_years()
    eligible = list(range(FIRST, LAST + 1))
    rows = []
    for step in ("proposal", "parliament_decision", "binding_decision", "entry_into_force",
                 "earliest_commitment"):
        anchors = [int(y) for y in tl[step].dropna()]
        observed = hits(anchors, d, SAME_YEAR)
        shift = circular_shift_null(anchors, d, SAME_YEAR, FIRST, LAST)
        uni = uniform_anchor_null(len(anchors), d, SAME_YEAR, eligible)
        rows.append({
            "timing": step, "n_measures": len(anchors), "in_deficit_year": observed,
            "share_of_years_in_deficit": round(len(d) / len(eligible), 4),
            "expected_circular": round(float(shift.mean()), 3),
            "p_circular_shift": round(upper_p(shift, observed), 4),
            "expected_uniform": round(float(uni.mean()), 3),
            "p_uniform": round(upper_p(uni, observed), 4),
            "primary": step == PRIMARY,
        })
    # Selection sensitivity: add rejected financing attempts at their parliamentary date.
    sv = pd.read_csv(SWISSVOTES).set_index("anr")
    failed = [int(sv.loc[a, "parliament_date"][:4]) for a in FAILED_FINANCING_ANR]
    anchors = [int(y) for y in tl["parliament_decision"].dropna()] + failed
    observed = hits(anchors, d, SAME_YEAR)
    shift = circular_shift_null(anchors, d, SAME_YEAR, FIRST, LAST)
    uni = uniform_anchor_null(len(anchors), d, SAME_YEAR, eligible)
    rows.append({
        "timing": "parliament_decision_incl_rejected", "n_measures": len(anchors),
        "in_deficit_year": observed,
        "share_of_years_in_deficit": round(len(d) / len(eligible), 4),
        "expected_circular": round(float(shift.mean()), 3),
        "p_circular_shift": round(upper_p(shift, observed), 4),
        "expected_uniform": round(float(uni.mean()), 3),
        "p_uniform": round(upper_p(uni, observed), 4),
        "primary": False,
    })
    return pd.DataFrame(rows)


def figure(tl: pd.DataFrame) -> None:
    import _style as st

    st.apply()
    fig, ax = st.plt.subplots(figsize=(10, 4.2))
    for start, end in runs():
        ax.axvspan(start - 0.5, end + 0.5, color=st.BAND, zorder=0)
    labels = list(tl["measure_id"])
    for i, row in tl.reset_index(drop=True).iterrows():
        y = len(labels) - i
        pts = [row[c] for c in ("enabling_vote", "proposal", "parliament_decision",
                                "entry_into_force") if pd.notna(row[c])]
        ax.plot([min(pts), max(pts)], [y, y], color=st.MUTED, linewidth=1, zorder=1)
        for col, marker, color, label in (
                ("enabling_vote", "D", st.SERIES[3], "Constitutional enabling vote"),
                ("proposal", "o", st.SERIES[1], "Federal Council message"),
                ("parliament_decision", "s", st.SERIES[0], "Parliamentary decision"),
                ("entry_into_force", "^", st.SERIES[2], "Entry into force")):
            if pd.notna(row[col]):
                ax.plot([row[col]], [y], marker=marker, markersize=7, color=color,
                        linestyle="", label=label if i == 0 or col == "enabling_vote"
                        and row["measure_id"] == "FM1999" else None, zorder=3)
    ax.set_yticks(range(len(labels), 0, -1))
    ax.set_yticklabels([m.replace("FM", "") for m in labels])
    ax.set(title="Financing measures: proposal, decision and entry into force against "
                 "deficit runs", xlabel="Year", ylabel="Measure (effective year)",
           xlim=(1960, 2024))
    ax.grid(axis="y", visible=False)
    handles, lbls = ax.get_legend_handles_labels()
    uniq = dict(zip(lbls, handles, strict=True))
    ax.legend(uniq.values(), uniq.keys(), loc="upper right", fontsize=8)
    st.note(ax, "Shaded: years with a negative distribution result. 1969 decision dated to "
                "year only; markers in the same year overlap. Sources: event_decision_dates.csv.")
    st.save(fig, FIGURE)


def main() -> None:
    tl = timeline()
    results = evaluate(tl)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    results.to_csv(OUT, index=False)
    tl.to_csv(OUT_TIMELINE, index=False)
    figure(tl)
    with pd.option_context("display.width", 200):
        print(results.drop(columns="primary").to_string(index=False))
        print(tl.to_string(index=False))


if __name__ == "__main__":
    main()
