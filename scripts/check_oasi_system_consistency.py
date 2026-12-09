"""Consistency checks for the BSV tables, pension tables and event register (v0.12.0).

Run from the repository root after scripts/extract_bsv_sources.py and
scripts/build_event_register.py:

    python scripts/check_oasi_system_consistency.py

Writes data/metadata/oasi_system_consistency_summary.csv and
data/metadata/oasi_system_consistency_residuals.csv. Residuals are reported,
never repaired. Tolerances are stated per check.
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd

REF = Path("data/reference")
META = Path("data/metadata")
COLUMNS = ["check_id", "description", "sources", "tolerance", "evaluated",
           "beyond_tolerance", "max_abs_residual", "keys_beyond_tolerance"]

# B01 AHV 2.2 rows (asserted by label) and the S08 workbook columns they mirror.
B01_ROWS = {
    "contributions": (4, "Beiträge Versicherte und Arbeitgebende",
                      "insured_and_employer_contributions"),
    "public_contributions": (5, "Beiträge öffentliche Hand", "public_contributions"),
    "revenue_ex_investment": (19, "Einnahmen (Umlageergebnis)", None),
    "current_capital_income": (20, "Kapitalertrag", "current_capital_income"),
    "capital_value_changes": (22, "Kapitalwertänderung", "capital_value_changes"),
    "expenditure": (47, "Ausgaben", "total_expenditure"),
    "distribution_result": (48, "Umlageergebnis", "distribution_result_without_investment_result"),
    "annual_result": (50, "Betriebsergebnis", "annual_account_result"),
    "capital": (51, "Kapital", "closing_capital"),
}


def b01_wide(cells: pd.DataFrame, period_type: str = "annual") -> pd.DataFrame:
    sel = cells[(cells["source_id"] == "B01") & (cells["sheet"] == "AHV_AVS_2.2")
                & (cells["block"] == 1) & (cells["period_type"] == period_type)]
    out = {}
    for name, (row, label, _) in B01_ROWS.items():
        r = sel[sel["row"] == row]
        if not r["label_de"].str.strip().eq(label).any():
            raise ValueError(f"B01 row {row} label {set(r['label_de'])} != {label!r}")
        out[name] = r.set_index("year")["value"]
    return pd.DataFrame(out)


def _summary(check_id: str, description: str, sources: str, tolerance: float,
             frame: pd.DataFrame, key: str = "key") -> tuple[dict, pd.DataFrame]:
    valid = frame.dropna(subset=["residual"])
    beyond = valid[valid["residual"].abs() > tolerance + 1e-9]
    keys = sorted({str(k) for k in beyond[key]})
    row = {"check_id": check_id, "description": description, "sources": sources,
           "tolerance": tolerance, "evaluated": len(valid), "beyond_tolerance": len(beyond),
           "max_abs_residual": round(float(valid["residual"].abs().max()), 6)
           if len(valid) else np.nan,
           "keys_beyond_tolerance": " ".join(keys[:40]) + (" …" if len(keys) > 40 else "")}
    detail = beyond.copy()
    detail.insert(0, "check_id", check_id)
    return row, detail


def run(ref: Path = REF, meta: Path = META, derived_dir: Path | None = None,
        events_path: Path = META / "events.csv") -> pd.DataFrame:
    derived_dir = derived_dir or ref / "oasi_system"
    cells = pd.read_csv(ref / "bsv/bsv_cells_long.csv", keep_default_na=False,
                        dtype={"value": str})
    cells["value"] = pd.to_numeric(cells["value"], errors="coerce")
    series = pd.read_csv(ref / "oasi_system/oasi_system_series_long.csv",
                         keep_default_na=False, dtype={"value": str})
    series["value"] = pd.to_numeric(series["value"], errors="coerce")
    b06 = pd.read_csv(ref / "bsv/b06_pensions_since_1948_long.csv", keep_default_na=False,
                      dtype={"value": str})
    b06["value"] = pd.to_numeric(b06["value"], errors="coerce")
    r01 = pd.read_csv(ref / "bsv/r01_pensions_by_type_long.csv")
    r02 = pd.read_csv(ref / "bsv/r02_old_age_pensions_by_age_long.csv")
    s08 = pd.read_csv(ref / "bfs_oasi_annual_financial_accounts_1948_2025.csv",
                      encoding="utf-8-sig").set_index("year")
    s01 = pd.read_csv(ref / "oasi_annual_accounts_2000_2025.csv").set_index("year")
    d01 = pd.read_csv(ref / "demographic/d01_long.csv")
    events = pd.read_csv(events_path, keep_default_na=False)

    rows, details = [], []

    def add(*args: object, **kwargs: object) -> None:
        row, detail = _summary(*args, **kwargs)  # type: ignore[arg-type]
        rows.append(row)
        details.append(detail)

    b01 = b01_wide(cells)

    # Y01 B01 vs S08 workbook, same variables, 1948-2025.
    parts = []
    for name, (_, _, s08col) in B01_ROWS.items():
        if s08col is None:
            continue
        joined = pd.concat([b01[name], s08[s08col]], axis=1, keys=["a", "b"]).dropna()
        parts.append(pd.DataFrame({"key": [f"{y}:{name}" for y in joined.index],
                                   "residual": (joined["a"] - joined["b"]).to_numpy()}))
    add("Y01", "B01 AHV 2.2 minus S08 BFS workbook, eight shared variables, 1948-2025",
        "B01; S08", 0.001, pd.concat(parts, ignore_index=True))

    # Y02 B01 internal identities.
    y = b01.index
    ident = pd.concat([
        pd.DataFrame({"key": [f"{i}:distribution" for i in y],
                      "residual": (b01["revenue_ex_investment"] - b01["expenditure"]
                                   - b01["distribution_result"]).to_numpy()}),
        pd.DataFrame({"key": [f"{i}:annual" for i in y],
                      "residual": (b01["distribution_result"] + b01["current_capital_income"]
                                   + b01["capital_value_changes"] - b01["annual_result"]
                                   ).to_numpy()}),
    ], ignore_index=True)
    add("Y02", "B01 identities: revenue - expenditure = distribution result; distribution "
        "+ capital income + capital-value changes = annual result", "B01", 0.001, ident)

    # Y03 B01 stock-flow: capital(t) - capital(t-1) - annual result(t); 2025 uses the
    # IPSAS 1.1.2025 restated capital as opening balance.
    ipsas = b01_wide(cells, "opening_balance")
    cap = b01["capital"].copy()
    opening = cap.shift(1)
    if 2025 in opening.index and len(ipsas):
        opening.loc[2025] = float(ipsas["capital"].iloc[0])
    sf = pd.DataFrame({"key": cap.index, "residual": (cap - opening - b01["annual_result"]
                                                      ).to_numpy()})
    add("Y03", "B01 capital change minus annual result (2025 from IPSAS 1.1.2025 capital)",
        "B01", 0.001, sf)

    # Y04 B01 IPSAS-restated 2024 (column 1.1.2025) vs S01 compenswiss recast 2024.
    pairs = {"revenue_ex_investment": "total_revenue_mio_chf",
             "expenditure": "total_expenditure_mio_chf",
             "distribution_result": "distribution_result_mio_chf",
             "annual_result": "annual_result_mio_chf", "capital": "closing_capital_mio_chf"}
    r = ipsas.iloc[0]
    inv = r["current_capital_income"] + r["capital_value_changes"]
    y04 = [{"key": k, "residual": float(r[k]) - float(s01.loc[2024, v])}
           for k, v in pairs.items()]
    y04.append({"key": "investment_result",
                "residual": inv - float(s01.loc[2024, "financial_result_mio_chf"])})
    add("Y04", "B01 IPSAS-restated 2024 minus S01 compenswiss recast 2024 (S01 published to "
        "0.1)", "B01; S01", 0.1, pd.DataFrame(y04))

    # Y05 B02 old-age pensions in Switzerland: women + men = all.
    def s(sid: str) -> pd.Series:
        d = series[(series["series_id"] == sid) & (series["value_flag"] == "")]
        return d.set_index("year")["value"]

    y05 = (s("old_age_ch_women_beneficiaries") + s("old_age_ch_men_beneficiaries")
           - s("old_age_ch_all_beneficiaries")).dropna()
    add("Y05", "B02 old-age beneficiaries in Switzerland: women + men - all", "B02", 0.0,
        pd.DataFrame({"key": y05.index, "residual": y05.to_numpy()}))

    # Y06 B02 vs B06 old-age beneficiaries in Switzerland by sex.
    parts = []
    for sex_b06, sid in (("Frauen", "old_age_ch_women_beneficiaries"),
                         ("Männer", "old_age_ch_men_beneficiaries")):
        b = b06[(b06["residence"] == "Schweiz") & (b06["measure"] == "Anzahl Renten")
                & (b06["pension_type"] == "Altersrente") & (b06["sex"] == sex_b06)
                & (b06["value_flag"] == "")].set_index("year")["value"]
        d = (s(sid) - b).dropna()
        parts.append(pd.DataFrame({"key": [f"{i}:{sex_b06}" for i in d.index],
                                   "residual": d.to_numpy()}))
    add("Y06", "B02 old-age beneficiaries in Switzerland minus B06, by sex", "B02; B06", 0.0,
        pd.concat(parts, ignore_index=True))

    # Y07 R01 vs B06 counts, 2001-2025, by residence x type x sex (types present in both).
    tot = "Staatsangehörigkeit - Total"
    r1 = r01[(r01["Beobachtungseinheit"] == "Anzahl Renten")
             & (r01["Staatsangehörigkeit (Kategorie)"] == tot)].copy()
    res_map = {"Wohnsitzstaat - Total": "Wohnsitzstaat-Total", "Schweiz": "Schweiz",
               "Ausland": "Ausland"}
    sex_map = {"Geschlecht - Total": "Total", "Mann": "Männer", "Frau": "Frauen"}
    r1["residence"] = r1["Wohnsitzstaat (Kategorie)"].map(res_map)
    r1["sex"] = r1["Geschlecht"].map(sex_map)
    r1 = r1.rename(columns={"Rententyp": "pension_type", "Jahr": "year"})
    b = b06[b06["measure"] == "Anzahl Renten"]
    m = r1.merge(b, on=["residence", "pension_type", "sex", "year"], suffixes=("_r", "_b"))
    m = m.dropna(subset=["value_b"])
    add("Y07", "R01 minus B06 pension counts by residence, type and sex, 2001-2025",
        "R01; B06", 0.0, pd.DataFrame({
            "key": m["year"].astype(str) + ":" + m["residence"] + ":" + m["pension_type"]
            + ":" + m["sex"], "residual": (m["value_r"] - m["value_b"]).to_numpy()}))

    # Y08 R01 additivity over residence, nationality and sex (counts and sums).
    def additivity(frame: pd.DataFrame, dim: str, total: str, parts_: list[str],
                   others: list[str]) -> pd.DataFrame:
        keep = frame[frame["Beobachtungseinheit"] != "Renten-Mittelwert in Franken"]
        w = keep.pivot_table(index=others, columns=dim, values="value", aggfunc="first")
        res = (w[parts_].sum(axis=1, min_count=len(parts_)) - w[total]).dropna()
        return pd.DataFrame({"key": [f"{dim}:" + ":".join(map(str, k)) for k in res.index],
                             "residual": res.to_numpy()})
    dims = ["Beobachtungseinheit", "Rententyp", "Wohnsitzstaat (Kategorie)",
            "Staatsangehörigkeit (Kategorie)", "Geschlecht", "Jahr"]
    y08 = pd.concat([
        additivity(r01, "Wohnsitzstaat (Kategorie)", "Wohnsitzstaat - Total",
                   ["Schweiz", "Ausland"], [d for d in dims if d != "Wohnsitzstaat (Kategorie)"]),
        additivity(r01, "Staatsangehörigkeit (Kategorie)", tot, ["Schweiz", "Ausland"],
                   [d for d in dims if d != "Staatsangehörigkeit (Kategorie)"]),
        additivity(r01, "Geschlecht", "Geschlecht - Total", ["Mann", "Frau"],
                   [d for d in dims if d != "Geschlecht"]),
    ], ignore_index=True)
    add("Y08", "R01 additivity over residence, nationality and sex (counts; sums in CHF "
        "thousand, rounding tolerance 2)", "R01", 2.0, y08)

    # Y09 R01 mean = sum*1000/count, relative to the integer-rounded published mean.
    w = r01.pivot_table(index=[d for d in dims if d != "Beobachtungseinheit"],
                        columns="Beobachtungseinheit", values="value", aggfunc="first")
    w = w[w["Anzahl Renten"] > 0]
    implied = w["Rentensumme in tausend Franken"] * 1000 / w["Anzahl Renten"]
    tol = 0.5 + 500 / w["Anzahl Renten"]  # mean and sum both rounded
    resid = (w["Renten-Mittelwert in Franken"] - implied).abs() - tol
    add("Y09", "R01 published mean minus sum/count, in excess of rounding tolerance "
        "(0.5 + 500/count CHF)", "R01", 0.0, pd.DataFrame({
            "key": [":".join(map(str, k)) for k in w.index],
            "residual": resid.clip(lower=0).to_numpy()}))

    # Y10 R02 age total = sum of single ages 65+ (R02 covers ages 65 and over only).
    r2t = r02[(r02["Alter"] == "Alter - Total")]
    k = ["Beobachtungseinheit", "Staatsangehörigkeit (Kategorie)", "Geschlecht", "Jahr"]
    ages = r02[(r02["Alter"] != "Alter - Total")
               & (r02["Beobachtungseinheit"] != "Renten-Mittelwert in Franken")]
    summed = ages.groupby(k)["value"].sum()
    tot_ = r2t[r2t["Beobachtungseinheit"] != "Renten-Mittelwert in Franken"].set_index(k)[
        "value"]
    y10 = (summed - tot_).dropna()
    add("Y10", "R02 age total minus sum of ages 65 to 100+ (sums in CHF thousand, rounding "
        "tolerance 20)", "R02", 20.0, pd.DataFrame({
            "key": [":".join(map(str, i)) for i in y10.index], "residual": y10.to_numpy()}))

    # Derived (not a check): old-age pensions in Switzerland not covered by R02, i.e.
    # paid to persons under 65 = R01 (residence Switzerland) - R02 (ages 65+).
    r1o = r01[(r01["Rententyp"] == "Altersrente")
              & (r01["Wohnsitzstaat (Kategorie)"] == "Schweiz")]
    m = r2t.merge(r1o, on=k, suffixes=("_r02_65plus", "_r01_all_ages"))
    m = m[m["Beobachtungseinheit"] != "Renten-Mittelwert in Franken"]
    under65 = m[k + ["value_r01_all_ages", "value_r02_65plus"]].copy()
    under65["value_under_65"] = under65["value_r01_all_ages"] - under65["value_r02_65plus"]
    derived_dir.mkdir(parents=True, exist_ok=True)
    under65.to_csv(derived_dir / "old_age_pensions_ch_under_65_derived.csv", index=False)

    # Y11 B07 VW 2.2 resident population (thousands) vs D01 31 December (thousands).
    vw = cells[(cells["source_id"] == "B07") & (cells["sheet"] == "VW_EC_2.2")
               & (cells["row"] == 15)].set_index("year")["value"]
    pop = d01[(d01["Geschlecht"] == "Sex - total") & (d01["Alter"] == "Age - total")]
    pop = pop.set_index("Jahr")["value"] / 1000
    y11 = (vw - pop).dropna()
    add("Y11", "B07 VW 2.2 total population minus D01 (thousand persons); differences mark "
        "scenario years", "B07; D01", 0.001, pd.DataFrame({"key": y11.index,
                                                           "residual": y11.to_numpy()}))

    # Y12 Derived parameter events fall in a chronology event year or range.
    manual = events[events["derived"].astype(str) == "False"]
    covered: set[int] = set()
    for d in manual["event_date"]:
        a, _, b2 = d.partition("/")
        start = int(a[:4])
        covered.update(range(start, int(b2[:4]) + 1) if b2 else [start])
    # The 10th revision (1997) set the women's age steps for 2001 and 2005; AHV 21
    # (2024) set the 2025-2028 steps. Map each derived change to its enabling event.
    enabling = {2001: 1997, 2005: 1997, 2025: 2024, 2026: 2024, 2027: 2024, 2028: 2024}
    der = events[(events["derived"].astype(str) == "True")
                 & events["event_type"].isin(["retirement_age", "contribution_rate"])]
    y12 = pd.DataFrame({"key": der["event_date"] + ":" + der["description"].str[:40],
                        "residual": [0.0 if enabling.get(int(d), int(d)) in covered else 1.0
                                     for d in der["event_date"]]})
    add("Y12", "Derived reference-age and contribution-rate changes without a matching "
        "chronology event (1 = unmatched)", "B03; B05; K01", 0.0, y12)

    summary = pd.DataFrame(rows, columns=COLUMNS)
    meta.mkdir(parents=True, exist_ok=True)
    summary.to_csv(meta / "oasi_system_consistency_summary.csv", index=False)
    pd.concat(details, ignore_index=True).to_csv(
        meta / "oasi_system_consistency_residuals.csv", index=False)
    return summary


def main() -> None:
    summary = run()
    with pd.option_context("display.width", 220, "display.max_colwidth", 90):
        print(summary.drop(columns=["description", "sources"]).to_string(index=False))


if __name__ == "__main__":
    main()
