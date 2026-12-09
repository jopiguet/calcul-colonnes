"""Extract OASI projections from Federal Council revision messages (ADR 0006).

Run from the repository root:
    python scripts/extract_revision_message_projections.py

Reads data/raw/revision_messages/*.pdf (unchanged originals, manual download) and
writes:
    data/reference/projections/revision_message_vintages_long.csv
    data/reference/projections/revision_message_vintages_summary.csv
    data/metadata/revision_messages_manifest.csv

Tables:
    PV2000  BBl 2000 1865, Tabelle 1 (current law) and Tabelle 2 (11th revision),
            1999 prices, accounts 1998
    PV2005  BBl 2006 1957, Anhangtabelle 1 (current law), 2 and 3 (11th revision parts),
            2005 prices, accounts 2004
    PV1976  BBl 1976 III 1, Tabelle 10a (9th revision as proposed, wages 4% / prices 3%),
            current prices, accounts 1975. No current-law table exists in this message.
    PV1990  BBl 1990 I 1, Anhang Tabellen 1b-4b (10th revision, reference demographic
            scenario), accounts 1988. Each table carries current law ("geltende Ordnung")
            and the proposal side by side. Tabelle 1b is economically static; 2b, 3b and 4b
            are nominal with wage/price growth 5.0(4.8)/3.0, 3.7(3.5)/2.5 and 4.1(3.9)/2.5
            per cent (before/from 2006). 4b, the middle real-wage differential, is the
            primary current-law series; the others are recorded as variants.

Text tables (2000, 2005) are parsed from `pdftotext -layout` output using their last
columns: interest or investment income, total revenue, annual change, fund, fund in %.
Hence expenditure = total revenue - change and U = change - interest; check C1: fund /
expenditure equals the printed percentage. The 1976 table is an OCR scan and is
transcribed by hand below; check C2: contributions + public + interest = total revenue
and total revenue - expenditure = change, row by row.

The 1990 tables are an OCR text layer of a scan. They were transcribed from that layer
(one unreadable cell, Tabelle 2b 1998 interest, set to the only value satisfying the
identities) and checked by C3, row by row: current-law plus revision expenditure equals
total expenditure; contributions + public + revision revenue + interest equal total
revenue; total revenue - expenditure equals the change; the change equals the difference
of year-end funds. Current law: U = contributions + public (20 % of current-law
expenditure) - current-law expenditure. Proposal: U adds the revision columns. Recourse
income (Regress) is printed with interest and is excluded from U in both (about 0.07 pp).
"""

from __future__ import annotations

import hashlib
import re
import shutil
import subprocess
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data/raw/revision_messages"
OUT = ROOT / "data/reference/projections"
MANIFEST = ROOT / "data/metadata/revision_messages_manifest.csv"
INDICATORS = ROOT / "data/reference/oasi_joint_indicators_1948_2025.csv"

TEXT_TABLES = (
    # vintage, file, table title (start marker), scenario, data state, price basis, ref
    ("PV2000", "PV2000_BBl_2000_1865_11th_revision.pdf", "AHV-Finanzhaushalt: Geltende Ordnung",
     "current law", 1998, "constant 1999", "BBl 2000 1865, Tabelle 1 (p. 2029)"),
    ("PV2000", "PV2000_BBl_2000_1865_11th_revision.pdf", "AHV-Finanzhaushalt mit 11. Revision",
     "proposal: 11th revision", 1998, "constant 1999", "BBl 2000 1865, Tabelle 2 (p. 2030)"),
    ("PV2005", "PV2005_BBl_2006_1957_11th_revision_new.pdf",
     "AHV-Finanzhaushalt geltende Ordnung", "current law", 2004, "constant 2005",
     "BBl 2006 1957, Anhangtabelle 1 (p. 2040)"),
    ("PV2005", "PV2005_BBl_2006_1957_11th_revision_new.pdf",
     "AHV-Finanzhaushalt mit 11. AHV-Revision 1. Teil", "proposal: 11th revision part 1",
     2004, "constant 2005", "BBl 2006 1957, Anhangtabelle 2 (p. 2041)"),
    ("PV2005", "PV2005_BBl_2006_1957_11th_revision_new.pdf",
     "AHV-Finanzhaushalt mit 11. AHV-Revision 1. und 2. Teil",
     "proposal: 11th revision parts 1 and 2", 2004, "constant 2005",
     "BBl 2006 1957, Anhangtabelle 3 (p. 2042)"),
)

# BBl 1976 III 1, Tabelle 10a, hand transcription of the scan:
# year, expenditure, contributions, public, interest, total revenue, annual change
PV1976_10A = (
    (1975, 8613, 6800, 1207, 437, 8444, -169), (1976, 8914, 7046, 1248, 404, 8698, -216),
    (1977, 9584, 7432, 1342, 384, 9158, -426), (1978, 10128, 8008, 1621, 365, 9994, -134),
    (1979, 10347, 8455, 1656, 363, 10474, 127), (1980, 11302, 8839, 2035, 356, 11230, -72),
    (1981, 11496, 9335, 2070, 359, 11764, 268), (1982, 12530, 9761, 2506, 357, 12624, 94),
    (1983, 12636, 10191, 2528, 367, 13086, 450), (1984, 13659, 10640, 2732, 370, 13742, 83),
    (1985, 13780, 11082, 2756, 381, 14219, 439), (1986, 14930, 11567, 2986, 381, 14934, 4),
    (1987, 15090, 12061, 3018, 387, 15466, 376),
    (1988, 16334, 12566, 3267, 382, 16215, -119),
    (1989, 16497, 13092, 3300, 384, 16776, 279),
    (1990, 17900, 13620, 3580, 371, 17571, -329),
    (1995, 22069, 16498, 4414, 199, 21111, -958),
    (2000, 29031, 19917, 5807, -342, 25382, -3649),
)

# BBl 1990 I 1, Anhang Tabellen 1b-4b, from the OCR text layer:
# year, expenditure current law, expenditure revision, expenditure total, contributions
# (current law), public (current law), revenue revision, interest and recourse,
# total revenue, annual change, fund at year end
PV1990_TABLES = {
    "1b": (
        (1988, 16631, 0, 16631, 13757, 3326, 0, 479, 17562, 931, 14415),
        (1989, 16933, 0, 16933, 13878, 3387, 0, 526, 17791, 858, 15273),
        (1990, 17149, 0, 17149, 13982, 3430, 0, 551, 17963, 814, 16087),
        (1991, 17376, 0, 17376, 14070, 3475, 0, 585, 18130, 754, 16841),
        (1992, 17568, 738, 18306, 14125, 3514, 497, 603, 18739, 433, 17274),
        (1993, 17798, 860, 18658, 14169, 3560, 523, 615, 18867, 209, 17483),
        (1994, 18037, 836, 18873, 14232, 3607, 520, 620, 18979, 106, 17589),
        (1995, 18248, 806, 19054, 14291, 3650, 515, 621, 19077, 23, 17612),
        (1996, 18528, 773, 19301, 14342, 3706, 510, 617, 19175, -126, 17486),
        (1997, 18816, 733, 19549, 14390, 3763, 505, 606, 19264, -285, 17201),
        (1998, 19115, 686, 19801, 14437, 3823, 497, 588, 19345, -456, 16745),
        (1999, 19424, 628, 20052, 14482, 3885, 486, 562, 19415, -637, 16108),
        (2000, 19744, 595, 20339, 14525, 3949, 481, 527, 19482, -857, 15251),
        (2001, 20074, 561, 20635, 14565, 4015, 475, 482, 19537, -1098, 14153),
        (2002, 20411, 531, 20942, 14602, 4082, 472, 425, 19581, -1361, 12792),
        (2003, 20757, 514, 21271, 14636, 4151, 469, 356, 19612, -1659, 11133),
        (2004, 21129, 501, 21630, 14662, 4226, 469, 273, 19630, -2000, 9133),
        (2005, 21522, 506, 22028, 14684, 4304, 472, 173, 19633, -2395, 6738),
        (2006, 21919, 516, 22435, 14697, 4384, 476, 55, 19612, -2823, 3915),
        (2007, 22345, 521, 22866, 14701, 4469, 480, -82, 19568, -3298, 617),
        (2008, 22788, 518, 23306, 14698, 4558, 482, -242, 19496, -3810, -3193),
        (2009, 23242, 516, 23758, 14689, 4648, 313, -428, 19222, -4536, -7729),
        (2010, 23685, 503, 24188, 14674, 4737, 313, -643, 19081, -5107, -12836),
    ),
    "2b": (
        (1988, 16631, 0, 16631, 13757, 3326, 0, 479, 17562, 931, 14415),
        (1989, 16933, 0, 16933, 14432, 3387, 0, 538, 18357, 1424, 15839),
        (1990, 18292, 0, 18292, 15272, 3658, 0, 575, 19505, 1213, 17053),
        (1991, 18534, 0, 18534, 16134, 3707, 0, 642, 20483, 1949, 19002),
        (1992, 20262, 850, 21112, 17005, 4052, 552, 691, 22300, 1188, 20190),
        (1993, 20527, 992, 21519, 17907, 4105, 588, 753, 23353, 1834, 22024),
        (1994, 22606, 1049, 23655, 18888, 4521, 614, 803, 24826, 1171, 23195),
        (1995, 22871, 1011, 23882, 19911, 4574, 615, 871, 25971, 2089, 25284),
        (1996, 25075, 1045, 26120, 20980, 5015, 641, 932, 27568, 1448, 26732),
        (1997, 25464, 992, 26456, 22100, 5093, 639, 1012, 28844, 2388, 29120),
        (1998, 28035, 1006, 29041, 23286, 5607, 661, 1080, 30634, 1593, 30713),
        (1999, 28489, 922, 29411, 24525, 5698, 654, 1168, 32045, 2634, 33347),
        (2000, 31459, 949, 32408, 25828, 6292, 681, 1239, 34040, 1632, 34979),
        (2001, 31985, 894, 32879, 27193, 6397, 683, 1329, 35602, 2723, 37702),
        (2002, 35243, 917, 36160, 28631, 7049, 713, 1400, 37793, 1633, 39335),
        (2003, 35840, 887, 36727, 30128, 7168, 719, 1490, 39505, 2778, 42113),
        (2004, 39582, 939, 40521, 31688, 7916, 759, 1553, 41916, 1395, 43508),
        (2005, 40318, 948, 41266, 33321, 8064, 772, 1631, 43788, 2522, 46030),
        (2006, 44569, 1049, 45618, 34950, 8914, 825, 1671, 46360, 742, 46772),
        (2007, 45435, 1059, 46494, 36641, 9087, 842, 1717, 48287, 1793, 48565),
        (2008, 50134, 1140, 51274, 38395, 10027, 893, 1714, 51029, -245, 48320),
        (2009, 51132, 1135, 52267, 40211, 10226, 738, 1713, 52888, 621, 48941),
        (2010, 56370, 1198, 57568, 42102, 11274, 790, 1648, 55814, -1754, 47187),
    ),
    "3b": (
        (1988, 16631, 0, 16631, 13757, 3326, 0, 479, 17562, 931, 14415),
        (1989, 16933, 0, 16933, 14432, 3387, 0, 538, 18357, 1424, 15839),
        (1990, 18292, 0, 18292, 15080, 3658, 0, 571, 19309, 1017, 16856),
        (1991, 18534, 0, 18534, 15737, 3707, 0, 625, 20069, 1535, 18391),
        (1992, 19910, 836, 20746, 16382, 3982, 543, 660, 21567, 821, 19212),
        (1993, 20171, 975, 21146, 17038, 4034, 577, 700, 22349, 1203, 20415),
        (1994, 21765, 1009, 22774, 17751, 4353, 596, 729, 23429, 655, 21070),
        (1995, 22019, 972, 22991, 18484, 4404, 594, 768, 24250, 1259, 22329),
        (1996, 23839, 994, 24833, 19232, 4768, 612, 794, 25406, 573, 22902),
        (1997, 24210, 943, 25153, 20009, 4842, 608, 828, 26287, 1134, 24036),
        (1998, 26124, 937, 27061, 20820, 5225, 622, 849, 27516, 455, 24491),
        (1999, 26546, 859, 27405, 21652, 5309, 614, 878, 28453, 1048, 25539),
        (2000, 28695, 864, 29559, 22517, 5739, 631, 890, 29777, 218, 25757),
        (2001, 29174, 816, 29990, 23412, 5835, 629, 907, 30783, 793, 26550),
        (2002, 31569, 821, 32390, 24336, 6314, 648, 902, 32200, -190, 26360),
        (2003, 32104, 795, 32899, 25300, 6421, 651, 900, 33272, 373, 26733),
        (2004, 34792, 825, 35617, 26285, 6958, 677, 871, 34791, -826, 25907),
        (2005, 35440, 833, 36273, 27293, 7088, 688, 838, 35907, -366, 25541),
        (2006, 38431, 904, 39335, 28269, 7686, 725, 765, 37445, -1890, 23651),
        (2007, 39178, 914, 40092, 29270, 7836, 734, 681, 38521, -1571, 22080),
        (2008, 42386, 963, 43349, 30286, 8477, 768, 551, 40082, -3267, 18813),
        (2009, 43230, 960, 44190, 31329, 8646, 608, 401, 40984, -3206, 15607),
        (2010, 46738, 993, 47731, 32389, 9348, 640, 191, 42568, -5163, 10444),
    ),
    "4b": (
        (1988, 16631, 0, 16631, 13757, 3326, 0, 479, 17562, 931, 14415),
        (1989, 16933, 0, 16933, 14432, 3387, 0, 538, 18357, 1424, 15839),
        (1990, 18292, 0, 18292, 15138, 3658, 0, 572, 19368, 1076, 16915),
        (1991, 18534, 0, 18534, 15853, 3707, 0, 630, 20190, 1656, 18571),
        (1992, 20028, 841, 20869, 16567, 4006, 545, 669, 21787, 918, 19489),
        (1993, 20290, 981, 21271, 17302, 4058, 580, 715, 22655, 1384, 20873),
        (1994, 22005, 1020, 23025, 18094, 4401, 601, 750, 23846, 821, 21694),
        (1995, 22263, 983, 23246, 18917, 4453, 600, 798, 24768, 1522, 23216),
        (1996, 24086, 1004, 25090, 19765, 4817, 619, 840, 26041, 951, 24167),
        (1997, 24461, 952, 25413, 20643, 4892, 617, 892, 27044, 1631, 25798),
        (1998, 26506, 952, 27458, 21556, 5301, 632, 934, 28423, 965, 26763),
        (1999, 26935, 871, 27806, 22510, 5387, 623, 988, 29508, 1702, 28465),
        (2000, 29353, 885, 30238, 23507, 5871, 644, 1025, 31047, 809, 29274),
        (2001, 29843, 834, 30677, 24535, 5969, 643, 1071, 32218, 1541, 30815),
        (2002, 32385, 842, 33227, 25603, 6477, 663, 1100, 33843, 616, 31431),
        (2003, 32934, 815, 33749, 26711, 6587, 668, 1137, 35103, 1354, 32785),
        (2004, 35778, 848, 36626, 27861, 7156, 695, 1150, 36862, 236, 33021),
        (2005, 36444, 856, 37300, 29043, 7289, 710, 1168, 38210, 910, 33931),
        (2006, 39746, 935, 40681, 30203, 7949, 748, 1149, 40049, -632, 33299),
        (2007, 40519, 945, 41464, 31386, 8104, 761, 1125, 41376, -88, 33211),
        (2008, 44057, 1001, 45058, 32604, 8811, 798, 1057, 43270, -1788, 31423),
        (2009, 44935, 998, 45933, 33858, 8987, 641, 978, 44464, -1469, 29954),
        (2010, 48949, 1040, 49989, 35148, 9790, 677, 837, 46452, -3537, 26417),
    ),
}
PV1990_META = {
    # table: (current-law scenario, proposal scenario, price basis)
    "4b": ("current law", "proposal: 10th revision", "current, wages 4.1/3.9 prices 2.5"),
    "2b": ("current law: variant wages 5.0/4.8 prices 3.0",
           "proposal: 10th revision, variant wages 5.0/4.8 prices 3.0",
           "current, wages 5.0/4.8 prices 3.0"),
    "3b": ("current law: variant wages 3.7/3.5 prices 2.5",
           "proposal: 10th revision, variant wages 3.7/3.5 prices 2.5",
           "current, wages 3.7/3.5 prices 2.5"),
    "1b": ("current law: static after 1988", "proposal: 10th revision, static after 1988",
           "1989 level, no wage or price growth"),
}
PV1990_FILE = "PV1990_BBl_1990_I_1_10th_revision.pdf"
PV1990_STATE = 1988

TOKEN = re.compile(r"\s{2,}")


def num(tok: str) -> float:
    t = tok.replace("_", "").replace("–", "-").replace(" ", "").replace("'", "")
    return float(t)


def pdf_text(path: Path) -> list[str]:
    if shutil.which("pdftotext") is None:
        raise RuntimeError("pdftotext not found: install poppler-utils "
                           "(apt install poppler-utils / brew install poppler)")
    out = subprocess.run(["pdftotext", "-layout", str(path), "-"], check=True,
                         capture_output=True, text=True).stdout
    return out.splitlines()


def parse_text_table(lines: list[str], title: str) -> list[dict]:
    start = next(i for i, ln in enumerate(lines) if ln.strip().startswith(title))
    rows, seen = [], False
    for ln in lines[start + 1:start + 60]:
        s = ln.strip()
        if not re.match(r"^(19|20)\d{2}\s", s):
            if seen and s.startswith("Annahmen"):
                break
            continue
        seen = True
        toks = [t for t in TOKEN.split(s) if t]
        year = int(toks[0])
        vals = [num(t) for t in toks[1:]]
        interest, total, change, fund, pct = vals[-5:]
        exp = total - change
        rows.append({"year": year, "expenditure": exp, "revenue_ex_investment": total - interest,
                     "distribution_result": change - interest, "interest": interest,
                     "fund": fund, "fund_pct_printed": pct,
                     "check_abs_pp": abs(100 * fund / exp - pct)})
    return rows


def pv1990_rows() -> list[dict]:
    rows = []
    for table in ("4b", "2b", "3b", "1b"):
        cur, prop, price = PV1990_META[table]
        prev_fund = None
        for y, ec, er, et, b, o, rr, z, tot, ch, f in PV1990_TABLES[table]:
            resid = (abs(ec + er - et) + abs(b + o + rr + z - tot) + abs(tot - et - ch)
                     + (abs(f - prev_fund - ch) if prev_fund is not None else 0))
            prev_fund = f
            base = {"vintage": "PV1990", "data_state": PV1990_STATE, "price_basis": price,
                    "source_ref": f"BBl 1990 I 1, Anhang Tabelle {table} (OCR text layer)",
                    "file": PV1990_FILE, "check": "C3 expenditure, revenue, change and fund "
                    "identities", "check_residual": float(resid), "year": y,
                    "interest": float(z), "fund_pct_printed": float("nan")}
            rows.append({**base, "scenario": cur, "expenditure": float(ec),
                         "revenue_ex_investment": float(b + o),
                         "distribution_result": float(b + o - ec), "fund": float("nan")})
            rows.append({**base, "scenario": prop, "expenditure": float(et),
                         "revenue_ex_investment": float(b + o + rr),
                         "distribution_result": float(b + o + rr - et), "fund": float(f)})
    return rows


def extract() -> tuple[pd.DataFrame, pd.DataFrame]:
    real = pd.read_csv(INDICATORS).set_index("year")
    real_u = 100 * real["distribution_result_mio_chf"] / real["expenditure_mio_chf"]
    long_rows, summary = [], []
    cache: dict[str, list[str]] = {}
    for vintage, fname, title, scen, state, price, ref in TEXT_TABLES:
        lines = cache.setdefault(fname, pdf_text(RAW / fname))
        for r in parse_text_table(lines, title):
            long_rows.append({"vintage": vintage, "scenario": scen, "data_state": state,
                              "price_basis": price, "source_ref": ref, "file": fname,
                              "check": "C1 fund/expenditure vs printed %",
                              "check_residual": round(r.pop("check_abs_pp"), 4), **r})
    for y, exp, contrib, public, interest, total, change in PV1976_10A:
        long_rows.append({"vintage": "PV1976", "scenario": "proposal: 9th revision",
                          "data_state": 1975, "price_basis": "current",
                          "source_ref": "BBl 1976 III 1, Tabelle 10a (scan, hand transcription)",
                          "file": "PV1976_BBl_1976_III_1_9th_revision.pdf",
                          "check": "C2 components and change identities",
                          "check_residual": abs(contrib + public + interest - total)
                          + abs(total - exp - change),
                          "year": y, "expenditure": float(exp),
                          "revenue_ex_investment": float(contrib + public),
                          "distribution_result": float(change - interest),
                          "interest": float(interest), "fund": float("nan"),
                          "fund_pct_printed": float("nan")})
    long_rows += pv1990_rows()
    long = pd.DataFrame(long_rows)
    long["horizon"] = long["year"] - long["data_state"]
    long["kind"] = long["horizon"].map(lambda h: "projection" if h > 0 else "history")
    long["u_pct_of_expenditure"] = 100 * long["distribution_result"] / long["expenditure"]
    for (v, scen), g in long.groupby(["vintage", "scenario"], sort=False):
        st = g[g["year"] == g["data_state"]]
        u_state = float(st["u_pct_of_expenditure"].iloc[0]) if len(st) else float("nan")
        state = int(g["data_state"].iloc[0])
        summary.append({"vintage": v, "scenario": scen, "data_state": state,
                        "n_projected_years": int((g["kind"] == "projection").sum()),
                        "last_year": int(g["year"].max()),
                        "u_state_vintage": round(u_state, 4),
                        "u_state_realised": round(float(real_u.get(state)), 4),
                        "E1_abs_diff_pp": round(abs(u_state - real_u.get(state)), 4),
                        "max_check_residual": round(g["check_residual"].max(), 4)})
    return long.round(6), pd.DataFrame(summary)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    long, summary = extract()
    long.to_csv(OUT / "revision_message_vintages_long.csv", index=False)
    summary.to_csv(OUT / "revision_message_vintages_summary.csv", index=False)
    pd.DataFrame([{"file": f.name, "bytes": f.stat().st_size,
                   "sha256": hashlib.sha256(f.read_bytes()).hexdigest()}
                  for f in sorted(RAW.glob("*.pdf"))]).to_csv(MANIFEST, index=False)
    with pd.option_context("display.width", 200):
        print(summary.to_string(index=False))


if __name__ == "__main__":
    main()
