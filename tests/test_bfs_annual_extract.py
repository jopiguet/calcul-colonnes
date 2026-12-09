from pathlib import Path

import pandas as pd


def test_bfs_annual_extract_has_complete_coverage_and_accounting_identity() -> None:
    root = Path(__file__).resolve().parents[1]
    path = root / "data/reference/oasi_annual_accounts_1948_2025_bfs.csv"
    frame = pd.read_csv(path)

    assert len(frame) == 78
    assert frame["year"].tolist() == list(range(1948, 2026))
    residual = (
        frame["annual_result_mio_chf"]
        - frame["investment_result_mio_chf"]
        - frame["distribution_result_mio_chf"]
    )
    assert residual.abs().max() < 1e-8

    # Capital transfers mean change in capital need not equal annual result.
    assert frame.loc[frame["year"] == 2007, "change_in_capital_mio_chf"].iloc[0] > (
        frame.loc[frame["year"] == 2007, "annual_result_mio_chf"].iloc[0] + 7000
    )
    assert frame.loc[frame["year"] == 2011, "change_in_capital_mio_chf"].iloc[0] < (
        frame.loc[frame["year"] == 2011, "annual_result_mio_chf"].iloc[0] - 4900
    )
