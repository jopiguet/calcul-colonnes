import hashlib
from pathlib import Path

import pandas as pd
import pytest

from scripts import extract_macro_sources as em

MACRO = Path("data/reference/macro")
META = Path("data/metadata")


@pytest.mark.raw_data
def test_raw_captures_match_manifest():
    manifest = pd.read_csv(META / "macro_capture_manifest.csv")
    assert set(manifest["source_id"]) == {"L01", "E01", "E02", "E03", "E04", "F01"}
    for row in manifest.itertuples(index=False):
        payload = Path(row.path).read_bytes()
        assert len(payload) == row.bytes
        assert hashlib.sha256(payload).hexdigest() == row.sha256


def test_e03_parser_handles_both_line_shapes():
    quoted = '"1942,""T"",""N"",""125"",""7.8"",""12.8"",""E"""'
    mixed = '"2025,""T"",""N"",""2602"",""1.8"",0.2,""A"""'
    assert em.parse_e03_line(quoted) == ["1942", "T", "N", "125", "7.8", "12.8", "E"]
    assert em.parse_e03_line(mixed) == ["2025", "T", "N", "2602", "1.8", "0.2", "A"]
    with pytest.raises(ValueError):
        em.parse_e03_line('"1942,""T"""')


@pytest.mark.raw_data
def test_extraction_reproduces_committed_tables(tmp_path):
    tables = em.run(out=tmp_path / "macro", meta_dir=tmp_path / "meta")
    for name, frame in tables.items():
        committed = pd.read_csv(MACRO / f"{name}.csv")
        fresh = pd.read_csv(tmp_path / "macro" / f"{name}.csv")
        assert len(frame) == len(committed), name
        pd.testing.assert_frame_equal(fresh, committed, check_dtype=False)


def test_l01_coverage_and_regimes():
    l01 = pd.read_csv(MACRO / "l01_employment_annual.csv")
    census = l01[l01["definition_regime"] == "census_decadal"]["year"].tolist()
    assert census == [1900, 1910, 1920, 1930, 1941]
    annual = l01[l01["year"] >= 1948]["year"]
    assert annual.tolist() == list(range(1948, 2026))
    assert set(l01.loc[l01["year"] >= 1991, "definition_regime"]) == {"SPEE_min_1h_per_week"}


def test_e01_flags_retropolation():
    e01 = pd.read_csv(MACRO / "e01_gdp_long_series.csv")
    assert e01["year"].min() == 1948 and e01["year"].max() == 2025
    assert (e01["retropolated_pre_1995"] == (e01["year"] < 1995)).all()


def test_snb_labels_and_markers():
    f01 = pd.read_csv(MACRO / "f01_snb_rates_daily_long.csv", keep_default_na=False)
    zim = f01[f01["chart_id"] == "zimomach"]
    assert set(zim["series_label_source"]) == {
        "SNB policy rate", "Target range [1]", "Target range [2]", "SARON close of trading"}
    policy = zim[zim["series_label_source"] == "SNB policy rate"]
    target = zim[zim["series_label_source"].str.startswith("Target range")]
    assert policy["date"].min() > target["date"].max()  # instrument change, no overlap


def test_macro_checks_current_and_expected(tmp_path):
    from scripts.check_macro_consistency import run

    fresh = run(MACRO, tmp_path).set_index("check_id")
    committed = pd.read_csv(META / "macro_consistency_summary.csv").set_index("check_id")
    assert (fresh["beyond_tolerance"] == committed["beyond_tolerance"]).all()
    # Exact agreements that the research note relies on.
    for check_id in ("M01", "M02", "M03", "M04", "M09"):
        assert fresh.loc[check_id, "beyond_tolerance"] == 0, check_id
    # E03 CPI follows the October convention before 1994; only 1942 departs.
    assert fresh.loc["M10", "years_beyond_tolerance"] == "1942"


def test_macro_break_register_ids_unique():
    breaks = pd.read_csv(META / "macro_breaks.csv")
    assert breaks["break_id"].is_unique
