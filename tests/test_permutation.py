import numpy as np
import pytest

from oasi_model.permutation import (
    Window,
    circular_shift_null,
    hits,
    uniform_anchor_null,
    upper_p,
    window_coverage,
)


def test_hits_counts_anchors_not_events():
    w = Window(1, 1)
    assert hits([10, 20], {9, 11, 30}, w) == 1
    assert hits([10, 20], {19, 21}, w) == 1
    assert hits([10], set(), w) == 0


def test_circular_shift_is_exact_and_includes_observed():
    null = circular_shift_null([5], {5}, Window(0, 0), 1, 10)
    assert len(null) == 10
    assert null[0] == 1  # observed: event on the anchor
    assert null.sum() == 1  # exactly one shift aligns a single event with a single anchor
    assert upper_p(null, 1) == pytest.approx(0.1)


def test_circular_shift_drops_events_outside_period():
    null = circular_shift_null([5], {5, 99}, Window(0, 0), 1, 10)
    assert null.sum() == 1


def test_uniform_null_is_seeded_and_bounded():
    a = uniform_anchor_null(3, {5}, Window(0, 0), list(range(1, 11)), draws=500, seed=1)
    b = uniform_anchor_null(3, {5}, Window(0, 0), list(range(1, 11)), draws=500, seed=1)
    assert np.array_equal(a, b)
    assert a.min() >= 0 and a.max() <= 1
    # P(year 5 among 3 of 10) = 0.3
    assert a.mean() == pytest.approx(0.3, abs=0.06)


def test_window_coverage():
    assert window_coverage({5}, Window(1, 1), 1, 10) == pytest.approx(0.3)


def test_circular_shift_years_row_zero_is_observed_and_wraps():
    from oasi_model.permutation import circular_shift_years

    out = circular_shift_years([2000, 2003], 2000, 2004)
    assert out.shape == (5, 2)
    assert out[0].tolist() == [2000, 2003]
    assert out[2].tolist() == [2002, 2000]


def test_stratified_resample_stays_within_strata_and_is_seeded():
    from oasi_model.permutation import stratified_resample

    strata = {y: ("a" if y < 2005 else "b") for y in range(2000, 2010)}
    one = stratified_resample([2001, 2007], strata, draws=1000, seed=1)
    two = stratified_resample([2001, 2007], strata, draws=1000, seed=1)
    assert (one == two).all()
    assert ((one[:, 0] >= 2000) & (one[:, 0] < 2005)).all()
    assert ((one[:, 1] >= 2005) & (one[:, 1] < 2010)).all()
    assert len(set(one[:, 0])) == 5


def test_lower_p_includes_ties():
    import numpy as np

    from oasi_model.permutation import lower_p

    assert lower_p(np.array([1.0, 2.0, 3.0]), 2.0) == 2 / 3
