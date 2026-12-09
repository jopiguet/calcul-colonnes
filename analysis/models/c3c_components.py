"""Stage C3c: bounded (stationary) volatility, fixed base level with a contraction
regime, C3b indexation calendar. Backtest and final fit.

Design fixed in docs/research/c3c-components-revision.md before fitting. Baselines and
the adoption rule are those of C3; KDE scores use Silverman's robust bandwidth for C3c
and B1 (design §4).

Run from the repository root:
    scripts/run_component_backtests.sh c3c full
    scripts/run_component_backtests.sh c3c no_regime     # attribution
    python analysis/models/c3c_components.py final
    python analysis/models/c3c_components.py summarize
    python analysis/models/c3c_components.py figures
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))
sys.path.insert(0, str(ROOT / "analysis/exploratory"))
sys.path.insert(0, str(ROOT / "analysis/models"))

import c3_components as C3  # noqa: E402
import c3b_components as C3B  # noqa: E402

from oasi_model import components as K  # noqa: E402

OUT, PARTS, FIGURES = C3.OUT, C3.PARTS, C3.FIGURES
ORIGINS, H, SEED = C3.ORIGINS, C3.H, C3.SEED
RHAT_MAX = 1.01
CONFIGS = {"full": {"regime": True}, "no_regime": {"regime": False}}
log_kde = C3B.log_kde_robust


def backtest(config: str, max_origins: int = 1000) -> pd.DataFrame | None:
    from oasi_model import component_models as CM

    flags = CONFIGS[config]
    p = K.panel()
    runner = CM.JointRunnerC(p, flags)
    PARTS.mkdir(parents=True, exist_ok=True)
    f_scores = PARTS / f"c3c_scores_{config}.csv"
    f_pit = PARTS / f"c3c_pit_{config}.csv"
    done = set(pd.read_csv(f_scores)["origin"]) if f_scores.exists() else set()
    todo = [T for T in ORIGINS if T not in done][:max_origins]
    for T in todo:
        rows, pit = [], []
        fit = runner.run(T)
        rh, refit = C3.rhat_all(fit["samples"]), False
        if rh >= RHAT_MAX:
            fit, refit = runner.run_long(T), True
            rh = C3.rhat_all(fit["samples"])
        failed = rh >= RHAT_MAX
        sim = CM.simulate_c(fit["samples"], p, T, flags, H)
        base = C3.baselines(p, T, np.random.default_rng(SEED + T))
        for h in range(1, H + 1):
            year = T + h
            obs = K.held_u(p, T, year)
            d = sim["u"][:, h - 1]
            q = np.percentile(d, [5, 25, 50, 75, 95])
            b0 = float(base["B0"][h].logpdf(obs))
            b1 = log_kde(base["B1"][h], obs)
            ls = log_kde(d, obs)
            common = {"variant": config, "origin": T, "h": h, "year": year,
                      "u_held_obs": round(obs, 6)}
            rows.append({**common, "model": "C3",
                         "log_score": round(min(b0, b1) if failed else ls, 6),
                         "log_score_model": round(ls, 6),
                         "q05": q[0], "q25": q[1], "median": q[2], "q75": q[3], "q95": q[4],
                         "p_contraction": float(sim["contraction"][:, h - 1].mean()),
                         "max_abs_draw": float(np.abs(d).max()),
                         "rhat": round(rh, 4), "diverging": fit["diverging"],
                         "refit": refit, "failed": failed})
            rows.append({**common, "model": "B0", "log_score": round(b0, 6)})
            rows.append({**common, "model": "B1", "log_score": round(b1, 6)})
        nxt = p.loc[T + 1]
        for k in ("pi", "r", "q", "v"):
            pit.append({"variant": config, "origin": T, "component": k,
                        "pit": float(np.mean(sim[k][:, 0] <= nxt[k]))})
        if bool(nxt["adjust"]):
            pit.append({"variant": config, "origin": T, "component": "gM",
                        "pit": float(np.mean(sim["gM"][:, 0] <= nxt["gM"]))})
        pd.DataFrame(rows).round(6).to_csv(f_scores, mode="a", index=False,
                                           header=not f_scores.exists())
        pd.DataFrame(pit).round(6).to_csv(f_pit, mode="a", index=False,
                                          header=not f_pit.exists())
        print(T, round(rh, 3), fit["diverging"], "refit" if refit else "",
              "FAILED" if failed else "", flush=True)
    if len(set(pd.read_csv(f_scores)["origin"])) < len(ORIGINS):
        return None
    out = pd.read_csv(f_scores).sort_values(["origin", "h", "model"], kind="stable")
    out.to_csv(f_scores, index=False)
    pd.read_csv(f_pit).sort_values(["origin"], kind="stable").to_csv(f_pit, index=False)
    return out


def final() -> pd.DataFrame:
    """Final fit 1976-2025: 1000/1000; if R-hat >= 1.01, one refit with 2000/2000 and a
    new seed (the backtest refit rule, one step longer)."""
    from oasi_model import component_models as CM

    p = K.panel()
    runner = CM.JointRunnerC(p, num_warmup=1000, num_samples=1000)
    fit = runner.run(K.LAST)
    draws = "1000/1000"
    if C3.rhat_all(fit["samples"]) >= RHAT_MAX:
        long = CM.JointRunnerC(p, num_warmup=2000, num_samples=2000)
        fit = long.run(K.LAST, seed_offset=1)
        draws = "2000/2000, seed+1"
    s = fit["samples"]
    q = C3B._quant
    rows = [q(k, CM.flat(s, k)) for k in
            ("mu_pi", "phi_pi", "mu_r", "phi_r", "a_q", "b_q", "phi_q", "a_v", "b_v",
             "lam", "s5", "s_vat", "p_skip", "p_extra", "delta", "p_in", "p_stay")]
    for name in ("mu_h", "phi_h", "sig_h"):
        f = CM.flat(s, name)
        rows += [q(f"{name}_{n}", f[:, i]) for i, n in enumerate(C3.K_EQS)]
    chol = CM.flat(s, "L_omega")
    corr = np.einsum("nij,nkj->nik", chol, chol)
    for i in range(4):
        for j in range(i):
            rows.append(q(f"corr_{C3.K_EQS[i]}_{C3.K_EQS[j]}", corr[:, i, j]))
    out = pd.DataFrame(rows).round(4)
    out["rhat"] = round(C3.rhat_all(s), 4)
    out["diverging"] = fit["diverging"]
    out["sample"] = f"{K.FIRST_TRAIN}-{K.LAST}"
    out["draws"] = draws
    out.to_csv(OUT / "c3c_posterior.csv", index=False)
    years = np.arange(K.FIRST_TRAIN, K.LAST + 1)
    tau, pc = np.exp(CM.flat(s, "h")), CM.flat(s, "p_contr")
    paths = []
    for t, y in enumerate(years):
        row = {"year": int(y)}
        for i, n in enumerate(C3.K_EQS):
            row[f"tau_{n}_q05"], row[f"tau_{n}_q50"], row[f"tau_{n}_q95"] = \
                np.percentile(tau[:, t, i], [5, 50, 95])
        row["p_contraction_mean"] = pc[:, t].mean()
        row["q"] = p.loc[y, "q"]
        paths.append(row)
    pd.DataFrame(paths).round(4).to_csv(OUT / "c3c_paths.csv", index=False)
    return out


def summarize() -> None:
    have = [c for c in CONFIGS if (PARTS / f"c3c_scores_{c}.csv").exists()
            and pd.read_csv(PARTS / f"c3c_scores_{c}.csv")["origin"].nunique()
            == len(ORIGINS)]
    scores = pd.concat([pd.read_csv(PARTS / f"c3c_scores_{c}.csv") for c in have])
    pit = pd.concat([pd.read_csv(PARTS / f"c3c_pit_{c}.csv") for c in have])
    scores.to_csv(OUT / "c3c_backtest_scores.csv", index=False)
    pit.to_csv(OUT / "c3c_component_pit_by_origin.csv", index=False)
    extra = ["log_score_model", "refit", "failed", "p_contraction", "max_abs_draw"]
    summ, cal, pits = C3.summary_tables(scores.drop(columns=extra), pit)
    fails = (scores[scores["model"] == "C3"].drop_duplicates(["variant", "origin"])
             .assign(refit=lambda x: x["refit"].astype(bool),
                     failed=lambda x: x["failed"].astype(bool))
             .groupby("variant", sort=False)[["refit", "failed"]].sum())
    cal = cal.merge(fails.reset_index(), on="variant", how="left")
    summ.to_csv(OUT / "c3c_backtest_summary.csv", index=False)
    cal.to_csv(OUT / "c3c_calibration.csv", index=False)
    pits.to_csv(OUT / "c3c_component_pit.csv", index=False)
    with pd.option_context("display.width", 220):
        print(summ.to_string(index=False))
        print(cal.round(3).to_string(index=False))
        print(pits.round(3).to_string(index=False))


def figures() -> None:
    import _style as st
    from matplotlib.patches import Patch
    from matplotlib.ticker import MaxNLocator

    st.apply()
    p = K.panel()
    scores = pd.read_csv(OUT / "c3c_backtest_scores.csv")
    c = scores[(scores["variant"] == "full") & (scores["model"] == "C3")]
    old = pd.read_csv(OUT / "c3_backtest_scores.csv")
    a = old[(old["variant"] == "m") & (old["model"] == "C3")]
    blue, orange = st.SERIES[0], st.SERIES[1]

    fig, axes = st.plt.subplots(2, 2, figsize=(10, 7), sharey=True)
    for ax, T in zip(axes.flat, (1990, 1992, 2008, 2015), strict=True):
        g = c[c["origin"] == T].sort_values("h")
        g0 = a[a["origin"] == T].sort_values("h")
        hist = p.loc[T - 6:T, "u"]
        u_t = p.loc[T, "u"]
        xs = [T, *g["year"]]
        ax.axhline(0, color=st.MUTED, linewidth=0.8)
        ax.axvline(T, color=st.MUTED, linewidth=0.8, linestyle=":")
        ax.fill_between(xs, [u_t, *g["q05"]], [u_t, *g["q95"]], color=blue, alpha=0.15,
                        linewidth=0)
        ax.fill_between(xs, [u_t, *g["q25"]], [u_t, *g["q75"]], color=blue, alpha=0.30,
                        linewidth=0)
        ax.plot(xs, [u_t, *g["median"]], color=blue, linewidth=2)
        ax.plot(xs, [u_t, *g0["q05"]], color=st.MUTED, linewidth=1, linestyle="--")
        ax.plot(xs, [u_t, *g0["q95"]], color=st.MUTED, linewidth=1, linestyle="--")
        ax.plot(hist.index, hist.values, color=st.TEXT, linewidth=2)
        ax.plot(g["year"], g["u_held_obs"], color=orange, linewidth=2, marker="o",
                markersize=5)
        ax.set_title(f"Forecast from {T}", fontsize=11)
        ax.xaxis.set_major_locator(MaxNLocator(integer=True))
    for ax in axes[:, 0]:
        ax.set_ylabel("Distribution result, % of expenditure", fontsize=8)
    handles = [st.plt.Line2D([], [], color=st.TEXT, linewidth=2, label="Realised, to origin"),
               st.plt.Line2D([], [], color=orange, linewidth=2, marker="o", markersize=5,
                             label="Realised after origin, financing rules of the origin"),
               st.plt.Line2D([], [], color=blue, linewidth=2, label="C3c median"),
               Patch(color=blue, alpha=0.30, label="C3c 50% interval"),
               Patch(color=blue, alpha=0.15, label="C3c 90% interval"),
               st.plt.Line2D([], [], color=st.MUTED, linewidth=1, linestyle="--",
                             label="C3 90% interval")]
    fig.legend(handles=handles, loc="lower center", ncol=3, fontsize=8,
               bbox_to_anchor=(0.5, 0.0))
    fig.suptitle("C3c backtest: five-year forecasts under the law held at the origin",
                 x=0.01, ha="left", fontsize=12, fontweight="bold", color=st.TEXT)
    fig.tight_layout(rect=(0, 0.08, 1, 0.97))
    fig.savefig(FIGURES / "c3c_backtest_fans.png", dpi=160)
    st.plt.close(fig)

    summ = pd.read_csv(OUT / "c3c_backtest_summary.csv")
    fig, ax = st.plt.subplots(figsize=(10, 4.8))
    ax.axhline(0, color=st.MUTED, linewidth=0.8)
    series = [(summ[summ["variant"] == "full"], "C3c (decision)", blue, -0.1),
              (summ[summ["variant"] == "no_regime"], "C3c without regime (attribution)",
               st.SERIES[2], 0.1)]
    for g, lab, color, dx in series:
        if g.empty:
            continue
        ax.errorbar(g["h"] + dx, g["diff_vs_best"], yerr=2 * g["se_nw"], fmt="o",
                    color=color, markersize=7, capsize=4, linewidth=1.5, label=lab)
        bad = g[~g["non_inferior"]]
        ax.plot(bad["h"] + dx, bad["diff_vs_best"], "o", markersize=12, mfc="none",
                color=orange)
    ax.plot([], [], "o", markersize=12, mfc="none", color=orange,
            label="Below −2 SE (inferior)")
    ax.set_xticks(range(1, H + 1))
    ax.set_xlabel("Years ahead", fontsize=8)
    ax.set_ylabel("Model minus best baseline, log score", fontsize=8)
    ax.set_title("C3c adoption rule: mean difference ± 2 SE, robust KDE (above zero: "
                 "model better)", fontsize=11)
    ax.legend(loc="lower left", fontsize=8)
    st.save(fig, FIGURES / "c3c_backtest_scores.png")

    paths = OUT / "c3c_paths.csv"
    if paths.exists():
        pt = pd.read_csv(paths)
        fig, axes = st.plt.subplots(2, 1, figsize=(10, 6.5), sharex=True)
        ax = axes[0]
        ax.axhline(0, color=st.MUTED, linewidth=0.8)
        ax.bar(pt["year"], pt["q"], color=st.SERIES[2], width=0.7)
        ax.set_ylabel("Base volume growth q (pp)", fontsize=8)
        ax.set_title("Base volume beyond wages, and the estimated chance of a contraction "
                     "year", fontsize=11)
        ax = axes[1]
        ax.plot(pt["year"], pt["p_contraction_mean"], color=blue, linewidth=2)
        ax.set_ylim(0, 1)
        ax.set_ylabel("P(contraction), filtered, 1976–2025 fit", fontsize=8)
        ax.xaxis.set_major_locator(MaxNLocator(integer=True))
        st.save(fig, FIGURES / "c3c_regime.png")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    cmd = sys.argv[1]
    if cmd == "backtest":
        backtest(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1000)
    elif cmd == "final":
        print(final().to_string(index=False))
    elif cmd == "summarize":
        summarize()
    elif cmd == "figures":
        figures()
    else:
        raise SystemExit(f"unknown command {cmd}")


if __name__ == "__main__":
    main()
