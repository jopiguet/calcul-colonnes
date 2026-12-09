"""Stage C2: revenue effect of financing measures; size submodel; adjusted errors.

Design fixed in docs/research/c2-measure-size.md before computing.

Run from the repository root (size submodel requires the ``bayesian`` extra):
    python analysis/models/c2_measure_size.py

Writes to data/reference/policy_model/:
    c2_measure_effects.csv   one row per measure and channel (formula inputs kept)
    c2_measure_totals.csv    one row per measure
    c2_size_posterior.csv    lognormal size submodel (primary from 1975; pooled)
    c2_adjusted_errors.csv   C1c vintage errors with policy effects removed, by horizon
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))

ACCOUNTS = ROOT / "data/reference/bfs_oasi_annual_financial_accounts_1948_2025.csv"
SYSTEM = ROOT / "data/reference/oasi_system/oasi_system_series_long.csv"
OUT = ROOT / "data/reference/policy_model"
SEED = 20261202

# measure_id, channel, year (first calendar year fully in force), parameters, source
CHANNELS: tuple[dict, ...] = (
    {"measure_id": "R1964", "channel": "public_fixed_amount", "year": 1964,
     "before": 160.0, "after": 350.0, "source": "P03 section 3.4; accounts"},
    {"measure_id": "R1969", "channel": "contribution_rate", "year": 1969,
     "before": 0.040, "after": 0.052, "source": "B05"},
    {"measure_id": "R1969", "channel": "public_fixed_amount", "year": 1969,
     "before": 350.0, "after": None, "source": "P03 Table 1 (federal 15% from 1969); "
     "accounts (counterfactual: fixed CHF 350m)"},
    {"measure_id": "R1973", "channel": "contribution_rate", "year": 1973,
     "before": 0.052, "after": 0.078, "source": "B05; the planned 1975 step is attributed "
     "to D1975B, the act that put it in force"},
    {"measure_id": "D1975A", "channel": "public_share", "year": 1975,
     "before": None, "after": None, "source": "P03 Table 1; accounts"},
    {"measure_id": "D1975B", "channel": "contribution_rate", "year": 1976,
     "before": 0.078, "after": 0.084, "source": "B05; in force 1 July 1975, first full "
     "year 1976"},
    {"measure_id": "D1978", "channel": "public_share", "year": 1978,
     "before": None, "after": None, "source": "P03 Table 1; accounts"},
    {"measure_id": "V1978_9TH", "channel": "public_share", "year": 1980,
     "before": None, "after": None, "source": "P03 Table 1 (federal 13% in 1980)"},
    {"measure_id": "V1978_9TH", "channel": "public_share", "year": 1982,
     "before": None, "after": None, "source": "P03 Table 1 (federal 15% in 1982)"},
    {"measure_id": "D1993", "channel": "public_share", "year": 1993,
     "before": None, "after": None, "source": "P03 Table 1; accounts"},
    {"measure_id": "L1999", "channel": "vat_points", "year": 1999,
     "before": 0.0, "after": 0.83, "source": "VAT demography point, 83% to OASI (P02)"},
    {"measure_id": "L2000", "channel": "casino_levy", "year": 2001,
     "before": None, "after": None, "source": "not separable from VAT in BFS accounts"},
    {"measure_id": "V2019_STAF", "channel": "contribution_rate", "year": 2020,
     "before": 0.084, "after": 0.087, "source": "B05"},
    {"measure_id": "V2019_STAF", "channel": "public_share", "year": 2020,
     "before": None, "after": None, "source": "federal share 19.55% to 20.2% (P02)"},
    {"measure_id": "V2019_STAF", "channel": "vat_points", "year": 2020,
     "before": 0.83, "after": 1.0, "source": "full demography point to OASI (P02)"},
    {"measure_id": "V2022_VAT", "channel": "vat_points", "year": 2024,
     "before": 1.0, "after": 1.4, "source": "AHV 21 VAT +0.4 point (P02)"},
)
PRIMARY_FROM = 1975
REDUCTIONS = {"D1975A", "D1993"}


def accounts() -> pd.DataFrame:
    a = pd.read_csv(ACCOUNTS).set_index("year")
    d = pd.DataFrame({
        "contributions": a["insured_and_employer_contributions"],
        "public": a["public_contributions"], "vat_casino": a["vat_and_casino_levies"],
        "expenditure": a["total_expenditure"]})
    d["public_ex_vat_share"] = 100 * (d["public"] - d["vat_casino"].fillna(0)) / d["expenditure"]
    return d


def contribution_rate() -> pd.Series:
    s = pd.read_csv(SYSTEM)
    s = s[s["series_id"] == "contribution_rate_employees_total"].dropna(subset=["value"])
    return s.groupby("year")["value"].first()


def effect(row: dict, acc: pd.DataFrame, rate: pd.Series) -> dict:
    y, ch = row["year"], row["channel"]
    exp = acc.loc[y, "expenditure"]
    out = {**row, "expenditure": exp, "effect_pct": np.nan, "effect_pct_second_year": np.nan,
           "inputs": ""}
    if ch == "contribution_rate":
        b, a = row["before"], row["after"]
        if not np.isclose(rate.loc[y], a):
            raise ValueError(f"{row['measure_id']}: B05 rate {rate.loc[y]} != {a}")
        base = acc.loc[y, "contributions"]
        out["effect_pct"] = 100 * base * (a - b) / a / exp
        out["inputs"] = f"contributions {base:.1f} x ({a}-{b})/{a}"
    elif ch == "public_fixed_amount":
        after = row["after"] if row["after"] is not None else acc.loc[y, "public"]
        out["effect_pct"] = 100 * (after - row["before"]) / exp
        out["inputs"] = f"public {after:.1f} - {row['before']:.1f}"
    elif ch == "public_share":
        s1, s0 = acc.loc[y, "public_ex_vat_share"], acc.loc[y - 1, "public_ex_vat_share"]
        out["effect_pct"] = s1 - s0
        out["inputs"] = f"share {s0:.2f} -> {s1:.2f}"
    elif ch == "vat_points":
        frac = (row["after"] - row["before"]) / row["after"]
        out["effect_pct"] = 100 * acc.loc[y, "vat_casino"] * frac / exp
        y2 = y + 1
        out["effect_pct_second_year"] = (100 * acc.loc[y2, "vat_casino"] * frac
                                         / acc.loc[y2, "expenditure"])
        out["inputs"] = f"VAT+casino {acc.loc[y, 'vat_casino']:.1f} x {frac:.4f}"
    elif ch == "casino_levy":
        out["inputs"] = "not measured"
    return out


def effects() -> tuple[pd.DataFrame, pd.DataFrame]:
    acc, rate = accounts(), contribution_rate()
    rows = pd.DataFrame([effect(r, acc, rate) for r in CHANNELS])
    totals = rows.groupby("measure_id", sort=False).agg(
        first_year=("year", "min"), n_channels=("channel", "size"),
        channels=("channel", lambda c: " ".join(c)),
        effect_pct=("effect_pct", lambda e: e.sum(min_count=1)),
        unmeasured_channels=("effect_pct", lambda e: int(e.isna().sum()))).reset_index()
    totals["direction"] = np.where(totals["measure_id"].isin(REDUCTIONS), "reduction",
                                   "increase")
    totals["in_primary_size_data"] = ((totals["first_year"] >= PRIMARY_FROM)
                                      & (totals["direction"] == "increase")
                                      & totals["effect_pct"].notna())
    totals["in_pooled_size_data"] = ((totals["direction"] == "increase")
                                     & totals["effect_pct"].notna())
    return rows.round(4), totals.round(4)


def size_model(values: np.ndarray) -> dict:
    import jax
    import numpyro
    import numpyro.distributions as dist
    from numpyro.infer import MCMC, NUTS

    def model(y=None):
        mu = numpyro.sample("mu", dist.Normal(np.log(5.0), 1.0))
        sigma = numpyro.sample("sigma", dist.HalfNormal(1.0))
        numpyro.sample("y", dist.Normal(mu, sigma), obs=y)

    mcmc = MCMC(NUTS(model), num_warmup=1000, num_samples=1000, num_chains=4,
                chain_method="sequential", progress_bar=False)
    mcmc.run(jax.random.PRNGKey(SEED), np.log(values), extra_fields=("diverging",))
    s = mcmc.get_samples()
    mu, sigma = np.asarray(s["mu"]), np.asarray(s["sigma"])
    rng = np.random.default_rng(SEED)
    pred = np.exp(rng.normal(mu, sigma))
    return {"n": len(values), "median_effect_pct": float(np.exp(np.median(mu))),
            "mu_q05": float(np.quantile(mu, 0.05)), "mu_q95": float(np.quantile(mu, 0.95)),
            "sigma_mean": float(sigma.mean()),
            "pred_q05": float(np.quantile(pred, 0.05)),
            "pred_q50": float(np.quantile(pred, 0.5)),
            "pred_q95": float(np.quantile(pred, 0.95)),
            "diverging": int(np.asarray(mcmc.get_extra_fields()["diverging"]).sum())}


def adjusted_errors(totals: pd.DataFrame) -> pd.DataFrame:
    err = pd.read_csv(OUT / "c1c_forecast_errors.csv")
    eff = totals.set_index("measure_id")["effect_pct"]
    adj = err.copy()
    policy = np.zeros(len(adj))
    policy += np.where((adj["year"] >= 2020) & (adj["vintage"] <= 2019),
                       eff["V2019_STAF"], 0.0)
    policy += np.where((adj["year"] >= 2024) & (adj["vintage"] <= 2022),
                       eff["V2022_VAT"], 0.0)
    adj["policy_effect_pp"] = policy
    adj["error_adjusted_pp"] = adj["error_pp"] + policy
    rows = []
    for h, g in adj.groupby("horizon"):
        rows.append({"horizon": h, "n_vintages": len(g),
                     "mean_error_pp": g["error_pp"].mean(),
                     "mean_error_adjusted_pp": g["error_adjusted_pp"].mean(),
                     "median_error_adjusted_pp": g["error_adjusted_pp"].median(),
                     "share_negative_adjusted": (g["error_adjusted_pp"] < 0).mean(),
                     "mean_adjusted_target_from_2020": g.loc[g["year"] >= 2020,
                                                             "error_adjusted_pp"].mean(),
                     "mean_adjusted_target_to_2019": g.loc[g["year"] <= 2019,
                                                           "error_adjusted_pp"].mean()})
    return pd.DataFrame(rows).round(4)


def main() -> None:
    rows, totals = effects()
    post = []
    for label, col in (("primary_from_1975", "in_primary_size_data"),
                       ("pooled_1964_2024", "in_pooled_size_data")):
        vals = totals.loc[totals[col], "effect_pct"].to_numpy(float)
        post.append({"data": label, **size_model(vals)})
    post = pd.DataFrame(post).round(4)
    adj = adjusted_errors(totals)
    rows.to_csv(OUT / "c2_measure_effects.csv", index=False)
    totals.to_csv(OUT / "c2_measure_totals.csv", index=False)
    post.to_csv(OUT / "c2_size_posterior.csv", index=False)
    adj.to_csv(OUT / "c2_adjusted_errors.csv", index=False)
    with pd.option_context("display.width", 220, "display.max_columns", 20):
        print(rows[["measure_id", "channel", "year", "effect_pct", "effect_pct_second_year",
                    "inputs"]].to_string(index=False))
        print(totals.to_string(index=False))
        print(post.to_string(index=False))
        print(adj.to_string(index=False))


if __name__ == "__main__":
    main()
