"""Build the decision-date register for financing events (H001 follow-up, v0.15.0).

Run from the repository root after scripts/build_event_register.py:

    python scripts/build_decision_register.py

Inputs:
    data/raw/swissvotes/DATASET_CSV_30-11-2026.csv   (V01, Swissvotes, CC BY 4.0)
    MEASURES below: one row per enacted financing measure, with dates and sources
    transcribed from official documents (Federal Gazette, parliamentary records,
    BSV bulletin ZAK, Swissvotes vote documents).

Outputs:
    data/reference/policy/swissvotes_oasi_related.csv  (votes matching an explicit
        keyword list, with message, parliament, vote and entry-into-force dates)
    data/metadata/event_decision_dates.csv             (one row per measure)

Where a measure went to a popular vote, its Swissvotes dates are asserted to equal
the transcribed dates, so the two sources cross-check each other. Dates known only
to the year carry ``decision_precision = year``; no day is invented.
"""

from __future__ import annotations

import hashlib
from dataclasses import dataclass, field
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
SWISSVOTES = ROOT / "data/raw/swissvotes/DATASET_CSV_30-11-2026.csv"
CODEBOOK = ROOT / "data/raw/swissvotes/CODEBOOK.pdf"
EVENTS = ROOT / "data/metadata/events.csv"
OUT_VOTES = ROOT / "data/reference/policy/swissvotes_oasi_related.csv"
OUT_REGISTER = ROOT / "data/metadata/event_decision_dates.csv"
OUT_MANIFEST = ROOT / "data/metadata/swissvotes_capture_manifest.csv"

KEYWORDS = (r"AHV|Alters- und Hinterlassenen|Mehrwertsteuer|Spielbank|STAF|Altersvorsorge"
            r"|Warenumsatzsteuer|Finanzordnung")


@dataclass(frozen=True)
class Measure:
    measure_id: str
    effective_year: int
    event_types: tuple[str, ...]
    description: str
    proposal_date: str  # Federal Council message (Botschaft), ISO or ""
    parliament_decision_date: str  # final vote / decree date, ISO or YYYY
    decision_precision: str  # day | year
    popular_vote_date: str = ""  # binding popular vote on this measure, ISO or ""
    enabling_vote_date: str = ""  # earlier constitutional basis vote, ISO or ""
    swissvotes_anr: tuple[float, ...] = ()  # Swissvotes vote numbers to cross-check
    sources: tuple[str, ...] = field(default_factory=tuple)
    notes: str = ""


MEASURES: tuple[Measure, ...] = (
    Measure("FM1964", 1964, ("financing",),
            "6th OASI revision: public contributions CHF 160m to 350m a year",
            "1963-09-16", "1963-12-19", "day",
            sources=("BSV 2013 report on the public share of OASI financing (P03), "
                     "section 3.4: message 16 September 1963, BBl 1963 II 517",
                     "AHVG amendment footnotes (P04): 'BG vom 19. Dez. 1963 (AS 1964 285; "
                     "BBl 1963 II 517)', in force 1 January 1964")),
    Measure("FM1969", 1969, ("contribution_rate",),
            "7th OASI revision: contribution rate 4.0% to 5.2%",
            "1968-03-04", "1968-10-04", "day",
            sources=("parlament.ch verhandlungen-9898 (message 4 March 1968, BBl 1968 I 602; "
                     "Council of States deliberation 18 June 1968)",
                     "AHVG amendment footnotes (P04): 'BG vom 4. Okt. 1968 (AS 1969 111; "
                     "BBl 1968 I 602)'",
                     "ZAK 1969 (in force 1 January 1969, before the referendum deadline)"),
            notes="Day taken from the law's date (final vote); year precision until v0.17.0"),
    Measure("FM1973", 1973, ("contribution_rate",),
            "8th OASI revision, first phase: contribution rate 5.2% to 7.8%",
            "1971-10-11", "1972-06-30", "day",
            sources=("parlament.ch verhandlungen-11064 (message 11 October 1971, "
                     "BBl 1971 II 1057; final votes both chambers 30 June 1972; "
                     "referendum deadline 5 October 1972)",),
            notes="Same law scheduled a second phase for 1 January 1975"),
    Measure("FM1975", 1975, ("contribution_rate",),
            "Federal decree on immediate measures: contributions +0.6 points from "
            "1 July 1975 (7.8% to 8.4%), federal contribution reduced",
            "", "1975-06-12", "day",
            sources=("ZAK 1976 (federal decree on immediate measures of 12 June 1975)",
                     "Swissvotes vote 280 document on the 9th revision (contributions "
                     "+0.6 from 1 July 1975)"),
            notes="Followed the rejected federal finance vote of 8 December 1974 (ZAK 1975)"),
    Measure("FM1978", 1978, ("financing",),
            "Federal contribution 9% to 11% of expenditure (restoring part of the 1975 cut)",
            "1976-07-07", "1977-12-16", "day",
            sources=("BSV 2013 report (P03), Table 1: urgent federal decree of "
                     "16 December 1977, BBl 1977 III 915",
                     "9th revision message of 7 July 1976 (BBl 1976 III 1) proposing 11% "
                     "for 1978 and 1979"),
            notes="Proposed in the 9th revision message; enacted separately by urgent "
                  "decree before the 1978 vote"),
    Measure("FM1979", 1979, ("contribution_rate",),
            "9th OASI revision: self-employed rate 7.3% to 7.8%",
            "1976-07-07", "1977-06-24", "day", popular_vote_date="1978-02-26",
            swissvotes_anr=(280.0,),
            sources=("Swissvotes 280 (message, final vote, vote, entry into force)",
                     "Federal Gazette 1976 III (message of 7 July 1976)")),
    Measure("FM1999", 1999, ("financing",),
            "VAT increase of one point allocated to OASI (incl. federal share)",
            "1997-05-01", "1998-03-20", "day", enabling_vote_date="1993-11-28",
            swissvotes_anr=(401.0,),
            sources=("Federal act on raising VAT rates for OASI of 20 March 1998 "
                     "(SR 641.203; message of 1 May 1997, BBl 1997 III 741)",
                     "Swissvotes 401 (constitutional basis: message 18 Dec 1991, "
                     "parliament 18 June 1993, vote 28 Nov 1993)"),
            notes="Constitutional basis adopted by popular vote in 1993"),
    Measure("FM2000", 2000, ("financing",),
            "Casino levy allocated to OASI (Casino Act)",
            "1997-02-26", "1998-12-18", "day", enabling_vote_date="1993-03-07",
            swissvotes_anr=(390.0,),
            sources=("parlament.ch verhandlungen-97018 (message 26 February 1997, "
                     "BBl 1997 III 145; Casino Act of 18 December 1998, referendum "
                     "deadline 9 April 1999)", "Casino Act in force 1 April 2000",
                     "Swissvotes 390 (lifting of the casino ban: vote 7 March 1993)")),
    Measure("FM2020", 2020, ("financing", "contribution_rate"),
            "STAF: contribution rate 8.4% to 8.7%, higher federal contribution, full VAT "
            "demography percentage to OASI",
            "2018-03-21", "2018-09-28", "day", popular_vote_date="2019-05-19",
            swissvotes_anr=(627.0,),
            sources=("Swissvotes 627 (message, final vote, vote, entry into force)",
                     "Federal act of 28 September 2018 (AS 2019 2395)")),
    Measure("FM2024", 2024, ("financing",),
            "AHV 21: VAT +0.4 point in favour of OASI (with reference age 65 for women)",
            "2019-08-28", "2021-12-17", "day", popular_vote_date="2022-09-25",
            swissvotes_anr=(659.0,),
            sources=("Swissvotes 659 (message, final vote, vote, entry into force "
                     "1 January 2024)", "BSV, Finanzierung AHV (P02)")),
)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def _iso(d: str) -> str:
    if not isinstance(d, str) or d in (".", "0", ""):
        return ""
    day, month, year = d.split(".")
    return f"{year}-{month}-{day}"


def load_swissvotes() -> pd.DataFrame:
    raw = pd.read_csv(SWISSVOTES, sep=";", encoding="utf-8-sig", low_memory=False)
    title = raw["titel_kurz_d"].fillna("") + " | " + raw["titel_off_d"].fillna("")
    sel = raw[title.str.contains(KEYWORDS, case=False, regex=True)]
    out = pd.DataFrame({
        "anr": sel["anr"].astype(float),
        "vote_date": sel["datum"].map(_iso),
        "title_short_de": sel["titel_kurz_d"],
        "legal_form_code": sel["rechtsform"],
        "accepted_code": sel["annahme"],
        "message_date": sel["dat-message"].map(_iso),
        "parliament_date": sel["dat-parl"].map(_iso),
        "entry_into_force_date": sel["dat-force"].map(_iso),
        "swissvotes_link": sel["swissvoteslink"],
    })
    return out.reset_index(drop=True)


def build(votes: pd.DataFrame) -> pd.DataFrame:
    by_anr = votes.set_index("anr")
    rows = []
    for m in MEASURES:
        for anr in m.swissvotes_anr:
            v = by_anr.loc[anr]
            if m.popular_vote_date:  # the measure itself was voted on
                checks = {"proposal_date": "message_date",
                          "parliament_decision_date": "parliament_date",
                          "popular_vote_date": "vote_date"}
                for ours, theirs in checks.items():
                    if getattr(m, ours) != v[theirs]:
                        raise ValueError(f"{m.measure_id}: {ours} {getattr(m, ours)} != "
                                         f"Swissvotes {v[theirs]}")
            elif m.enabling_vote_date and m.enabling_vote_date != v["vote_date"]:
                raise ValueError(f"{m.measure_id}: enabling vote {m.enabling_vote_date} != "
                                 f"Swissvotes {v['vote_date']}")
        binding = m.popular_vote_date or m.parliament_decision_date
        rows.append({
            "measure_id": m.measure_id, "effective_year": m.effective_year,
            "event_types": " ".join(m.event_types), "description": m.description,
            "proposal_date": m.proposal_date,
            "parliament_decision_date": m.parliament_decision_date,
            "decision_precision": m.decision_precision,
            "popular_vote_date": m.popular_vote_date,
            "binding_decision_date": binding,
            "enabling_vote_date": m.enabling_vote_date,
            "swissvotes_anr": " ".join(f"{a:g}" for a in m.swissvotes_anr),
            "sources": " | ".join(m.sources), "notes": m.notes,
        })
    register = pd.DataFrame(rows)
    # Every financing/contribution-rate event year in the register must be covered.
    events = pd.read_csv(EVENTS, keep_default_na=False)
    fin = events[events["event_type"].isin(["financing", "contribution_rate"])]
    years = {int(d[:4]) for d in fin["event_date"]}
    missing = years - set(register["effective_year"])
    if missing:
        raise ValueError(f"financing event years without a measure: {sorted(missing)}")
    return register


def main() -> None:
    votes = load_swissvotes()
    OUT_VOTES.parent.mkdir(parents=True, exist_ok=True)
    votes.to_csv(OUT_VOTES, index=False)
    build(votes).to_csv(OUT_REGISTER, index=False)
    pd.DataFrame([
        {"source_id": "V01", "path": str(p.relative_to(ROOT)), "bytes": p.stat().st_size,
         "sha256": sha256(p), "captured": "2026-12-02",
         "capture_method": "Swissvotes dataset page; downloaded by project owner, unmodified"}
        for p in (SWISSVOTES, CODEBOOK)
    ]).to_csv(OUT_MANIFEST, index=False)
    print(f"{len(votes)} OASI-related votes; {len(MEASURES)} measures registered")


if __name__ == "__main__":
    main()
