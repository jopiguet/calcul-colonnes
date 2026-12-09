from pathlib import Path

import pandas as pd
import pytest

REF = Path("data/reference")


@pytest.fixture(scope="module")
def ind() -> pd.DataFrame:
    return pd.read_csv(REF / "oasi_joint_indicators_1948_2025.csv").set_index("year")


def test_deflated_series_equal_nominal_in_base_year(ind):
    for deflator in ("cpi", "wages", "gdp"):
        assert ind.loc[2025, f"expenditure_2025_units_{deflator}"] == pytest.approx(
            ind.loc[2025, "expenditure_mio_chf"])
    # Wage index starts in 1942 and the GDP deflator in 1948; nothing is extrapolated.
    assert ind["expenditure_2025_units_gdp"].first_valid_index() == 1948


def test_gdp_shares_match_levels(ind):
    gdp = pd.read_csv(REF / "macro/e01_gdp_long_series.csv").set_index("year")[
        "gdp_current_prices_mio_chf"]
    share = 100 * ind["expenditure_mio_chf"] / gdp.reindex(ind.index)
    assert (share - ind["expenditure_pct_gdp"]).abs().max() < 1e-4


def test_basis_flags(ind):
    assert ind.loc[2025, "accounting_basis"] == "IPSAS_first_year"
    assert ind.loc[2024, "accounting_basis"] == "BFS_BSV_pre_IPSAS"
    assert bool(ind.loc[1994, "gdp_pre_1995_retropolated"])
    assert not bool(ind.loc[1995, "gdp_pre_1995_retropolated"])


def test_decomposition_identity_holds():
    dec = pd.read_csv(REF / "oasi_benefit_growth_decomposition_by_decade.csv")
    assert dec["identity_residual"].abs().max() < 1e-3
    assert "1950-1960" in set(dec["period"])


def test_residence_mix_shift_share():
    mix = pd.read_csv(REF / "old_age_pensions_residence_mix_1948_2025.csv").set_index("year")
    for base in (1980, 2000):
        assert mix.loc[base, f"avg_monthly_all_at_{base}_mix_chf"] == pytest.approx(
            mix.loc[base, "avg_monthly_all_chf"], rel=1e-9)
    assert mix.loc[2010, "share_abroad_pct"] > mix.loc[1980, "share_abroad_pct"]


def test_event_windows_cover_every_negative_run(ind):
    win = pd.read_csv(REF / "distribution_result_runs_event_windows.csv", dtype=str)
    negative_years = set(ind.index[ind["distribution_result_mio_chf"] < 0])
    covered = set()
    for run in win["run"]:
        a, _, b = run.partition("-")
        covered.update(range(int(a), int(b or a) + 1))
    assert covered == negative_years
