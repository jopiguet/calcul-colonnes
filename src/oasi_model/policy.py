"""Data preparation for the reactive policy component (stage C1).

Design: docs/research/reactive-policy-component.md. This module has no dependency on
the inference stack, so the panel can be built and tested without JAX/NumPyro.
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
MEASURES = ROOT / "data/metadata/policy_measures.csv"
INDICATORS = ROOT / "data/reference/oasi_joint_indicators_1948_2025.csv"

FIRST, LAST = 1949, 2026
FINANCING_LEVERS = {"contribution_rate", "federal_contribution", "public_contribution",
                    "vat", "casino_levy", "other_tax"}
PARLIAMENTARY_ORIGINS = {"parliament", "mandatory_referendum", "optional_referendum"}
Y_CAP = 20
# Constitutional votes that created a financing basis; the money flowed through the
# implementing laws L1999 and L2000, which carry their own dates. Excluded from the
# lag submodel only (deviation D1 in the design note).
ENABLING = {"V1993_CASINO", "V1993_VAT"}


def load_measures() -> pd.DataFrame:
    return pd.read_csv(MEASURES, keep_default_na=False)


def is_financing_attempt(m: pd.DataFrame, include_capital: bool = False) -> pd.Series:
    """Measures counted as financing attempts (design note §3)."""
    levers = m["levers"].str.split()
    has_fin = levers.map(lambda xs: bool(set(xs) & FINANCING_LEVERS))
    fin = (m["direction"] == "financing_up") | ((m["direction"] == "mixed") & has_fin)
    if include_capital:
        fin |= m["direction"] == "capital_in"
    return fin & m["origin"].isin(PARLIAMENTARY_ORIGINS) & (m["parliament_date"] != "")


def attempts(include_capital: bool = False) -> pd.DataFrame:
    m = load_measures()
    a = m[is_financing_attempt(m, include_capital)].copy()
    a["decision_year"] = a["parliament_date"].str[:4].astype(int)
    return a


def state() -> pd.DataFrame:
    ind = pd.read_csv(INDICATORS).set_index("year")
    s = pd.DataFrame(index=ind.index)
    s["deficit"] = (ind["distribution_result_mio_chf"] < 0).astype(int)
    s["reserve_ratio"] = 100 * ind["closing_capital_mio_chf"] / ind["expenditure_mio_chf"]
    return s


def panel(include_capital: bool = False) -> pd.DataFrame:
    """One row per year FIRST..LAST: outcome A_t and lagged predictors."""
    years = pd.Index(range(FIRST, LAST + 1), name="year")
    att_years = sorted(set(attempts(include_capital)["decision_year"]))
    st = state()
    p = pd.DataFrame(index=years)
    p["attempt"] = [int(y in att_years) for y in years]
    p["deficit_lag"] = st["deficit"].reindex(years - 1).to_numpy()
    p["deficit_same_year"] = st["deficit"].reindex(years).to_numpy()
    p["reserve_lag"] = st["reserve_ratio"].reindex(years - 1).to_numpy()
    since = []
    for y in years:
        prior = [a for a in att_years if a < y]
        since.append(y - (prior[-1] if prior else 1948))
    p["years_since_attempt"] = np.minimum(since, Y_CAP)
    if p[["deficit_lag", "reserve_lag"]].isna().any().any():
        raise ValueError("missing lagged state")
    return p


def design(p: pd.DataFrame, model: str, deficit_col: str = "deficit_lag") -> np.ndarray:
    """Covariate matrix (without intercept) for models M0..M4."""
    cols = {
        "D": p[deficit_col].to_numpy(float),
        "R": (p["reserve_lag"].to_numpy(float) - 100.0) / 100.0,
        "Y": np.log1p(p["years_since_attempt"].to_numpy(float)),
    }
    spec = {"M0": [], "M1": ["D"], "M2": ["D", "R"], "M3": ["D", "Y"],
            "M4": ["D", "R", "Y"]}[model]
    if not spec:
        return np.zeros((len(p), 0))
    return np.column_stack([cols[c] for c in spec])


MODEL_TERMS = {"M0": [], "M1": ["D"], "M2": ["D", "R"], "M3": ["D", "Y"],
               "M4": ["D", "R", "Y"]}


def ballot_votes() -> pd.DataFrame:
    """Financing attempts that went to a popular vote (design note §7)."""
    a = attempts()
    return a[a["popular_vote_date"] != ""][["measure_id", "parliament_date",
                                             "popular_vote_date", "outcome"]]


def lags() -> pd.DataFrame:
    """Adopted financing attempts: effective year minus decision year (design §8)."""
    a = attempts()
    a = a[(a["outcome"] == "adopted") & (a["effective_date"] != "")
          & ~a["measure_id"].isin(ENABLING)].copy()
    a["lag_years"] = a["effective_date"].str[:4].astype(int) - a["decision_year"]
    return a[["measure_id", "decision_year", "effective_date", "lag_years"]]


# --- C1b: forward-looking predictors (docs/research/reactive-policy-forward-looking.md)

D01_PATH = ROOT / "data/reference/demography"


def projected_gap(window: int = 5, horizon: int = 4) -> pd.Series:
    """G_t: trend-projected distribution result of t+horizon, % of projected spending.

    Uses only accounts of years t-window .. t-1 (log-linear trends of expenditure and
    of revenue without investment income).
    """
    ind = pd.read_csv(INDICATORS).set_index("year")
    exp = np.log(ind["expenditure_mio_chf"])
    rev = np.log(ind["revenue_ex_investment_mio_chf"])
    out = {}
    for t in range(FIRST, LAST + 1):
        yrs = np.arange(t - window, t)
        if yrs.min() < ind.index.min() or yrs.max() > ind.index.max():
            continue
        target = t + horizon
        e = np.polyval(np.polyfit(yrs, exp.loc[yrs], 1), target)
        r = np.polyval(np.polyfit(yrs, rev.loc[yrs], 1), target)
        out[t] = 100 * (np.exp(r) - np.exp(e)) / np.exp(e)
    return pd.Series(out, name="projected_gap_pct")


def demographic_pipeline() -> pd.Series:
    """P_t: persons aged 60-64 / persons 65+, end of t-1 (D01 single years)."""
    from oasi_model.demography import load_d01

    d = load_d01()
    d = d[(d["sex"] == "total") & (d["age_kind"] == "single")].copy()
    d["age"] = d["age"].astype(int)
    pre = d[d["age"].between(60, 64)].groupby("year")["population"].sum()
    old = d[d["age"] >= 65].groupby("year")["population"].sum()
    ratio = (pre / old).rename("pipeline")
    return pd.Series({t: ratio.get(t - 1, np.nan) for t in range(FIRST, LAST + 1)},
                     name="pipeline")


def forward_panel(window: int = 5, horizon: int = 4) -> pd.DataFrame:
    p = panel()
    p["projected_gap"] = projected_gap(window, horizon).reindex(p.index)
    p["pipeline"] = demographic_pipeline().reindex(p.index)
    return p


FORWARD_TERMS = {"M0": [], "E1": ["G"], "E2": ["P"], "E3": ["G", "R"], "E4": ["P", "R"]}


def forward_design(p: pd.DataFrame, model: str) -> np.ndarray:
    cols = {
        "G": p["projected_gap"].to_numpy(float) / 10.0,
        "P": p["pipeline"].to_numpy(float) / 0.1,
        "R": (p["reserve_lag"].to_numpy(float) - 100.0) / 100.0,
    }
    terms = FORWARD_TERMS[model]
    if not terms:
        return np.zeros((len(p), 0))
    return np.column_stack([cols[c] for c in terms])


# --- C1d: refractory rule (docs/research/reactive-policy-refractory.md)

def refractory_years() -> list[int]:
    """Years after an adopted financing decision up to its entry into force."""
    a = attempts()
    a = a[(a["outcome"] == "adopted") & (a["effective_date"] != "")
          & ~a["measure_id"].isin(ENABLING)]
    years: set[int] = set()
    for r in a.itertuples(index=False):
        years.update(range(r.decision_year + 1, int(r.effective_date[:4]) + 1))
    return sorted(years)


REFRACTORY_TERMS = {"M0": [], "R1": ["F"], "R2": ["F", "D"], "R3": ["F", "S"]}


def refractory_panel() -> pd.DataFrame:
    p = panel()
    ref = set(refractory_years())
    p["refractory"] = [int(y in ref) for y in p.index]
    return p


def refractory_design(p: pd.DataFrame, model: str) -> np.ndarray:
    cols = {"F": p["refractory"].to_numpy(float),
            "D": p["deficit_lag"].to_numpy(float),
            "S": p["deficit_same_year"].fillna(0).to_numpy(float)}
    terms = REFRACTORY_TERMS[model]
    if not terms:
        return np.zeros((len(p), 0))
    return np.column_stack([cols[c] for c in terms])
