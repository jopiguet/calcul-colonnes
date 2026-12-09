import importlib.util
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "analysis/exploratory"))
SPEC = importlib.util.spec_from_file_location(
    "h001c", ROOT / "analysis/hypotheses/h001c_common_driver_growth.py")
h001c = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(h001c)
RESULTS = pd.read_csv(ROOT / "data/reference/hypotheses/h001c_results.csv")


def test_matplotlib_is_not_imported_at_module_level():
    assert "matplotlib" not in vars(h001c)


def test_panel_is_complete_and_matches_h001b_decisions():
    p = h001c.panel()
    assert p.index.min() == 1949 and p.index.max() == 2025
    assert p["gdp_t"].notna().all()
    reg = pd.read_csv(ROOT / "data/metadata/event_decision_dates.csv", keep_default_na=False)
    expected = sorted(reg["parliament_decision_date"].str[:4].astype(int))
    assert sorted(h001c.decision_years(p)) == expected
    b = pd.read_csv(ROOT / "data/reference/hypotheses/h001b_decision_timing_results.csv")
    k = b.set_index("timing").loc["parliament_decision", "in_deficit_year"]
    assert int(p.loc[h001c.decision_years(p), "deficit"].sum()) == k


def test_lagged_growth_is_previous_year():
    p = h001c.panel()
    assert p.loc[1976, "gdp_t_minus_1"] == p.loc[1975, "gdp_t"]


def test_committed_results_are_current():
    recomputed = h001c.evaluate(h001c.panel())
    pd.testing.assert_frame_equal(recomputed, RESULTS, check_dtype=False)


def test_primary_declared_once():
    primary = RESULTS[RESULTS["primary"]]
    assert len(primary) == 1
    row = primary.iloc[0]
    assert (row.test, row.growth_measure, row.strata) == ("I3", "gdp_t", "terciles")
