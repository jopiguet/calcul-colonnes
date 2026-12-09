import csv
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CSV_PATH = ROOT / "data" / "reference" / "oasi_annual_accounts_2000_2025.csv"


def load_rows() -> list[dict[str, str]]:
    with CSV_PATH.open(encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle))


def test_historical_extract_covers_2000_through_2025() -> None:
    rows = load_rows()
    years = [int(row["year"]) for row in rows]
    assert years == list(range(2000, 2026))


def test_annual_result_aggregates_within_display_rounding() -> None:
    for row in load_rows():
        distribution = float(row["distribution_result_mio_chf"])
        revenue = float(row["total_revenue_mio_chf"])
        expenditure = float(row["total_expenditure_mio_chf"])
        financial = float(row["financial_result_mio_chf"])
        annual = float(row["annual_result_mio_chf"])
        residual = distribution - (revenue - expenditure)
        # The source summary has one known CHF 0.5m inconsistency in 2005.
        # Preserve it rather than silently correcting a published value.
        if int(row["year"]) == 2005:
            assert abs(residual - 0.5) <= 0.01
            assert "requires verification" in row["source_notes"]
        else:
            assert abs(residual) <= 0.11
        assert abs(annual - (distribution + financial)) <= 0.11


def test_accounting_transition_is_explicitly_tagged() -> None:
    rows = {int(row["year"]): row for row in load_rows()}
    assert rows[2023]["accounting_segment"] == "published_pre_IPSAS_series"
    assert rows[2024]["accounting_segment"] == "IPSAS_recast_comparative"
    assert rows[2025]["accounting_segment"] == "IPSAS_first_reporting_year"


def test_2025_transition_opening_capital_note_is_preserved() -> None:
    rows = {int(row["year"]): row for row in load_rows()}
    assert "55,914.3" in rows[2025]["source_notes"]
