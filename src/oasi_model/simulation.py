"""Joint simulation of the fund (stage E): policy parameters, law adjustments, fund paths.

No inference dependency. Design: docs/research/e-joint-simulation.md.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pandas as pd

from oasi_model import components as K
from oasi_model import policy as P

ROOT = Path(__file__).resolve().parents[2]
C2_TOTALS = ROOT / "data/reference/policy_model/c2_measure_totals.csv"
RESIDENCE = ROOT / "data/reference/old_age_pensions_residence_mix_1948_2025.csv"
INDICATORS = ROOT / "data/reference/oasi_joint_indicators_1948_2025.csv"

#: Capital transfers in the accounts (identity residual), CHF mio (design §1).
TRANSFERS = {2007: 7038.0, 2011: -5000.0, 2025: 470.0}
R_STAR = 100.0
#: Women's reference age (AHV 21); fraction of women aged 64 not entitled, by year.
WOMEN_64_NOT_ENTITLED = {2025: 0.25, 2026: 0.5, 2027: 0.75}


@dataclass
class PolicyParams:
    """Real-time posterior hyperparameters of the policy component (design §3)."""

    origin: int
    out: tuple[float, float]       # Beta for attempt probability outside refractory
    inn: tuple[float, float]       # Beta inside refractory
    ballot: tuple[float, float]    # Beta for share of attempts decided at the ballot
    theta: tuple[float, float]     # Beta for ballot adoption
    lag: tuple[float, float]       # Gamma(shape, rate) for the Poisson lag mean
    size_mu: float                 # Normal-inverse-gamma posterior of log size
    size_kappa: float
    size_a: float
    size_b: float
    pending: list[tuple[int, float]]   # decided, not yet in force: (entry year, size %)
    refractory_until: int          # last refractory year known at the origin


def measured_sizes() -> pd.DataFrame:
    t = pd.read_csv(C2_TOTALS)
    return t[t["in_primary_size_data"].astype(bool)]


def policy_params(origin: int) -> PolicyParams:
    a = P.attempts()
    a = a[a["decision_year"] <= origin]
    adopted = a[(a["outcome"] == "adopted") & (a["effective_date"] != "")
                & ~a["measure_id"].isin(P.ENABLING)].copy()
    adopted["entry"] = adopted["effective_date"].str[:4].astype(int)
    refr: set[int] = set()
    for r in adopted.itertuples(index=False):
        refr.update(range(r.decision_year + 1, r.entry + 1))
    years = range(P.FIRST, origin + 1)
    att = set(a["decision_year"])
    n_out = sum(1 for y in years if y not in refr)
    k_out = sum(1 for y in years if y not in refr and y in att)
    n_in = sum(1 for y in years if y in refr)
    k_in = sum(1 for y in years if y in refr and y in att)
    per_year = a.groupby("decision_year")["popular_vote_date"].apply(
        lambda s: bool((s != "").any()))
    votes = a[a["popular_vote_date"] != ""]
    votes = votes[votes["popular_vote_date"].str[:4].astype(int) <= origin]
    k_vote = int((votes["outcome"] == "adopted").sum())
    lags = adopted
    lag_sum = int((lags["entry"] - lags["decision_year"]).clip(lower=0).sum())
    sizes = measured_sizes()
    sizes = sizes[sizes["first_year"] <= origin]
    x = np.log(sizes["effect_pct"].to_numpy(float))
    mu0, k0, a0, b0 = np.log(4.0), 1.0, 2.0, 0.5
    n = x.size
    xbar = x.mean() if n else 0.0
    kn = k0 + n
    mun = (k0 * mu0 + n * xbar) / kn
    an = a0 + n / 2
    bn = b0 + 0.5 * float(((x - xbar) ** 2).sum()) + k0 * n * (xbar - mu0) ** 2 / (2 * kn)
    eff = measured_sizes().set_index("measure_id")["effect_pct"]
    pending = [(int(r.entry), float(eff.get(r.measure_id, np.nan)))
               for r in adopted.itertuples(index=False) if r.entry > origin]
    return PolicyParams(
        origin=origin,
        out=(1.0 + k_out, 1.0 + n_out - k_out),
        inn=(1.0 + k_in, 1.0 + n_in - k_in),
        ballot=(1.0 + int(per_year.sum()), 1.0 + int((~per_year).sum())),
        theta=(1.0 + k_vote, 1.0 + len(votes) - k_vote),
        lag=(2.0 + lag_sum, 1.0 + len(lags)),
        size_mu=mun, size_kappa=kn, size_a=an, size_b=bn,
        pending=[(y, s) for y, s in pending if np.isfinite(s)],
        refractory_until=max([y for y in refr if y > origin], default=origin),
    )


def draw_policy(pp: PolicyParams, n: int, rng: np.random.Generator) -> dict[str, np.ndarray]:
    """One parameter draw per path from the real-time posterior."""
    sig2 = pp.size_b / rng.gamma(pp.size_a, 1.0, n)
    return {
        "p_out": rng.beta(*pp.out, n), "p_in": rng.beta(*pp.inn, n),
        "b": rng.beta(*pp.ballot, n), "theta": rng.beta(*pp.theta, n),
        "lam": rng.gamma(pp.lag[0], 1.0 / pp.lag[1], n),
        "mu_s": pp.size_mu + np.sqrt(sig2 / pp.size_kappa) * rng.standard_normal(n),
        "sig_s": np.sqrt(sig2),
    }


def fund_paths(F0: float, u: np.ndarray, E: np.ndarray, rho: np.ndarray, years: list[int],
               mode: str, pp: PolicyParams | None, rng: np.random.Generator,
               r_star: float = R_STAR, policy_from: int | None = None
               ) -> dict[str, np.ndarray]:
    """Fund paths (n, H) for policy mode P0, P1 or P2 (design §3).

    u: distribution result under the law held at the origin (% of E); E: expenditure
    (CHF mio); rho: investment return (%), all (n, H).
    """
    n, horizon = u.shape
    F = np.empty((n, horizon))
    extra = np.zeros(n)                    # % of E added by measures in force
    queue = np.zeros((n, horizon + 40))    # % of E entering per year index
    attempts = np.zeros((n, horizon))
    if mode != "P0" and pp is not None:
        for entry, size in pp.pending:
            j = entry - years[0]
            if 0 <= j < queue.shape[1]:
                queue[:, j] += size
        refr_until = np.full(n, pp.refractory_until)
        par = draw_policy(pp, n, rng)
    f = np.full(n, F0)
    prev_ratio = None
    for j, year in enumerate(years):
        extra = extra + queue[:, j]
        if mode in ("P1", "P2") and pp is not None and (policy_from is None
                                                       or year >= policy_from):
            refr = year <= refr_until
            if mode == "P1":
                p_att = np.where(refr, par["p_in"], par["p_out"])
                att = rng.random(n) < p_att
            else:
                below = prev_ratio < r_star if prev_ratio is not None else np.zeros(n, bool)
                att = below & ~refr
            vote = rng.random(n) < par["b"]
            adopted = att & (~vote | (rng.random(n) < par["theta"]))
            lag = rng.poisson(par["lam"])
            size = np.exp(par["mu_s"] + par["sig_s"] * rng.standard_normal(n))
            for i in np.flatnonzero(adopted):
                k = j + int(lag[i])
                if k == j:
                    extra[i] += size[i]
                elif k < queue.shape[1]:
                    queue[i, k] += size[i]
                refr_until[i] = max(refr_until[i], year + int(lag[i]))
            attempts[:, j] = att
        U = (u[:, j] + extra) / 100 * E[:, j]
        f = f * (1 + rho[:, j] / 100) + U
        F[:, j] = f
        prev_ratio = 100 * f / E[:, j]
    return {"F": F, "R": 100 * F / E, "extra": extra, "attempts": attempts}


def old_age_share() -> pd.Series:
    """Monthly old-age pension sum (CH and abroad) / annual expenditure = kappa_13."""
    r = pd.read_csv(RESIDENCE).set_index("year")
    i = pd.read_csv(INDICATORS).set_index("year")
    monthly = (r["old_age_pensions_ch"] * r["avg_monthly_ch_chf"]
               + r["old_age_pensions_abroad"].fillna(0) * r["avg_monthly_abroad_chf"].fillna(0))
    return monthly / 1e6 / i["expenditure_mio_chf"]


def women_64_saving(year: int, women_64: float, base_year: int = 2025) -> float:
    """CHF mio saved in `year` versus `base_year` by the AHV 21 age step (design §4)."""
    r = pd.read_csv(RESIDENCE).set_index("year")
    pension = float(r.loc[base_year, "avg_monthly_ch_chf"]) * 12
    frac = WOMEN_64_NOT_ENTITLED.get(year, 1.0) - WOMEN_64_NOT_ENTITLED.get(base_year, 0.0)
    return max(frac, 0.0) * women_64 * pension / 1e6


def held_fund_ratio(p: pd.DataFrame, origin: int, horizon: int) -> dict[int, float]:
    """V2 target: fund under the financing rules of origin with realised returns."""
    f = float(p.loc[origin, "F"])
    out = {}
    for y in range(origin + 1, origin + horizon + 1):
        if y > K.LAST:
            break
        f = f * (1 + p.loc[y, "rho"] / 100) + K.held_u(p, origin, y) / 100 * p.loc[y, "E"]
        out[y] = 100 * f / p.loc[y, "E"]
    return out


def realised_fund_ratio(p: pd.DataFrame, origin: int, horizon: int) -> dict[int, float]:
    """V1 target: realised fund ratio with capital transfers after origin removed."""
    out, removed = {}, 0.0
    for y in range(origin + 1, origin + horizon + 1):
        if y > K.LAST:
            break
        removed += TRANSFERS.get(y, 0.0)
        out[y] = 100 * (p.loc[y, "F"] - removed) / p.loc[y, "E"]
    return out
