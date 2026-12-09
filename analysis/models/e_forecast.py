"""Stage E: fund forecast 2026-2050 by FSO population scenario (design §4, §6, §7).

Requires data/reference/demographic/s01_population_scenarios.csv (columns scenario,
sex, age, year, population; extractor added with the captured S01 table). Run from the repository root:
    python analysis/models/e_forecast.py run full
    python analysis/models/e_forecast.py run no_regime
    python analysis/models/e_forecast.py products
    python analysis/models/e_forecast.py figures
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))
sys.path.insert(0, str(ROOT / "analysis/exploratory"))
sys.path.insert(0, str(ROOT / "analysis/models"))

import c3_components as C3  # noqa: E402
import e_validation as EV  # noqa: E402

from oasi_model import components as K  # noqa: E402
from oasi_model import simulation as S  # noqa: E402

OUT = EV.OUT
FIGURES = EV.FIGURES
SCEN = ROOT / "data/reference/demographic/s01_population_scenarios.csv"
ORIGIN, LAST_YEAR = 2025, 2050
YEARS = list(range(ORIGIN + 1, LAST_YEAR + 1))
SCENARIOS = {"A": "A-00-2025 (reference)", "B": "B-00-2025 (high)", "C": "C-00-2025 (low)"}
MODES = EV.MODES
SEED = 20261202
POLICY_FROM = 2027        # 2026 already had its attempt (FM2026, rejected 29 Nov 2026)
WINDOWS = {"2026-2035": (2026, 2035), "2036-2050": (2036, 2050)}
THRESHOLDS = {"L1 R<100%": 100.0, "L2 R<79.1%": 79.1, "L3 R<50%": 50.0, "L5 F<=0": 0.0}


def scenario_stocks(code: str) -> pd.DataFrame:
    """End-of-year stocks by single age (columns) and sex for one scenario."""
    s = pd.read_csv(SCEN)
    s = s[s["scenario"] == code]
    return s.pivot_table(index=["year", "sex"], columns="age", values="population",
                         aggfunc="sum")


def scenario_demography(code: str) -> pd.DataFrame:
    """Growth o (65+) and d (20-64) and women aged 64, 2026-2050, from one scenario."""
    st = scenario_stocks(code)
    tot = st.xs("total", level="sex") if "total" in st.index.get_level_values("sex") \
        else st.groupby(level="year").sum()
    ages = tot.columns.astype(int)
    old = tot.loc[:, ages >= 65].sum(axis=1)
    work = tot.loc[:, (ages >= 20) & (ages <= 64)].sum(axis=1)
    fem = st.xs("female", level="sex")
    out = pd.DataFrame(index=pd.Index(YEARS, name="year"))
    for name, x in (("o", old), ("d", work)):
        avg = (x + x.shift()) / 2
        out[name] = (100 * np.log(avg).diff()).reindex(YEARS)
    out["women_64"] = fem.loc[:, 64].reindex(YEARS) if 64 in fem.columns \
        else fem.loc[:, "64"].reindex(YEARS)
    return out


def law_adjusted_u(sim: dict, p: pd.DataFrame, demo: pd.DataFrame) -> tuple:
    """Apply the 13th pension and the women's age step to expenditure (design §4)."""
    st = p.loc[ORIGIN]
    kappa = float(S.old_age_share().loc[ORIGIN])
    saving = np.array([S.women_64_saving(y, float(demo.loc[y, "women_64"]))
                       for y in YEARS])
    E = sim["E"] * (1 + kappa) - saving[None, :]
    u = 100 * (st["c"] * sim["B"] + st["s"] / 100 * E + sim["vat"] - E) / E
    return u, E


def run(member: str) -> None:
    from oasi_model import component_models as CM

    flags = EV.MEMBERS[member]
    p = K.panel()
    runner = CM.JointRunnerC(p, flags, num_warmup=1000, num_samples=1000)
    fit = runner.run(ORIGIN)
    if C3.rhat_all(fit["samples"]) >= EV.RHAT_MAX:
        fit = CM.JointRunnerC(p, flags, num_warmup=2000, num_samples=2000).run(
            ORIGIN, seed_offset=1)
    rh = C3.rhat_all(fit["samples"])
    pp = S.policy_params(2026)
    rows, extremes = [], []
    for k, code in enumerate(SCENARIOS):
        demo = scenario_demography(code)
        sim = CM.simulate_c(fit["samples"], p, ORIGIN, flags, len(YEARS), demo=demo,
                            seed=SEED + 100 * k)
        u, E = law_adjusted_u(sim, p, demo)
        n = u.shape[0]
        rng = np.random.default_rng(SEED + 1000 + k)
        rho = EV.return_draws(p, 2026, n, len(YEARS), rng)   # window 2000-2025
        np.savez_compressed(OUT / f"e_paths_{member}_{code}.npz", u=u.astype(np.float32),
                            E=E.astype(np.float32), rho=rho.astype(np.float32))
        for mode in MODES:
            fp = S.fund_paths(float(p.loc[ORIGIN, "F"]), u, E, rho, YEARS, mode, pp,
                              np.random.default_rng(SEED + 2000 + k), policy_from=POLICY_FROM)
            np.save(OUT / f"e_R_{member}_{code}_{mode}.npy", fp["R"].astype(np.float32))
            for j, year in enumerate(YEARS):
                d = fp["R"][:, j]
                q = np.percentile(d, [5, 25, 50, 75, 95])
                rows.append({"member": member, "scenario": code, "mode": mode,
                             "year": year, "q05": q[0], "q25": q[1], "median": q[2],
                             "q75": q[3], "q95": q[4], "u_median": np.median(u[:, j]),
                             "attempt_rate": float(fp["attempts"][:, j].mean()),
                             "rhat": rh})
        extremes.append({"member": member, "scenario": code,
                         "max_abs_u": float(np.abs(u).max())})
    pd.DataFrame(rows).round(4).to_csv(OUT / f"e_forecast_{member}.csv", index=False)
    pd.DataFrame(extremes).to_csv(OUT / f"e_forecast_extremes_{member}.csv", index=False)


def linear_parts(u: np.ndarray, E: np.ndarray, rho: np.ndarray):
    """F_t = F0 * A_t + B_t under P0 (the fund is linear in its starting value)."""
    n, h = u.shape
    A, B = np.empty((n, h)), np.empty((n, h))
    a, b = np.ones(n), np.zeros(n)
    for j in range(h):
        g = 1 + rho[:, j] / 100
        a, b = a * g, b * g + u[:, j] / 100 * E[:, j]
        A[:, j], B[:, j] = a, b
    return A, B


def products() -> None:
    p = K.panel()
    F0, E0 = float(p.loc[ORIGIN, "F"]), float(p.loc[ORIGIN, "E"])
    R0 = 100 * F0 / E0
    fc = pd.concat([pd.read_csv(f) for f in sorted(OUT.glob("e_forecast_*.csv"))
                    if "extremes" not in f.name])
    fc.to_csv(OUT / "e_forecast_quantiles.csv", index=False)
    bounds, reserve, needed = [], [], []
    for code in SCENARIOS:
        pools = {}
        for mode in MODES:
            Rs = [np.load(f) for f in sorted(OUT.glob(f"e_R_*_{code}_{mode}.npy"))]
            pools[mode] = np.concatenate(Rs) if Rs else None
        for mode, R in pools.items():
            if R is None:
                continue
            for wname, (a, b) in WINDOWS.items():
                cols = [YEARS.index(y) for y in range(a, b + 1)]
                for tname, thr in THRESHOLDS.items():
                    hit = (R[:, cols] <= thr).any(axis=1) if thr == 0 else \
                        (R[:, cols] < thr).any(axis=1)
                    bounds.append({"scenario": code, "mode": mode, "window": wname,
                                   "boundary": tname, "probability": float(hit.mean())})
            for tname, thr in THRESHOLDS.items():
                prob = (R <= thr).mean(axis=0) if thr == 0 else (R < thr).mean(axis=0)
                first = next((y for y, q in zip(YEARS, prob, strict=True) if q > 0.5), None)
                bounds.append({"scenario": code, "mode": mode, "window": "first year > 50%",
                               "boundary": tname, "probability": np.nan,
                               "first_year": first})
        paths = [np.load(f) for f in sorted(OUT.glob(f"e_paths_*_{code}.npz"))]
        u = np.concatenate([x["u"] for x in paths]).astype(float)
        E = np.concatenate([x["E"] for x in paths]).astype(float)
        rho = np.concatenate([x["rho"] for x in paths]).astype(float)
        A, B = linear_parts(u, E, rho)
        r_star = reserve_needed_fast(A, B, E, E0)
        g = 100 * (np.log(E[:, 9] / E0) / 10)
        r = np.log1p(rho[:, :10] / 100).mean(axis=1) * 100
        reserve.append({"scenario": code, "R_2025": R0, "R_star": r_star,
                        "idle": max(0.0, R0 - r_star),
                        "g_minus_r_median": float(np.median(g - r)),
                        "carrying_cost_pct_E": float(np.median(g - r)) / 100
                        * max(0.0, R0 - r_star)})
        # extra revenue of x % of expenditure every year from 2027 that keeps R >= 100 %
        # in every year 2027..end (fund response to x is linear: F + x * Fx)
        Fx = np.zeros_like(A)
        acc = np.zeros(A.shape[0])
        for j, year in enumerate(YEARS):
            acc = acc * (1 + rho[:, j] / 100) + (E[:, j] / 100 if year >= POLICY_FROM else 0.0)
            Fx[:, j] = acc
        F = F0 * A + B
        for end in (2035, 2050):
            cols = [YEARS.index(y) for y in range(POLICY_FROM, end + 1)]
            gap = (E[:, cols] - F[:, cols]) / Fx[:, cols]
            x = np.maximum(gap.max(axis=1), 0.0)
            q = np.percentile(x, [5, 25, 50, 75, 95])
            needed.append({"scenario": code, "until": end, "x_q05": q[0], "x_q25": q[1],
                           "x_median": q[2], "x_q75": q[3], "x_q95": q[4],
                           "measures_median": q[2] / 3.7,
                           "p_none_needed": float(np.mean(x == 0))})
    pd.DataFrame(bounds).round(4).to_csv(OUT / "e_boundary_probabilities.csv", index=False)
    pd.DataFrame(reserve).round(4).to_csv(OUT / "e_reserve_needed.csv", index=False)
    pd.DataFrame(needed).round(4).to_csv(OUT / "e_measures_needed.csv", index=False)
    with pd.option_context("display.width", 200):
        print(pd.DataFrame(bounds).dropna(subset=["probability"]).pivot_table(
            index=["scenario", "boundary"], columns=["mode", "window"],
            values="probability").round(2))
        print(pd.DataFrame(reserve).round(2).to_string(index=False))
        print(pd.DataFrame(needed).round(2).to_string(index=False))


def reserve_needed_fast(A, B, E, E0, alpha=0.10, horizon=10, floor=50.0) -> float:
    """Smallest starting fund ratio (% of E_2025) with P(min R over 10 y < 50 %) <= 10 %."""
    h = min(horizon, A.shape[1])
    lo, hi = 0.0, 1000.0
    for _ in range(60):
        mid = (lo + hi) / 2
        R = 100 * (mid / 100 * E0 * A[:, :h] + B[:, :h]) / E[:, :h]
        fail = float(np.mean(R.min(axis=1) < floor))
        lo, hi = (mid, hi) if fail > alpha else (lo, mid)
    return hi


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    cmd = sys.argv[1]
    if cmd == "run":
        run(sys.argv[2])
    elif cmd == "products":
        products()
    else:
        raise SystemExit(f"unknown command {cmd}")


if __name__ == "__main__":
    main()
