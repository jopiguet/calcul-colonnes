"""Joint descriptive analysis of OASI accounts, populations, prices and events (v0.13.0).

Run from the repository root:
    python analysis/exploratory/describe_joint_1948_2025.py

Writes:
    data/reference/oasi_joint_indicators_1948_2025.csv
    data/reference/oasi_benefit_growth_decomposition_by_decade.csv
    data/reference/distribution_result_runs_event_windows.csv
    docs/research/figures/joint_*.png

Everything here is either a change of units (shares of GDP, deflated values under
three deflators) or an accounting identity (outlay = beneficiaries x outlay per
beneficiary). No relationship is estimated and no event is assigned an effect.
Accounts are S08 (BFS/BSV old basis to 2024; 2025 first IPSAS year). The 2024/2025
basis break is flagged in the output, not adjusted.
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(ROOT / "src"))
import _style as st  # noqa: E402

from oasi_model import deflators as dfl  # noqa: E402

ACCOUNTS = ROOT / "data/reference/bfs_oasi_annual_financial_accounts_1948_2025.csv"
SERIES = ROOT / "data/reference/oasi_system/oasi_system_series_long.csv"
EVENTS = ROOT / "data/metadata/events.csv"
OUT = ROOT / "data/reference"
FIGURES = ROOT / "docs/research/figures"
BASE_YEAR = 2025
WINDOW_BEFORE = 2  # years before a run included in its event window


def load() -> pd.DataFrame:
    acc = pd.read_csv(ACCOUNTS, encoding="utf-8-sig").set_index("year")
    s = pd.read_csv(SERIES, keep_default_na=False)
    s = s[s["value_flag"] == ""]
    sys_w = s.pivot(index="year", columns="series_id", values="value").astype(float)
    ind = dfl.indices(ROOT / "data/reference/macro")
    gdp = dfl.nominal_gdp(ROOT / "data/reference/macro")
    return acc.join(sys_w, how="left").join(ind, how="left").join(gdp, how="left")


def indicators(d: pd.DataFrame) -> pd.DataFrame:
    out = pd.DataFrame(index=d.index)
    rev = d["total_revenue_including_investment_result"] - d["investment_result"]
    out["revenue_ex_investment_mio_chf"] = rev
    out["contributions_mio_chf"] = d["insured_and_employer_contributions"]
    out["public_contributions_mio_chf"] = d["public_contributions"]
    out["expenditure_mio_chf"] = d["total_expenditure"]
    out["social_benefits_mio_chf"] = d["social_benefits"]
    out["distribution_result_mio_chf"] = d["distribution_result_without_investment_result"]
    out["closing_capital_mio_chf"] = d["closing_capital"]
    gdp = d["gdp_nominal_mio_chf"]
    for col, name in (("expenditure_mio_chf", "expenditure"),
                      ("contributions_mio_chf", "contributions"),
                      ("public_contributions_mio_chf", "public_contributions"),
                      ("revenue_ex_investment_mio_chf", "revenue_ex_investment"),
                      ("distribution_result_mio_chf", "distribution_result"),
                      ("closing_capital_mio_chf", "closing_capital")):
        out[f"{name}_pct_gdp"] = 100 * out[col] / gdp
    for deflator in dfl.DEFLATORS:
        out[f"expenditure_{BASE_YEAR}_units_{deflator}"] = dfl.deflate(
            out["expenditure_mio_chf"], d[deflator], BASE_YEAR)
    benef = d["old_age_pensions_beneficiaries"] + d["survivors_pensions_beneficiaries"]
    out["old_age_and_survivor_beneficiaries"] = benef
    out["contributors"] = 1000 * d["contributors_thousands"]
    out["benefits_per_beneficiary_chf"] = 1e6 * out["social_benefits_mio_chf"] / benef
    out["contributions_per_contributor_chf"] = (
        1e6 * out["contributions_mio_chf"] / out["contributors"])
    out["contributions_per_contributor_over_employee_rate_chf"] = (
        out["contributions_per_contributor_chf"] / d["contribution_rate_employees_total"])
    out["old_age_beneficiaries_per_100_contributors"] = (
        100 * d["old_age_pensions_beneficiaries"] / out["contributors"])
    out["avg_monthly_old_age_pension_ch_chf"] = d["old_age_ch_all_monthly_chf"]
    wages = dfl.rebase(d["wages"].dropna(), BASE_YEAR).reindex(d.index)
    cpi = dfl.rebase(d["cpi"].dropna(), BASE_YEAR).reindex(d.index)
    out["avg_pension_real_cpi_2025_chf"] = 100 * d["old_age_ch_all_monthly_chf"] / cpi
    out["avg_pension_wage_units_2025_chf"] = 100 * d["old_age_ch_all_monthly_chf"] / wages
    out["contributions_per_contributor_wage_units_2025_chf"] = (
        100 * out["contributions_per_contributor_chf"] / wages)
    out["benefits_per_beneficiary_wage_units_2025_chf"] = (
        100 * out["benefits_per_beneficiary_chf"] / wages)
    out["accounting_basis"] = np.where(out.index == 2025, "IPSAS_first_year",
                                       "BFS_BSV_pre_IPSAS")
    out["gdp_pre_1995_retropolated"] = out.index < 1995
    out.index.name = "year"
    return out


def decomposition(ind: pd.DataFrame) -> pd.DataFrame:
    """Log-growth identity: benefits = beneficiaries x benefits per beneficiary.

    Annual average log growth per decade; contributions are additive in logs.
    Real benefits per beneficiary are shown under the CPI and wage deflators.
    """
    cpi = dfl.cpi_index(ROOT / "data/reference/macro")
    wages = dfl.wage_index(ROOT / "data/reference/macro")
    rows = []
    for start in range(1950, 2030, 10):
        end = min(start + 10, 2025)
        if start >= end:
            continue
        a, b = ind.loc[start], ind.loc[end]
        if pd.isna(a["old_age_and_survivor_beneficiaries"]) or pd.isna(
                b["old_age_and_survivor_beneficiaries"]):
            continue
        n = end - start

        def g(x: float, y: float, n: int = n) -> float:
            return 100 * np.log(y / x) / n

        rows.append({
            "period": f"{start}-{end}",
            "benefits_nominal": g(a["social_benefits_mio_chf"], b["social_benefits_mio_chf"]),
            "beneficiaries": g(a["old_age_and_survivor_beneficiaries"],
                               b["old_age_and_survivor_beneficiaries"]),
            "benefit_per_beneficiary_nominal": g(a["benefits_per_beneficiary_chf"],
                                                 b["benefits_per_beneficiary_chf"]),
            "cpi": g(cpi[start], cpi[end]),
            "wages": g(wages[start], wages[end]),
        })
    out = pd.DataFrame(rows)
    out["benefit_per_beneficiary_real_cpi"] = out["benefit_per_beneficiary_nominal"] - out["cpi"]
    out["benefit_per_beneficiary_vs_wages"] = (out["benefit_per_beneficiary_nominal"]
                                               - out["wages"])
    out["identity_residual"] = (out["benefits_nominal"] - out["beneficiaries"]
                                - out["benefit_per_beneficiary_nominal"])
    return out.round(4)


def residence_mix() -> pd.DataFrame:
    """Old-age pensions by residence (B06): counts, average monthly pension, and the
    all-residence average recomputed with the residence shares held at a base year.

    A standard shift-share identity; it separates the change in averages within each
    residence group from the change in the mix between groups. It says nothing about
    why either changed.
    """
    b6 = pd.read_csv(ROOT / "data/reference/bsv/b06_pensions_since_1948_long.csv",
                     keep_default_na=False)
    b6 = b6[(b6["value_flag"] == "") & (b6["pension_type"] == "Altersrente")].copy()
    b6["value"] = pd.to_numeric(b6["value"])
    cnt = b6[b6["measure"] == "Anzahl Renten"].groupby(["year", "residence"])[
        "value"].sum().unstack()
    total = b6[b6["measure"] == "Monatliche Rentensumme in Mio. Franken"].groupby(
        ["year", "residence"])["value"].sum().unstack()
    avg = 1e6 * total / cnt
    out = pd.DataFrame({
        "old_age_pensions_ch": cnt["Schweiz"], "old_age_pensions_abroad": cnt["Ausland"],
        "share_abroad_pct": 100 * cnt["Ausland"] / cnt["Wohnsitzstaat-Total"],
        "avg_monthly_ch_chf": avg["Schweiz"], "avg_monthly_abroad_chf": avg["Ausland"],
        "avg_monthly_all_chf": avg["Wohnsitzstaat-Total"],
    })
    for base in (1980, 2000):
        w = out.loc[base, "share_abroad_pct"] / 100
        out[f"avg_monthly_all_at_{base}_mix_chf"] = (
            (1 - w) * out["avg_monthly_ch_chf"] + w * out["avg_monthly_abroad_chf"])
    out.index.name = "year"
    return out


def runs(ind: pd.DataFrame) -> list[tuple[int, int]]:
    neg = ind["distribution_result_mio_chf"] < 0
    out, start = [], None
    for year, flag in neg.items():
        if flag and start is None:
            start = year
        if not flag and start is not None:
            out.append((start, year - 1))
            start = None
    if start is not None:
        out.append((start, int(neg.index[-1])))
    return out


def event_windows(ind: pd.DataFrame) -> pd.DataFrame:
    events = pd.read_csv(EVENTS, keep_default_na=False)
    events["y0"] = events["event_date"].str[:4].astype(int)
    events["y1"] = events["event_date"].map(
        lambda d: int(d.split("/")[1][:4]) if "/" in d else int(d[:4]))
    rows = []
    for start, end in runs(ind):
        lo, hi = start - WINDOW_BEFORE, end + 1
        sel = events[(events["y1"] >= lo) & (events["y0"] <= hi)]
        dist = ind.loc[start:end, "distribution_result_mio_chf"]
        pct = 100 * dist / ind.loc[start:end, "expenditure_mio_chf"]
        rows.append({
            "run": f"{start}-{end}" if end > start else str(start),
            "years_negative": end - start + 1,
            "min_distribution_result_pct_expenditure": round(float(pct.min()), 2),
            "window": f"{lo}-{hi}",
            "events_in_window": " | ".join(
                f"{e.event_date} {e.event_type}: {e.description}" for e in sel.itertuples()),
            "event_ids": " ".join(sel["event_id"]),
        })
    return pd.DataFrame(rows)


def figures(ind: pd.DataFrame, events: pd.DataFrame) -> None:
    st.apply()
    c1, c2, c3 = st.SERIES[:3]
    y = ind.index

    fig, ax = st.plt.subplots()
    for col, label, color in (("expenditure_pct_gdp", "Expenditure", c1),
                              ("contributions_pct_gdp", "Insured and employer contributions",
                               c2),
                              ("public_contributions_pct_gdp", "Public contributions", c3)):
        ax.plot(y, ind[col], color=color, label=label)
        st.label_end(ax, y[-1], ind[col].iloc[-1], f"{ind[col].iloc[-1]:.1f}%", color)
    ax.axvspan(1947.5, 1994.5, color=st.BAND, zorder=0)
    ax.text(1971, 1.0, "GDP retropolated before 1995", transform=ax.get_xaxis_transform(),
            ha="center", va="bottom", fontsize=8, color=st.MUTED)
    ax.set(ylabel="% of nominal GDP", ylim=(0, None), xlim=(1946, 2031))
    ax.set_title("OASI flows relative to GDP, 1948–2025", pad=16)
    ax.legend(loc="upper left")
    st.note(ax, "Accounts S08 (2025 first IPSAS year); GDP E01. A change of units, "
                "not a burden or sustainability measure.")
    st.save(fig, FIGURES / "joint_flows_pct_gdp.png")

    fig, ax = st.plt.subplots()
    for deflator, label, color in (("cpi", "Deflated by CPI", c1),
                                   ("wages", "Deflated by nominal wages", c2),
                                   ("gdp", "Deflated by GDP deflator", c3)):
        s = ind[f"expenditure_{BASE_YEAR}_units_{deflator}"] / 1000
        ax.plot(y, s, color=color, label=label)
    ax.set_yscale("log")
    ax.set(title="OASI expenditure in 2025 units under three deflators",
           ylabel="CHF billion, 2025 units (log scale)")
    ax.legend(loc="lower right")
    st.note(ax, "All three equal nominal expenditure in 2025. Earlier values diverge with "
                "the deflator; wages deflated from 1942, GDP deflator from 1948.")
    st.save(fig, FIGURES / "joint_expenditure_three_deflators.png")

    fig, ax = st.plt.subplots()
    base = 1980
    for col, label, color in (("avg_pension_real_cpi_2025_chf", "Relative to CPI", c1),
                              ("avg_pension_wage_units_2025_chf", "Relative to nominal wages",
                               c2)):
        s = ind[col].dropna()
        s = 100 * s / s.loc[base]
        ax.plot(s.index, s.to_numpy(), color=color, label=label)
        st.label_end(ax, s.index[-1], s.iloc[-1], f"{s.iloc[-1]:.0f}", color)
    ax.axhline(100, color=st.MUTED, linewidth=0.8)
    ax.axvline(1980, color=st.MUTED, linewidth=0.7, linestyle=":")
    ax.set(title="Average monthly old-age pension in Switzerland, relative to prices "
                 "and wages", ylabel=f"Index, {base} = 100", xlim=(1946, 2031))
    ax.legend(loc="upper left")
    st.note(ax, "B02 average pension; E04 CPI; E03 wages. Dotted: 1979/80 revision "
                "introducing the mixed index (K01).")
    st.save(fig, FIGURES / "joint_average_pension_vs_prices_wages.png")

    fig, ax = st.plt.subplots()
    base = 2000
    for col, label, color in (("contributions_per_contributor_wage_units_2025_chf",
                               "Contributions per contributor", c1),
                              ("benefits_per_beneficiary_wage_units_2025_chf",
                               "Benefits per beneficiary", c2)):
        s = ind[col].dropna()
        s = 100 * s / s.loc[base]
        ax.plot(s.index, s.to_numpy(), color=color, marker="o", markersize=2.5, label=label)
        st.label_end(ax, s.index[-1], s.iloc[-1], f"{s.iloc[-1]:.0f}", color)
    ax.axhline(100, color=st.MUTED, linewidth=0.8)
    ax.set(title="Per-person flows relative to nominal wages",
           ylabel=f"Index, {base} = 100", xlim=(1946, 2031))
    ax.legend(loc="lower right")
    st.note(ax, "Both deflated by the E03 wage index. Contributors include likely estimate "
                "years (OB03); beneficiaries include residents abroad.")
    st.save(fig, FIGURES / "joint_per_person_flows_vs_wages.png")

    fig, ax = st.plt.subplots()
    pct = 100 * ind["distribution_result_mio_chf"] / ind["expenditure_mio_chf"]
    for start, end in runs(ind):
        ax.axvspan(start - 0.5, end + 0.5, color=st.BAND, zorder=0)
    ax.axhline(0, color=st.MUTED, linewidth=0.8)
    ax.plot(y, pct, color=c1)
    marks = events[events["event_type"].isin(["legal_revision", "financing",
                                              "contribution_rate", "retirement_age"])]
    for yr in sorted({int(d[:4]) for d in marks["event_date"]}):
        if 1948 < yr <= 2025:
            ax.plot([yr], [-19], marker="|", markersize=9, color=st.TEXT)
    ax.set(title="Distribution result relative to expenditure, with negative runs and "
                 "legal events", ylabel="% of same-year expenditure", ylim=(-20, 40),
           xlim=(1946, 2027))
    st.note(ax, "Shaded: negative runs. Ticks: years with a legal revision, financing, "
                "contribution-rate or reference-age event. Juxtaposition only.")
    st.save(fig, FIGURES / "joint_distribution_runs_events.png")


def residence_figure(mix: pd.DataFrame) -> None:
    st.apply()
    c1, c2, c3 = st.SERIES[:3]
    fig, ax = st.plt.subplots()
    m = mix.loc[1975:]
    ax.plot(m.index, m["avg_monthly_all_chf"], color=c1, label="All residences (published mix)")
    ax.plot(m.index, m["avg_monthly_all_at_1980_mix_chf"], color=c2,
            label="All residences, residence shares held at 1980")
    ax.plot(m.index, m["avg_monthly_abroad_chf"], color=c3, label="Residents abroad")
    for col, color in (("avg_monthly_all_chf", c1), ("avg_monthly_all_at_1980_mix_chf", c2),
                       ("avg_monthly_abroad_chf", c3)):
        st.label_end(ax, m.index[-1], m[col].iloc[-1], f"{m[col].iloc[-1]:.0f}", color)
    ax.set(title="Average monthly old-age pension and the residence mix",
           ylabel="CHF per month, nominal", ylim=(0, None), xlim=(1973, 2031))
    ax.legend(loc="upper left")
    st.note(ax, f"B06. Share paid abroad: {mix.loc[1980, 'share_abroad_pct']:.1f}% (1980), "
                f"{mix.loc[2000, 'share_abroad_pct']:.1f}% (2000), "
                f"{mix.loc[2025, 'share_abroad_pct']:.1f}% (2025). Shift-share identity only.")
    st.save(fig, FIGURES / "joint_average_pension_residence_mix.png")


def main() -> None:
    d = load()
    ind = indicators(d)
    ind.round(6).to_csv(OUT / "oasi_joint_indicators_1948_2025.csv")
    dec = decomposition(ind)
    dec.to_csv(OUT / "oasi_benefit_growth_decomposition_by_decade.csv", index=False)
    mix = residence_mix()
    mix.round(4).to_csv(OUT / "old_age_pensions_residence_mix_1948_2025.csv")
    residence_figure(mix)
    win = event_windows(ind)
    win.to_csv(OUT / "distribution_result_runs_event_windows.csv", index=False)
    figures(ind, pd.read_csv(EVENTS, keep_default_na=False))
    with pd.option_context("display.width", 200):
        print(ind.loc[[1948, 1960, 1980, 2000, 2025],
                      ["expenditure_pct_gdp", "contributions_pct_gdp",
                       "public_contributions_pct_gdp", "capital_pct_gdp"
                       if "capital_pct_gdp" in ind else "closing_capital_pct_gdp"]].round(2))
        print(dec.to_string(index=False))
        print(win[["run", "years_negative", "min_distribution_result_pct_expenditure",
                   "event_ids"]].to_string(index=False))


if __name__ == "__main__":
    main()
