"""Deterministic annual OASI accounting identities.

All monetary values are integer CHF. This module implements arithmetic only;
it does not encode Swiss legal definitions or infer missing accounting items.
"""

from __future__ import annotations

from dataclasses import dataclass


def _require_integer_chf(name: str, value: int) -> None:
    """Reject floats and booleans so accounting inputs remain exact."""
    if isinstance(value, bool) or not isinstance(value, int):
        raise TypeError(f"{name} must be an integer number of CHF")


def _require_non_negative(name: str, value: int) -> None:
    _require_integer_chf(name, value)
    if value < 0:
        raise ValueError(f"{name} must be non-negative")


@dataclass(frozen=True, slots=True)
class Revenue:
    """Annual revenues, before investment performance, in CHF."""

    employee_employer_contributions_chf: int = 0
    self_employed_contributions_chf: int = 0
    non_employed_contributions_chf: int = 0
    vat_allocations_chf: int = 0
    federal_contribution_chf: int = 0
    other_revenues_chf: int = 0

    def __post_init__(self) -> None:
        for name, value in self.to_dict().items():
            _require_non_negative(name, value)

    def total_chf(self) -> int:
        return sum(self.to_dict().values())

    def to_dict(self) -> dict[str, int]:
        return {
            "employee_employer_contributions_chf": self.employee_employer_contributions_chf,
            "self_employed_contributions_chf": self.self_employed_contributions_chf,
            "non_employed_contributions_chf": self.non_employed_contributions_chf,
            "vat_allocations_chf": self.vat_allocations_chf,
            "federal_contribution_chf": self.federal_contribution_chf,
            "other_revenues_chf": self.other_revenues_chf,
        }


@dataclass(frozen=True, slots=True)
class Expenditure:
    """Annual benefit and operating expenditure, in CHF."""

    old_age_pensions_chf: int = 0
    survivors_pensions_chf: int = 0
    other_benefits_chf: int = 0
    administrative_expenses_chf: int = 0
    other_expenditure_chf: int = 0

    def __post_init__(self) -> None:
        for name, value in self.to_dict().items():
            _require_non_negative(name, value)

    def total_chf(self) -> int:
        return sum(self.to_dict().values())

    def to_dict(self) -> dict[str, int]:
        return {
            "old_age_pensions_chf": self.old_age_pensions_chf,
            "survivors_pensions_chf": self.survivors_pensions_chf,
            "other_benefits_chf": self.other_benefits_chf,
            "administrative_expenses_chf": self.administrative_expenses_chf,
            "other_expenditure_chf": self.other_expenditure_chf,
        }


@dataclass(frozen=True, slots=True)
class AnnualAccounts:
    """One year's annual accounts using a provisional net-assets identity.

    ``investment_result_chf`` and ``other_balance_adjustments_chf`` are signed:
    positive values increase net assets and negative values decrease them.
    ``reported_closing_net_assets_chf`` is the independently reported closing
    stock used to calculate the reconciliation residual.
    """

    year: int
    opening_net_assets_chf: int
    revenue: Revenue
    expenditure: Expenditure
    investment_result_chf: int
    other_balance_adjustments_chf: int
    reported_closing_net_assets_chf: int

    def __post_init__(self) -> None:
        if isinstance(self.year, bool) or not isinstance(self.year, int):
            raise TypeError("year must be an integer")
        if self.year < 1900 or self.year > 2200:
            raise ValueError("year must be between 1900 and 2200")
        _require_integer_chf("opening_net_assets_chf", self.opening_net_assets_chf)
        _require_integer_chf("investment_result_chf", self.investment_result_chf)
        _require_integer_chf(
            "other_balance_adjustments_chf", self.other_balance_adjustments_chf
        )
        _require_integer_chf(
            "reported_closing_net_assets_chf", self.reported_closing_net_assets_chf
        )

    @property
    def pay_as_you_go_result_chf(self) -> int:
        """Revenue less expenditure, before investment performance."""
        return self.revenue.total_chf() - self.expenditure.total_chf()

    @property
    def total_result_chf(self) -> int:
        """Annual change implied by flows and other balance adjustments."""
        return (
            self.pay_as_you_go_result_chf
            + self.investment_result_chf
            + self.other_balance_adjustments_chf
        )

    @property
    def calculated_closing_net_assets_chf(self) -> int:
        return self.opening_net_assets_chf + self.total_result_chf

    @property
    def reconciliation_residual_chf(self) -> int:
        """Reported closing stock minus closing stock implied by this identity."""
        return (
            self.reported_closing_net_assets_chf
            - self.calculated_closing_net_assets_chf
        )

    @property
    def is_reconciled(self) -> bool:
        return self.reconciliation_residual_chf == 0
