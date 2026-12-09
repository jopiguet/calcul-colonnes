import importlib.util
from pathlib import Path

import pandas as pd

from oasi_model.permutation import Window, circular_shift_null, hits, upper_p

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "h001", ROOT / "analysis/hypotheses/h001_runs_events_permutation.py")
h001 = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(h001)
RESULTS = pd.read_csv(ROOT / "data/reference/hypotheses/h001_permutation_results.csv")


def test_runs_match_the_descriptive_analysis():
    assert h001.runs() == [(1964, 1964), (1967, 1969), (1975, 1980), (1984, 1986),
                           (1993, 1999), (2014, 2019)]


def test_committed_circular_shift_results_are_current():
    episodes = h001.runs()
    anchors = {"run_end": [e for _, e in episodes], "run_start": [s for s, _ in episodes]}
    windows = {w.label(): w for w in h001.WINDOWS}
    for row in RESULTS.itertuples(index=False):
        ev = h001.event_years(h001.EVENT_SETS[row.event_set])
        w = windows[row.window]
        a = anchors[row.anchor]
        assert hits(a, ev, w) == row.observed_hits
        null = circular_shift_null(a, ev, w, h001.FIRST, h001.LAST)
        assert round(upper_p(null, row.observed_hits), 4) == row.p_circular_shift


def test_primary_specification_is_declared_once():
    primary = RESULTS[RESULTS["primary"]]
    assert len(primary) == 1
    row = primary.iloc[0]
    assert (row.event_set, row.window, row.anchor) == ("financing", Window(1, 1).label(),
                                                       "run_end")
