"""C1c addendum: pre-2008 projections from revision messages (descriptive).

Run from the repository root:
    python analysis/models/c1c_message_vintages.py

Writes to data/reference/policy_model/:
    c1c_message_errors.csv        current-law message vintages: projected - realised u,
                                   with and without policy adjustment
    c1c_message_error_summary.csv by vintage and horizon band
    c1c_message_decisions.csv     projection in force at each covered financing decision
    c1c_message_pv1990_variants.csv  1990 message: adjusted error by economic variant

Descriptive only (the C1c design note §7 lists pre-2008 decisions as not covered by the
test). Policy adjustment: the 2008 federal-share cut (fiscal equalisation, NFA) and STAF
(2020) are not in the 2000 and 2005 current-law tables; their effect in % of
expenditure, measured from the accounts as in C2, is removed from the realised value.
The 1990 current-law tables fix public contributions at 20 % of expenditure; the realised
value is restated on that rule (actual public share, including VAT and casino levies, minus
20 %), which removes the 1993 federal cut, the 1999 VAT percentage, the casino levy and
the 2008 NFA cut. The 10th revision (in force 1997) is not removed; see the research note.
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))

from oasi_model import policy as P  # noqa: E402

LONG = ROOT / "data/reference/projections/revision_message_vintages_long.csv"
ACCOUNTS = ROOT / "data/reference/bfs_oasi_annual_financial_accounts_1948_2025.csv"
INDICATORS = ROOT / "data/reference/oasi_joint_indicators_1948_2025.csv"
C2_TOTALS = ROOT / "data/reference/policy_model/c2_measure_totals.csv"
OUT = ROOT / "data/reference/policy_model"


def realised_u() -> pd.Series:
    ind = pd.read_csv(INDICATORS).set_index("year")
    return 100 * ind["distribution_result_mio_chf"] / ind["expenditure_mio_chf"]


def nfa_effect() -> float:
    """Public share (excluding VAT and casino levy) 2008 minus 2007, in pp."""
    a = pd.read_csv(ACCOUNTS).set_index("year")
    share = 100 * (a["public_contributions"] - a["vat_and_casino_levies"].fillna(0)) \
        / a["total_expenditure"]
    return float(share.loc[2008] - share.loc[2007])


def public_share_vs_rule(rule_pct: float = 20.0) -> pd.Series:
    """Actual public share of expenditure (incl. VAT and casino levies) minus the rule."""
    a = pd.read_csv(ACCOUNTS).set_index("year")
    return 100 * a["public_contributions"] / a["total_expenditure"] - rule_pct


def errors(scenario: str = "current law") -> pd.DataFrame:
    v = pd.read_csv(LONG)
    v = v[(v["scenario"] == scenario) & (v["kind"] == "projection")]
    real = realised_u()
    rule = public_share_vs_rule()
    staf = float(pd.read_csv(C2_TOTALS).set_index("measure_id").loc["V2019_STAF",
                                                                   "effect_pct"])
    nfa = nfa_effect()
    e = v[v["year"].isin(real.index)][["vintage", "year", "horizon",
                                       "u_pct_of_expenditure"]].copy()
    e = e.rename(columns={"u_pct_of_expenditure": "u_projected"})
    e["u_realised"] = e["year"].map(real)
    e["policy_effect_pp"] = np.where(
        e["vintage"] == "PV1990", e["year"].map(rule),
        np.where(e["year"] >= 2008, nfa, 0.0) + np.where(e["year"] >= 2020, staf, 0.0))
    e["error_pp"] = e["u_projected"] - e["u_realised"]
    e["error_adjusted_pp"] = e["u_projected"] - (e["u_realised"] - e["policy_effect_pp"])
    return e.round(4)


def summary(e: pd.DataFrame) -> pd.DataFrame:
    e = e.copy()
    e["horizon_band"] = pd.cut(e["horizon"], [0, 2, 5, 10, 16, 22],
                               labels=["1-2", "3-5", "6-10", "11-16", "17-22"])
    return (e.groupby(["vintage", "horizon_band"], observed=True, sort=False)
            .agg(n_years=("error_pp", "size"), mean_error_pp=("error_pp", "mean"),
                 mean_error_adjusted_pp=("error_adjusted_pp", "mean"),
                 share_negative=("error_adjusted_pp", lambda x: (x < 0).mean()))
            .reset_index().astype({"horizon_band": str}).round(4))


def decisions() -> pd.DataFrame:
    """Latest captured message vintage before each financing decision up to 2007."""
    v = pd.read_csv(LONG)
    real = realised_u()
    att = P.attempts()
    att = att[att["decision_year"] <= 2007]
    pubs = {"PV1976": "1976-07-07", "PV1990": "1990-03-05", "PV2000": "2000-02-02",
            "PV2005": "2005-12-21"}
    scen = {"PV1976": "proposal: 9th revision", "PV1990": "current law",
            "PV2000": "current law", "PV2005": "current law"}
    rows = []
    for r in att.itertuples(index=False):
        prior = [k for k, d in pubs.items() if d < r.parliament_date]
        if not prior:
            continue
        k = max(prior, key=lambda x: pubs[x])
        if r.decision_year - int(pubs[k][:4]) > 4:
            continue
        g = v[(v["vintage"] == k) & (v["scenario"] == scen[k])].set_index("year")
        yrs = [y for y in range(r.decision_year, r.decision_year + 5) if y in g.index]
        rows.append({"measure_id": r.measure_id, "parliament_date": r.parliament_date,
                     "outcome": r.outcome, "vintage_in_force": k,
                     "vintage_scenario": scen[k],
                     "projected_u_next5_mean": round(g.loc[yrs, "u_pct_of_expenditure"]
                                                     .mean(), 4),
                     "projected_years": f"{yrs[0]}-{yrs[-1]}" if yrs else "",
                     "realised_u_previous_year": round(float(real.loc[r.decision_year - 1]),
                                                       4)})
    return pd.DataFrame(rows)


def pv1990_variants() -> pd.DataFrame:
    """Adjusted current-law error of the 1990 message by economic variant and band."""
    v = pd.read_csv(LONG)
    scens = [x for x in v.loc[v["vintage"] == "PV1990", "scenario"].unique()
             if x.startswith("current law")]
    out = []
    for sc in scens:
        e = errors(sc)
        e = e[e["vintage"] == "PV1990"]
        out.append(summary(e).assign(scenario=sc))
    cols = ["scenario", "horizon_band", "n_years", "mean_error_pp",
            "mean_error_adjusted_pp", "share_negative"]
    return pd.concat(out, ignore_index=True)[cols]


def main() -> None:
    e = errors()
    s = summary(e)
    d = decisions()
    pv = pv1990_variants()
    pv.to_csv(OUT / "c1c_message_pv1990_variants.csv", index=False)
    e.to_csv(OUT / "c1c_message_errors.csv", index=False)
    s.to_csv(OUT / "c1c_message_error_summary.csv", index=False)
    d.to_csv(OUT / "c1c_message_decisions.csv", index=False)
    with pd.option_context("display.width", 200):
        print(f"NFA effect 2008: {nfa_effect():.3f} pp")
        print(s.to_string(index=False))
        print(d.to_string(index=False))
        print(pv.to_string(index=False))
        print(e[e["vintage"] == "PV1990"].to_string(index=False))


if __name__ == "__main__":
    main()
