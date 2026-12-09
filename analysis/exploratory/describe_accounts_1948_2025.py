"""Descriptive analysis of the BFS/FSIO annual OASI accounts, 1948–2025 (S08).

Run from the repository root:
    python analysis/exploratory/describe_accounts_1948_2025.py

Writes:
    data/reference/oasi_annual_derived_indicators_1948_2025_bfs.csv
    docs/research/figures/accounts_1948_2025_*.png

All ratios are scale comparisons within one year's published accounts. No
deflator, return rate, causal attribution or projection is introduced. The 2024
S08 values are on the BFS workbook basis, which differs from the compenswiss
IPSAS-recast 2024 comparative year (see discrepancy register).
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import _style as st  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "data/reference/bfs_oasi_annual_financial_accounts_1948_2025.csv"
OUTPUT = ROOT / "data/reference/oasi_annual_derived_indicators_1948_2025_bfs.csv"
FIGURES = ROOT / "docs/research/figures"
TRANSFER_YEARS = {2007: "SNB gold transfer", 2011: "Transfer to DI fund"}


def derive(data: pd.DataFrame) -> pd.DataFrame:
    d = data.sort_values("year").reset_index(drop=True)
    exp = d["total_expenditure"]
    rev = d["total_revenue_including_investment_result"]
    out = pd.DataFrame({"year": d["year"]})
    out["revenue_excluding_investment_result_mio_chf"] = rev - d["investment_result"]
    out["expenditure_mio_chf"] = exp
    out["distribution_result_pct_expenditure"] = (
        100 * d["distribution_result_without_investment_result"] / exp)
    out["investment_result_pct_expenditure"] = 100 * d["investment_result"] / exp
    out["current_capital_income_pct_expenditure"] = 100 * d["current_capital_income"] / exp
    out["capital_value_changes_pct_expenditure"] = 100 * d["capital_value_changes"] / exp
    out["annual_result_pct_expenditure"] = 100 * d["annual_account_result"] / exp
    out["closing_capital_to_expenditure"] = d["closing_capital"] / exp
    out["insured_employer_contributions_share_of_revenue_ex_inv_pct"] = (
        100 * d["insured_and_employer_contributions"]
        / out["revenue_excluding_investment_result_mio_chf"])
    out["public_contributions_share_of_revenue_ex_inv_pct"] = (
        100 * d["public_contributions"] / out["revenue_excluding_investment_result_mio_chf"])
    out["social_benefits_share_of_expenditure_pct"] = 100 * d["social_benefits"] / exp
    out["capital_change_minus_annual_result_mio_chf"] = (
        d["change_in_capital"] - d["annual_account_result"])
    out["revenue_ex_inv_yoy_pct"] = (
        out["revenue_excluding_investment_result_mio_chf"].pct_change() * 100)
    out["expenditure_yoy_pct"] = exp.pct_change() * 100
    out["accounting_basis_note"] = np.where(
        out["year"] == 2024, "S08 workbook basis; differs from IPSAS-recast 2024", "")
    return out


def sign_runs(series: pd.Series, years: pd.Series) -> list[tuple[int, int]]:
    """Maximal runs of consecutive negative values, as (first_year, last_year)."""
    runs: list[tuple[int, int]] = []
    start: int | None = None
    prev = int(years.iloc[0])
    for year, value in zip(years, series, strict=True):
        if value < 0 and start is None:
            start = year
        if value >= 0 and start is not None:
            runs.append((start, prev))
            start = None
        prev = year
    if start is not None:
        runs.append((start, prev))
    return runs


def figures(raw: pd.DataFrame, d: pd.DataFrame) -> None:
    st.apply()
    years = d["year"]
    c1, c2, c3 = st.SERIES[:3]

    fig, ax = st.plt.subplots()
    rev = d["revenue_excluding_investment_result_mio_chf"] / 1000
    exp = d["expenditure_mio_chf"] / 1000
    ax.plot(years, rev, color=c1, label="Revenue excl. investment result")
    ax.plot(years, exp, color=c2, label="Expenditure")
    ax.set_yscale("log")
    ax.set(title="OASI revenue and expenditure, 1948–2025",
           ylabel="CHF billion, nominal (log scale)")
    ax.legend(loc="upper left")
    st.note(ax, "Source: BFS/FSIO T 13.04.01.01 (S08). Nominal current prices; "
                "no deflator applied.")
    st.save(fig, FIGURES / "accounts_1948_2025_revenue_expenditure.png")

    fig, ax = st.plt.subplots()
    ax.axhline(0, color=st.MUTED, linewidth=0.8)
    for col, label, color in (
        ("distribution_result_pct_expenditure", "Distribution result", c1),
        ("investment_result_pct_expenditure", "Investment result", c2),
    ):
        ax.plot(years, d[col], color=color, label=label)
    ax.set(title="Distribution and investment results relative to expenditure",
           ylabel="% of same-year expenditure")
    ax.legend(loc="upper right")
    st.note(ax, "Annual result = distribution result + investment result "
                "(holds exactly in S08). Axis clipped at 100%: distribution result "
                "1948–1954 ranges 103–357%.")
    ax.set_ylim(-20, 100)
    st.save(fig, FIGURES / "accounts_1948_2025_results_pct_expenditure.png")

    fig, ax = st.plt.subplots()
    ax.axhline(0, color=st.MUTED, linewidth=0.8)
    for col, label, color in (
        ("current_capital_income_pct_expenditure", "Current capital income", c1),
        ("capital_value_changes_pct_expenditure", "Capital-value changes", c3),
    ):
        ax.plot(years, d[col], color=color, label=label)
    ax.set(title="Components of the investment result relative to expenditure",
           ylabel="% of same-year expenditure")
    ax.legend(loc="upper right")
    st.note(ax, "Not a portfolio return: denominator is expenditure, "
                "not invested assets.")
    st.save(fig, FIGURES / "accounts_1948_2025_investment_components.png")

    fig, ax = st.plt.subplots()
    ax.plot(years, d["closing_capital_to_expenditure"], color=c1)
    ax.axhline(1, color=st.MUTED, linewidth=0.8, linestyle="--")
    for (year, text), dx in zip(TRANSFER_YEARS.items(), (-40, 40), strict=True):
        y = d.loc[d["year"] == year, "closing_capital_to_expenditure"].iloc[0]
        ax.annotate(text, (year, y), xytext=(dx, 22), textcoords="offset points",
                    ha="center", fontsize=8, color=st.TEXT,
                    arrowprops={"arrowstyle": "-", "color": st.MUTED, "lw": 0.8})
    ax.set(title="Closing capital relative to same-year expenditure, 1948–2025",
           ylabel="Ratio (years of expenditure)")
    ax.set_yscale("log")
    st.note(ax, "Log scale. An accounting scale comparison, not a liquidity or "
                "solvency measure.")
    st.save(fig, FIGURES / "accounts_1948_2025_capital_to_expenditure.png")

    fig, ax = st.plt.subplots()
    for col, label, color in (
        ("insured_employer_contributions_share_of_revenue_ex_inv_pct",
         "Insured and employer contributions", c1),
        ("public_contributions_share_of_revenue_ex_inv_pct", "Public contributions", c2),
    ):
        ax.plot(years, d[col], color=color, label=label)
        st.label_end(ax, years.iloc[-1], d[col].iloc[-1], f"{d[col].iloc[-1]:.0f}%", color)
    ax.set(title="Composition of revenue excluding investment result",
           ylabel="% of revenue excl. investment result")
    ax.set_ylim(0, 100)
    ax.legend(loc="center left")
    st.note(ax, "Remaining share is other revenue (e.g. recourse). "
                "Public contributions include federal, VAT and casino-levy allocations.")
    st.save(fig, FIGURES / "accounts_1948_2025_revenue_composition.png")


def main() -> None:
    raw = pd.read_csv(SOURCE, encoding="utf-8-sig")
    d = derive(raw)
    d.round(6).to_csv(OUTPUT, index=False)
    figures(raw, d)

    runs = sign_runs(d["distribution_result_pct_expenditure"], d["year"])
    print("Negative distribution-result runs:", runs)
    resid = d.loc[d["capital_change_minus_annual_result_mio_chf"].abs() > 0.01,
                  ["year", "capital_change_minus_annual_result_mio_chf"]]
    print("Capital change minus annual result (non-zero):\n", resid.to_string(index=False))
    r = d["closing_capital_to_expenditure"]
    print(f"Capital/expenditure min {r.min():.2f} ({int(d.year[r.idxmin()])}), "
          f"max since 1960 {r[d.year >= 1960].max():.2f}")
    decades = (d.assign(decade=(d.year // 10) * 10)
                 .groupby("decade")["capital_value_changes_pct_expenditure"]
                 .agg(lambda s: s.abs().mean()))
    print("Mean |capital-value changes| % expenditure by decade:\n", decades.round(2))
    pub = d["public_contributions_share_of_revenue_ex_inv_pct"]
    print(f"Public share range {pub.min():.1f}%–{pub.max():.1f}%")


if __name__ == "__main__":
    main()
