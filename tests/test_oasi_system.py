import hashlib
from pathlib import Path

import pandas as pd
import pytest

from scripts import extract_bsv_sources as eb

META = Path("data/metadata")
SYSTEM = Path("data/reference/oasi_system")


@pytest.mark.raw_data
def test_raw_captures_match_manifest():
    manifest = pd.read_csv(META / "bsv_capture_manifest.csv")
    assert set(manifest["source_id"]) == {
        "B01", "B02", "B03", "B04", "B05", "B06", "B07", "K01", "K02", "K03", "K04", "K05"}
    for row in manifest.itertuples(index=False):
        payload = Path(row.path).read_bytes()
        assert len(payload) == row.bytes
        assert hashlib.sha256(payload).hexdigest() == row.sha256


@pytest.mark.parametrize("raw,expected", [
    (4582, (4582.0, "")), ("4582", (4582.0, "")), ("–", (None, "not_applicable")),
    ("– ", (None, "not_applicable")), ("…", (None, "not_available")),
    ("...", (None, "not_available")), ("63/64", (None, "range_text")),
    ("65.25–69.25", (None, "range_text")), ("#REF!", (None, "spreadsheet_error")),
])
def test_parse_value_keeps_placeholders_distinct(raw, expected):
    assert eb.parse_value(raw) == expected


def test_period_header_handles_markers_runin_notes_and_opening_balance():
    row = (None, "label", *[str(y) for y in range(2014, 2024)], "2024", "1.1.2025", "20259",
           "VR 2024/2025")
    periods = eb.parse_periods(row)
    assert periods is not None
    by_label = {p.label: p for p in periods.values()}
    assert by_label["20259"].year == 2025 and by_label["20259"].marker == "9"
    assert by_label["1.1.2025"].period_type == "opening_balance"
    assert "VR 2024/2025" not in by_label
    starred = eb.parse_periods((None, "x", *[f"{y}*" if y % 2 else str(y)
                                             for y in range(1980, 1995)]))
    assert starred is not None and {p.marker for p in starred.values()} == {"", "*"}


def test_amount_rows_are_not_mistaken_for_headers():
    amounts = (None, "bis", *[str(v) for v in range(2000, 9000, 400)])
    assert eb.parse_periods(amounts) is None


@pytest.mark.raw_data
def test_extraction_reproduces_committed_outputs(tmp_path):
    tables = eb.run(out_cells=tmp_path / "bsv", out_system=tmp_path / "sys",
                    meta_dir=tmp_path / "meta")
    committed = pd.read_csv(SYSTEM / "oasi_system_series_long.csv", keep_default_na=False)
    fresh = pd.read_csv(tmp_path / "sys" / "oasi_system_series_long.csv",
                        keep_default_na=False)
    pd.testing.assert_frame_equal(fresh, committed)
    assert len(tables["r01_pensions_by_type_long"]) == 16200
    assert len(tables["r02_old_age_pensions_by_age_long"]) == 24975


def test_curated_series_values_spot_checks():
    s = pd.read_csv(SYSTEM / "oasi_system_series_long.csv", keep_default_na=False)
    s["value"] = pd.to_numeric(s["value"], errors="coerce")
    v = s.set_index(["series_id", "year"])["value"]
    assert v[("contribution_rate_employees_total", 1948)] == pytest.approx(0.04)
    assert v[("contribution_rate_employees_total", 2020)] == pytest.approx(0.087)
    assert v[("reference_age_women", 1964)] == 62
    assert v[("reference_age_women", 2028)] == 65
    flags = s.set_index(["series_id", "year"])["value_flag"]
    assert flags[("old_age_pensions_beneficiaries", 1970)] == "not_available"
    sched = s[s["series_id"] == "reference_age_women"].set_index("year")["legislated_schedule"]
    assert bool(sched[2026]) and not bool(sched[2025])


def test_system_checks_expected_outcomes(tmp_path):
    from scripts.check_oasi_system_consistency import run

    summary = run(Path("data/reference"), tmp_path, tmp_path).set_index("check_id")
    # Exact agreements the research note relies on.
    for check_id in ("Y02", "Y05", "Y06", "Y07", "Y08", "Y09", "Y10", "Y12"):
        assert summary.loc[check_id, "beyond_tolerance"] == 0, check_id
    assert summary.loc["Y03", "keys_beyond_tolerance"] == "2007 2011"
    assert summary.loc["Y01", "keys_beyond_tolerance"] == (
        "2001:capital_value_changes 2001:current_capital_income")
    assert summary.loc["Y04", "keys_beyond_tolerance"] == (
        "annual_result capital investment_result")
    committed = pd.read_csv(META / "oasi_system_consistency_summary.csv").set_index("check_id")
    assert (summary["beyond_tolerance"] == committed["beyond_tolerance"]).all()


def test_event_register_is_current_and_sourced():
    from scripts.build_event_register import build

    committed = pd.read_csv(META / "events.csv", keep_default_na=False)
    fresh = build()
    assert list(committed["event_id"]) == list(fresh["event_id"])
    assert committed["source_id"].ne("").all()
    assert committed["source_reference"].ne("").all()
    assert committed["event_id"].is_unique


def test_break_and_source_registers():
    breaks = pd.read_csv(META / "oasi_system_breaks.csv")
    assert breaks["break_id"].is_unique
    register = pd.read_csv(META / "bsv_source_register.csv")
    assert register["source_id"].is_unique
