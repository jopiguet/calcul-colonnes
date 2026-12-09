"""H001: do negative distribution-result runs end near financing or parameter events
more often than chance?

Run from the repository root:
    python analysis/hypotheses/h001_runs_events_permutation.py

Writes:
    data/reference/hypotheses/h001_permutation_results.csv
    docs/research/figures/h001_null_distribution.png

Status: exploratory. The pattern was noticed in v0.13.0 in the same data, so the
p-values describe how unusual the observed configuration is under each null; they
are not a confirmatory test. All specifications are reported; none is selected.
See docs/hypotheses/H001-distribution-runs-and-events.md.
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
    window_coverage,
)

INDICATORS = ROOT / "data/reference/oasi_joint_indicators_1948_2025.csv"
EVENTS = ROOT / "data/metadata/events.csv"
OUT = ROOT / "data/reference/hypotheses/h001_permutation_results.csv"
FIGURE = ROOT / "docs/research/figures/h001_null_distribution.png"
FIRST, LAST = 1948, 2025

# Event sets are defined by event type only, decided before computing results.
EVENT_SETS = {
    "financing": ["contribution_rate", "financing"],
    "financing_legal": ["contribution_rate", "financing", "legal_revision"],
    "financing_legal_age": ["contribution_rate", "financing", "legal_revision",
                            "retirement_age"],
}
WINDOWS = [Window(0, 0), Window(1, 1), Window(2, 2), Window(0, 1)]
PRIMARY = ("financing", Window(1, 1))


def event_years(types: list[str]) -> set[int]:
    events = pd.read_csv(EVENTS, keep_default_na=False)
    years: set[int] = set()
    for d in events.loc[events["event_type"].isin(types), "event_date"]:
        a, _, b = d.partition("/")
        years.update(range(int(a[:4]), int(b[:4]) + 1) if b else [int(a[:4])])
    return {y for y in years if FIRST <= y <= LAST}


def runs() -> list[tuple[int, int]]:
    ind = pd.read_csv(INDICATORS).set_index("year")
    neg = ind["distribution_result_mio_chf"] < 0
    out, start = [], None
    for year, flag in neg.items():
        if flag and start is None:
            start = year
        if not flag and start is not None:
            out.append((start, year - 1))
            start = None
    if start is not None:
        out.append((start, LAST))
    return out


def evaluate() -> pd.DataFrame:
    episodes = runs()
    ends = [e for _, e in episodes]
    starts = [s for s, _ in episodes]
    eligible = list(range(FIRST + 1, LAST + 1))
    rows = []
    for set_name, types in EVENT_SETS.items():
        ev = event_years(types)
        for w in WINDOWS:
            for anchor_name, anchors in (("run_end", ends), ("run_start", starts)):
                observed = hits(anchors, ev, w)
                shift_null = circular_shift_null(anchors, ev, w, FIRST, LAST)
                uni_null = uniform_anchor_null(len(anchors), ev, w, eligible)
                rows.append({
                    "event_set": set_name, "event_years_in_period": len(ev),
                    "window": w.label(), "anchor": anchor_name, "n_runs": len(anchors),
                    "observed_hits": observed,
                    "window_coverage_share": round(window_coverage(ev, w, FIRST, LAST), 4),
                    "expected_hits_circular": round(float(shift_null.mean()), 3),
                    "p_circular_shift": round(upper_p(shift_null, observed), 4),
                    "expected_hits_uniform": round(float(uni_null.mean()), 3),
                    "p_uniform_anchor": round(upper_p(uni_null, observed), 4),
                    "primary": (set_name, w) == PRIMARY and anchor_name == "run_end",
                })
    return pd.DataFrame(rows)


def figure(results: pd.DataFrame) -> None:
    import _style as st  # plotting dependency loaded only when drawing

    st.apply()
    set_name, w = PRIMARY
    ev = event_years(EVENT_SETS[set_name])
    episodes = runs()
    fig, ax = st.plt.subplots(figsize=(9, 4.5))
    for anchor_name, anchors, color, offset in (
            ("run ends", [e for _, e in episodes], st.SERIES[0], -0.18),
            ("run starts (control)", [s for s, _ in episodes], st.SERIES[1], 0.18)):
        null = circular_shift_null(anchors, ev, w, FIRST, LAST)
        counts = pd.Series(null).value_counts().reindex(range(len(anchors) + 1), fill_value=0)
        ax.bar(counts.index + offset, counts.to_numpy() / len(null), width=0.34, color=color,
               label=f"Null distribution, {anchor_name}")
        obs = hits(anchors, ev, w)
        ax.annotate(f"observed {anchor_name}: {obs}", (obs + offset, counts[obs] / len(null)),
                    xytext=(0, 14), textcoords="offset points", ha="center", fontsize=8,
                    color=st.TEXT, arrowprops={"arrowstyle": "-", "color": st.MUTED,
                                               "lw": 0.8})
    ax.set(title="H001: runs with a financing event within ±1 year, versus chance",
           xlabel="Number of the 6 negative runs with an event in the window",
           ylabel="Share of the 78 cyclic shifts", ylim=(0, 0.56))
    ax.legend(loc="upper right")
    st.note(ax, "Exact circular-shift null over 1948–2025. Exploratory: the pattern was noticed "
                "in the same data.")
    st.save(fig, FIGURE)


def main() -> None:
    results = evaluate()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    results.to_csv(OUT, index=False)
    figure(results)
    with pd.option_context("display.width", 200):
        print(results.drop(columns=["primary"]).to_string(index=False))


if __name__ == "__main__":
    main()
