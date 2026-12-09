"""Coincidence tests between dated episodes and dated events.

Used for hypothesis H001 (docs/hypotheses/H001-distribution-runs-and-events.md).
Generic: nothing here knows about OASI.

The statistic counts how many anchor years (for example the end years of
negative distribution-result runs) have at least one event year within a window.
Two reference distributions are provided:

* ``circular_shift_null``: every cyclic shift of the event years within the
  observation period. Preserves the number, spacing and clustering of events.
  Exact (one value per possible shift); the observed configuration is shift 0.
* ``uniform_anchor_null``: anchors drawn uniformly without replacement from the
  eligible years (Monte Carlo, seeded). Ignores any structure in the anchors.

For conditional tests (H001c) two year-resampling helpers return the resampled
anchor years themselves, so any statistic can be evaluated on them:

* ``circular_shift_years``: every cyclic shift of a set of anchor years.
* ``stratified_resample``: each anchor replaced by a year drawn uniformly from its
  own stratum (independently, with replacement), holding the stratum composition
  of the anchors fixed.

p-values are the share of the reference distribution at least as extreme as the
observed statistic (the observed case included), so they are never zero.
"""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass

import numpy as np


@dataclass(frozen=True, slots=True)
class Window:
    before: int
    after: int

    def label(self) -> str:
        return f"[-{self.before},+{self.after}]"


def hits(anchors: Iterable[int], events: set[int], window: Window) -> int:
    """Number of anchors with at least one event in [anchor - before, anchor + after]."""
    return sum(
        any(y in events for y in range(a - window.before, a + window.after + 1))
        for a in anchors
    )


def circular_shift_null(anchors: list[int], events: set[int], window: Window,
                        first_year: int, last_year: int) -> np.ndarray:
    """Statistic for every cyclic shift of ``events`` within [first_year, last_year].

    Events outside the period are dropped before shifting. Element 0 is the
    observed (unshifted) statistic.
    """
    period = last_year - first_year + 1
    inside = [e for e in events if first_year <= e <= last_year]
    out = np.empty(period, dtype=int)
    for shift in range(period):
        shifted = {first_year + (e - first_year + shift) % period for e in inside}
        out[shift] = hits(anchors, shifted, window)
    return out


def uniform_anchor_null(n_anchors: int, events: set[int], window: Window,
                        eligible_years: list[int], draws: int = 100_000,
                        seed: int = 20261202) -> np.ndarray:
    rng = np.random.default_rng(seed)
    years = np.asarray(eligible_years)
    out = np.empty(draws, dtype=int)
    for i in range(draws):
        out[i] = hits(rng.choice(years, size=n_anchors, replace=False).tolist(), events,
                      window)
    return out


def circular_shift_years(anchors: list[int], first_year: int,
                         last_year: int) -> np.ndarray:
    """Array (n_shifts, n_anchors) of every cyclic shift of ``anchors``; row 0 observed."""
    period = last_year - first_year + 1
    a = np.asarray(anchors) - first_year
    if (a < 0).any() or (a >= period).any():
        raise ValueError("anchors outside the period")
    shifts = np.arange(period)[:, None]
    return first_year + (a[None, :] + shifts) % period


def stratified_resample(anchors: list[int], strata: dict[int, object],
                        draws: int = 100_000, seed: int = 20261202) -> np.ndarray:
    """Array (draws, n_anchors): each anchor redrawn from the years of its stratum.

    ``strata`` maps every eligible year to a stratum label. Draws are independent
    per anchor and with replacement, so anchors that share a year are allowed.
    """
    rng = np.random.default_rng(seed)
    pools: dict[object, np.ndarray] = {}
    for year, label in strata.items():
        pools.setdefault(label, [])
        pools[label].append(year)
    pools = {k: np.asarray(sorted(v)) for k, v in pools.items()}
    out = np.empty((draws, len(anchors)), dtype=int)
    for j, year in enumerate(anchors):
        pool = pools[strata[year]]
        out[:, j] = pool[rng.integers(0, len(pool), size=draws)]
    return out


def lower_p(null: np.ndarray, observed: float) -> float:
    """Share of the reference distribution <= observed (observed included)."""
    return float((null <= observed + 1e-12).mean())


def upper_p(null: np.ndarray, observed: int) -> float:
    """Share of the reference distribution >= observed (observed included)."""
    return float((null >= observed).mean())


def window_coverage(events: set[int], window: Window, first_year: int,
                    last_year: int) -> float:
    """Share of years in the period whose window contains at least one event."""
    years = range(first_year, last_year + 1)
    return sum(hits([y], events, window) for y in years) / len(years)
