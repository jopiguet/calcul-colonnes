"""Harmonisation and consistency checks for the BFS PXWeb demographic tables.

This module turns the source-labelled long CSVs in ``data/reference/demographic``
into typed, tidy frames and evaluates internal and cross-table relationships.

Design rules (see ``docs/research/demographic-harmonisation-and-consistency.md``):

* Source values are never overwritten. Where a published value is known not to
  be an observation (for example a gross migration flow published as ``0`` in a
  period for which only net migration exists), the source value is kept and a
  separate ``value_harmonised`` column carries ``NaN`` together with a
  ``quality_flag``.
* Identities are *evaluated*, not imposed. Every check returns its residuals.
* Aggregation (age bands) is an explicit researcher choice, passed in by the
  caller. No default threshold such as a statutory retirement age is assumed.
"""

from __future__ import annotations

import re
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pandas as pd

DEFAULT_DIR = Path("data/reference/demographic")

SEX_CODES = {"Sex - total": "total", "Male": "male", "Female": "female"}
CITIZENSHIP_CODES = {
    "Citizenship (category) - total": "total",
    "Switzerland": "swiss",
    "Foreign country": "foreign",
}
D04_COMPONENT_CODES = {
    "Population on 1 January": "population_1jan",
    "Live birth": "births",
    "Death": "deaths",
    "Natural change": "natural_change",
    "Immigration incl. change of population type": "immigration",
    "Emigration": "emigration",
    "Net migration incl. change of population type": "net_migration",
    "Change of population type": "change_of_population_type",
    "Acquisition of Swiss citizenship": "citizenship_acquisition",
    "Gender change in the civil register (entry)": "gender_change_entry",
    "Gender change in the civil register (exit)": "gender_change_exit",
    "Statistical adjustment": "statistical_adjustment",
    "Population on 31 December": "population_31dec",
    "Population change": "population_change",
}

# D01 population source regimes, as stated in BFS table metadata
# (see data/metadata/macro_demographic_source_register.csv, row D01).
D01_SOURCE_REGIMES: tuple[tuple[int, int, str], ...] = (
    (1860, 1980, "census_based_estimate"),
    (1981, 2010, "ESPOP"),
    (2011, 9999, "STATPOP"),
)

# Years for which D04 publishes gross immigration/emigration as 0 although net
# migration is non-zero. Established empirically in v0.10.0 (see
# data/metadata/demographic_breaks.csv, B005). Detection is recomputed by
# ``flag_d04_unavailable_gross_migration``; this constant documents the result.
D04_GROSS_MIGRATION_UNAVAILABLE = range(1971, 1981)


@dataclass(frozen=True, slots=True)
class AgeLabel:
    """Parsed PXWeb age label."""

    kind: str  # "total", "single", "open_upper" or "unknown"
    age: int | None


_AGE_RE = re.compile(r"^(\d+) years?( or older)?$")


def parse_age_label(label: str) -> AgeLabel:
    """Parse a BFS PXWeb English age label.

    >>> parse_age_label("1 year")
    AgeLabel(kind='single', age=1)
    >>> parse_age_label("99 years or older")
    AgeLabel(kind='open_upper', age=99)
    """
    if label == "Age - total":
        return AgeLabel("total", None)
    if label == "No indication":
        return AgeLabel("unknown", None)
    match = _AGE_RE.match(label)
    if match is None:
        raise ValueError(f"unrecognised age label: {label!r}")
    kind = "open_upper" if match.group(2) else "single"
    return AgeLabel(kind, int(match.group(1)))


def _attach_age(frame: pd.DataFrame, column: str = "Alter") -> pd.DataFrame:
    parsed = {label: parse_age_label(label) for label in frame[column].unique()}
    frame["age_label"] = frame[column]
    frame["age_kind"] = frame[column].map(lambda x: parsed[x].kind)
    frame["age"] = frame[column].map(lambda x: parsed[x].age).astype("Int64")
    return frame


def d01_source_regime(year: int) -> str:
    for start, end, regime in D01_SOURCE_REGIMES:
        if start <= year <= end:
            return regime
    raise ValueError(f"year outside D01 regimes: {year}")


def load_d01(directory: Path = DEFAULT_DIR) -> pd.DataFrame:
    """Permanent resident population on 31 December by sex and age (D01)."""
    raw = pd.read_csv(directory / "d01_long.csv")
    frame = pd.DataFrame(
        {
            "source_id": raw["source_id"],
            "year": raw["Jahr"].astype(int),
            "sex": raw["Geschlecht"].map(SEX_CODES),
            "Alter": raw["Alter"],
            "population": raw["value"].astype("Int64"),
        }
    )
    if frame["sex"].isna().any():
        raise ValueError("unmapped D01 sex label")
    frame = _attach_age(frame).drop(columns="Alter")
    frame["source_regime"] = frame["year"].map(d01_source_regime)
    return frame


def load_d04(directory: Path = DEFAULT_DIR) -> pd.DataFrame:
    """Demographic balance by citizenship, sex, age and component (D04).

    Adds ``value_harmonised`` and ``quality_flag``; ``value`` is the source value.
    """
    raw = pd.read_csv(directory / "d04_long.csv.gz")
    frame = pd.DataFrame(
        {
            "source_id": raw["source_id"],
            "year": raw["Jahr"].astype(int),
            "citizenship": raw["Staatsangehörigkeit (Kategorie)"].map(CITIZENSHIP_CODES),
            "sex": raw["Geschlecht"].map(SEX_CODES),
            "Alter": raw["Alter"],
            "component": raw["Demografische Komponente"].map(D04_COMPONENT_CODES),
            "value": raw["value"].astype(float),
        }
    )
    for column in ("citizenship", "sex", "component"):
        if frame[column].isna().any():
            raise ValueError(f"unmapped D04 {column} label")
    frame = _attach_age(frame).drop(columns="Alter")
    return flag_d04_unavailable_gross_migration(frame)


def flag_d04_unavailable_gross_migration(frame: pd.DataFrame) -> pd.DataFrame:
    """Mark gross flows published as zero in years where they are not observed.

    A year is flagged when, at the all-citizenship/all-sex/all-age level, both
    gross immigration and emigration equal zero while net migration does not.
    All cells of those two components in such years receive ``NaN`` in
    ``value_harmonised``. Detection is data-driven rather than hard-coded.
    """
    frame = frame.copy()
    is_top = (
        (frame["citizenship"] == "total")
        & (frame["sex"] == "total")
        & (frame["age_kind"] == "total")
    )
    top = frame[is_top].pivot_table(index="year", columns="component", values="value")
    unavailable = top.index[
        (top["immigration"] == 0) & (top["emigration"] == 0) & (top["net_migration"] != 0)
    ]
    mask = frame["year"].isin(unavailable) & frame["component"].isin(["immigration", "emigration"])
    frame["value_harmonised"] = frame["value"].where(~mask)
    frame["quality_flag"] = np.where(mask, "gross_flow_published_as_zero_not_observed", "")
    return frame


# --------------------------------------------------------------------------
# Consistency checks. Each returns a frame of residuals; none modifies data.
# --------------------------------------------------------------------------


def d01_additivity(d01: pd.DataFrame) -> pd.DataFrame:
    """Residuals of age-detail sums and sex-detail sums against published totals."""
    detail_age = d01[d01["age_kind"] != "total"].groupby(["year", "sex"])["population"].sum()
    total_age = d01[d01["age_kind"] == "total"].set_index(["year", "sex"])["population"]
    by_age = (detail_age - total_age).rename("residual").reset_index()
    by_age["check"] = "sum_of_ages_minus_age_total"

    detail_sex = d01[d01["sex"] != "total"].groupby(["year", "age_label"])["population"].sum()
    total_sex = d01[d01["sex"] == "total"].set_index(["year", "age_label"])["population"]
    by_sex = (detail_sex - total_sex).rename("residual").reset_index()
    by_sex["check"] = "male_plus_female_minus_total"
    return pd.concat([by_age, by_sex], ignore_index=True)


def _d04_top_age(d04: pd.DataFrame) -> pd.DataFrame:
    top = d04[d04["age_kind"] == "total"]
    return top.pivot_table(
        index=["citizenship", "sex", "year"], columns="component", values="value_harmonised"
    ).reset_index()


def d04_balance_residuals(d04: pd.DataFrame) -> pd.DataFrame:
    """Evaluate D04 balance identities for every citizenship × sex × year.

    Identities tested (all at the all-ages level):

    * ``natural_change = births - deaths``
    * ``net_migration = immigration - emigration`` (NaN where gross flows unobserved)
    * ``population_change = population_31dec - population_1jan``
    * ``population_change = natural_change + net_migration + statistical_adjustment
      + citizenship_acquisition + gender_change_entry - gender_change_exit``
    """
    w = _d04_top_age(d04)
    out = w[["citizenship", "sex", "year"]].copy()
    out["natural_change"] = w["natural_change"] - (w["births"] - w["deaths"])
    out["net_migration"] = w["net_migration"] - (w["immigration"] - w["emigration"])
    out["population_change_stock"] = w["population_change"] - (
        w["population_31dec"] - w["population_1jan"]
    )
    out["population_change_components"] = w["population_change"] - (
        w["natural_change"]
        + w["net_migration"]
        + w["statistical_adjustment"]
        + w["citizenship_acquisition"]
        + w["gender_change_entry"]
        - w["gender_change_exit"]
    )
    return out


def d04_year_end_continuity(d04: pd.DataFrame) -> pd.DataFrame:
    """Compare population on 31 December of year t with 1 January of t+1."""
    w = _d04_top_age(d04).sort_values(["citizenship", "sex", "year"])
    w["next_population_1jan"] = w.groupby(["citizenship", "sex"])["population_1jan"].shift(-1)
    w["gap_next_1jan_minus_31dec"] = w["next_population_1jan"] - w["population_31dec"]
    return w[
        ["citizenship", "sex", "year", "population_31dec", "next_population_1jan",
         "gap_next_1jan_minus_31dec"]
    ].dropna(subset=["next_population_1jan"])


def d04_cohort_continuity(d04: pd.DataFrame) -> pd.DataFrame:
    """Compare 31 Dec (t) at age ``a`` with 1 Jan (t+1) at age label ``a+1``.

    Empirically, D04 labels the 1 January stock by the age reached during the
    year, whereas the 31 December stock carries completed age at that date
    (the latter agrees with D01). A person aged ``a`` on 31 December therefore
    appears at age ``a+1`` on the following 1 January. The open top category
    absorbs two 31 December categories: ``99+`` on 1 January corresponds to
    ``98`` plus ``99+`` on the preceding 31 December. Age ``0`` on 1 January is
    expected to be zero.
    """
    stocks = d04[d04["age_kind"].isin(["single", "open_upper"])
                 & d04["component"].isin(["population_31dec", "population_1jan"])]
    dec = stocks[stocks["component"] == "population_31dec"].copy()
    top_age = int(dec.loc[dec["age_kind"] == "open_upper", "age"].max())
    dec["cohort_age"] = (dec["age"] + 1).clip(upper=top_age)
    dec["year"] = dec["year"] + 1
    dec = dec.groupby(["citizenship", "sex", "year", "cohort_age"], as_index=False)["value"].sum()
    jan = stocks[stocks["component"] == "population_1jan"][
        ["citizenship", "sex", "year", "age", "age_label", "value"]
    ].rename(columns={"age": "cohort_age", "value": "population_1jan"})
    merged = jan.merge(
        dec.rename(columns={"value": "previous_31dec_one_age_younger"}),
        on=["citizenship", "sex", "year", "cohort_age"],
        how="inner",
    )
    merged["gap_1jan_minus_previous_31dec"] = (
        merged["population_1jan"] - merged["previous_31dec_one_age_younger"]
    )
    # Report against the earlier (31 December) year for consistency with C07.
    merged["year"] = merged["year"] - 1
    return merged


def d01_d04_population_comparison(d01: pd.DataFrame, d04: pd.DataFrame) -> pd.DataFrame:
    """Compare D01 31 December population with D04 31 December, by sex and age."""
    a = d01[["year", "sex", "age_label", "population"]].rename(columns={"population": "d01"})
    b = d04[(d04["citizenship"] == "total") & (d04["component"] == "population_31dec")]
    b = b[["year", "sex", "age_label", "value"]].rename(columns={"value": "d04"})
    merged = a.merge(b, on=["year", "sex", "age_label"], how="inner")
    merged["difference_d04_minus_d01"] = merged["d04"] - merged["d01"].astype(float)
    return merged


def load_vital(source_id: str, directory: Path = DEFAULT_DIR) -> pd.DataFrame:
    """Load D02 (births/fertility) or D03 (deaths/mortality) in tidy form."""
    filename = {"D02": "d02_long.csv", "D03": "d03_long.csv"}[source_id]
    raw = pd.read_csv(directory / filename)
    indicator_col = "Demografisches Merkmal und Indikator"
    return pd.DataFrame(
        {
            "source_id": raw["source_id"],
            "year": raw["Jahr"].astype(int),
            "indicator": raw[indicator_col],
            "value": raw["value"].astype(float),
        }
    )


_MONTHS = (
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
)


def monthly_vs_annual(vital: pd.DataFrame, total_label: str, month_prefix: str) -> pd.DataFrame:
    """Residual of the 12 monthly counts against the published annual total.

    Only years with all twelve months published are evaluated.
    """
    labels = [f"{month_prefix}{m}" for m in _MONTHS]
    monthly = vital[vital["indicator"].isin(labels)].dropna(subset=["value"])
    grouped = monthly.groupby("year")["value"].agg(["sum", "count"])
    complete = grouped[grouped["count"] == 12]
    total = vital[vital["indicator"] == total_label].set_index("year")["value"]
    out = complete.join(total.rename("annual_total"), how="left")
    out["residual_months_minus_total"] = out["sum"] - out["annual_total"]
    return out.reset_index().rename(columns={"sum": "sum_of_months", "count": "months"})


def classify_vital_indicator(label: str) -> dict[str, str]:
    """Provisional descriptive classification of a D02/D03 indicator label.

    The unit is *inferred from the label* and is marked as such; it must be
    confirmed against BFS indicator definitions before quantitative use.
    """
    lower = label.lower()
    frequency = "monthly" if any(f" in {m.lower()}" in lower for m in _MONTHS) else "annual"
    if "life expectancy" in lower:
        measure, unit = "life_expectancy", "years"
    elif "average age" in lower:
        measure, unit = "mean_age", "years"
    elif "fertility rate" in lower:
        measure, unit = "total_fertility_rate", "children per woman"
    elif "per 1000" in lower or "permille" in lower:
        measure, unit = "rate", "per 1,000"
    elif "sex ratio" in lower:
        measure, unit = "ratio", "unspecified"
    else:
        measure, unit = "count", "persons/events"
    if "female" in lower:
        sex = "female"
    elif re.search(r"\bmale\b", lower):
        sex = "male"
    else:
        sex = "total"
    return {
        "frequency": frequency,
        "measure_type": measure,
        "unit_inferred_from_label": unit,
        "sex": sex,
        "unit_status": "inferred_from_label_requires_bfs_definition",
    }


# --------------------------------------------------------------------------
# Transparent aggregation
# --------------------------------------------------------------------------


def population_by_age_band(
    d01: pd.DataFrame,
    bands: Sequence[tuple[int, int | None]],
    sex: str = "total",
) -> pd.DataFrame:
    """Aggregate D01 single-year ages into caller-defined bands.

    ``bands`` is a sequence of inclusive ``(lower, upper)`` pairs; ``upper=None``
    denotes an open band. Because D01's top category is "99 years or older",
    any band that reaches age 99 must be open (``upper=None``); a closed band
    ending at or above 99 is rejected rather than silently mis-assigned.
    Bands must not overlap. Ages not covered by any band are omitted.

    Returns one row per year and one column per band (``"lo-hi"`` or ``"lo+"``).
    """
    top_age = int(d01.loc[d01["age_kind"] == "open_upper", "age"].max())
    seen: set[int] = set()
    names: list[str] = []
    for lower, upper in bands:
        if upper is not None and upper >= top_age:
            raise ValueError(
                f"band ({lower}, {upper}) closes at or above the open top category {top_age}+"
            )
        if upper is not None and upper < lower:
            raise ValueError(f"invalid band ({lower}, {upper})")
        covered = set(range(lower, (upper if upper is not None else top_age) + 1))
        if seen & covered:
            raise ValueError("age bands overlap")
        seen |= covered
        names.append(f"{lower}-{upper}" if upper is not None else f"{lower}+")

    detail = d01[(d01["sex"] == sex) & (d01["age_kind"] != "total")]
    result = pd.DataFrame(index=sorted(detail["year"].unique()))
    for (lower, upper), name in zip(bands, names, strict=True):
        in_band = detail["age"] >= lower
        if upper is not None:
            in_band &= detail["age"] <= upper
        result[name] = detail[in_band].groupby("year")["population"].sum()
    result.index.name = "year"
    return result.reset_index()
