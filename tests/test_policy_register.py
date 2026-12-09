import importlib.util
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "build_policy_register", ROOT / "scripts/build_policy_register.py")
reg = importlib.util.module_from_spec(SPEC)
sys.modules["build_policy_register"] = reg
SPEC.loader.exec_module(reg)
COMMITTED = pd.read_csv(ROOT / "data/metadata/policy_measures.csv", keep_default_na=False)
DECISIONS = pd.read_csv(ROOT / "data/metadata/event_decision_dates.csv",
                        keep_default_na=False)


def test_committed_register_is_current():
    built, _ = reg.build()
    pd.testing.assert_frame_equal(built.astype(str), COMMITTED.astype(str))


def test_every_swissvotes_row_is_classified_or_excluded():
    votes = pd.read_csv(reg.SWISSVOTES)
    assert set(votes["anr"]) == set(reg.VOTED) | set(reg.EXCLUDED)
    assert not set(reg.VOTED) & set(reg.EXCLUDED)


def test_dates_are_ordered_and_sourced():
    for r in COMMITTED.itertuples(index=False):
        assert r.sources
        if r.proposal_date and r.parliament_date:
            assert r.proposal_date <= r.parliament_date, r.measure_id
        if r.popular_vote_date:
            assert r.parliament_date <= r.popular_vote_date, r.measure_id
            assert r.binding_decision_date == r.popular_vote_date
        if r.outcome == "adopted" and r.effective_date:
            assert r.binding_decision_date[:4] <= r.effective_date[:4], r.measure_id
        if r.outcome.startswith("rejected"):
            assert r.effective_date == "", r.measure_id


def test_rejected_attempts_are_present():
    rejected = set(COMMITTED.loc[COMMITTED["outcome"] != "adopted", "measure_id"])
    assert {"V2004_VAT", "V2017_VAT", "FM2026", "R2010", "V2004_11TH",
            "V2017_AV2020"} <= rejected


def test_financing_decisions_agree_with_h001b_register():
    pairs = {"FM1964": "R1964", "FM1969": "R1969", "FM1973": "R1973",
             "FM1975": "D1975B", "FM1978": "D1978", "FM1979": "V1978_9TH",
             "FM1999": "L1999", "FM2000": "L2000", "FM2020": "V2019_STAF",
             "FM2024": "V2022_VAT"}
    assert set(pairs) == set(DECISIONS["measure_id"])
    policy = COMMITTED.set_index("measure_id")
    for fm, pm in pairs.items():
        d = DECISIONS.set_index("measure_id").loc[fm]
        assert policy.loc[pm, "parliament_date"] == d["parliament_decision_date"], fm
