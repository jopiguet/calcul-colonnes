"""Download the archived BSV projection vintages of OASI finances (C1c, ADR 0006).

Run locally from the repository root (the analysis workspace cannot reach bsv.admin.ch):
    python scripts/download_bsv_projection_vintages.py

Saves the files unchanged to data/raw/bsv_projection_vintages/ and writes
data/metadata/bsv_projection_vintages_manifest.csv (file, URL, bytes, SHA-256,
download time). Files that already exist are skipped unless --force is given.

Source page: https://www.bsv.admin.ch/de/finanzen-ahv (archive "Finanzperspektiven der
AHV YYYY"). Vintages 2008-2019 exist at current prices only; 2020-2026 at constant and
current prices. Both are downloaded where available.
"""

from __future__ import annotations

import csv
import hashlib
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data/raw/bsv_projection_vintages"
MANIFEST = ROOT / "data/metadata/bsv_projection_vintages_manifest.csv"
BASE = "https://www.bsv.admin.ch/dam/de/sd-web/"
USER_AGENT = "oasi-sustainability research downloader (+https://github.com/)"

# (local file name, path below BASE) as listed on the source page on 2026-12-03
FILES: tuple[tuple[str, str], ...] = (
    ("FP_AHV_2026_geltende_Ordnung_real.xlsx",
     "op2mTMWV0HCj/Finanzperspektiven%20der%20AHV%20gem%C3%A4ss%20geltender%20Ordnung.xlsx"),
    ("FP_AHV_2026_geltende_Ordnung_NOM.xlsx",
     "V9aGi-NFmNDg/Finanzperspektiven%20der%20AHV%20gem%C3%A4ss%20geltender%20Ordnung%20NOM.xlsx"),
    ("FP_AHV_2026_13_Altersrente_real.xlsx",
     "jnnnev0Cvqna/Finanzperspektiven%20der%20AHV%20gem%C3%A4ss%20Finanzierung%20der%2013.%20Altersrente.xlsx"),
    ("FP_AHV_2026_13_Altersrente_NOM.xlsx",
     "NH3IbXMK41PK/Finanzperspektiven%20der%20AHV%20gem%C3%A4ss%20Finanzierung%20der%2013.%20Altersrente%20NOM.xlsx"),
    ("FP_AHV_2025_real.xlsx", "bM2sHzjl-d9-/Finanzperspektiven%20der%20AHV%202025.xlsx"),
    ("FP_AHV_2025_NOM.xlsx", "m2yLgBJxIRtv/Finanzperspektiven%20der%20AHV%202025_NOM.xlsx"),
    ("FP_AHV_2024_real.xlsx", "Mgb4OmwOhh68/Finanzperspektiven%20der%20AHV%202024.xlsx"),
    ("FP_AHV_2024_NOM.xlsx",
     "56wbPmYqYhwm/Prospettive%20finanziarie%20dell'%20AVS%202024_NOM.xlsx"),
    ("FP_AHV_2023_real.xlsx", "DjRFcgUjgfDO/Finanzperspektiven%20der%20AHV%202023.xlsx"),
    ("FP_AHV_2023_NOM.xlsx", "C25QCbP6Dihi/Finanzperspektiven%20der%20AHV%202023_NOM.xlsx"),
    ("FP_AHV_2022_real.xlsx", "E2yAuqAuxj4-/Finanzperspektiven%20der%20AHV%202022.xlsx"),
    ("FP_AHV_2022_NOM.xlsx", "5-zgzIGzTzVI/Finanzperspektiven%20der%20AHV%202022_NOM.xlsx"),
    ("FP_AHV_2021_real.xlsx", "GIwmImVXfAPF/Finanzperspektiven%20der%20AHV%202021.xlsx"),
    ("FP_AHV_2021_NOM.xlsx", "gAAdXKqHgbNy/Finanzperspektiven%20der%20AHV%202021_NOM.xlsx"),
    ("FP_AHV_2020_real.xlsx", "C0qOjpLwEKJ-/Finanzperspektiven%20der%20AHV%202020.xlsx"),
    ("FP_AHV_2020_NOM.xlsx", "9HPoXzKjSPMX/Finanzperspektiven%20der%20AHV%202020_NOM.xlsx"),
    ("FP_AHV_2019_NOM.xlsx", "NCddWTyqxRC5/Finanzperspektiven%20der%20AHV%202019.xlsx"),
    ("FP_AHV_2018_NOM.xlsx", "Jb1Nxar53JLb/Finanzperspektiven%20der%20AHV%202018.xlsx"),
    ("FP_AHV_2017_NOM.xlsx", "6QkdtvlMTrgv/Finanzperspektiven%20der%20AHV%202017.xlsx"),
    ("FP_AHV_2016_NOM.xlsx", "AL8IL-Klvxbs/Finanzperspektiven%20der%20AHV%202016.xlsx"),
    ("FP_AHV_2015_NOM.xlsx", "MUTjwUUC2Afb/Finanzperspektiven%20der%20AHV%202015.xlsx"),
    ("FP_AHV_2014_NOM.xlsx", "ymmdGzzDmsW5/Finanzperspektiven%20der%20AHV%202014.xlsx"),
    ("FP_AHV_2013_NOM.xlsx", "uo-wJN7h2xuV/Finanzperspektiven%20der%20AHV%202013.xlsx"),
    ("FP_AHV_2012_NOM.xlsx", "S1XYkImONzx7/Finanzperspektiven%20der%20AHV%202012.xlsx"),
    ("FP_AHV_2011_NOM.xlsx", "EpKenW1VIAro/Finanzperspektiven%20der%20AHV%202011.xlsx"),
    ("FP_AHV_2010_NOM.xlsx", "kM0qPTZPrHUh/Finanzperspektiven%20der%20AHV%202010.xlsx"),
    ("FP_AHV_2009_NOM.xlsx", "uWvDxVqDrpW7/Finanzperspektiven%20der%20AHV%202009.xlsx"),
    ("FP_AHV_2008_NOM.xlsx", "hZge80pWVgqx/Finanzperspektiven%20der%20AHV%202008.xlsx"),
)


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 16), b""):
            h.update(chunk)
    return h.hexdigest()


def main(argv: list[str]) -> int:
    force = "--force" in argv
    RAW.mkdir(parents=True, exist_ok=True)
    rows, failed = [], []
    for name, path in FILES:
        target, url = RAW / name, BASE + path
        if force or not target.exists():
            try:
                req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
                with urllib.request.urlopen(req, timeout=60) as r:
                    data = r.read()
                if not data.startswith(b"PK"):
                    raise ValueError("response is not an XLSX (zip) file")
                target.write_bytes(data)
                print(f"ok    {name} ({len(data):,} bytes)")
                time.sleep(1)
            except Exception as exc:  # report and continue
                failed.append(name)
                print(f"FAIL  {name}: {exc}")
                continue
        else:
            print(f"skip  {name} (exists)")
        rows.append({"file": name, "url": url, "bytes": target.stat().st_size,
                     "sha256": sha256(target),
                     "downloaded_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ",
                                                     time.gmtime(target.stat().st_mtime))})
    with MANIFEST.open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["file", "url", "bytes", "sha256", "downloaded_utc"])
        w.writeheader()
        w.writerows(rows)
    print(f"\n{len(rows)} files in {RAW}; manifest {MANIFEST.name}; {len(failed)} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
