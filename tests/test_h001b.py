import importlib.util
import sys
from pathlib import Path

import pandas as pd
import pytest

from oasi_model.permutation import circular_shift_null, hits, upper_p

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "analysis/exploratory"))
SPEC = importlib.util.spec_from_file_location(
    "h001b", ROOT / "analysis/hypotheses/h001b_decision_timing.py")
h001b = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(h001b)
REGISTER = pd.read_csv(ROOT / "data/metadata/event_decision_dates.csv", keep_default_na=False)
RESULTS = pd.read_csv(ROOT / "data/reference/hypotheses/h001b_decision_timing_results.csv")
SWISSVOTES_RAW = ROOT / "data/raw/swissvotes/DATASET_CSV_30-11-2026.csv"


def test_matplotlib_is_not_imported_at_module_level():
    assert "matplotlib" not in vars(h001b)


def test_register_covers_every_financing_event():
    events = pd.read_csv(ROOT / "data/metadata/events.csv")
    fin = events[events["event_type"].isin(["contribution_rate", "financing"])]
    years = set(fin["event_date"].astype(str).str[:4].astype(int))
    assert years == set(REGISTER["effective_year"].astype(int))


def test_decisions_precede_entry_into_force_and_have_sources():
    for row in REGISTER.itertuples(index=False):
        assert row.sources
        assert int(row.parliament_decision_date[:4]) <= int(row.effective_year)
        if row.proposal_date:
            # compare at the coarser of the two precisions
            n = min(len(row.proposal_date), len(row.parliament_decision_date))
            assert row.proposal_date[:n] <= row.parliament_decision_date[:n]
        if row.popular_vote_date:
            assert row.binding_decision_date == row.popular_vote_date
        else:
            assert row.binding_decision_date == row.parliament_decision_date


@pytest.mark.raw_data
def test_register_dates_match_swissvotes():
    sv = pd.read_csv(SWISSVOTES_RAW, sep=";", encoding="utf-8-sig", dtype=str)
    sv["anr"] = sv["anr"].astype(float)
    sv = sv.set_index("anr")
    for row in REGISTER[REGISTER["swissvotes_anr"] != ""].itertuples(index=False):
        rec = sv.loc[float(row.swissvotes_anr)]
        vote = pd.to_datetime(rec["datum"], dayfirst=True).strftime("%Y-%m-%d")
        assert vote in (row.popular_vote_date, row.enabling_vote_date), row.measure_id


def test_committed_results_are_current():
    tl = h001b.timeline()
    d = h001b.deficit_years()
    recomputed = h001b.evaluate(tl).set_index("timing")
    committed = RESULTS.set_index("timing")
    pd.testing.assert_frame_equal(
        recomputed[["n_measures", "in_deficit_year", "p_circular_shift"]],
        committed[["n_measures", "in_deficit_year", "p_circular_shift"]],
        check_dtype=False)
    anchors = [int(y) for y in tl["parliament_decision"]]
    null = circular_shift_null(anchors, d, h001b.SAME_YEAR, h001b.FIRST, h001b.LAST)
    obs = hits(anchors, d, h001b.SAME_YEAR)
    assert round(upper_p(null, obs), 4) == committed.loc["parliament_decision",
                                                         "p_circular_shift"]


def test_primary_is_parliament_decision_and_declared_once():
    primary = RESULTS[RESULTS["primary"]]
    assert list(primary["timing"]) == ["parliament_decision"]
