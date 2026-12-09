import importlib.util
import sys
from pathlib import Path

import numpy as np
import pandas as pd

from oasi_model import policy as P

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data/reference/policy_model"
SPEC = importlib.util.spec_from_file_location(
    "c1b", ROOT / "analysis/models/c1b_forward_looking.py")
c1b = importlib.util.module_from_spec(SPEC)
sys.modules["c1b"] = c1b
SPEC.loader.exec_module(c1b)


def test_projected_gap_uses_only_past_accounts():
    ind = pd.read_csv(P.INDICATORS).set_index("year")
    g = P.projected_gap(5, 4)
    t = 1990
    yrs = np.arange(t - 5, t)
    e = np.polyval(np.polyfit(yrs, np.log(ind.loc[yrs, "expenditure_mio_chf"]), 1), t + 4)
    r = np.polyval(np.polyfit(yrs, np.log(ind.loc[yrs, "revenue_ex_investment_mio_chf"]),
                              1), t + 4)
    assert g[t] == np.float64(100 * (np.exp(r) - np.exp(e)) / np.exp(e))
    assert g.index.min() == 1953  # needs five years of accounts (1948-1952)
    assert 2026 in g.index  # uses 2021-2025 only


def test_pipeline_is_lagged_and_plausible():
    p = P.demographic_pipeline()
    assert p.notna().all()
    assert ((p > 0.2) & (p < 0.7)).all()


def test_c1b_decision_reproduces_committed():
    scores = pd.read_csv(OUT / "c1b_backtest_scores.csv")
    post = pd.read_csv(OUT / "c1b_posterior_summary.csv")
    committed = pd.read_csv(OUT / "c1b_decision.csv")
    recomputed = c1b.decision(scores, post)
    pd.testing.assert_frame_equal(recomputed, committed, check_dtype=False)
    assert (scores["year"] == scores["origin"] + 1).all()
    assert (scores["diverging"] == 0).all()


def test_projection_vintages_register():
    v = pd.read_csv(ROOT / "data/metadata/projection_vintages.csv", keep_default_na=False)
    assert v["vintage_id"].is_unique
    assert set(v["acquisition_status"]) <= {"to_locate", "located_online", "captured"}
    assert (v["url"] != "").all()
    assert (v["publication_date"].str[:4].astype(int).between(1948, 2026)).all()
