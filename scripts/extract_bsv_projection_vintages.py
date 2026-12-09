"""Extract the annual BSV projection vintages 2008-2026 (C1c, ADR 0006).

Run from the repository root:
    python scripts/extract_bsv_projection_vintages.py

Reads data/raw/bsv_projection_vintages/*.xlsx (unchanged originals) and writes:
    data/reference/projections/bsv_vintages_long.csv     one row per vintage x year
    data/reference/projections/bsv_vintages_summary.csv  one row per vintage + checks
    data/metadata/bsv_projection_vintages_manifest.csv   SHA-256 of every raw file

Design: docs/research/reactive-policy-official-vintages.md. Column positions shift
between vintages (growth rates interleaved from 2020, francs instead of millions in
2020, no distribution-result column in 2008), so the distribution result U is located
through the identity  total revenue (excl. investment income) - expenditure = U,
which doubles as check E2. In 2008-2013 the printed total revenue includes investment
income; those vintages are parsed by position (see parse_row). Only the current-law
reference sheet of each vintage is read. Values are never rounded or repaired.
"""

from __future__ import annotations

import hashlib
import re
from pathlib import Path

import openpyxl
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data/raw/bsv_projection_vintages"
OUT = ROOT / "data/reference/projections"
MANIFEST = ROOT / "data/metadata/bsv_projection_vintages_manifest.csv"
INDICATORS = ROOT / "data/reference/oasi_joint_indicators_1948_2025.csv"

SHEETS: dict[int, tuple[str, str]] = {
    2008: ("FP_AHV_2008_NOM.xlsx", "g.O"),
    2009: ("FP_AHV_2009_NOM.xlsx", "g.O mittleres Szenario"),
    2010: ("FP_AHV_2010_NOM.xlsx", "g.O mittleres Szenario"),
    2011: ("FP_AHV_2011_NOM.xlsx", "AHV_g.O A-17-2010_Str03"),
    2012: ("FP_AHV_2012_NOM.xlsx", "AHV_g.O A-17-2010_Str03"),
    2013: ("FP_AHV_2013_NOM.xlsx", "AHV_g.O A-17-2010_Str03"),
    2014: ("FP_AHV_2014_NOM.xlsx", "AHV_gO_Abr13_A17_d"),
    2015: ("FP_AHV_2015_NOM.xlsx", "AHV_Abr14_gO_Sz2015_d"),
    2016: ("FP_AHV_2016_NOM.xlsx", "AHV_gO"),
    2017: ("FP_AHV_2017_NOM.xlsx", "AHV_gO_d"),
    2018: ("FP_AHV_2018_NOM.xlsx", "AHV_gO_d"),
    2019: ("FP_AHV_2019_NOM.xlsx", "go"),
    2020: ("FP_AHV_2020_NOM.xlsx", "Finanzperspektiven AHV nom"),
    2021: ("FP_AHV_2021_NOM.xlsx", "Finanzperspektiven AHV"),
    2022: ("FP_AHV_2022_NOM.xlsx", "Finanzperspektiven AHV"),
    2023: ("FP_AHV_2023_NOM.xlsx", "AHV 21"),
    2024: ("FP_AHV_2024_NOM.xlsx", "13mr "),
    2025: ("FP_AHV_2025_NOM.xlsx", "Referenzszenario"),
    2026: ("FP_AHV_2026_geltende_Ordnung_NOM.xlsx", "Referenzszenario"),
}
STATE_RE = re.compile(r"(?:Abrechnung|consuntivo definitivo)\s*(\d{4})")
DATE_RE = re.compile(r"\b(\d{2})\.(\d{2})\.(20\d{2})\b")


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_rows(vintage: int) -> tuple[list[tuple], str]:
    fname, sheet = SHEETS[vintage]
    ws = openpyxl.load_workbook(RAW / fname, read_only=True, data_only=True)[sheet]
    ws.reset_dimensions()
    rows = list(ws.iter_rows(values_only=True))
    text = " ".join(str(v).replace("\n", " ") for r in rows for v in r
                    if isinstance(v, str))
    return rows, text


def numbers(row: tuple) -> list[float]:
    return [float(v) for v in row if isinstance(v, (int, float)) and not isinstance(v, bool)]


def parse_row(vintage: int, row: tuple) -> dict | None:
    """Return year, expenditure, revenue, U for a data row, or None."""
    vals = numbers(row)
    if len(vals) < 4:
        return None
    year = vals[0]
    if not (year.is_integer() and 1990 <= year <= 2100) or row[0] is None:
        return None
    if not isinstance(row[0], (int, float)):
        return None
    rest = vals[1:]
    if vintage == 2008:
        # Jahr | GO | 11.Rev | total exp | contrib | contrib 11.Rev | VAT | public |
        # investment income | total revenue | annual change | fund | fund %
        if len(rest) < 11:
            return None
        exp, inv, total, change = rest[2], rest[7], rest[8], rest[9]
        # E2 for 2008: the printed annual change must equal total revenue - expenditure
        return {"year": int(year), "expenditure": exp, "revenue_ex_investment": total - inv,
                "distribution_result": total - inv - exp,
                "identity_residual": total - exp - change,
                "u_source": "computed: total revenue - investment income - expenditure"}
    if 2009 <= vintage <= 2013:
        # Jahr | expenditure | contributions | VAT | public | investment income |
        # total revenue incl. investment | U | annual change | fund | fund % ...
        # Total revenue here includes investment income, so the identity search would
        # find the operating result; U is read from its printed column and checked
        # against contributions + VAT + public - expenditure (E2).
        if len(rest) < 8:
            return None
        exp, contrib, vat, public, u = rest[0], rest[1], rest[2], rest[3], rest[6]
        rev = contrib + vat + public
        return {"year": int(year), "expenditure": exp, "revenue_ex_investment": rev,
                "distribution_result": u, "identity_residual": rev - exp - u,
                "u_source": "printed column; checked against revenue components"}
    exp = rest[0]
    if exp < 1000:
        return None
    tol = max(2.5, 1e-4 * exp)
    best = None
    for i, u in enumerate(rest[1:], start=1):
        if abs(u) >= 0.35 * exp or abs(u) < 1e-9:
            continue
        for j, t in enumerate(rest[1:], start=1):
            if j == i or t < 0.5 * exp:
                continue
            resid = t - exp - u
            if abs(resid) <= tol and (best is None or abs(resid) < abs(best[2])):
                best = (t, u, resid)
    if best is None:
        return None
    t, u, resid = best
    return {"year": int(year), "expenditure": exp, "revenue_ex_investment": t,
            "distribution_result": u, "identity_residual": resid,
            "u_source": "located by identity revenue - expenditure"}


def extract() -> tuple[pd.DataFrame, pd.DataFrame]:
    realised = pd.read_csv(INDICATORS).set_index("year")
    realised_u = 100 * realised["distribution_result_mio_chf"] / realised["expenditure_mio_chf"]
    long_rows, summary = [], []
    for vintage in SHEETS:
        rows, text = read_rows(vintage)
        m = STATE_RE.search(text)
        state = int(m.group(1)) if m else vintage - 1
        dates = DATE_RE.findall(text)
        pub = max((f"{y}-{mo}-{d}" for d, mo, y in dates if int(y) in (vintage,
                                                                      vintage + 1)),
                  default="")
        parsed = {}
        for row in rows:
            p = parse_row(vintage, row)
            if p and p["year"] not in parsed:
                parsed[p["year"]] = p
        units = "francs" if any(p["expenditure"] > 1e7 for p in parsed.values()) else "millions"
        for y, p in sorted(parsed.items()):
            u = 100 * p["distribution_result"] / p["expenditure"]
            long_rows.append({
                "vintage": vintage, "year": y, "data_state": state,
                "horizon": y - state, "kind": "projection" if y > state else "history",
                "expenditure": p["expenditure"],
                "revenue_ex_investment": p["revenue_ex_investment"],
                "distribution_result": p["distribution_result"],
                "u_pct_of_expenditure": u, "identity_residual": p["identity_residual"],
                "units": units,
                "price_basis": "current" if vintage >= 2020 else f"constant {vintage}",
                "u_source": p["u_source"], "file": SHEETS[vintage][0],
                "sheet": SHEETS[vintage][1].strip()})
        st = parsed.get(state)
        u_state = 100 * st["distribution_result"] / st["expenditure"] if st else float("nan")
        e1 = abs(u_state - realised_u.get(state, float("nan")))
        proj = [y for y in parsed if y > state]
        summary.append({
            "vintage": vintage, "file": SHEETS[vintage][0], "sheet": SHEETS[vintage][1].strip(),
            "data_state": state, "data_state_from_header": bool(m),
            "date_found_in_file": pub, "units": units,
            "first_projected_year": min(proj) if proj else None,
            "last_projected_year": max(proj) if proj else None,
            "n_projected_years": len(proj),
            "u_state_vintage": round(u_state, 4),
            "u_state_realised": round(float(realised_u.get(state, float("nan"))), 4),
            "E1_abs_diff_pp": round(e1, 4), "E1_pass": bool(e1 <= 0.3),
            "E2_max_abs_residual": round(max(abs(p["identity_residual"])
                                             for p in parsed.values()), 4)})
    return pd.DataFrame(long_rows), pd.DataFrame(summary)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    long, summary = extract()
    long.to_csv(OUT / "bsv_vintages_long.csv", index=False)
    summary.to_csv(OUT / "bsv_vintages_summary.csv", index=False)
    files = sorted(RAW.glob("*.xlsx"))
    pd.DataFrame([{"file": f.name, "bytes": f.stat().st_size, "sha256": sha256(f)}
                  for f in files]).to_csv(MANIFEST, index=False)
    with pd.option_context("display.width", 250, "display.max_columns", 30):
        print(summary.to_string(index=False))
    print(f"{len(long)} rows; {len(files)} raw files in manifest")


if __name__ == "__main__":
    main()
