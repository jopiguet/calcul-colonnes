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


def test_vat_points_schedule():
    assert [K.vat_points(y) for y in (1998, 1999, 2019, 2020, 2023, 2024)] == \
        [0.0, 0.83, 0.83, 1.0, 1.0, 1.4]


def test_panel_identities():
    p = K.panel()
    assert p.index.min() == 1975 and p.index.max() == 2025
    t = p.loc[1976:]
    assert np.allclose(t["gB"], t["w"] + t["q"])
    assert np.allclose(t["gE"], t["gM"] + t["v"])
    assert np.allclose(t["r"], t["w"] - t["pi"])
    # held u at its own origin equals realised u
    for year in range(1985, 2026):
        assert abs(K.held_u(p, year, year) - p.loc[year, "u"]) < 1e-9


def test_held_u_removes_later_financing():
    p = K.panel()
    # 2019 rules applied to 2020: STAF rate, federal share and VAT point removed
    assert K.held_u(p, 2019, 2020) < p.loc[2020, "u"] - 2
    # before 1999 the VAT column is removed entirely
    assert K.held_u(p, 1998, 1999) < p.loc[1999, "u"] - 4


def test_demographic_forecast_uses_origin_data_only():
    st = K._stocks()
    f = K.demographic_forecast(2015, stocks=st)
    g = K.demographic_forecast(2015, stocks=st.loc[:2015])
    pd.testing.assert_frame_equal(f, g)
    assert list(f.index) == [2016, 2017, 2018, 2019, 2020]


def test_c3_summary_reproduces_committed():
    scores = pd.read_csv(OUT / "c3_backtest_scores.csv")
    pit = pd.read_csv(OUT / "c3_component_pit_by_origin.csv")
    summ, cal, pits = c3.summary_tables(scores, pit)
    for frame, name in ((summ, "c3_backtest_summary"), (cal, "c3_calibration"),
                        (pits, "c3_component_pit")):
        pd.testing.assert_frame_equal(frame, pd.read_csv(OUT / f"{name}.csv"),
                                      check_dtype=False)


def test_c3_decision_as_documented():
    s = pd.read_csv(OUT / "c3_backtest_summary.csv")
    prim = s[s["variant"] == "m"].set_index("h")
    assert prim.loc[[1, 2, 3, 4], "non_inferior"].all()
    assert not prim.loc[5, "non_inferior"]
    assert (prim["n"] == 36).all()
    cal = pd.read_csv(OUT / "c3_calibration.csv")
    assert (cal.loc[cal["variant"] == "m", "max_rhat"] < 1.01).all()
    assert (cal["divergences"] == 0).all()


def test_c3_final_fit_converged():
    post = pd.read_csv(OUT / "c3_posterior.csv")
    assert (post["rhat"] < 1.01).all() and (post["diverging"] == 0).all()
    ret = pd.read_csv(OUT / "c3_return_posterior.csv")
    assert (ret["rhat"] < 1.01).all()
