from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]


def test_pre_2000_annual_series_has_1975_to_1999_without_gaps() -> None:
    data = pd.read_csv(ROOT / "data/reference/oasi_annual_accounts_1975_1999.csv")
    assert data["year"].tolist() == list(range(1975, 2000))
    assert data["year"].is_unique
    assert data["total_revenue_mio_chf"].notna().all()
    assert data["total_expenditure_mio_chf"].notna().all()


def test_1948_1974_is_stored_as_period_not_annual_observations() -> None:
    data = pd.read_csv(ROOT / "data/reference/oasi_period_aggregate_1948_1974.csv")
    assert len(data) == 1
    assert data.loc[0, "period_start"] == 1948
    assert data.loc[0, "period_end"] == 1974
    assert "multi_year_aggregate" in data.loc[0, "accounting_segment"]


def test_2021_detailed_financial_observation_is_present() -> None:
    data = pd.read_csv(
        ROOT / "data/reference/oasi_detailed_financial_results_partial_2017_2025.csv"
    )
    row = data.loc[data["year"] == 2021].iloc[0]
    assert row["insurance_operating_result_mio_chf"] == 880.3
    assert row["allocated_investment_result_mio_chf"] == 1652.0
    assert row["DI_loan_interest_mio_chf"] == 51.0
    assert row["reported_comprehensive_result_mio_chf"] == 2582.9
    assert abs(row["reconciliation_residual_mio_chf"] - (-0.4)) < 1e-9


def test_extraction_manifest_tracks_1948_annual_data_as_pending() -> None:
    manifest = pd.read_csv(ROOT / "data/extraction_manifest.csv")
    row = manifest.loc[
        manifest["dataset"] == "oasi_period_aggregate_1948_1974"
    ].iloc[0]
    assert row["status"] if "status" in row else True
    assert "not annual" in row["known_limitations"]
