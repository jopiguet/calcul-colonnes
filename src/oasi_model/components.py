"""Inputs for the economic and demographic components (C3).

No inference dependency. Design: docs/research/c3-components.md.

Growth rates are 100 x log differences. Year t of the accounts is a flow; D01 stocks are
on 31 December, so demographic growth in year t uses the mean of the stocks at the end
of t-1 and t.
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
ACCOUNTS = ROOT / "data/reference/bfs_oasi_annual_financial_accounts_1948_2025.csv"
SYSTEM = ROOT / "data/reference/oasi_system/oasi_system_series_long.csv"
WAGES = ROOT / "data/reference/macro/e03_wages_cpi_long.csv"

FIRST_TRAIN = 1976
FIRST_INDEX_RULE = 1980
FIRST_VAT_EQ = 2001
FIRST_RETURN = 2000
LAST = 2025

#: VAT points flowing to OASI (C2 channel table).
VAT_POINTS = ((1999, 0.83), (2020, 1.0), (2024, 1.4))


def vat_points(year: int) -> float:
    k = 0.0
    for start, pts in VAT_POINTS:
        if year >= start:
            k = pts
    return k


def _stocks() -> pd.DataFrame:
    from oasi_model.demography import load_d01

    d = load_d01()
    d = d[d["sex"] == "total"]
    d = d[d["age_kind"] != "total"].copy()
    d["age"] = d["age"].astype(int)
    return d.pivot_table(index="year", columns="age", values="population", aggfunc="sum")


def stock_from(stocks: pd.DataFrame, lo: int, hi: int | None = None) -> pd.Series:
    cols = [a for a in stocks.columns if a >= lo and (hi is None or a <= hi)]
    return stocks[cols].sum(axis=1).astype(float)


def panel() -> pd.DataFrame:
    """One row per year 1975-2025 with all component inputs."""
    a = pd.read_csv(ACCOUNTS).set_index("year")
    s = pd.read_csv(SYSTEM).pivot_table(index="year", columns="series_id", values="value")
    e = pd.read_csv(WAGES)
    e = e[(e["sex"] == "total") & (e["wage_type"] == "nominal")].set_index("year")
    st = _stocks()
    years = range(1974, LAST + 1)
    p = pd.DataFrame(index=pd.Index(years, name="year"))
    p["C"] = a["insured_and_employer_contributions"]
    p["E"] = a["total_expenditure"]
    p["public"] = a["public_contributions"]
    p["vat"] = a["vat_and_casino_levies"].reindex(p.index).fillna(0.0)
    p["I"] = a["investment_result"]
    p["F"] = a["closing_capital"]
    p["c"] = s["contribution_rate_employees_total"]
    p["M"] = s["old_age_pension_min_chf"]
    p["B"] = p["C"] / p["c"]
    p["k"] = [vat_points(y) for y in p.index]
    p["s"] = 100 * (p["public"] - p["vat"]) / p["E"]
    p["u"] = 100 * (p["C"] + p["public"] - p["E"]) / p["E"]
    p["pi"] = 100 * np.log1p(e["cpi_change_pct"] / 100)
    p["w"] = 100 * np.log1p(e["wage_change_pct"] / 100)
    p["r"] = p["w"] - p["pi"]
    p["gB"] = 100 * np.log(p["B"]).diff()
    p["gE"] = 100 * np.log(p["E"]).diff()
    p["gM"] = 100 * np.log(p["M"]).diff()
    p["q"] = p["gB"] - p["w"]
    p["v"] = p["gE"] - p["gM"]
    p["adjust"] = p["gM"] > 0
    p["m"] = 0.5 * (p["w"].shift() + p["w"] + p["pi"].shift() + p["pi"])
    p["m_lag"] = p["m"].shift()
    old = stock_from(st, 65)
    work = stock_from(st, 20, 64)
    p["pop65_end"] = old.reindex(p.index)
    p["pop2064_end"] = work.reindex(p.index)
    p["o"] = 100 * np.log((old + old.shift()) / 2).diff().reindex(p.index)
    p["d"] = 100 * np.log((work + work.shift()) / 2).diff().reindex(p.index)
    k_prev = p["k"].shift()
    p["g_vat"] = 100 * np.log(p["vat"].where(p["vat"] > 0)).diff()
    # VAT growth relative to the base, only in years without a point change
    same = (p["k"] == k_prev) & (p["k"] > 0)
    p["e_vat"] = (p["g_vat"] - p["gB"]).where(same & (p.index >= FIRST_VAT_EQ))
    p["rho"] = 100 * p["I"] / p["F"].shift()
    sched, macc, last = [], [], None
    for y in p.index:
        if last is None:
            sched.append(False)
            macc.append(np.nan)
        else:
            gap = y - last
            sched.append(gap >= 2 and gap % 2 == 0)
            span = p.loc[last + 1:y]
            macc.append(0.5 * float((span["w"] + span["pi"]).sum()))
        if y >= FIRST_INDEX_RULE and bool(p.loc[y, "adjust"]):
            last = y
    # C3b calendar: scheduled = two years (or a multiple) after the last actual
    # adjustment; m_acc = mixed-index growth accumulated since that adjustment
    p["scheduled"] = sched
    p["m_acc"] = macc
    return p.loc[1975:]


def cohort_forecast(stocks: pd.DataFrame, origin: int, lo: int, hi: int | None,
                    horizon: int, window: int = 5) -> dict[int, float]:
    """End-of-year stock of ages lo..hi in origin+h, h = 1..horizon, by cohort ratio."""
    out = {}
    for h in range(1, horizon + 1):
        ratios = []
        for tau in range(origin - h - window + 1, origin - h + 1):
            base = stock_from(stocks, lo - h, None if hi is None else hi - h).get(tau)
            later = stock_from(stocks, lo, hi).get(tau + h)
            ratios.append(later / base)
        start = stock_from(stocks, lo - h, None if hi is None else hi - h).loc[origin]
        out[origin + h] = float(start * np.mean(ratios))
    return out


def demographic_forecast(origin: int, horizon: int = 5,
                         stocks: pd.DataFrame | None = None) -> pd.DataFrame:
    """Forecast growth o (65+) and d (20-64) for origin+1..origin+horizon."""
    st = _stocks() if stocks is None else stocks
    rows = {}
    for name, lo, hi in (("o", 65, None), ("d", 20, 64)):
        level = {origin - 1: stock_from(st, lo, hi).loc[origin - 1],
                 origin: stock_from(st, lo, hi).loc[origin]}
        level.update(cohort_forecast(st, origin, lo, hi, horizon))
        avg = {t: (level[t] + level[t - 1]) / 2 for t in range(origin, origin + horizon + 1)}
        rows[name] = {t: 100 * np.log(avg[t] / avg[t - 1])
                      for t in range(origin + 1, origin + horizon + 1)}
    return pd.DataFrame(rows)


def held_u(p: pd.DataFrame, origin: int, year: int) -> float:
    """Realised u in `year` with financing rules (rate, public share, VAT points) of origin."""
    o, y = p.loc[origin], p.loc[year]
    vat = 0.0 if y["k"] == 0 else y["vat"] * o["k"] / y["k"]
    return float(100 * (o["c"] * y["B"] + o["s"] / 100 * y["E"] + vat - y["E"]) / y["E"])


def last_adjustment(p: pd.DataFrame, origin: int) -> int:
    adj = p.index[(p["adjust"]) & (p.index <= origin)]
    return int(adj.max())
