import importlib.util
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from oasi_model import policy as P

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data/reference/policy_model"
SPEC = importlib.util.spec_from_file_location(
    "c1", ROOT / "analysis/models/c1_reactive_policy.py")
c1 = importlib.util.module_from_spec(SPEC)
sys.modules["c1"] = c1
SPEC.loader.exec_module(c1)


def test_attempts_follow_design_definition():
    a = P.attempts()
    assert a["origin"].isin(P.PARLIAMENTARY_ORIGINS).all()
    assert not (a["direction"] == "capital_in").any()
    assert {"V2004_VAT", "V2017_VAT", "FM2026", "R1964", "D1978"} <= set(a["measure_id"])
    assert not {"V2006_SNB", "V2015_INHERIT", "L2007"} & set(a["measure_id"])
    assert "L2007" in set(P.attempts(include_capital=True)["measure_id"])


def test_panel_predictors_are_lagged():
    p = P.panel()
    st = P.state()
    assert p.index.min() == 1949 and p.index.max() == 2026
    assert p.loc[1976, "deficit_lag"] == st.loc[1975, "deficit"]
    assert p.loc[2026, "reserve_lag"] == pytest.approx(st.loc[2025, "reserve_ratio"])
    assert np.isnan(p.loc[2026, "deficit_same_year"])
    # years since last attempt resets after an attempt year
    assert p.loc[1964, "years_since_attempt"] == 1
    assert p["years_since_attempt"].max() <= P.Y_CAP


def test_lag_data_exclude_enabling_votes():
    lags = P.lags()
    assert not set(lags["measure_id"]) & P.ENABLING
    assert (lags["lag_years"] >= 0).all()


def test_decision_rule_reproduces_committed_decision():
    scores = pd.read_csv(OUT / "c1_backtest_scores.csv")
    committed = pd.read_csv(OUT / "c1_decision.csv")
    recomputed = c1.decision(scores)
    pd.testing.assert_frame_equal(recomputed.reset_index(drop=True),
                                  committed, check_dtype=False)


def test_backtests_use_only_past_data():
    scores = pd.read_csv(OUT / "c1_backtest_scores.csv")
    assert (scores["year"] == scores["origin"] + 1).all()
    assert (scores["diverging"] == 0).all()
    assert set(scores["spec"]) == set(c1.SPECS)


def test_ballot_and_lag_submodels_are_current():
    committed = pd.read_csv(OUT / "c1_ballot_lag.csv")
    pd.testing.assert_frame_equal(c1.ballot_and_lag(), committed, check_dtype=False)


def test_full_sample_fit_matches_committed_summary():
    pytest.importorskip("numpyro")
    from oasi_model import policy_models as M

    p = P.panel()
    y = p["attempt"].to_numpy(float)
    fit = M.fit(P.design(p, "M1"), y)
    beta = M.flat(fit["samples"], "beta")[:, 0]
    post = pd.read_csv(OUT / "c1_posterior_summary.csv")
    row = post[(post["spec"] == "primary") & (post["model"] == "M1")
               & (post["parameter"] == "beta_D")].iloc[0]
    assert fit["diverging"] == 0
    assert abs(beta.mean() - row["mean"]) < 0.05
