import importlib.util
import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data/reference/component_model"


def load(name: str, path: str):
    spec = importlib.util.spec_from_file_location(name, ROOT / path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


c3 = load("c3_components", "analysis/models/c3_components.py")
c3b = load("c3b_components", "analysis/models/c3b_components.py")
EXTRA = ["log_score_model", "refit", "failed", "p_contraction", "max_abs_draw"]


def test_robust_kde_matches_silverman():
    rng = np.random.default_rng(0)
    x = rng.standard_normal(4000)
    from scipy import stats
    bw = 0.9 * min(x.std(ddof=1), np.subtract(*np.percentile(x, [75, 25])) / 1.349) \
        * x.size ** -0.2
    ref = stats.gaussian_kde(x, bw_method=bw / x.std(ddof=1)).logpdf(0.3)[0]
    assert np.isclose(c3b.log_kde_robust(x, 0.3), ref)
    # a few extreme draws barely move the robust score
    y = np.concatenate([x, [1e8, -1e9]])
    assert abs(c3b.log_kde_robust(y, 0.3) - ref) < 0.05


def test_c3c_summary_reproduces_committed():
    scores = pd.read_csv(OUT / "c3c_backtest_scores.csv")
    pit = pd.read_csv(OUT / "c3c_component_pit_by_origin.csv")
    summ, cal, pits = c3.summary_tables(scores.drop(columns=EXTRA), pit)
    pd.testing.assert_frame_equal(summ, pd.read_csv(OUT / "c3c_backtest_summary.csv"),
                                  check_dtype=False)
    pd.testing.assert_frame_equal(pits, pd.read_csv(OUT / "c3c_component_pit.csv"),
                                  check_dtype=False)
    committed = pd.read_csv(OUT / "c3c_calibration.csv")
    pd.testing.assert_frame_equal(cal, committed[cal.columns], check_dtype=False)


def test_c3c_scoring_rule_applied():
    s = pd.read_csv(OUT / "c3c_backtest_scores.csv")
    c = s[s["model"] == "C3"].set_index(["variant", "origin", "h"])
    c = c.assign(failed=c["failed"].astype(bool))
    base = s[s["model"] != "C3"].pivot_table(index=["variant", "origin", "h"],
                                             columns="model", values="log_score")
    ok = c[~c["failed"]]
    assert np.allclose(ok["log_score"], ok["log_score_model"])
    bad = c[c["failed"]]
    if len(bad):
        assert np.allclose(bad["log_score"], base.loc[bad.index].min(axis=1))
    for _, g in s.groupby("variant"):
        assert sorted(g["origin"].unique()) == list(range(1985, 2021))
        assert len(g) == 36 * 5 * 3


def test_c3c_paths_bounded():
    s = pd.read_csv(OUT / "c3c_backtest_scores.csv")
    c = s[s["model"] == "C3"]
    # stationary volatility: no exploding paths of the C3b kind (C3b reached 3e10)
    assert c["max_abs_draw"].max() < 1e4


def test_c3c_final_fit():
    post = pd.read_csv(OUT / "c3c_posterior.csv")
    paths = pd.read_csv(OUT / "c3c_paths.csv")
    assert paths["year"].tolist() == list(range(1976, 2026))
    assert paths["p_contraction_mean"].between(0, 1).all()
    assert {"delta", "p_in", "p_stay"} <= set(post["parameter"])
    assert (post["rhat"] < 1.01).all()


def test_c3c_decision_as_documented():
    s = pd.read_csv(OUT / "c3c_backtest_summary.csv")
    assert s.loc[s["variant"] == "full", "non_inferior"].all()
    assert s.loc[s["variant"] == "no_regime", "non_inferior"].all()
    cal = pd.read_csv(OUT / "c3c_calibration.csv")
    assert (cal["cover90"] >= 0.75).all()
