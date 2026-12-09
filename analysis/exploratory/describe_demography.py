"""Descriptive analysis of the BFS demographic observations (D01–D04).

Run from the repository root:
    python analysis/exploratory/describe_demography.py

Writes:
    data/reference/demographic/derived_age_structure_d01.csv
    docs/research/figures/demography_*.png

Age thresholds are researcher choices, not model commitments. The derived file
reports population shares for every upper threshold from 60 to 67 so that no
single convention (for example a statutory retirement age) is built in.
No link to OASI revenue or expenditure is drawn here.
"""

from __future__ import annotations

import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(ROOT / "src"))
import _style as st  # noqa: E402

from oasi_model import demography as dm  # noqa: E402

DATA = ROOT / "data/reference/demographic"
FIGURES = ROOT / "docs/research/figures"
THRESHOLDS = range(60, 68)
D04_BREAK_YEARS = (1990, 2000, 2010)


def age_structure(d01: pd.DataFrame) -> pd.DataFrame:
    total = d01[(d01["sex"] == "total") & (d01["age_kind"] == "total")].set_index("year")[
        "population"].astype(float)
    out = pd.DataFrame({"year": total.index, "population_total": total.to_numpy()})
    under20 = dm.population_by_age_band(d01, [(0, 19)]).set_index("year")["0-19"]
    out["share_under_20_pct"] = (100 * under20 / total).to_numpy()
    for t in THRESHOLDS:
        band = dm.population_by_age_band(d01, [(t, None)]).set_index("year")[f"{t}+"]
        out[f"share_{t}_plus_pct"] = (100 * band / total).to_numpy()
        working = dm.population_by_age_band(d01, [(20, t - 1)]).set_index("year")[f"20-{t - 1}"]
        out[f"ratio_{t}_plus_to_20_{t - 1}"] = (band / working).to_numpy()
    out["source_regime"] = out["year"].map(dm.d01_source_regime)
    return out


def regime_bands(ax: st.plt.Axes) -> None:
    for start, end, regime in dm.D01_SOURCE_REGIMES:
        if regime == "ESPOP":
            ax.axvspan(start - 0.5, end + 0.5, color=st.BAND, zorder=0)
            ax.text((start + end) / 2, 1.0, "ESPOP", transform=ax.get_xaxis_transform(),
                    ha="center", va="bottom", fontsize=8, color=st.MUTED)
    ax.text(1920, 1.0, "census-based estimates", transform=ax.get_xaxis_transform(),
            ha="center", va="bottom", fontsize=8, color=st.MUTED)
    ax.text(2018, 1.0, "STATPOP", transform=ax.get_xaxis_transform(),
            ha="center", va="bottom", fontsize=8, color=st.MUTED)


def figures(d01: pd.DataFrame, ages: pd.DataFrame, d02: pd.DataFrame, d03: pd.DataFrame,
            d04h: pd.DataFrame) -> None:
    st.apply()
    c1, c2, c3 = st.SERIES[:3]

    fig, ax = st.plt.subplots()
    regime_bands(ax)
    ax.plot(ages["year"], ages["population_total"] / 1e6, color=c1)
    for y in D04_BREAK_YEARS:
        ax.axvline(y + 0.5, color=st.MUTED, linewidth=0.7, linestyle=":")
    ax.set(ylabel="Million persons, 31 December", xlim=(1858, 2027))
    ax.set_title("Permanent resident population, 1860–2025 (D01)", pad=16)
    st.note(ax, "Shading: source regime per BFS metadata. Dotted: D04 year-end "
                "stock discontinuities 1990/91, 2000/01, 2010/11 (break register B004).")
    st.save(fig, FIGURES / "demography_population_total.png")

    fig, ax = st.plt.subplots()
    regime_bands(ax)
    lo = ages[[f"share_{t}_plus_pct" for t in THRESHOLDS]].min(axis=1)
    hi = ages[[f"share_{t}_plus_pct" for t in THRESHOLDS]].max(axis=1)
    ax.fill_between(ages["year"], lo, hi, color=c2, alpha=0.18, linewidth=0,
                    label="Aged ≥ T, T from 60 to 67")
    ax.plot(ages["year"], ages["share_65_plus_pct"], color=c2, label="Aged 65+")
    ax.plot(ages["year"], ages["share_under_20_pct"], color=c1, label="Aged under 20")
    last = ages.iloc[-1]
    for col, color, dy in (("share_65_plus_pct", c2, -8), ("share_under_20_pct", c1, 8)):
        ax.plot([last["year"]], [last[col]], marker="o", markersize=5, color=color)
        ax.annotate(f"{last[col]:.1f}%", (last["year"], last[col]), xytext=(6, dy),
                    textcoords="offset points", va="center", fontsize=9, color=st.TEXT)
    ax.set(ylabel="% of resident population", xlim=(1858, 2032), ylim=(0, 50))
    ax.set_title("Age structure and sensitivity to the upper age threshold", pad=16)
    ax.legend(loc="upper right")
    st.note(ax, "Band shows the range of the older-age share across thresholds 60–67; "
                "thresholds are descriptive choices, not model commitments.")
    st.save(fig, FIGURES / "demography_age_structure.png")

    w3 = d03.pivot(index="year", columns="indicator", values="value")
    fig, ax = st.plt.subplots()
    for col, label, color in (
        ("Life expectancy at 65 - Female", "Women", c1),
        ("Life expectancy at 65 - Male", "Men", c2),
    ):
        s = w3[col].dropna()
        ax.plot(s.index, s.to_numpy(), color=color, label=label)
        st.label_end(ax, s.index[-1], s.iloc[-1], f"{label} {s.iloc[-1]:.1f}", color)
    ax.set(title="Life expectancy at age 65 (D03)", ylabel="Years",
           xlim=(None, w3.index.max() + 12))
    ax.legend(loc="upper left")
    st.note(ax, "Period life expectancy as published; definition and method changes "
                "over the series are not yet documented.")
    st.save(fig, FIGURES / "demography_life_expectancy_65.png")

    w2 = d02.pivot(index="year", columns="indicator", values="value")
    fig, ax = st.plt.subplots()
    tfr = w2["Total fertility rate"].dropna()
    ax.plot(tfr.index, tfr.to_numpy(), color=c1)
    st.label_end(ax, tfr.index[-1], tfr.iloc[-1], f"{tfr.iloc[-1]:.2f}", c1)
    ax.set(title="Total fertility rate (D02)", ylabel="Children per woman (as labelled)",
           ylim=(0, None))
    st.note(ax, f"Published {int(tfr.index.min())}–{int(tfr.index.max())}. "
                "Unit inferred from label; confirm against BFS definition.")
    st.save(fig, FIGURES / "demography_total_fertility_rate.png")

    top = d04h[(d04h["citizenship"] == "total") & (d04h["sex"] == "total")].set_index("year")
    fig, ax = st.plt.subplots()
    ax.axhline(0, color=st.MUTED, linewidth=0.8)
    births = w2["Live births - Total"].loc[1900:]
    deaths = w3["Deaths - Total"].loc[1900:]
    ax.plot(births.index, births / 1000, color=c1, label="Live births (D02)")
    ax.plot(deaths.index, deaths / 1000, color=c2, label="Deaths (D03)")
    ax.plot(top.index, top["net_migration"] / 1000, color=c3,
            label="Net migration incl. change of population type (D04)")
    ax.set(title="Births, deaths and net migration", ylabel="Thousand persons")
    ax.legend(loc="upper left")
    st.note(ax, "Net migration available from 1971; gross flows only from 1981 (B005). "
                "D02 1931 annual births inconsistent with months (B008).")
    st.save(fig, FIGURES / "demography_births_deaths_migration.png")

    fig, ax = st.plt.subplots(figsize=(8, 6))
    for year, color in ((1950, c1), (2025, c2)):
        snap = d01[(d01["year"] == year) & (d01["age_kind"] != "total")]
        total = snap[snap["sex"] == "total"]["population"].sum()
        for sex, sign in (("male", -1), ("female", 1)):
            s = snap[snap["sex"] == sex].sort_values("age")
            ax.step(sign * 100 * s["population"].astype(float) / total, s["age"],
                    where="mid", color=color, linewidth=1.6,
                    label=str(year) if sex == "male" else None)
    ax.axvline(0, color=st.MUTED, linewidth=0.8)
    ax.set(title="Age distribution by sex, 1950 and 2025 (D01)",
           xlabel="% of total population   ← men | women →", ylabel="Age (99 = 99+)")
    ax.grid(axis="x", color=st.GRID)
    ticks = [-1.0, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1.0]
    ax.set_xticks(ticks)
    ax.set_xticklabels([f"{abs(t):g}" for t in ticks])
    ax.legend(loc="upper right")
    st.save(fig, FIGURES / "demography_age_distribution_1950_2025.png")


def main() -> None:
    d01 = dm.load_d01(DATA)
    d02 = dm.load_vital("D02", DATA)
    d03 = dm.load_vital("D03", DATA)
    d04h = pd.read_csv(DATA / "d04_balance_age_total_harmonised.csv")
    ages = age_structure(d01)
    ages.round(6).to_csv(DATA / "derived_age_structure_d01.csv", index=False)
    figures(d01, ages, d02, d03, d04h)
    for y in (1860, 1900, 1948, 1975, 2000, 2025):
        r = ages[ages.year == y].iloc[0]
        print(y, f"pop {r.population_total/1e6:.2f}m  <20 {r.share_under_20_pct:.1f}%  "
                 f"65+ {r.share_65_plus_pct:.1f}%  60+..67+ "
                 f"{r.share_67_plus_pct:.1f}-{r.share_60_plus_pct:.1f}%  "
                 f"65+/20-64 {r['ratio_65_plus_to_20_64']:.3f}")


if __name__ == "__main__":
    main()
