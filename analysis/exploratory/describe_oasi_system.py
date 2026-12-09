"""Descriptive view of OASI contributors, pensioners and parameters (v0.12.0).

Run from the repository root:
    python analysis/exploratory/describe_oasi_system.py

Writes docs/research/figures/system_*.png. Descriptive only: counts are as
published by BSV (B02, R01/R02); pensions are not persons; contributors include
years whose precision suggests estimates (break register OB03).
"""

from __future__ import annotations

import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import _style as st  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
SERIES = ROOT / "data/reference/oasi_system/oasi_system_series_long.csv"
UNDER65 = ROOT / "data/reference/oasi_system/old_age_pensions_ch_under_65_derived.csv"
EVENTS = ROOT / "data/metadata/events.csv"
FIGURES = ROOT / "docs/research/figures"


def wide() -> pd.DataFrame:
    s = pd.read_csv(SERIES, keep_default_na=False)
    s = s[s["value_flag"] == ""]
    return s.pivot(index="year", columns="series_id", values="value").astype(float)


def main() -> None:
    st.apply()
    c1, c2, c3 = st.SERIES[:3]
    w = wide().loc[:2025]

    fig, ax = st.plt.subplots()
    contrib = w["contributors_thousands"].dropna() / 1000
    old_age = w["old_age_pensions_beneficiaries"].dropna() / 1e6
    ax.plot(contrib.index, contrib.to_numpy(), color=c1, marker="o", markersize=3,
            label="Contributors (B02)")
    ax.plot(old_age.index, old_age.to_numpy(), color=c2, marker="o", markersize=3,
            label="Old-age pension beneficiaries (B02)")
    ax.set(title="OASI contributors and old-age pension beneficiaries, 1948–2025",
           ylabel="Million")
    ax.legend(loc="upper left")
    st.note(ax, "Markers show published years; gaps are '…' (not available) in the source. "
                "Beneficiaries include residents abroad.")
    st.save(fig, FIGURES / "system_contributors_beneficiaries.png")

    fig, ax = st.plt.subplots()
    ratio = (100 * w["old_age_pensions_beneficiaries"]
             / (1000 * w["contributors_thousands"])).dropna()
    ax.plot(ratio.index, ratio.to_numpy(), color=c1, marker="o", markersize=3)
    st.label_end(ax, ratio.index[-1], ratio.iloc[-1], f"{ratio.iloc[-1]:.1f}", c1)
    events = pd.read_csv(EVENTS, keep_default_na=False)
    for _, e in events[(events["event_type"] == "retirement_age")
                       & (events["derived"].astype(str) == "True")].iterrows():
        year = int(e["event_date"][:4])
        if year <= 2025:
            ax.axvline(year, color=st.MUTED, linewidth=0.7, linestyle=":")
    ax.set(title="Old-age pension beneficiaries per 100 contributors",
           ylabel="Beneficiaries per 100 contributors", ylim=(0, None))
    st.note(ax, "Dotted: changes in women's reference age (B03). A ratio of published counts, "
                "not a dependency or financing ratio.")
    st.save(fig, FIGURES / "system_beneficiaries_per_contributor.png")

    u = pd.read_csv(UNDER65)
    u = u[(u["Beobachtungseinheit"] == "Anzahl Renten")
          & (u["Staatsangehörigkeit (Kategorie)"] == "Staatsangehörigkeit - Total")]
    p = u.pivot(index="Jahr", columns="Geschlecht", values="value_under_65") / 1000
    fig, ax = st.plt.subplots()
    for col, label, color in (("Frau", "Women", c1), ("Mann", "Men", c2)):
        ax.plot(p.index, p[col].to_numpy(), color=color, marker="o", markersize=3, label=label)
        st.label_end(ax, p.index[-1], p[col].iloc[-1], f"{p[col].iloc[-1]:.1f}", color)
    for year in (2005, 2025):
        ax.axvline(year, color=st.MUTED, linewidth=0.7, linestyle=":")
    ax.set(title="Old-age pensions in Switzerland paid to persons under 65, 2001–2025",
           ylabel="Thousand pensions", ylim=(0, None), xlim=(2000, 2027.5))
    ax.legend(loc="upper right")
    st.note(ax, "R01 (all ages) minus R02 (ages 65+). Dotted: women's reference age "
                "63→64 (2005) and 64→64.25 (2025).")
    st.save(fig, FIGURES / "system_old_age_pensions_under_65.png")


if __name__ == "__main__":
    main()
