import importlib.util
import sys
from pathlib import Path

import numpy as np
import pandas as pd

from oasi_model import components as K
from oasi_model import simulation as S

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data/reference/simulation"


def test_transfers_close_the_fund_identity():
    a = pd.read_csv(ROOT / "data/reference/bfs_oasi_annual_financial_accounts_1948_2025.csv")
    i = pd.read_csv(ROOT / "data/reference/oasi_joint_indicators_1948_2025.csv")
    a, i = a.set_index("year"), i.set_index("year")
    res = (a["closing_capital"] - a["closing_capital"].shift()
           - (i["revenue_ex_investment_mio_chf"] - a["total_expenditure"])
           - a["investment_result"]).loc[1976:]
    big = res[res.abs() > 1].round(0).to_dict()
    assert big == S.TRANSFERS


def test_policy_params_real_time():
    pp = S.policy_params(1990)
    assert pp.theta == (2.0, 1.0)           # one vote by 1990 (1978, adopted)
    pp20 = S.policy_params(2020)
    assert pp20.theta == (5.0, 4.0)         # 4 of 7 votes adopted by 2020
    assert S.policy_params(2019).pending    # STAF decided 2018, in force 2020
    assert sum(pp20.out) > sum(pp.out)


def test_fund_paths_identity_and_modes():
    rng = np.random.default_rng(0)
    n, h = 200, 6
    u = rng.normal(0, 2, (n, h))
    E = 100 * np.exp(np.cumsum(rng.normal(0.03, 0.01, (n, h)), axis=1))
    rho = rng.normal(3, 2, (n, h))
    years = list(range(2026, 2026 + h))
    out = S.fund_paths(110.0, u, E, rho, years, "P0", None, rng)
    f = np.full(n, 110.0)
    for j in range(h):
        f = f * (1 + rho[:, j] / 100) + u[:, j] / 100 * E[:, j]
    assert np.allclose(out["F"][:, -1], f)
    pp = S.policy_params(2026)
    p1 = S.fund_paths(110.0, u, E, rho, years, "P1", pp, np.random.default_rng(1),
                      policy_from=2027)
    assert (p1["attempts"][:, 0] == 0).all()           # no attempt before policy_from
    assert (p1["F"] >= out["F"] - 1e-9).all()          # measures only add financing


def test_held_and_realised_targets():
    p = K.panel()
    v2 = S.held_fund_ratio(p, 2020, 1)
    v1 = S.realised_fund_ratio(p, 2020, 1)
    # one year after the origin, held and realised differ only by later financing
    assert abs(v1[2021] - v2[2021]) < 5
    # the 2011 DI transfer is added back for origins before 2011
    assert S.realised_fund_ratio(p, 2010, 1)[2011] > 100 * p.loc[2011, "F"] / p.loc[2011, "E"]


def test_kappa_13th_pension():
    k = S.old_age_share().loc[2025]
    assert 0.07 < k < 0.085


def test_validation_outputs():
    spec = importlib.util.spec_from_file_location(
        "e_validation", ROOT / "analysis/models/e_validation.py")
    ev = importlib.util.module_from_spec(spec)
    sys.modules["e_validation"] = ev
    spec.loader.exec_module(ev)
    v = pd.read_csv(OUT / "e_validation_paths.csv")
    for _, g in v.groupby("member"):
        assert sorted(g["origin"].unique()) == list(range(1985, 2021))
    cov = ev.coverage_table(v)
    pd.testing.assert_frame_equal(cov, pd.read_csv(OUT / "e_validation_coverage.csv"),
                                  check_dtype=False)
    crit = cov[((cov["mode"] == "P1") & (cov["target"] == "v1"))
               | ((cov["mode"] == "P0") & (cov["target"] == "v2"))]
    assert (crit["cover90"] >= 0.75).all()
