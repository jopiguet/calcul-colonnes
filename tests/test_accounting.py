"""Tests for the deterministic annual accounting identities."""

import pytest

from oasi_model.accounting import AnnualAccounts, Expenditure, Revenue


def make_accounts(**overrides: int) -> AnnualAccounts:
    values: dict[str, object] = {
        "year": 2025,
        "opening_net_assets_chf": 100_000,
        "revenue": Revenue(
            employee_employer_contributions_chf=50_000,
            vat_allocations_chf=10_000,
            federal_contribution_chf=20_000,
        ),
        "expenditure": Expenditure(
            old_age_pensions_chf=60_000,
            survivors_pensions_chf=5_000,
            administrative_expenses_chf=2_000,
        ),
        "investment_result_chf": 3_000,
        "other_balance_adjustments_chf": 0,
        "reported_closing_net_assets_chf": 116_000,
    }
    values.update(overrides)
    return AnnualAccounts(**values)  # type: ignore[arg-type]


def test_pay_as_you_go_result_excludes_investment_result() -> None:
    accounts = make_accounts()
    assert accounts.pay_as_you_go_result_chf == 13_000
    assert accounts.total_result_chf == 16_000


def test_closing_net_assets_reconcile() -> None:
    accounts = make_accounts()
    assert accounts.calculated_closing_net_assets_chf == 116_000
    assert accounts.reconciliation_residual_chf == 0
    assert accounts.is_reconciled


def test_reconciliation_residual_is_reported_minus_calculated() -> None:
    accounts = make_accounts(reported_closing_net_assets_chf=115_500)
    assert accounts.reconciliation_residual_chf == -500
    assert not accounts.is_reconciled


def test_revenue_cannot_be_negative() -> None:
    with pytest.raises(ValueError, match="non-negative"):
        Revenue(other_revenues_chf=-1)


def test_expenditure_cannot_be_negative() -> None:
    with pytest.raises(ValueError, match="non-negative"):
        Expenditure(other_expenditure_chf=-1)


def test_money_must_be_integer_chf() -> None:
    with pytest.raises(TypeError, match="integer"):
        Revenue(other_revenues_chf=1.5)  # type: ignore[arg-type]


def test_investment_result_can_be_negative() -> None:
    accounts = make_accounts(investment_result_chf=-3_000)
    assert accounts.total_result_chf == 10_000
