"""Stage C1: reactive policy component — fits, rolling-origin backtests, submodels.

Design fixed in docs/research/reactive-policy-component.md before fitting.

Run from the repository root (requires the ``model`` extra: numpyro, jax):
    python analysis/models/c1_reactive_policy.py backtest primary M0 M1 M2 M3 M4
    python analysis/models/c1_reactive_policy.py backtest S1 M0 M1 ...
    python analysis/models/c1_reactive_policy.py summarize

``backtest`` writes one CSV per (specification, model) to
data/reference/policy_model/backtest/ so runs can be split across processes.
``summarize`` fits the full sample, combines backtests, applies the decision rule
of the design note (§6) and writes:
    data/reference/policy_model/c1_backtest_scores.csv
    data/reference/policy_model/c1_posterior_summary.csv
    data/reference/policy_model/c1_decision.csv
    data/reference/policy_model/c1_calibration.csv
    data/reference/policy_model/c1_ballot_lag.csv
    data/reference/policy_model/c1_prior_predictive.csv
    docs/research/figures/c1_attempt_probability.png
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
BACKTEST_DIR = OUT / "backtest"
FIGURE = ROOT / "docs/research/figures/c1_attempt_probability.png"
MODELS = ("M0", "M1", "M2", "M3", "M4")
SPECS = ("primary", "S1", "S2", "S3")
ORIGINS = range(1979, 2026)  # fit on years <= T, score T+1 (1980..2026)


def spec_data(spec: str) -> tuple[pd.DataFrame, str, np.ndarray]:
    """Panel, deficit column and eligibility mask for a specification."""
    p = P.panel(include_capital=(spec == "S1"))
    deficit_col = "deficit_same_year" if spec == "S2" else "deficit_lag"
    eligible = p[deficit_col].notna().to_numpy().copy()
    if spec == "S3":
        eligible &= p.index.to_numpy() >= 1975
    return p, deficit_col, eligible


def matrix(p: pd.DataFrame, model: str, deficit_col: str) -> np.ndarray:
    q = p.copy()
    q[deficit_col] = q[deficit_col].fillna(0)  # masked rows only
    return P.design(q, model, deficit_col)


def backtest(spec: str, model: str) -> pd.DataFrame:
    from oasi_model import policy_models as M

    p, dcol, eligible = spec_data(spec)
    X, y, years = matrix(p, model, dcol), p["attempt"].to_numpy(float), p.index.to_numpy()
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


def decision(scores: pd.DataFrame) -> pd.DataFrame:
    """Design §6: beat M0 by > 2 SE of the paired difference; simplest within 1 SE."""
    rows = []
    for spec, g in scores.groupby("spec"):
        wide = g.pivot(index="year", columns="model", values="log_score")
        base = wide["M0"]
        total = wide.sum()
        best = total.drop("M0").idxmax()
        for m in wide.columns:
            d = wide[m] - base
            se = float(np.sqrt(len(d)) * d.std(ddof=1)) if m != "M0" else 0.0
            db = wide[m] - wide[best]
            se_best = float(np.sqrt(len(db)) * db.std(ddof=1)) if m != best else 0.0
            rows.append({"spec": spec, "model": m, "n_scored": len(d),
                         "sum_log_score": round(float(total[m]), 3),
                         "diff_vs_M0": round(float(d.sum()), 3),
                         "se_diff_vs_M0": round(se, 3),
                         "beats_M0_by_2se": bool(m != "M0" and d.sum() > 2 * se),
                         "diff_vs_best": round(float(db.sum()), 3),
                         "within_1se_of_best": bool(m == best or db.sum() > -se_best)})
    out = pd.DataFrame(rows)
    terms = {m: len(P.MODEL_TERMS[m]) for m in MODELS}
    out["n_terms"] = out["model"].map(terms)
    chosen = []
    for spec, g in out.groupby("spec"):
        winners = g[g["beats_M0_by_2se"]]
        if winners.empty:
            pick = "M0"
        else:
            best = g.loc[g["sum_log_score"].idxmax(), "model"]
            ok = winners[winners["within_1se_of_best"] | (winners["model"] == best)]
            pick = ok.sort_values(["n_terms", "sum_log_score"],
                                  ascending=[True, False]).iloc[0]["model"]
        chosen.append({"spec": spec, "chosen_model": pick})
    return out.merge(pd.DataFrame(chosen), on="spec")


def full_fits(models=MODELS, specs=SPECS) -> pd.DataFrame:
    from oasi_model import policy_models as M

    rows = []
    for spec in specs:
        p, dcol, eligible = spec_data(spec)
        y = p["attempt"].to_numpy(float)
        for model in models:
            X = matrix(p, model, dcol)
            fit = M.fit(X[eligible], y[eligible])
            s = fit["samples"]
            elpd, se = M.waic(M.pointwise_loglik(s, X[eligible], y[eligible]))
            params = [("alpha", M.flat(s, "alpha"))]
            if "beta" in s:
                b = M.flat(s, "beta")
                params += [(f"beta_{t}", b[:, i]) for i, t in
                           enumerate(P.MODEL_TERMS[model])]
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


def calibration(scores: pd.DataFrame, spec: str, model: str) -> pd.DataFrame:
    g = scores[(scores["spec"] == spec) & (scores["model"] == model)].copy()
    g["bin"] = pd.cut(g["p_attempt"], [0, 0.1, 0.2, 0.3, 1.0], include_lowest=True)
    out = g.groupby("bin", observed=True).agg(n=("observed", "size"),
                                               mean_predicted=("p_attempt", "mean"),
                                               observed_rate=("observed", "mean"))
    out.insert(0, "model", model)
    out.insert(0, "spec", spec)
    return out.reset_index().round(4).astype({"bin": str})


def ballot_and_lag() -> pd.DataFrame:
    """Conjugate submodels (design §7, §8): Beta(1,1) ballot, Gamma(2,1)-Poisson lag."""
    v = P.ballot_votes()
    k, n = int((v["outcome"] == "adopted").sum()), len(v)
    a_post, b_post = 1 + k, 1 + n - k
    from scipy import stats

    rows = [{"submodel": "ballot", "quantity": "theta_adoption", "n": n, "k": k,
             "posterior": f"Beta({a_post}, {b_post})",
             "mean": round(a_post / (a_post + b_post), 4),
             "q05": round(stats.beta.ppf(0.05, a_post, b_post), 4),
             "q95": round(stats.beta.ppf(0.95, a_post, b_post), 4)}]
    lag = P.lags()["lag_years"].to_numpy()
    shape, rate = 2 + lag.sum(), 1 + len(lag)
    rows.append({"submodel": "lag", "quantity": "lambda_years", "n": len(lag),
                 "k": int(lag.sum()), "posterior": f"Gamma({shape}, {rate})",
                 "mean": round(shape / rate, 4),
                 "q05": round(stats.gamma.ppf(0.05, shape, scale=1 / rate), 4),
                 "q95": round(stats.gamma.ppf(0.95, shape, scale=1 / rate), 4)})
    # Posterior predictive of the lag: negative binomial
    nb = stats.nbinom(shape, rate / (rate + 1))
    for L in range(0, 5):
        prob = nb.pmf(L) if L < 4 else 1 - nb.cdf(3)
        rows.append({"submodel": "lag", "quantity": f"P(lag={L}{'+' if L == 4 else ''})",
                     "n": len(lag), "k": int((lag == L).sum() if L < 4 else (lag >= 4).sum()),
                     "posterior": "predictive", "mean": round(float(prob), 4),
                     "q05": np.nan, "q95": np.nan})
    return pd.DataFrame(rows)


def prior_predictive(draws: int = 200_000) -> pd.DataFrame:
    """Prior predictive check promised in the design note (§5)."""
    from oasi_model import policy_models as M

    rng = np.random.default_rng(M.SEED)
    a = rng.normal(*M.PRIOR_ALPHA, draws)
    b = rng.normal(*M.PRIOR_BETA, draws)
    qs = [0.05, 0.25, 0.5, 0.75, 0.95]
    rows = [{"quantity": "P(attempt) baseline year", **{f"q{int(q*100):02d}":
             round(float(np.quantile(1 / (1 + np.exp(-a)), q)), 4) for q in qs}},
            {"quantity": "odds ratio per unit of a predictor", **{f"q{int(q*100):02d}":
             round(float(np.quantile(np.exp(b), q)), 4) for q in qs}}]
    return pd.DataFrame(rows)


def figure(scores: pd.DataFrame, chosen: dict[str, str]) -> None:
    import _style as st

    st.apply()
    fig, ax = st.plt.subplots(figsize=(10, 4.2))
    p = P.panel()
    for y in p.index[p["deficit_same_year"] == 1]:
        ax.axvspan(y - 0.5, y + 0.5, color=st.BAND, linewidth=0, zorder=0)
    series = [("primary", "M0", st.SERIES[0], "Constant rate (M0)"),
              ("primary", "M1", st.SERIES[2], "Lagged deficit (M1)"),
              ("S2", "M1", st.SERIES[1], "Same-year deficit (S2, M1)")]
    for spec, model, color, label in series:
        g = scores[(scores["spec"] == spec) & (scores["model"] == model)]
        ax.plot(g["year"], g["p_attempt"], color=color, linewidth=2, label=label, zorder=2)
    att = p.index[p["attempt"] == 1]
    att = att[att >= 1980]
    ax.plot(att, [0.02] * len(att), marker="|", markersize=14, linestyle="",
            color=st.MUTED, label="Financing attempt", zorder=3)
    ax.set(title="One-step-ahead probability of a financing attempt, backtest 1980–2026",
           xlabel="Year", ylabel="Predicted probability", ylim=(0, 0.6), xlim=(1979, 2027))
    ax.legend(loc="upper left", fontsize=8, ncol=2)
    st.note(ax, "Each point uses only data up to the previous year. Shaded: deficit years. "
                f"Chosen model, primary specification: {chosen.get('primary', '?')}.")
    st.save(fig, FIGURE)


def summarize() -> None:
    files = sorted(BACKTEST_DIR.glob("backtest_*.csv"))
    scores = pd.concat([pd.read_csv(f) for f in files], ignore_index=True)
    scores = scores.sort_values(["spec", "model", "year"]).reset_index(drop=True)
    missing = {(s, m) for s in SPECS for m in MODELS} - set(
        zip(scores["spec"], scores["model"], strict=True))
    if missing:
        raise SystemExit(f"backtests missing: {sorted(missing)}")
    dec = decision(scores)
    chosen = dict(dec.groupby("spec")["chosen_model"].first())
    post = full_fits()
    cal = pd.concat([calibration(scores, "primary", chosen["primary"]),
                     calibration(scores, "S2", "M1")], ignore_index=True)
    bl = ballot_and_lag()
    prior_predictive().to_csv(OUT / "c1_prior_predictive.csv", index=False)
    scores.to_csv(OUT / "c1_backtest_scores.csv", index=False)
    dec.to_csv(OUT / "c1_decision.csv", index=False)
    post.to_csv(OUT / "c1_posterior_summary.csv", index=False)
    cal.to_csv(OUT / "c1_calibration.csv", index=False)
    bl.to_csv(OUT / "c1_ballot_lag.csv", index=False)
    figure(scores, chosen)
    with pd.option_context("display.width", 220, "display.max_rows", 200):
        print(dec.to_string(index=False))
        print(post[post["parameter"] != "alpha"].to_string(index=False))
        print(cal.to_string(index=False))
        print(bl.to_string(index=False))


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
