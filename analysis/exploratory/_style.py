"""Shared figure style for exploratory analyses.

Categorical hues are assigned in a fixed order (never cycled); grids and axes
are recessive; text uses neutral inks. Charts never use a secondary y-axis.
"""

from __future__ import annotations

from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

SERIES = ("#257de0", "#f47230", "#00b894", "#f2a600")
TEXT = "#262626"
MUTED = "#6b6b6b"
GRID = "#e4e4e4"
BAND = "#f1f1f1"


def apply() -> None:
    plt.rcParams.update({
        "figure.figsize": (10, 5),
        "figure.dpi": 100,
        "axes.edgecolor": MUTED,
        "axes.labelcolor": TEXT,
        "axes.titlecolor": TEXT,
        "axes.titlesize": 12,
        "axes.titleweight": "bold",
        "axes.titlelocation": "left",
        "axes.spines.top": False,
        "axes.spines.right": False,
        "axes.grid": True,
        "axes.grid.axis": "y",
        "grid.color": GRID,
        "grid.linewidth": 0.8,
        "xtick.color": MUTED,
        "ytick.color": MUTED,
        "lines.linewidth": 2.0,
        "legend.frameon": False,
        "font.size": 10,
    })


def label_end(ax: plt.Axes, x: float, y: float, text: str, color: str) -> None:
    """Direct label at a line end; text in neutral ink, marker carries colour."""
    ax.plot([x], [y], marker="o", markersize=5, color=color)
    ax.annotate(text, (x, y), xytext=(6, 0), textcoords="offset points",
                va="center", fontsize=9, color=TEXT)


def note(ax: plt.Axes, text: str) -> None:
    ax.text(0, -0.14, text, transform=ax.transAxes, fontsize=8, color=MUTED, va="top")


def save(fig: plt.Figure, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fig.tight_layout()
    fig.savefig(path, dpi=160)
    plt.close(fig)
