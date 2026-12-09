"""Build the policy-measure register: every discretionary OASI measure since 1948.

Run from the repository root:
    python scripts/build_policy_register.py

Writes:
    data/metadata/policy_measures.csv
    data/metadata/policy_measures_excluded_votes.csv

Input for the reactive policy component (ADR 0004). Covers financing and benefit
measures, adopted and rejected, decided by parliament alone or by popular vote.

Two sources of rows:

* ``LAWS``: measures not put to a federal popular vote, or decided before Swissvotes
  carries parliamentary dates. Transcribed with sources; a federal act is dated by
  its final parliamentary vote (P04).
* ``VOTED``: OASI-relevant federal votes, classified here; all dates (message,
  parliament, vote, entry into force) are read from the Swissvotes extract and never
  retyped. Votes matched by the keyword filter but not OASI measures are listed with
  a reason in the exclusion file.

Directions describe the first-order effect on the OASI accounts, not a judgement:
financing_up / financing_down / benefit_up / benefit_down / capital_in / capital_out
/ mixed / structural.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
SWISSVOTES = ROOT / "data/reference/policy/swissvotes_oasi_related.csv"
OUT = ROOT / "data/metadata/policy_measures.csv"
OUT_EXCLUDED = ROOT / "data/metadata/policy_measures_excluded_votes.csv"

DIRECTIONS = {"financing_up", "financing_down", "benefit_up", "benefit_down",
              "capital_in", "capital_out", "mixed", "structural"}
LEVERS = {"contribution_rate", "federal_contribution", "public_contribution", "vat",
          "casino_levy", "benefit_level", "benefit_structure", "retirement_age",
          "capital_transfer", "other_tax"}
ORIGIN_BY_FORM = {1: "mandatory_referendum", 2: "optional_referendum",
                  3: "popular_initiative", 4: "counter_proposal"}


@dataclass(frozen=True)
class Law:
    measure_id: str
    title: str
    levers: tuple[str, ...]
    direction: str
    proposal_date: str
    parliament_date: str
    parliament_precision: str
    outcome: str  # adopted | rejected_parliament
    effective_date: str
    sources: str
    notes: str = ""


LAWS: tuple[Law, ...] = (
    Law("R1951", "1st OASI revision: higher income limit for transitional pensions",
        ("benefit_level",), "benefit_up", "", "1950-12-21", "day", "adopted",
        "1951-01-01", "P04 (BG vom 21.12.1950, AS 1951 391); K01 p.1"),
    Law("R1954", "2nd revision: pension increase, better survivors' pensions, no "
        "contributions after 65", ("benefit_level", "contribution_rate"), "benefit_up",
        "1953-05-05", "1953-09-30", "day", "adopted", "1954-01-01",
        "P04 (BG vom 30.9.1953, AS 1954 211, BBl 1953 II 81); ZAK 1954 (message "
        "5 May 1953); K01 p.1"),
    Law("R1956", "3rd revision: income limits and local grading of transitional "
        "pensions abolished", ("benefit_level",), "benefit_up", "", "1955-12-22", "day",
        "adopted", "1956-01-01", "P04 (BG vom 22.12.1955, AS 1956 651, BBl 1955 II 1088)"),
    Law("R1957", "4th revision: higher ordinary pensions; women's age 65 to 63",
        ("benefit_level", "retirement_age"), "benefit_up", "", "1956-12-21", "day",
        "adopted", "1957-01-01", "P04 (BG vom 21.12.1956, AS 1957 262, BBl 1956 I 1429)"),
    Law("R1960", "Adjustment revision: partial pensions redesigned, coordination with DI",
        ("benefit_structure",), "structural", "", "1959-06-19", "day", "adopted",
        "1960-01-01", "P04 (BG vom 19.6.1959, AS 1959 854, BBl 1958 II 1137)"),
    Law("R1961", "5th revision: pension increase (about +28% on average)",
        ("benefit_level",), "benefit_up", "", "1961-03-23", "day", "adopted",
        "1961-07-01", "P04 (BG vom 23.3.1961, AS 1961 491); K01 p.1"),
    Law("R1964", "6th revision: pension increase; women's age 63 to 62; public "
        "contributions CHF 160m to 350m",
        ("benefit_level", "retirement_age", "public_contribution"), "mixed",
        "1963-09-16", "1963-12-19", "day", "adopted", "1964-01-01",
        "P04 (BG vom 19.12.1963, AS 1964 285, BBl 1963 II 517); P03 section 3.4"),
    Law("R1969", "7th revision: pension increase; deferral; contribution rate 4.0% to "
        "5.2%; federal share 15%",
        ("benefit_level", "contribution_rate", "federal_contribution"), "mixed",
        "1968-03-04", "1968-10-04", "day", "adopted", "1969-01-01",
        "P04 (BG vom 4.10.1968, AS 1969 111, BBl 1968 I 602)"),
    Law("R1973", "8th revision: pensions to subsistence level; contribution rate 5.2% to "
        "7.8% (1973) and 8.4% planned (1975)", ("benefit_level", "contribution_rate"),
        "mixed", "1971-10-11", "1972-06-30", "day", "adopted", "1973-01-01",
        "P04 (BG vom 30.6.1972, AS 1972 2483, BBl 1971 II 1057); parlament.ch "
        "verhandlungen-11064"),
    Law("D1975A", "Federal contribution cut to a fixed CHF 780m (about 9% instead of 15%)",
        ("federal_contribution",), "financing_down", "", "1975-01-31", "day", "adopted",
        "1975-01-01", "P03 Table 1 (BB vom 31.1.1975, AS 1975 181)"),
    Law("D1975B", "Immediate measures: contributions +0.6 point from 1 July 1975; "
        "federal contribution 9% for 1976-1977",
        ("contribution_rate", "federal_contribution"), "mixed", "", "1975-06-12", "day",
        "adopted", "1975-07-01", "P03 Table 1 (BB vom 12.6.1975, BBl 1975 II 79); ZAK 1976"),
    Law("D1978", "Federal contribution 9% to 11% (urgent decree)",
        ("federal_contribution",), "financing_up", "1976-07-07", "1977-12-16", "day",
        "adopted", "1978-01-01",
        "P03 Table 1 (dringlicher BB vom 16.12.1977, BBl 1977 III 915); proposed in the "
        "9th revision message of 7 July 1976"),
    Law("D1993", "Federal contribution 17.5%, then linear 5% cut to 16.625%",
        ("federal_contribution",), "financing_down", "", "1992-10-09", "day", "adopted",
        "1993-01-01", "P03 Table 1 (BB vom 19.6.1992 and 9.10.1992)",
        "Two decrees; dated to the cut (9 October 1992)"),
    Law("L1999", "VAT demography percentage: 83% to OASI", ("vat",), "financing_up",
        "1997-05-01", "1998-03-20", "day", "adopted", "1999-01-01",
        "event_decision_dates.csv FM1999 (parlament.ch, BBl 1997 III 741)",
        "Enabled by the popular vote of 28 November 1993 (Swissvotes 401)"),
    Law("L2000", "Casino Act: casino levy to OASI", ("casino_levy",), "financing_up",
        "1997-02-26", "1998-12-18", "day", "adopted", "2000-04-01",
        "event_decision_dates.csv FM2000 (parlament.ch verhandlungen-97018)",
        "Enabled by the popular vote of 7 March 1993 (Swissvotes 390)"),
    Law("L2007", "Federal share of SNB gold proceeds (CHF 7,038m) to the OASI fund",
        ("capital_transfer",), "capital_in", "", "2005-12-16", "day", "adopted",
        "2007-01-01",
        "Federal Council message on the gold initiative citing the Federal Act of "
        "16 December 2005 on the use of the federal share of SNB gold; Swissvotes 523 "
        "(parliament date 2005-12-16)",
        "Indirect counter-proposal; applied after the rejection of Swissvotes 523"),
    Law("R2010", "11th revision, second attempt (women's age 65, flexible drawing)",
        ("retirement_age", "benefit_structure"), "benefit_down", "", "2010-10-01", "day",
        "rejected_parliament", "",
        "FDP press release of 1 October 2010 and swissinfo: rejected in the National "
        "Council final vote; parlament.ch business 05.093"),
    Law("FM2026", "VAT +0.4 point to finance part of the 13th pension", ("vat",),
        "financing_up", "", "2026-06-19", "day", "rejected_ballot", "",
        "parlament.ch final vote record 24.073-3 (19 June 2026); popular vote "
        "29 November 2026 (Swissvotes 690)",
        "Listed here because the Swissvotes capture has no parliament date yet; vote "
        "date and outcome are checked against Swissvotes 690"),
)

# anr -> (measure_id, levers, direction, notes)
VOTED: dict[float, tuple[str, tuple[str, ...], str, str]] = {
    280.0: ("V1978_9TH", ("benefit_structure", "contribution_rate",
                          "federal_contribution"), "mixed",
            "9th revision: mixed index, self-employed rate, federal share 13% (1980) and "
            "15% (1982)"),
    281.0: ("V1978_AGE", ("retirement_age",), "benefit_up", "lower OASI age initiative"),
    352.0: ("V1988_AGE", ("retirement_age",), "benefit_up", "lower OASI age initiative"),
    390.0: ("V1993_CASINO", ("casino_levy",), "financing_up",
            "constitutional basis; levy flows from 2000 (L2000)"),
    401.0: ("V1993_VAT", ("vat",), "financing_up",
            "constitutional basis for the VAT demography percentage (L1999)"),
    422.0: ("V1995_10TH", ("benefit_structure", "retirement_age"), "mixed",
            "10th revision: splitting, credits; women's age 62 to 64"),
    423.0: ("V1995_EXPAND", ("benefit_level",), "benefit_up", "expand OASI/DI initiative"),
    444.0: ("V1998_AGE", ("retirement_age",), "benefit_up",
            "10th revision without age increase initiative"),
    469.0: ("V2000_FLEX", ("retirement_age",), "benefit_up",
            "flexible age, against women's age increase"),
    489.1: ("V2002_GOLD_INIT", ("capital_transfer",), "capital_in",
            "gold reserves to the OASI fund"),
    489.2: ("V2002_GOLD_CP", ("capital_transfer",), "capital_in",
            "counter-proposal: gold for OASI, cantons and a foundation"),
    507.0: ("V2004_11TH", ("retirement_age", "benefit_structure"), "benefit_down",
            "11th revision, women's age 65, widows' pensions"),
    508.0: ("V2004_VAT", ("vat",), "financing_up", "VAT increase for OASI/DI"),
    523.0: ("V2006_SNB", ("other_tax",), "financing_up", "SNB profits to OASI initiative"),
    536.0: ("V2008_FLEX", ("retirement_age",), "benefit_up", "flexible OASI age initiative"),
    543.0: ("V2009_IV", ("capital_transfer",), "capital_out",
            "DI additional financing: CHF 5bn from the OASI fund to a separate DI fund; "
            "Swissvotes gives 2010-01-01, the transfer was booked on 2011-01-01 (events.csv)"),
    594.0: ("V2015_INHERIT", ("other_tax",), "financing_up",
            "inheritance tax for OASI initiative"),
    606.0: ("V2016_AHVPLUS", ("benefit_level",), "benefit_up", "AHVplus: +10% pensions"),
    614.0: ("V2017_VAT", ("vat",), "financing_up", "VAT additional financing (AV2020)"),
    615.0: ("V2017_AV2020", ("retirement_age", "benefit_level", "contribution_rate"),
            "mixed", "Retirement provision 2020"),
    627.0: ("V2019_STAF", ("contribution_rate", "federal_contribution", "vat"),
            "financing_up", "STAF"),
    659.0: ("V2022_VAT", ("vat",), "financing_up", "AHV 21 VAT +0.4 point"),
    660.0: ("V2022_AHV21", ("retirement_age", "benefit_structure"), "benefit_down",
            "AHV 21: women's age 65"),
    665.0: ("V2024_13TH", ("benefit_level",), "benefit_up", "13th old-age pension"),
    666.0: ("V2024_AGE", ("retirement_age",), "benefit_down",
            "pension initiative: age 66 and link to life expectancy"),
}
# Entry-into-force dates missing in Swissvotes, set from a cited source.
EFFECTIVE_OVERRIDES: dict[float, tuple[str, str]] = {
    665.0: ("2026-12-01", "BSV, Umsetzung 13. AHV-Rente (19 June 2026): first payment in "
            "December 2026"),
}
EXCLUDED: dict[float, str] = {
    82.1: "pre-1948, casino ban", 82.2: "pre-1948, casino ban",
    99.0: "pre-1948 constitutional basis", 101.0: "pre-1948 constitutional basis",
    115.0: "pre-1948 law, rejected", 144.0: "founding law (1947), start of the sample",
    154.0: "federal finance order, not an OASI measure",
    160.0: "turnover-tax initiative, not an OASI measure",
    163.0: "tobacco duties, not an OASI measure",
    172.0: "federal finance order", 204.0: "federal finance order",
    223.0: "federal finance order", 226.0: "federal finance order",
    308.0: "federal finance order", 371.0: "federal finance reform (VAT introduction "
    "rejected), not OASI-specific", 399.0: "VAT introduction, not OASI-specific",
    400.0: "VAT rate, not OASI-specific", 481.0: "energy tax replacing social "
    "contributions; not OASI-specific", 489.3: "tie-break question",
    515.0: "federal finance order", 591.0: "energy tax replacing VAT; not OASI-specific",
    616.0: "federal finance order",
    690.0: "registered as FM2026 (LAWS) with the parliament date from parlament.ch",
}


def build() -> tuple[pd.DataFrame, pd.DataFrame]:
    votes = pd.read_csv(SWISSVOTES, keep_default_na=False).set_index("anr")
    unclassified = set(votes.index) - set(VOTED) - set(EXCLUDED)
    if unclassified:
        raise ValueError(f"Swissvotes rows neither classified nor excluded: {unclassified}")
    rows = []
    for law in LAWS:
        rows.append({
            "measure_id": law.measure_id, "title": law.title,
            "origin": "parliament", "levers": " ".join(law.levers),
            "direction": law.direction, "proposal_date": law.proposal_date,
            "parliament_date": law.parliament_date,
            "parliament_precision": law.parliament_precision,
            "popular_vote_date": "", "outcome": law.outcome,
            "binding_decision_date": law.parliament_date,
            "effective_date": law.effective_date, "swissvotes_anr": "",
            "sources": law.sources, "notes": law.notes})
    fm2026 = votes.loc[690.0]
    if fm2026["vote_date"] != "2026-11-29" or str(fm2026["accepted_code"]) != "0":
        raise ValueError("FM2026 does not match Swissvotes 690")
    rows[-1].update({"popular_vote_date": fm2026["vote_date"], "origin":
                     "mandatory_referendum", "binding_decision_date": fm2026["vote_date"],
                     "swissvotes_anr": "690"})
    for anr, (mid, levers, direction, note) in VOTED.items():
        v = votes.loc[anr]
        form = int(v["legal_form_code"])
        accepted = str(v["accepted_code"]) == "1"
        rows.append({
            "measure_id": mid, "title": v["title_short_de"],
            "origin": ORIGIN_BY_FORM[form], "levers": " ".join(levers),
            "direction": direction, "proposal_date": v["message_date"],
            "parliament_date": v["parliament_date"],
            "parliament_precision": "day" if v["parliament_date"] else "",
            "popular_vote_date": v["vote_date"],
            "outcome": "adopted" if accepted else "rejected_ballot",
            "binding_decision_date": v["vote_date"],
            "effective_date": v["entry_into_force_date"],
            "swissvotes_anr": f"{anr:g}",
            "sources": f"Swissvotes {anr:g} (all dates)", "notes": note})
        if anr in EFFECTIVE_OVERRIDES:
            if v["entry_into_force_date"]:
                raise ValueError(f"{anr}: override no longer needed")
            date, src = EFFECTIVE_OVERRIDES[anr]
            rows[-1]["effective_date"] = date
            rows[-1]["sources"] += f"; effective date: {src}"
    out = pd.DataFrame(rows).sort_values(["binding_decision_date", "measure_id"])
    for r in out.itertuples(index=False):
        assert r.direction in DIRECTIONS, r
        assert set(r.levers.split()) <= LEVERS, r
    assert out["measure_id"].is_unique
    excluded = pd.DataFrame([{"anr": f"{a:g}", "title_short_de": votes.loc[a,
                              "title_short_de"], "reason": why}
                             for a, why in EXCLUDED.items()])
    return out.reset_index(drop=True), excluded


def main() -> None:
    out, excluded = build()
    out.to_csv(OUT, index=False)
    excluded.to_csv(OUT_EXCLUDED, index=False)
    print(f"{len(out)} measures; {len(excluded)} keyword-matched votes excluded")
    print(out.groupby(["direction", "outcome"]).size().unstack(fill_value=0))


if __name__ == "__main__":
    main()
