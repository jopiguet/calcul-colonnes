import importlib.util
import sys
from pathlib import Path

import pandas as pd
import pytest

ROOT = Path(__file__).resolve().parents[1]
PROJ = ROOT / "data/reference/projections"
OUT = ROOT / "data/reference/policy_model"


def load(name: str, path: str):
    spec = importlib.util.spec_from_file_location(name, ROOT / path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


ex = load("extract_vintages", "scripts/extract_bsv_projection_vintages.py")
c1c = load("c1c", "analysis/models/c1c_official_vintages.py")


@pytest.mark.raw_data
def test_extraction_reproduces_committed_tables():
    long, summary = ex.extract()
    pd.testing.assert_frame_equal(long, pd.read_csv(PROJ / "bsv_vintages_long.csv"),
                                  check_dtype=False, atol=1e-9)
    committed = pd.read_csv(PROJ / "bsv_vintages_summary.csv")
    pd.testing.assert_frame_equal(summary.drop(columns=["date_found_in_file"]),
                                  committed.drop(columns=["date_found_in_file"]),
                                  check_dtype=False)


@pytest.mark.raw_data
def test_raw_files_match_manifest():
    import hashlib

    man = pd.read_csv(ROOT / "data/metadata/bsv_projection_vintages_manifest.csv")
    for r in man.itertuples(index=False):
        data = (ROOT / "data/raw/bsv_projection_vintages" / r.file).read_bytes()
        assert hashlib.sha256(data).hexdigest() == r.sha256, r.file


def test_every_vintage_passes_checks():
    s = pd.read_csv(PROJ / "bsv_vintages_summary.csv")
    assert list(s["vintage"]) == list(range(2008, 2027))
    assert s["E1_pass"].all()
    assert (s["E2_max_abs_residual"] <= 2.5).all()
    assert (s["data_state"] == s["vintage"] - 1).all()
    assert (s["n_projected_years"] >= 5).all()


def test_c1c_outputs_are_current():
    p = c1c.panel()
    pd.testing.assert_frame_equal(p.round(4), pd.read_csv(OUT / "c1c_panel.csv"),
                                  check_dtype=False)
    committed = pd.read_csv(OUT / "c1c_tests.csv", keep_default_na=False)
    pd.testing.assert_frame_equal(c1c.tests(p).astype(str), committed.astype(str))
    post = pd.read_csv(OUT / "c1c_tests_posthoc.csv", keep_default_na=False)
    assert (post["analysis"] == "post hoc: at-risk years only").all()
    err, summ = c1c.forecast_errors()
    pd.testing.assert_frame_equal(summ, pd.read_csv(OUT / "c1c_error_summary.csv"),
                                  check_dtype=False)


def test_vintage_in_force_precedes_year():
    p = pd.read_csv(OUT / "c1c_panel.csv")
    assert (p["vintage_in_force"] == p["year"] - 1).all()
    assert set(p.loc[p["attempt"] == 1, "year"]) == {2017, 2018, 2021, 2026}


def test_refractory_years():
    assert c1c.decided_not_in_force() == [2019, 2020, 2022, 2023, 2024]


msg = load("msg_vintages", "analysis/models/c1c_message_vintages.py")
ext_msg = load("extract_messages", "scripts/extract_revision_message_projections.py")


@pytest.mark.raw_data
def test_message_extraction_reproduces_committed():
    long, summary = ext_msg.extract()
    pd.testing.assert_frame_equal(long, pd.read_csv(PROJ / "revision_message_vintages_long.csv"),
                                  check_dtype=False, atol=1e-6)


def test_message_vintages_pass_checks():
    s = pd.read_csv(PROJ / "revision_message_vintages_summary.csv")
    assert set(s["vintage"]) == {"PV1976", "PV1990", "PV2000", "PV2005"}
    text = s[s["vintage"] != "PV1990"]
    assert (text["E1_abs_diff_pp"] < 0.01).all()
    assert (text["max_check_residual"] < 0.06).all()
    pv90 = s[s["vintage"] == "PV1990"]
    assert len(pv90) == 8
    assert (pv90["E1_abs_diff_pp"] < 0.3).all()       # recourse income excluded (~0.07 pp)
    assert (pv90["max_check_residual"] <= 2).all()    # printed rounding, CHF mio
    assert not (s["scenario"].eq("current law") & s["vintage"].eq("PV1976")).any()


def test_pv1990_transcription_identities():
    for table, rows in ext_msg.PV1990_TABLES.items():
        assert [r[0] for r in rows] == list(range(1988, 2011)), table
        prev = None
        for y, ec, er, et, b, o, rr, z, tot, ch, f in rows:
            assert ec + er == et, (table, y)
            assert b + o + rr + z == tot, (table, y)
            assert tot - et == ch, (table, y)
            if prev is not None:
                assert abs(f - prev - ch) <= 1, (table, y)
            prev = f
            assert abs(o - 0.2 * ec) <= 1, (table, y)       # public = 20 % rule


def test_pv1976_transcription_identities():
    for y, exp, contrib, public, interest, total, change in ext_msg.PV1976_10A:
        assert contrib + public + interest == total, y
        assert total - exp == change, y


def test_message_outputs_current():
    e = msg.errors()
    pd.testing.assert_frame_equal(e.reset_index(drop=True),
                                  pd.read_csv(OUT / "c1c_message_errors.csv"),
                                  check_dtype=False)
    later = e[e["vintage"].isin(["PV2000", "PV2005"])]
    assert (later["error_adjusted_pp"] < 0).all()
    pv90 = e[(e["vintage"] == "PV1990") & e["year"].between(1993, 2005)]
    assert (pv90["error_adjusted_pp"] > 0).all()
    pd.testing.assert_frame_equal(msg.pv1990_variants(),
                                  pd.read_csv(OUT / "c1c_message_pv1990_variants.csv"),
                                  check_dtype=False)
    d = msg.decisions()
    pd.testing.assert_frame_equal(d, pd.read_csv(OUT / "c1c_message_decisions.csv"),
                                  check_dtype=False)
