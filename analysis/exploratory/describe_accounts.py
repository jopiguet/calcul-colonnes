"""Reproduce the descriptive OASI annual-account analysis.

Run from the repository root:
    python analysis/exploratory/describe_accounts.py
"""
from pathlib import Path

import matplotlib.pyplot as plt
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "data/reference/oasi_annual_accounts_2000_2025.csv"
OUTPUT = ROOT / "data/reference/oasi_annual_derived_indicators_2000_2025.csv"
FIGURES = ROOT / "docs/research/figures"


def main() -> None:
    data = pd.read_csv(SOURCE).sort_values("year").reset_index(drop=True)

    data["distribution_margin_pct"] = (
        100 * data["distribution_result_mio_chf"] / data["total_expenditure_mio_chf"]
    )
    data["financial_result_pct_expenditure"] = (
        100 * data["financial_result_mio_chf"] / data["total_expenditure_mio_chf"]
    )
    data["annual_result_pct_expenditure"] = (
        100 * data["annual_result_mio_chf"] / data["total_expenditure_mio_chf"]
    )
    data["closing_capital_to_expenditure"] = (
        data["closing_capital_mio_chf"] / data["total_expenditure_mio_chf"]
    )
    data["revenue_yoy_pct"] = data["total_revenue_mio_chf"].pct_change() * 100
    data["expenditure_yoy_pct"] = data["total_expenditure_mio_chf"].pct_change() * 100
    data["capital_change_mio_chf"] = data["closing_capital_mio_chf"].diff()
    data["capital_result_residual_mio_chf"] = (
        data["capital_change_mio_chf"] - data["annual_result_mio_chf"]
    )

    columns = [
        "year",
        "total_revenue_mio_chf",
        "total_expenditure_mio_chf",
        "distribution_result_mio_chf",
        "financial_result_mio_chf",
        "annual_result_mio_chf",
        "closing_capital_mio_chf",
        "distribution_margin_pct",
        "financial_result_pct_expenditure",
        "annual_result_pct_expenditure",
        "closing_capital_to_expenditure",
        "revenue_yoy_pct",
        "expenditure_yoy_pct",
        "capital_change_mio_chf",
        "capital_result_residual_mio_chf",
    ]
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    data[columns].round(4).to_csv(OUTPUT, index=False)

    FIGURES.mkdir(parents=True, exist_ok=True)

    def save(name: str) -> None:
        plt.tight_layout()
        plt.savefig(FIGURES / name, dpi=160)
        plt.close()

    fig, ax = plt.subplots(figsize=(10, 5))
    ax.plot(data["year"], data["total_revenue_mio_chf"] / 1000, marker="o", label="Revenue")
    ax.plot(
        data["year"],
        data["total_expenditure_mio_chf"] / 1000,
        marker="o",
        label="Expenditure",
    )
    ax.set(title="OASI annual revenue and expenditure, 2000–2025",
           xlabel="Year", ylabel="CHF billion (nominal)")
    ax.legend()
    save("revenue_expenditure.png")

    fig, ax = plt.subplots(figsize=(10, 5))
    ax.axhline(0, linewidth=0.8)
    for column, label in [
        ("distribution_result_mio_chf", "Distribution result"),
        ("financial_result_mio_chf", "Financial result"),
        ("annual_result_mio_chf", "Annual result"),
    ]:
        ax.plot(data["year"], data[column] / 1000, marker="o", label=label)
    ax.set(title="OASI annual results, 2000–2025",
           xlabel="Year", ylabel="CHF billion (nominal)")
    ax.legend()
    save("annual_results.png")

    fig, ax = plt.subplots(figsize=(10, 5))
    ax.plot(data["year"], data["closing_capital_mio_chf"] / 1000,
            marker="o", label="Closing capital")
    ax.set(title="OASI closing capital, 2000–2025",
           xlabel="Year", ylabel="CHF billion (nominal)")
    ax.legend()
    save("closing_capital.png")

    fig, ax = plt.subplots(figsize=(10, 5))
    ax.plot(data["year"], data["closing_capital_to_expenditure"], marker="o")
    ax.axhline(1, linewidth=0.8)
    ax.set(title="Closing capital relative to annual expenditure",
           xlabel="Year", ylabel="Ratio (years of expenditure)")
    save("capital_expenditure_ratio.png")

    fig, ax = plt.subplots(figsize=(10, 5))
    ax.plot(data["year"], data["revenue_yoy_pct"], marker="o", label="Revenue")
    ax.plot(data["year"], data["expenditure_yoy_pct"], marker="o", label="Expenditure")
    ax.set(title="Nominal annual growth rates, 2001–2025",
           xlabel="Year", ylabel="Change from previous year (%)")
    ax.legend()
    save("nominal_growth.png")


if __name__ == "__main__":
    main()
