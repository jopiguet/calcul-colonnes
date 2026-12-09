import importlib.util
import sys
from pathlib import Path

import numpy as np
import pandas as pd

from oasi_model import components as K

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data/reference/component_model"


def load(name: str, path: str):
    spec = importlib.util.spec_from_file_location(name, ROOT / path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


c3 = load("c3_components", "analysis/models/c3_components.py")


def test_calendar_columns():
    p = K.panel()
    sched = p.loc[1981:2025, "scheduled"]
    adj = p.loc[1981:2025, "adjust"]
    # one skip (2017) and one extra adjustment (1993) since the mixed-index rule
    assert list(p.index[(p["scheduled"]) & (~p["adjust"]) & (p.index > 1980)]) == [2017]
    assert list(p.index[(~p["scheduled"]) & (p["adjust"]) & (p.index > 1980)]) == [1993]
    assert int(sched.sum()) == 22 and int(adj.sum()) == 22
    # accumulated mixed index: four years before 2019, one year before 1993
    span = p.loc[2016:2019]
    assert np.isclose(p.loc[2019, "m_acc"], 0.5 * (span["w"] + span["pi"]).sum())
    assert np.isclose(p.loc[1993, "m_acc"], 0.5 * (p.loc[1993, "w"] + p.loc[1993, "pi"]))


def test_c3b_summary_reproduces_committed():
    scores = pd.read_csv(OUT / "c3b_backtest_scores.csv")
    pit = pd.read_csv(OUT / "c3b_component_pit_by_origin.csv")
    summ, cal, pits = c3.summary_tables(
        scores.drop(columns=["log_score_model", "refit", "failed"]), pit)
    pd.testing.assert_frame_equal(summ, pd.read_csv(OUT / "c3b_backtest_summary.csv"),
                                  check_dtype=False)
    pd.testing.assert_frame_equal(pits, pd.read_csv(OUT / "c3b_component_pit.csv"),
                                  check_dtype=False)
    committed = pd.read_csv(OUT / "c3b_calibration.csv")
    pd.testing.assert_frame_equal(cal, committed[cal.columns], check_dtype=False)


def test_c3b_failed_fits_scored_conservatively():
    s = pd.read_csv(OUT / "c3b_backtest_scores.csv")
    c = s[s["model"] == "C3"].set_index(["variant", "origin", "h"])
    c = c.assign(failed=c["failed"].astype(bool))
    base = s[s["model"] != "C3"].pivot_table(index=["variant", "origin", "h"],
                                             columns="model", values="log_score")
    ok = c[~c["failed"]]
    assert np.allclose(ok["log_score"], ok["log_score_model"])
    bad = c[c["failed"]]
    if len(bad):
        worse = base.loc[bad.index].min(axis=1)
        assert np.allclose(bad["log_score"], worse)
    assert (c.loc[~c["failed"], "rhat"] < 1.01).all()
    assert (c.loc[c["failed"], "rhat"] >= 1.01).all()


def test_c3b_every_origin_present():
    s = pd.read_csv(OUT / "c3b_backtest_scores.csv")
    for _, g in s.groupby("variant"):
        assert sorted(g["origin"].unique()) == list(range(1985, 2021))
        assert len(g) == 36 * 5 * 3


c3b = load("c3b_components", "analysis/models/c3b_components.py")


def test_c3b_final_fits_as_documented():
    # full C3b did not converge on 1976-2025 (kept for the record, not used)
    assert (pd.read_csv(OUT / "c3b_posterior.csv")["rhat"] >= 1.01).all()
    post = pd.read_csv(OUT / "c3b_posterior_fixed_level.csv")
    assert (post["rhat"] < 1.01).all() and (post["diverging"] == 0).all()
    paths = pd.read_csv(OUT / "c3b_paths_fixed_level.csv")
    assert paths["year"].tolist() == list(range(1976, 2026))


def test_c3b_decision_as_documented():
    s = pd.read_csv(OUT / "c3b_backtest_summary.csv").set_index(["variant", "h"])
    assert s.loc[("full", 5), "non_inferior"] == False  # noqa: E712
    assert s.loc["full"].loc[[1, 2, 3, 4], "non_inferior"].all()
    r = pd.read_csv(OUT / "c3b_backtest_summary_rescored.csv").set_index(["variant", "h"])
    assert not r.loc[("full", 4), "non_inferior"] and not r.loc[("full", 5), "non_inferior"]
    assert not r.loc[("fixed_level", 5), "non_inferior"]


def test_rescore_flags_and_reproduction():
    scores = pd.read_csv(OUT / "c3b_backtest_scores.csv")
    flagged = c3b.flagged_cells(scores)
    rs = pd.read_csv(OUT / "c3b_rescore.csv")
    key = ["variant", "origin", "h"]
    assert set(map(tuple, flagged[key].to_numpy())) == \
        set(map(tuple, rs.loc[rs["flagged"], key].to_numpy()))
    # the re-run reproduces the committed (Scott) model scores
    m = rs.merge(scores[scores["model"] == "C3"][[*key, "log_score_model"]], on=key)
    assert np.allclose(m["log_score_scott"], m["log_score_model"], atol=1e-4)
    # outside the flagged cells the two bandwidths agree within 0.2
    un = rs[~rs["flagged"]]
    assert (abs(un["log_score_scott"] - un["log_score_robust"]) < 0.2).all()
    # C3 has no flagged cell under the same rule
    c3s = pd.read_csv(OUT / "c3_backtest_scores.csv")
    c3s["log_score_model"] = c3s["log_score"]
    assert c3b.flagged_cells(c3s).empty
