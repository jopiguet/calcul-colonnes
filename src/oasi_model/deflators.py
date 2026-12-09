"""Price and scale indices for expressing nominal OASI accounts in other units.

Three deflators are offered side by side. None is the "correct" one: each answers
a different question, and the choice belongs to a research question, not to this
module (ADR 0002).

* ``cpi``: consumer prices (E04, published 1914-06 base, annual average).
  Purchasing power of a franc for consumers.
* ``wages``: nominal wage index (E03, 1939 = 100, total, from 1942).
  Amounts relative to the general level of earnings.
* ``gdp``: implicit GDP deflator chained from E01 nominal and real annual changes
  (1948 = 100). Prices of all domestic output; before 1995 rests on BFS
  retropolation (macro break register MB04).

Indices are never extended beyond their published coverage. Values outside it
are NaN; nothing is interpolated or extrapolated.
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd

MACRO = Path("data/reference/macro")
DEFLATORS = ("cpi", "wages", "gdp")


def cpi_index(macro: Path = MACRO) -> pd.Series:
    """E04 annual CPI on the June-1914 base, as published (no splicing)."""
    e04 = pd.read_csv(macro / "e04_cpi_annual_all_bases_long.csv")
    s = e04[e04["index_base"] == "1914-06"].set_index("year")["index_value"]
    return s.sort_index().rename("cpi")


def wage_index(macro: Path = MACRO) -> pd.Series:
    """E03 nominal wage index, both sexes, 1939 = 100."""
    e03 = pd.read_csv(macro / "e03_wages_cpi_long.csv")
    s = e03[(e03["sex"] == "total") & (e03["wage_type"] == "nominal")]
    return s.set_index("year")["wage_index_1939_100"].astype(float).sort_index().rename("wages")


def chain_index(nominal_change_pct: pd.Series, real_change_pct: pd.Series,
                base_year: int) -> pd.Series:
    """Chain an implicit price index from nominal and real annual % changes.

    ``P(t) = P(t-1) * (1 + n_t) / (1 + r_t)`` with ``P(base_year) = 100``. Years
    before the base or after a missing change are NaN.
    """
    years = nominal_change_pct.index.union(real_change_pct.index).sort_values()
    out = pd.Series(np.nan, index=years, dtype=float)
    out.loc[base_year] = 100.0
    for year in years[years > base_year]:
        prev = out.get(year - 1, np.nan)
        n, r = nominal_change_pct.get(year, np.nan), real_change_pct.get(year, np.nan)
        out.loc[year] = prev * (1 + n / 100) / (1 + r / 100)
    return out


def gdp_deflator(macro: Path = MACRO) -> pd.Series:
    """Implicit GDP deflator, 1948 = 100, chained from E01 published changes."""
    e01 = pd.read_csv(macro / "e01_gdp_long_series.csv").set_index("year")
    return chain_index(e01["gdp_current_prices_change_pct"],
                       e01["gdp_prices_of_preceding_year_change_pct"], 1948).rename("gdp")


def nominal_gdp(macro: Path = MACRO) -> pd.Series:
    e01 = pd.read_csv(macro / "e01_gdp_long_series.csv").set_index("year")
    return e01["gdp_current_prices_mio_chf"].rename("gdp_nominal_mio_chf")


def indices(macro: Path = MACRO) -> pd.DataFrame:
    return pd.concat([cpi_index(macro), wage_index(macro), gdp_deflator(macro)], axis=1)


def rebase(index: pd.Series, base_year: int) -> pd.Series:
    if base_year not in index.index or pd.isna(index.loc[base_year]):
        raise ValueError(f"{index.name}: base year {base_year} not covered")
    return 100 * index / index.loc[base_year]


def deflate(nominal: pd.Series, index: pd.Series, base_year: int) -> pd.Series:
    """Express nominal values in base-year units of ``index`` (NaN outside coverage)."""
    rebased = rebase(index, base_year).reindex(nominal.index)
    return nominal * 100 / rebased
