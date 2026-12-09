from pathlib import Path

import pandas as pd
import pytest

from oasi_model import demography as dm

META = Path("data/metadata")


@pytest.fixture(scope="module")
def d01() -> pd.DataFrame:
    return dm.load_d01()


@pytest.fixture(scope="module")
def d04() -> pd.DataFrame:
    return dm.load_d04()


def test_parse_age_label():
    assert dm.parse_age_label("Age - total") == dm.AgeLabel("total", None)
    assert dm.parse_age_label("0 years") == dm.AgeLabel("single", 0)
    assert dm.parse_age_label("1 year") == dm.AgeLabel("single", 1)
    assert dm.parse_age_label("99 years or older") == dm.AgeLabel("open_upper", 99)
    assert dm.parse_age_label("No indication") == dm.AgeLabel("unknown", None)
    with pytest.raises(ValueError):
        dm.parse_age_label("about forty")


def test_d01_regimes_and_additivity(d01):
    assert dm.d01_source_regime(1980) == "census_based_estimate"
    assert dm.d01_source_regime(1981) == "ESPOP"
    assert dm.d01_source_regime(2011) == "STATPOP"
    assert d01["sex"].notna().all()
    assert (dm.d01_additivity(d01)["residual"] == 0).all()


def test_d04_gross_migration_unavailable_years_detected(d04):
    flagged = sorted(d04.loc[d04["quality_flag"] != "", "year"].unique())
    assert flagged == list(dm.D04_GROSS_MIGRATION_UNAVAILABLE)
    # Source values are preserved; only the harmonised column is blanked.
    sub = d04[d04["quality_flag"] != ""]
    assert (sub["value"] == 0).all()
    assert sub["value_harmonised"].isna().all()


def test_d04_balance_identities_hold_exactly(d04):
    residuals = dm.d04_balance_residuals(d04)
    for column in ("natural_change", "net_migration", "population_change_stock",
                   "population_change_components"):
        assert residuals[column].dropna().abs().max() == 0, column


def test_d04_year_end_discontinuities_only_at_known_breaks(d04):
    cont = dm.d04_year_end_continuity(d04)
    gaps = cont[cont["gap_next_1jan_minus_31dec"] != 0]
    assert set(gaps["year"]) == {1990, 2000, 2010}
    top = cont[(cont["citizenship"] == "total") & (cont["sex"] == "total")].set_index("year")
    assert top.loc[[1990, 2000, 2010], "gap_next_1jan_minus_31dec"].tolist() == [
        6495.0, -6417.0, 6122.0]


def test_d04_cohort_age_convention(d04):
    cohort = dm.d04_cohort_continuity(d04)
    outside_breaks = cohort[~cohort["year"].isin([1990, 2000, 2010])]
    # Outside the stock breaks only single-person age reclassifications remain.
    assert outside_breaks["gap_1jan_minus_previous_31dec"].abs().max() <= 1
    jan_age0 = d04[(d04["component"] == "population_1jan") & (d04["age"] == 0)]
    assert (jan_age0["value"] == 0).all()


def test_d01_d04_agree_except_2010(d01, d04):
    cmp = dm.d01_d04_population_comparison(d01, d04)
    assert set(cmp.loc[cmp["difference_d04_minus_d01"] != 0, "year"]) == {2010}


def test_population_by_age_band_validation(d01):
    with pytest.raises(ValueError):
        dm.population_by_age_band(d01, [(65, 99)])  # closed band hits open 99+
    with pytest.raises(ValueError):
        dm.population_by_age_band(d01, [(0, 20), (20, 64)])  # overlap
    bands = dm.population_by_age_band(d01, [(0, 19), (20, 64), (65, None)])
    total = d01[(d01["sex"] == "total") & (d01["age_kind"] == "total")].set_index("year")
    summed = bands.set_index("year").sum(axis=1)
    assert (summed == total["population"].astype("int64")).all()


def test_vital_indicator_classification():
    assert dm.classify_vital_indicator("Live births in March")["frequency"] == "monthly"
    assert dm.classify_vital_indicator("Life expectancy at 65 - Male")["sex"] == "male"
    assert dm.classify_vital_indicator("Infant mortality rate (in permille) - Female")[
        "sex"] == "female"
    assert dm.classify_vital_indicator("Total fertility rate")["measure_type"] == (
        "total_fertility_rate")


def test_committed_consistency_outputs_are_current(tmp_path):
    from scripts.check_demographic_consistency import run

    data_copy = tmp_path / "demographic"
    data_copy.mkdir()
    for name in ("d01_long.csv", "d02_long.csv", "d03_long.csv", "d04_long.csv.gz"):
        (data_copy / name).write_bytes((dm.DEFAULT_DIR / name).read_bytes())
    fresh = run(data_copy, tmp_path / "meta")
    committed = pd.read_csv(META / "demographic_consistency_summary.csv", keep_default_na=False)
    pd.testing.assert_frame_equal(
        fresh.reset_index(drop=True).astype(str), committed.astype(str), check_dtype=False
    )


def test_discrepancy_register_is_current():
    from scripts.build_discrepancy_register import build

    committed = pd.read_csv(META / "discrepancies.csv", keep_default_na=False)
    fresh = build().astype(str)
    assert len(committed) == len(fresh)
    assert list(committed["issue_id"]) == list(fresh["issue_id"])
    assert set(committed["severity"]) <= {"material", "minor", "metadata"}


def test_break_register_ids_unique():
    breaks = pd.read_csv(META / "demographic_breaks.csv")
    assert breaks["break_id"].is_unique
