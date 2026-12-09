"""Stage C1d: refractory rule on the full record 1948-2026.

Design fixed in docs/research/reactive-policy-refractory.md before fitting.

Run from the repository root (requires the ``bayesian`` extra):
    python analysis/models/c1d_refractory.py backtest R1     # one model per process
    python analysis/models/c1d_refractory.py summarize

M0 scores are reused from the C1 primary backtest (same data, priors and seed).
Writes c1d_backtest_scores.csv, c1d_decision.csv, c1d_posterior_summary.csv to
data/reference/policy_model/.
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))

from oasi_model import policy as P  # noqa: E402

OUT = ROOT / "data/reference/policy_model"
BACKTEST_DIR = OUT / "backtest_c1d"
MODELS = ("R1", "R2", "R3")
ORIGINS = range(1979, 2026)


def data(model: str) -> tuple[pd.DataFrame, np.ndarray, np.ndarray]:
    p = P.refractory_panel()
    eligible = np.ones(len(p), dtype=bool)
    if model == "R3":
        eligible = p["deficit_same_year"].notna().to_numpy().copy()
    return p, P.refractory_design(p, model), eligible


def backtest(model: str) -> pd.DataFrame:
    from oasi_model import policy_models as M

    p, X, eligible = data(model)
    y, years = p["attempt"].to_numpy(float), p.index.to_numpy()
    runner = M.Runner(X, y)
    rows = []
    for T in ORIGINS:
        target = years == T + 1
        if not eligible[target][0]:
            continue
        fit = runner.run((years <= T) & eligible)
        prob = M.predictive_prob(fit["samples"], X[target][0])
        obs = int(y[target][0])
        rows.append({"model": model, "origin": T, "year": T + 1, "observed": obs,
                     "p_attempt": round(prob, 6),
                     "log_score": round(float(np.log(prob if obs else 1 - prob)), 6),
                     "diverging": fit["diverging"]})
    return pd.DataFrame(rows)


def m0_scores() -> pd.DataFrame:
    s = pd.read_csv(OUT / "c1_backtest_scores.csv")
    s = s[(s["spec"] == "primary") & (s["model"] == "M0")]
    return s[["model", "origin", "year", "observed", "p_attempt", "log_score",
              "diverging"]].reset_index(drop=True)


def decision(scores: pd.DataFrame) -> pd.DataFrame:
    rows = []
    for m in MODELS:
        g = scores[scores["model"] == m].set_index("year")["log_score"]
        b = scores[scores["model"] == "M0"].set_index("year")["log_score"].loc[g.index]
        d = g - b
        se = float(np.sqrt(len(d)) * d.std(ddof=1))
        rows.append({"model": m, "n_scored": len(d), "n_terms": len(P.REFRACTORY_TERMS[m]),
                     "sum_log_score": round(float(g.sum()), 3),
                     "m0_same_years": round(float(b.sum()), 3),
                     "diff_vs_M0": round(float(d.sum()), 3), "se_diff_vs_M0": round(se, 3),
                     "beats_M0_by_2se": bool(d.sum() > 2 * se)})
    out = pd.DataFrame(rows)
    q = out[out["beats_M0_by_2se"]]
    if q.empty:
        chosen = "M0"
    else:
        best = q.loc[q["diff_vs_M0"].idxmax()]
        ok = []
        for r in q.itertuples(index=False):
            if r.model == best["model"]:
                ok.append(r)
                continue
            common = scores[scores["model"].isin([r.model, best["model"]])].pivot(
                index="year", columns="model", values="log_score").dropna()
            dd = common[r.model] - common[best["model"]]
            if dd.sum() > -float(np.sqrt(len(dd)) * dd.std(ddof=1)):
                ok.append(r)
        chosen = sorted(ok, key=lambda r: (r.n_terms, -r.diff_vs_M0))[0].model
    out["chosen_model"] = chosen
    return out


def full_fits() -> pd.DataFrame:
    from oasi_model import policy_models as M

    rows = []
    for m in MODELS:
        p, X, eligible = data(m)
        y = p["attempt"].to_numpy(float)
        fit = M.fit(X[eligible], y[eligible])
        s = fit["samples"]
        b = M.flat(s, "beta")
        for i, term in enumerate(P.REFRACTORY_TERMS[m]):
            d = b[:, i]
            rows.append({"model": m, "parameter": f"beta_{term}",
                         "mean": round(float(d.mean()), 4), "sd": round(float(d.std()), 4),
                         "q05": round(float(np.quantile(d, 0.05)), 4),
                         "q95": round(float(np.quantile(d, 0.95)), 4),
                         "p_positive": round(float((d > 0).mean()), 4),
                         "rhat_max": round(max(M.rhat(v) for k, v in s.items()
                                               if k != "eta"), 4),
                         "diverging": fit["diverging"], "n_years": int(eligible.sum())})
        a = M.flat(s, "alpha")
        rows.append({"model": m, "parameter": "alpha", "mean": round(float(a.mean()), 4),
                     "sd": round(float(a.std()), 4),
                     "q05": round(float(np.quantile(a, 0.05)), 4),
                     "q95": round(float(np.quantile(a, 0.95)), 4),
                     "p_positive": round(float((a > 0).mean()), 4),
                     "rhat_max": np.nan, "diverging": fit["diverging"],
                     "n_years": int(eligible.sum())})
    return pd.DataFrame(rows)


def summarize() -> None:
    files = sorted(BACKTEST_DIR.glob("backtest_*.csv"))
    scores = pd.concat([m0_scores()] + [pd.read_csv(f) for f in files], ignore_index=True)
    missing = set(MODELS) - set(scores["model"])
    if missing:
        raise SystemExit(f"backtests missing: {sorted(missing)}")
    scores = scores.sort_values(["model", "year"]).reset_index(drop=True)
    dec = decision(scores)
    post = full_fits()
    scores.to_csv(OUT / "c1d_backtest_scores.csv", index=False)
    dec.to_csv(OUT / "c1d_decision.csv", index=False)
    post.to_csv(OUT / "c1d_posterior_summary.csv", index=False)
    with pd.option_context("display.width", 200):
        print(dec.to_string(index=False))
        print(post.to_string(index=False))


def main(argv: list[str]) -> None:
    if not argv or argv[0] not in {"backtest", "summarize"}:
        raise SystemExit(__doc__)
    if argv[0] == "summarize":
        summarize()
        return
    BACKTEST_DIR.mkdir(parents=True, exist_ok=True)
    for m in argv[1:] or MODELS:
        df = backtest(m)
        df.to_csv(BACKTEST_DIR / f"backtest_{m}.csv", index=False)
        print(m, len(df), round(df["log_score"].sum(), 3), flush=True)


if __name__ == "__main__":
    main(sys.argv[1:])
