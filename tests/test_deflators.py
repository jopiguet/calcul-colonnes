import numpy as np
import pandas as pd
import pytest

from oasi_model import deflators as df


def test_chain_index_arithmetic():
    nom = pd.Series({2001: 10.0, 2002: 0.0})
    real = pd.Series({2001: 0.0, 2002: 10.0})
    out = df.chain_index(nom, real, 2000)
    assert out[2000] == 100
    assert out[2001] == pytest.approx(110)
    assert out[2002] == pytest.approx(100)


def test_chain_index_stops_after_gap():
    nom = pd.Series({2001: 1.0, 2002: np.nan, 2003: 1.0})
    real = pd.Series({2001: 0.0, 2002: 0.0, 2003: 0.0})
    out = df.chain_index(nom, real, 2000)
    assert np.isnan(out[2002]) and np.isnan(out[2003])


def test_deflate_and_rebase():
    idx = pd.Series({2000: 50.0, 2001: 100.0}, name="x")
    nominal = pd.Series({2000: 10.0, 2001: 20.0, 2002: 30.0})
    real = df.deflate(nominal, idx, 2001)
    assert real[2000] == pytest.approx(20.0)
    assert real[2001] == pytest.approx(20.0)
    assert np.isnan(real[2002])  # no extrapolation beyond coverage
    with pytest.raises(ValueError):
        df.rebase(idx, 1999)


def test_published_indices_coverage_and_consistency():
    ind = df.indices()
    assert ind["cpi"].first_valid_index() == 1914
    assert ind["wages"].first_valid_index() == 1942
    assert ind["gdp"].first_valid_index() == 1948
    assert ind.loc[2025].notna().all()
    # GDP deflator reproduces E01 nominal level growth divided by real growth.
    e01 = pd.read_csv("data/reference/macro/e01_gdp_long_series.csv").set_index("year")
    real_level = e01["gdp_current_prices_mio_chf"] / ind["gdp"].reindex(e01.index)
    implied_real = 100 * real_level.pct_change()
    diff = (implied_real - e01["gdp_prices_of_preceding_year_change_pct"]).dropna()
    assert diff.abs().max() < 1e-9
