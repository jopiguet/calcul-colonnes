import importlib.util
import sys
from pathlib import Path

import pandas as pd

from oasi_model import policy as P

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data/reference/policy_model"


def load(name: str, path: str):
    spec = importlib.util.spec_from_file_location(name, ROOT / path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


c1d = load("c1d", "analysis/models/c1d_refractory.py")
c2 = load("c2", "analysis/models/c2_measure_size.py")


def test_refractory_years_follow_rule():
    years = P.refractory_years()
    assert years == [1964, 1969, 1973, 1978, 1979, 1999, 2000, 2019, 2020, 2022, 2023, 2024]
    p = P.refractory_panel()
    assert int(p.loc[p["refractory"] == 1, "attempt"].sum()) == 0


def test_c1d_decision_reproduces_committed():
    scores = pd.read_csv(OUT / "c1d_backtest_scores.csv")
    committed = pd.read_csv(OUT / "c1d_decision.csv")
    pd.testing.assert_frame_equal(c1d.decision(scores), committed, check_dtype=False)
    assert (scores["year"] == scores["origin"] + 1).all()
    assert (scores["diverging"] == 0).all()
    m0 = scores[scores["model"] == "M0"].reset_index(drop=True)
    pd.testing.assert_frame_equal(m0, c1d.m0_scores(), check_dtype=False)


def test_c2_effects_are_current():
    rows, totals = c2.effects()
    pd.testing.assert_frame_equal(rows, pd.read_csv(OUT / "c2_measure_effects.csv"),
                                  check_dtype=False)
    pd.testing.assert_frame_equal(totals, pd.read_csv(OUT / "c2_measure_totals.csv"),
                                  check_dtype=False)


def test_c2_effect_values_and_sets():
    t = pd.read_csv(OUT / "c2_measure_totals.csv").set_index("measure_id")
    assert abs(t.loc["V2019_STAF", "effect_pct"] - 4.3667) < 1e-3
    assert t.loc["D1975A", "effect_pct"] < 0
    primary = set(t.index[t["in_primary_size_data"]])
    assert primary == {"D1975B", "D1978", "V1978_9TH", "L1999", "V2019_STAF", "V2022_VAT"}
    assert pd.isna(t.loc["L2000", "effect_pct"])


def test_c2_adjusted_errors_current():
    _, totals = c2.effects()
    pd.testing.assert_frame_equal(c2.adjusted_errors(totals),
                                  pd.read_csv(OUT / "c2_adjusted_errors.csv"),
                                  check_dtype=False)
