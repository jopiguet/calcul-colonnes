"""Stage C1b: forward-looking pressure as predictor of financing attempts.

Design fixed in docs/research/reactive-policy-forward-looking.md before any predictor
value was computed.

Run from the repository root (requires the ``bayesian`` extra):
    python analysis/models/c1b_forward_looking.py backtest F M0   # one model per process
    python analysis/models/c1b_forward_looking.py summarize

Writes to data/reference/policy_model/: c1b_backtest_scores.csv, c1b_decision.csv,
c1b_posterior_summary.csv; figure docs/research/figures/c1b_forward_predictors.png.
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))
sys.path.insert(0, str(ROOT / "analysis/exploratory"))

from oasi_model import policy as P  # noqa: E402

OUT = ROOT / "data/reference/policy_model"
BACKTEST_DIR = OUT / "backtest_c1b"
FIGURE = ROOT / "docs/research/figures/c1b_forward_predictors.png"
MODELS = ("M0", "E1", "E2", "E3", "E4")
SPECS = {"F": (5, 4), "S4": (10, 4), "S5": (5, 9)}  # (window, horizon)
ORIGINS = range(1979, 2026)


def spec_data(spec: str) -> tuple[pd.DataFrame, np.ndarray]:
    window, horizon = SPECS[spec]
    p = P.forward_panel(window, horizon)
    eligible = p[["projected_gap", "pipeline", "reserve_lag"]].notna().all(axis=1)
    return p, eligible.to_numpy().copy()


def matrix(p: pd.DataFrame, model: str) -> np.ndarray:
    return np.nan_to_num(P.forward_design(p, model))  # NaN rows are masked


def backtest(spec: str, model: str) -> pd.DataFrame:
    from oasi_model import policy_models as M

    p, eligible = spec_data(spec)
    X, y, years = matrix(p, model), p["attempt"].to_numpy(float), p.index.to_numpy()
    runner = M.Runner(X, y)
    rows = []
    for T in ORIGINS:
        target = years == T + 1
        if not eligible[target][0]:
            continue
        fit = runner.run((years <= T) & eligible)
        prob = M.predictive_prob(fit["samples"], X[target][0])
        obs = int(y[target][0])
        rows.append({"spec": spec, "model": model, "origin": T, "year": T + 1,
                     "observed": obs, "p_attempt": round(prob, 6),
                     "log_score": round(float(np.log(prob if obs else 1 - prob)), 6),
                     "diverging": fit["diverging"]})
    return pd.DataFrame(rows)


def _paired(wide: pd.DataFrame, a: str, b: str) -> tuple[float, float]:
    d = wide[a] - wide[b]
    return float(d.sum()), float(np.sqrt(len(d)) * d.std(ddof=1))


def decision(scores: pd.DataFrame, post: pd.DataFrame) -> pd.DataFrame:
    """Design §4: adoption vs M0 (2 SE), sign check, and the 'fund adds nothing' test."""
    rows = []
    for spec, g in scores.groupby("spec"):
        wide = g.pivot(index="year", columns="model", values="log_score")
        for m in MODELS:
            diff, se = (0.0, 0.0) if m == "M0" else _paired(wide, m, "M0")
            row = {"spec": spec, "model": m, "n_scored": len(wide),
                   "sum_log_score": round(float(wide[m].sum()), 3),
                   "diff_vs_M0": round(diff, 3), "se_diff_vs_M0": round(se, 3),
                   "beats_M0_by_2se": bool(m != "M0" and diff > 2 * se)}
            if m in ("E1", "E2"):
                term = "G" if m == "E1" else "P"
                expected = -1 if term == "G" else 1
                q = post[(post["spec"] == spec) & (post["model"] == m)
                         & (post["parameter"] == f"beta_{term}")].iloc[0]
                p_wrong = q["p_positive"] if expected < 0 else 1 - q["p_positive"]
                row["wrong_sign_p"] = round(float(p_wrong), 4)
                row["adopted"] = bool(row["beats_M0_by_2se"] and p_wrong <= 0.9)
            if m in ("E3", "E4"):
                base = "E1" if m == "E3" else "E2"
                d, s = _paired(wide, m, base)
                q = post[(post["spec"] == spec) & (post["model"] == m)
                         & (post["parameter"] == "beta_R")].iloc[0]
                row["diff_vs_without_R"] = round(d, 3)
                row["se_diff_vs_without_R"] = round(s, 3)
                row["beta_R_q05"], row["beta_R_q95"] = q["q05"], q["q95"]
                row["fund_adds_nothing"] = bool(d < s and q["q05"] < 0 < q["q95"])
                row["fund_contradicts"] = bool(d > 2 * s)
            rows.append(row)
    return pd.DataFrame(rows)


def full_fits() -> pd.DataFrame:
    from oasi_model import policy_models as M

    rows = []
    for spec in SPECS:
        p, eligible = spec_data(spec)
        y = p["attempt"].to_numpy(float)
        for model in MODELS:
            X = matrix(p, model)
            fit = M.fit(X[eligible], y[eligible])
            s = fit["samples"]
            elpd, se = M.waic(M.pointwise_loglik(s, X[eligible], y[eligible]))
            params = [("alpha", M.flat(s, "alpha"))]
            if "beta" in s:
                b = M.flat(s, "beta")
                params += [(f"beta_{t}", b[:, i])
                           for i, t in enumerate(P.FORWARD_TERMS[model])]
            for name, draws in params:
                rows.append({
                    "spec": spec, "model": model, "parameter": name,
                    "mean": round(float(draws.mean()), 4),
                    "sd": round(float(draws.std()), 4),
                    "q05": round(float(np.quantile(draws, 0.05)), 4),
                    "q95": round(float(np.quantile(draws, 0.95)), 4),
                    "p_positive": round(float((draws > 0).mean()), 4),
                    "rhat_max": round(max(M.rhat(v) for k, v in s.items()
                                          if k != "eta"), 4),
                    "diverging": fit["diverging"], "n_years": int(eligible.sum()),
                    "n_attempts": int(y[eligible].sum()),
                    "waic_elpd": round(elpd, 3), "waic_se": round(se, 3)})
    return pd.DataFrame(rows)


def figure() -> None:
    import _style as st

    st.apply()
    p, _ = spec_data("F")
    fig, axes = st.plt.subplots(2, 1, figsize=(10, 6), sharex=True)
    att = p.index[p["attempt"] == 1]
    for ax, col, label, color in ((axes[0], "projected_gap",
                                   "Trend-projected result in 5 years, % of spending",
                                   st.SERIES[0]),
                                  (axes[1], "pipeline", "Persons 60–64 per person 65+",
                                   st.SERIES[2])):
        for y in p.index[p["deficit_same_year"] == 1]:
            ax.axvspan(y - 0.5, y + 0.5, color=st.BAND, linewidth=0, zorder=0)
        ax.plot(p.index, p[col], color=color, linewidth=2, zorder=2)
        for y in att:
            ax.axvline(y, color=st.SERIES[1], linewidth=1.2, alpha=0.8, zorder=1)
        ax.set_ylabel(label, fontsize=8)
    axes[0].axhline(0, color=st.MUTED, linewidth=0.8)
    axes[0].set_title("Forward-looking predictors and financing attempts, 1949–2026")
    axes[1].set_xlabel("")
    st.note(axes[1], "Vertical lines: years with a parliamentary financing attempt. "
                     "Shaded: deficit years. Both predictors use only data up to the "
                     "previous year.")
    st.save(fig, FIGURE)


def summarize() -> None:
    files = sorted(BACKTEST_DIR.glob("backtest_*.csv"))
    scores = pd.concat([pd.read_csv(f) for f in files], ignore_index=True)
    scores = scores.sort_values(["spec", "model", "year"]).reset_index(drop=True)
    missing = {(s, m) for s in SPECS for m in MODELS} - set(
        zip(scores["spec"], scores["model"], strict=True))
    if missing:
        raise SystemExit(f"backtests missing: {sorted(missing)}")
    post = full_fits()
    dec = decision(scores, post)
    scores.to_csv(OUT / "c1b_backtest_scores.csv", index=False)
    post.to_csv(OUT / "c1b_posterior_summary.csv", index=False)
    dec.to_csv(OUT / "c1b_decision.csv", index=False)
    figure()
    with pd.option_context("display.width", 250, "display.max_columns", 30):
        print(dec.to_string(index=False))
        print(post[post["parameter"] != "alpha"].to_string(index=False))


def main(argv: list[str]) -> None:
    if not argv or argv[0] not in {"backtest", "summarize"}:
        raise SystemExit(__doc__)
    if argv[0] == "summarize":
        summarize()
        return
    spec, models = argv[1], argv[2:] or list(MODELS)
    BACKTEST_DIR.mkdir(parents=True, exist_ok=True)
    for model in models:
        df = backtest(spec, model)
        df.to_csv(BACKTEST_DIR / f"backtest_{spec}_{model}.csv", index=False)
        print(spec, model, len(df), round(df["log_score"].sum(), 3), flush=True)


if __name__ == "__main__":
    main(sys.argv[1:])
