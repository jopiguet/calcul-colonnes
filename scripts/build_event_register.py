"""Build data/metadata/events.csv: dated, sourced events, no causal coding.

Run from the repository root after scripts/extract_bsv_sources.py:

    python scripts/build_event_register.py

Two kinds of rows:

* ``MANUAL_EVENTS`` are transcribed (paraphrased in English) from source
  documents, each with a page reference. Year-level dates are written as
  ``YYYY`` with ``date_precision = year``; nothing is invented below the
  precision of the source.
* Derived events are generated from published tables: changes in reference ages
  (B03) and contribution parameters (B05) from one year to the next, and the first
  year a revenue line appears with a non-zero value in the accounts (B01). Their
  source reference is the table row.

Events are observations. Whether and how any event relates to the accounts is a
research question, not something this register asserts.
"""

from __future__ import annotations

from pathlib import Path

import pandas as pd

SERIES = Path("data/reference/oasi_system/oasi_system_series_long.csv")
CELLS = Path("data/reference/bsv/bsv_cells_long.csv")
# B01 AHV 2.2 revenue lines whose first appearance in the accounts is recorded as a
# financing event (row, asserted German label, English description).
FIRST_APPEARANCE = (
    (9, "MWST-Anteil Bund", "Federal VAT share in favour of OASI"),
    (11, "Mehrwertsteuer", "VAT revenue allocated to OASI"),
    (12, "Spielbankenabgabe", "Casino levy allocated to OASI"),
)
OUT = Path("data/metadata/events.csv")
COLUMNS = ["event_id", "event_date", "date_precision", "event_type", "description",
           "source_id", "source_reference", "derived", "notes"]

# (date, precision, type, description, source_id, reference, notes)
MANUAL_EVENTS: list[tuple[str, str, str, str, str, str, str]] = [
    ("1948", "year", "legal_revision", "OASI introduced; AHVG enters into force",
     "K01", "p.1", ""),
    ("1951", "year", "legal_revision",
     "1st OASI revision: higher income limit for transitional pensions", "K01", "p.1", ""),
    ("1954", "year", "legal_revision",
     "2nd revision: pension increase; better survivors' pensions; employed persons over "
     "65 exempted from contributions", "K01", "p.1", ""),
    ("1956", "year", "legal_revision",
     "3rd revision: income limits and local grading of transitional pensions abolished",
     "K01", "p.1", ""),
    ("1957", "year", "legal_revision",
     "4th revision: higher ordinary pensions; women's retirement age 65 to 63; "
     "self-employed contribution scale adjusted", "K01", "p.1", ""),
    ("1960", "year", "legal_revision",
     "Adjustment revision: partial-pension system redesigned; coordination with DI",
     "K01", "p.1", ""),
    ("1961", "year", "legal_revision",
     "5th revision: pension increase; reduction of pensions for foreign nationals removed",
     "K01", "p.1", ""),
    ("1964", "year", "financing",
     "6th revision: public contributions raised from CHF 160m to 350m a year "
     "(federal fixed amount CHF 106.7m to 262.5m)", "P03",
     "BSV 2013 report on the public share, section 3.4 and Table 1 (Art. 103 AHVG, "
     "in force 1 January 1964; message 16 September 1963, BBl 1963 II 517)", ""),
    ("1975", "year", "financing_reduction",
     "Federal contribution cut to a fixed CHF 780m (about 9% of expenditure instead of "
     "15%); 9% for 1976-1977", "P03",
     "BSV 2013 report, Table 1 (federal decrees of 31 January 1975, AS 1975 181, and "
     "12 June 1975, BBl 1975 II 79)",
     "Same decree package as the +0.6-point contribution increase"),
    ("1978", "year", "financing",
     "Federal contribution raised from 9% to 11% of expenditure", "P03",
     "BSV 2013 report, Table 1 (urgent federal decree of 16 December 1977, "
     "BBl 1977 III 915)", ""),
    ("1993", "year", "financing_reduction",
     "Federal contribution 17.5% from 1 January 1993, then linear 5% cut to 16.625%",
     "P03", "BSV 2013 report, Table 1 (federal decrees of 19 June 1992 and "
     "9 October 1992)", "Public total below 20% until 1995"),
    ("2008", "year", "financing_reduction",
     "Fiscal equalisation reform (NFA): cantons stop contributing; federal share "
     "19.55%, public total 20% to 19.55%", "P03", "BSV 2013 report, Table 1", ""),
    ("1964", "year", "legal_revision",
     "6th revision: pension increase; women's retirement age 63 to 62; supplementary "
     "pension for wives and children's pensions introduced; higher public contribution",
     "K01", "p.1", ""),
    ("1969", "year", "legal_revision",
     "7th revision: pension increase; deferral of pension possible; contribution rate "
     "increase", "K01", "p.2", ""),
    ("1972", "year", "institutional",
     "Three-pillar concept anchored in the Federal Constitution", "K01", "p.2", ""),
    ("1973/1975", "year_range", "legal_revision",
     "8th revision: pensions raised to subsistence level (with supplementary benefits); "
     "contribution rate increase; federal contribution reduced", "K01", "p.2", ""),
    ("1979/1980", "year_range", "legal_revision",
     "9th revision: mixed index for pension calculation; higher federal and "
     "self-employed contributions; contributions for employed persons over 65 "
     "reintroduced; pension increase", "K01", "p.2", ""),
    ("1985", "year", "institutional", "Occupational pensions (BVG) enter into force",
     "K01", "p.2", "Second pillar; outside OASI accounts"),
    ("1997", "year", "legal_revision",
     "10th revision: individual pensions; income splitting; child-rearing and care "
     "credits; early drawing possible; women's retirement age raised stepwise 62 to 64; "
     "widower's pension", "K01", "p.2", ""),
    ("1997-01-01", "day", "investment_policy",
     "Revised Art. 108 AHVG permits limited holdings of Swiss listed equities by the "
     "OASI compensation fund", "K04", "PDF p.13 and p.16", ""),
    ("1996", "year", "investment_policy",
     "Fund investments described as about 60% direct loans (mostly to public bodies), "
     "14% mortgage-bond series, 26% non-tradable bonds and notes", "K04", "PDF p.15",
     "State description, not a change"),
    ("1997", "year", "investment_policy",
     "First external mandates: CHF 500m Swiss equities and CHF 500m foreign-currency "
     "bonds invested by mid-1997; about CHF 6bn planned in these categories",
     "K04", "PDF p.16", ""),
    ("2004", "year", "failed_reform",
     "11th revision (women's age 65, widows' pensions) and VAT increase for OASI/DI "
     "rejected by popular vote", "K01", "p.3", ""),
    ("2007-01-01", "year", "capital_transfer",
     "Transfer of about CHF 7,038 million from SNB gold-sale proceeds into OASI capital",
     "S08", "Workbook footnote on capital change",
     "Date convention provisional; booking date to be checked"),
    ("2008", "year", "institutional",
     "13-digit social insurance number replaces the old OASI number", "K01", "p.2", ""),
    ("2010", "year", "failed_reform",
     "11th revision (bis) fails in Parliament", "K01", "p.3", ""),
    ("2011-01-01", "year", "capital_transfer",
     "Transfer of CHF 5,000 million from OASI to the disability-insurance fund",
     "S08", "Workbook footnote on capital change",
     "Date convention provisional; booking date to be checked"),
    ("2012", "year", "legal_revision",
     "Partial OASI revision: implementation improvements", "K01", "p.2", ""),
    ("2017", "year", "failed_reform",
     "Retirement provision 2020 package rejected by popular vote", "K01", "p.3", ""),
    ("2020", "year", "financing",
     "STAF: contribution rate increase; higher federal contribution; full VAT "
     "demography percentage allocated to OASI", "K01", "p.3", ""),
    ("2024", "year", "financing",
     "AHV 21: VAT standard rate +0.4 point in favour of OASI from 1 January 2024",
     "P02", "BSV, Finanzierung AHV (VAT section); accounts: VAT and casino levies "
     "CHF 3,659m (2023) to 4,757m (2024)", "Federal decree on additional financing, "
     "popular vote 25 September 2022 (Swissvotes 659)"),
    ("2024", "year", "legal_revision",
     "AHV 21: reference age 65 for men and women (women's age raised stepwise 64 to 65); "
     "flexible drawing; VAT increase", "K01", "p.3", ""),
    ("2025-01-01", "day", "accounting",
     "OASI accounting moves to IPSAS; structural break between 2024 and 2025",
     "K03", "PDF p.2", "B01 publishes a 2024 restatement in a column labelled 1.1.2025"),
    ("2026", "year", "legal_revision",
     "13th monthly old-age pension paid each December (popular initiative accepted "
     "March 2024); pensions rise by 8.3%", "K01", "p.3", "After the observed period"),
]

DERIVED = {
    "reference_age_women": ("retirement_age", "Women's ordinary reference age"),
    "reference_age_men": ("retirement_age", "Men's ordinary reference age"),
    "contribution_rate_employees_total": ("contribution_rate",
                                          "Employee OASI contribution rate (both halves)"),
    "contribution_rate_self_employed": ("contribution_rate",
                                        "Self-employed maximum OASI contribution rate"),
}


def derived_events(series: pd.DataFrame) -> list[dict]:
    rows = []
    for series_id, (event_type, label) in DERIVED.items():
        s = series[(series["series_id"] == series_id) & (series["value_flag"] == "")]
        s = s.sort_values("year")
        previous = None
        for item in s.itertuples(index=False):
            if previous is not None and item.value != previous.value:
                fmt = (lambda v: f"{100 * v:.1f}%") if "rate" in series_id else (
                    lambda v: f"{v:g}")
                schedule = " (legislated schedule)" if item.legislated_schedule else ""
                rows.append({
                    "event_date": str(item.year), "date_precision": "year",
                    "event_type": event_type,
                    "description": f"{label}: {fmt(previous.value)} to "
                                   f"{fmt(item.value)}{schedule}",
                    "source_id": item.source_id, "source_reference": item.source_ref,
                    "derived": True, "notes": "",
                })
            previous = item
    return rows


def first_appearance_events(cells_path: Path = CELLS) -> list[dict]:
    cells = pd.read_csv(cells_path, keep_default_na=False, dtype={"value": str})
    cells["value"] = pd.to_numeric(cells["value"], errors="coerce")
    b = cells[(cells["source_id"] == "B01") & (cells["sheet"] == "AHV_AVS_2.2")
              & (cells["block"] == 1) & (cells["period_type"] == "annual")]
    rows = []
    for row, label, description in FIRST_APPEARANCE:
        r = b[b["row"] == row]
        if not r["label_de"].str.strip().str.startswith(label).any():
            raise ValueError(f"B01 row {row} is not {label!r}")
        nz = r[r["value"].notna() & (r["value"] != 0)].sort_values("year")
        first = nz.iloc[0]
        rows.append({
            "event_date": str(int(first["year"])), "date_precision": "year",
            "event_type": "financing",
            "description": f"{description}: first non-zero value in the accounts "
                           f"(CHF {first['value']:,.0f}m)",
            "source_id": "B01", "source_reference": f"AHV_AVS_2.2!row{row}",
            "derived": True, "notes": "Observed in accounts; legal basis not transcribed",
        })
    return rows


def build(series_path: Path = SERIES, cells_path: Path = CELLS) -> pd.DataFrame:
    series = pd.read_csv(series_path, keep_default_na=False)
    series["value"] = pd.to_numeric(series["value"], errors="coerce")
    series["legislated_schedule"] = series["legislated_schedule"].astype(str) == "True"
    rows = [{"event_date": d, "date_precision": p, "event_type": t, "description": desc,
             "source_id": sid, "source_reference": ref, "derived": False, "notes": n}
            for d, p, t, desc, sid, ref, n in MANUAL_EVENTS]
    rows += derived_events(series)
    rows += first_appearance_events(cells_path)
    frame = pd.DataFrame(rows)
    frame["sort_year"] = frame["event_date"].str[:4].astype(int)
    frame = frame.sort_values(["sort_year", "derived", "event_type"]).drop(columns="sort_year")
    frame.insert(0, "event_id", [f"EV{i:03d}" for i in range(1, len(frame) + 1)])
    return frame[COLUMNS]


def main() -> None:
    frame = build()
    frame.to_csv(OUT, index=False)
    print(frame.groupby(["event_type", "derived"]).size().to_string())


if __name__ == "__main__":
    main()
