"""Stage C3b: revised components (local level, stochastic volatility, indexation
discretion), backtest and final fit.

Design fixed in docs/research/c3b-components-revision.md before fitting. Baselines,
scores and the adoption rule are those of C3 (analysis/models/c3_components.py).

Run from the repository root, one job per process:
    python analysis/models/c3b_components.py backtest full [max_origins]
    python analysis/models/c3b_components.py backtest no_sv        # attribution
    python analysis/models/c3b_components.py backtest fixed_level  # attribution
    python analysis/models/c3b_components.py backtest c3_index     # attribution
    python analysis/models/c3b_components.py final
    python analysis/models/c3b_components.py summarize
    python analysis/models/c3b_components.py rescore             # KDE sensitivity
    python analysis/models/c3b_components.py figures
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

from oasi_model import components as K  # noqa: E402

OUT = C3.OUT
PARTS = C3.PARTS
FIGURES = C3.FIGURES
ORIGINS, H, SEED = C3.ORIGINS, C3.H, C3.SEED
RHAT_MAX = 1.01
CONFIGS = {
    "full": {"sv": True, "level": True, "disc": True},
    "no_sv": {"sv": False, "level": True, "disc": True},
    "fixed_level": {"sv": True, "level": False, "disc": True},
    "c3_index": {"sv": True, "level": True, "disc": False},
}


def backtest(config: str, max_origins: int = 1000) -> pd.DataFrame | None:
    from oasi_model import component_models as CM

    flags = CONFIGS[config]
    p = K.panel()
    runner = CM.JointRunnerB(p, flags)
    PARTS.mkdir(parents=True, exist_ok=True)
    f_scores = PARTS / f"c3b_scores_{config}.csv"
    f_pit = PARTS / f"c3b_pit_{config}.csv"
    done = set(pd.read_csv(f_scores)["origin"]) if f_scores.exists() else set()
    # memory grows with each fit in one process; the driver restarts the process
    # after max_origins and resumes from the per-origin output
    todo = [T for T in ORIGINS if T not in done][:max_origins]
    for T in todo:
        rows, pit = [], []
        fit = runner.run(T)
        rh, refit = C3.rhat_all(fit["samples"]), False
        if rh >= RHAT_MAX:
            fit, refit = runner.run_long(T), True
            rh = C3.rhat_all(fit["samples"])
        failed = rh >= RHAT_MAX
        sim = CM.simulate_b(fit["samples"], p, T, flags, H)
        base = C3.baselines(p, T, np.random.default_rng(SEED + T))
        for h in range(1, H + 1):
            year = T + h
            obs = K.held_u(p, T, year)
            d = sim["u"][:, h - 1]
            q = np.percentile(d, [5, 25, 50, 75, 95])
            b0 = float(base["B0"][h].logpdf(obs))
            b1 = C3.log_kde(base["B1"][h], obs)
            ls = C3.log_kde(d, obs)
            common = {"variant": config, "origin": T, "h": h, "year": year,
                      "u_held_obs": round(obs, 6)}
            rows.append({**common, "model": "C3",
                         # design §4: a fit that fails R-hat after the refit is scored
                         # with the worse baseline (conservative)
                         "log_score": round(min(b0, b1) if failed else ls, 6),
                         "log_score_model": round(ls, 6),
                         "q05": q[0], "q25": q[1], "median": q[2], "q75": q[3], "q95": q[4],
                         "rhat": round(rh, 4), "diverging": fit["diverging"],
                         "refit": refit, "failed": failed})
            rows.append({**common, "model": "B0", "log_score": round(b0, 6)})
            rows.append({**common, "model": "B1", "log_score": round(b1, 6)})
        nxt = p.loc[T + 1]
        for k in ("pi", "r", "q", "v"):
            pit.append({"variant": config, "origin": T, "component": k,
                        "pit": float(np.mean(sim[k][:, 0] <= nxt[k]))})
        if bool(nxt["adjust"]):
            g = sim["gM"][:, 0]
            pit.append({"variant": config, "origin": T, "component": "gM",
                        "pit": float(np.mean(g <= nxt["gM"]))})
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
    pit = pd.read_csv(f_pit).sort_values(["origin"], kind="stable")
    pit.to_csv(f_pit, index=False)
    return out


def log_kde_robust(draws: np.ndarray, x: float) -> float:
    """Gaussian KDE with Silverman's robust bandwidth 0.9 min(sd, IQR/1.349) n^-1/5.

    Sensitivity only (C3b note §8): Scott's rule uses the standard deviation, which a
    few exploding volatility paths inflate until the density is flat everywhere."""
    from scipy import stats

    sd = draws.std(ddof=1)
    iqr = np.subtract(*np.percentile(draws, [75, 25]))
    bw = 0.9 * min(sd, iqr / 1.349) * draws.size ** (-0.2)
    return float(stats.gaussian_kde(draws, bw_method=bw / sd).logpdf(x)[0])


def flagged_cells(scores: pd.DataFrame) -> pd.DataFrame:
    """Cells whose KDE score is inconsistent with the forecast's own 90 % interval:
    outcome inside the interval but score more than 3 below a Gaussian with that
    interval evaluated at its 5 % point."""
    c = scores[scores["model"] == "C3"]
    inside = (c["u_held_obs"] >= c["q05"]) & (c["u_held_obs"] <= c["q95"])
    w = (c["q95"] - c["q05"]) / (2 * 1.645)
    ref = -0.5 * np.log(2 * np.pi * w ** 2) - 0.5 * 1.645 ** 2
    return c[inside & (c["log_score_model"] < ref - 3)]


def rescore() -> pd.DataFrame:
    """Re-run the flagged origins (same seeds and refit rule) and score every h with
    both bandwidths; the Scott score must reproduce the committed one."""
    from oasi_model import component_models as CM

    p = K.panel()
    scores = pd.read_csv(OUT / "c3b_backtest_scores.csv")
    cells = flagged_cells(scores)
    rows = []
    for config, g in cells.groupby("variant", sort=False):
        runner = CM.JointRunnerB(p, CONFIGS[config])
        for T in sorted(g["origin"].unique()):
            fit = runner.run(T)
            if C3.rhat_all(fit["samples"]) >= RHAT_MAX:
                fit = runner.run_long(T)
            sim = CM.simulate_b(fit["samples"], p, T, CONFIGS[config], H)
            for h in range(1, H + 1):
                d = sim["u"][:, h - 1]
                obs = K.held_u(p, T, T + h)
                rows.append({"variant": config, "origin": T, "h": h,
                             "flagged": bool(((g["origin"] == T) & (g["h"] == h)).any()),
                             "log_score_scott": C3.log_kde(d, obs),
                             "log_score_robust": log_kde_robust(d, obs),
                             "max_abs_draw": float(np.abs(d).max())})
            print(config, T, flush=True)
    out = pd.DataFrame(rows).round(6)
    out.to_csv(OUT / "c3b_rescore.csv", index=False)
    return out


def _quant(name: str, f: np.ndarray) -> dict:
    return {"parameter": name, "mean": float(f.mean()), "q05": np.percentile(f, 5),
            "q50": np.percentile(f, 50), "q95": np.percentile(f, 95)}


def final(config: str = "full") -> pd.DataFrame:
    from oasi_model import component_models as CM

    p = K.panel()
    flags = CONFIGS[config]
    suffix = "" if config == "full" else f"_{config}"
    runner = CM.JointRunnerB(p, flags, num_warmup=1000, num_samples=1000)
    fit = runner.run(K.LAST)
    s = fit["samples"]
    rows = [_quant(k, CM.flat(s, k)) for k in
            ("mu_pi", "phi_pi", "mu_r", "phi_r", "b_q", "phi_q", "a_v", "b_v", "lam", "s5",
             "s_vat", "p_skip", "p_extra")]
    if flags["level"]:
        rows.append(_quant("sig_ell", CM.flat(s, "sig_ell")))
    sig_h = CM.flat(s, "sig_h")
    rows += [_quant(f"sig_h_{n}", sig_h[:, i]) for i, n in enumerate(C3.K_EQS)]
    chol = CM.flat(s, "L_omega")
    corr = np.einsum("nij,nkj->nik", chol, chol)
    for i in range(4):
        for j in range(i):
            rows.append(_quant(f"corr_{C3.K_EQS[i]}_{C3.K_EQS[j]}", corr[:, i, j]))
    out = pd.DataFrame(rows).round(4)
    out["rhat"] = round(C3.rhat_all(s), 4)
    out["diverging"] = fit["diverging"]
    out["sample"] = f"{K.FIRST_TRAIN}-{K.LAST}"
    out["config"] = config
    out.to_csv(OUT / f"c3b_posterior{suffix}.csv", index=False)
    # time paths: volatility of each equation and the base-volume level
    years = np.arange(K.FIRST_TRAIN, K.LAST + 1)
    tau = np.exp(CM.flat(s, "h"))
    ell = CM.flat(s, "ell")
    paths = []
    for t, y in enumerate(years):
        row = {"year": int(y)}
        for i, n in enumerate(C3.K_EQS):
            row[f"tau_{n}_q05"], row[f"tau_{n}_q50"], row[f"tau_{n}_q95"] = \
                np.percentile(tau[:, t, i], [5, 50, 95])
        row["ell_q05"], row["ell_q50"], row["ell_q95"] = np.percentile(ell[:, t], [5, 50, 95])
        paths.append(row)
    pd.DataFrame(paths).round(4).to_csv(OUT / f"c3b_paths{suffix}.csv", index=False)
    return out


def summarize() -> None:
    have = [c for c in CONFIGS if (PARTS / f"c3b_scores_{c}.csv").exists()
            and pd.read_csv(PARTS / f"c3b_scores_{c}.csv")["origin"].nunique()
            == len(ORIGINS)]
    scores = pd.concat([pd.read_csv(PARTS / f"c3b_scores_{c}.csv") for c in have])
    pit = pd.concat([pd.read_csv(PARTS / f"c3b_pit_{c}.csv") for c in have])
    scores.to_csv(OUT / "c3b_backtest_scores.csv", index=False)
    pit.to_csv(OUT / "c3b_component_pit_by_origin.csv", index=False)
    summ, cal, pits = C3.summary_tables(scores.drop(columns=["log_score_model", "refit",
                                                            "failed"]), pit)
    fails = (scores[scores["model"] == "C3"].drop_duplicates(["variant", "origin"])
             .groupby("variant", sort=False)[["refit", "failed"]].sum())
    cal = cal.merge(fails.reset_index(), on="variant", how="left")
    summ.to_csv(OUT / "c3b_backtest_summary.csv", index=False)
    cal.to_csv(OUT / "c3b_calibration.csv", index=False)
    pits.to_csv(OUT / "c3b_component_pit.csv", index=False)
    rs = OUT / "c3b_rescore.csv"
    if rs.exists():
        rescored_summary(scores, pd.read_csv(rs)).to_csv(
            OUT / "c3b_backtest_summary_rescored.csv", index=False)
    vs = vs_c3(scores)
    vs.to_csv(OUT / "c3b_vs_c3.csv", index=False)
    with pd.option_context("display.width", 220):
        print(summ.to_string(index=False))
        print(cal.round(3).to_string(index=False))
        print(pits.round(3).to_string(index=False))
        print(vs.to_string(index=False))


def rescored_summary(scores: pd.DataFrame, rescore: pd.DataFrame) -> pd.DataFrame:
    """Sensitivity: flagged cells get the robust-bandwidth score, unless the origin
    failed convergence (then the conservative score stays)."""
    s = scores.copy()
    fl = rescore[rescore["flagged"]].set_index(["variant", "origin", "h"])
    key = pd.MultiIndex.from_frame(s[["variant", "origin", "h"]])
    hit = (s["model"] == "C3").to_numpy() & key.isin(fl.index) & ~s["failed"].fillna(False)
    s.loc[hit, "log_score"] = fl.loc[key[hit], "log_score_robust"].to_numpy()
    summ, _, _ = C3.summary_tables(s.drop(columns=["log_score_model", "refit", "failed"]),
                                   pd.DataFrame(columns=["variant", "component", "pit"]))
    summ.insert(1, "cells_rescored", 0)
    for v in summ["variant"].unique():
        summ.loc[summ["variant"] == v, "cells_rescored"] = int(
            hit[(s["variant"] == v).to_numpy()].sum())
    return summ


def vs_c3(scores: pd.DataFrame) -> pd.DataFrame:
    """Paired log-score difference of each C3b configuration against C3 (descriptive)."""
    c3 = pd.read_csv(OUT / "c3_backtest_scores.csv")
    c3 = c3[(c3["variant"] == "m") & (c3["model"] == "C3")].set_index(["origin", "h"])
    rows = []
    for config, g in scores[scores["model"] == "C3"].groupby("variant", sort=False):
        g = g.set_index(["origin", "h"])
        for h in range(1, H + 1):
            d = (g.xs(h, level="h")["log_score"]
                 - c3.xs(h, level="h")["log_score"]).sort_index().to_numpy()
            se = C3.newey_west_se(d, h - 1)
            rows.append({"variant": config, "h": h, "diff_vs_c3": d.mean(), "se_nw": se,
                         "z": d.mean() / se})
    return pd.DataFrame(rows).round(4)


def figures() -> None:
    import _style as st
    from matplotlib.patches import Patch
    from matplotlib.ticker import MaxNLocator

    st.apply()
    p = K.panel()
    scores = pd.read_csv(OUT / "c3b_backtest_scores.csv")
    c3 = pd.read_csv(OUT / "c3_backtest_scores.csv")
    b = scores[(scores["variant"] == "full") & (scores["model"] == "C3")]
    a = c3[(c3["variant"] == "m") & (c3["model"] == "C3")]
    blue, orange = st.SERIES[0], st.SERIES[1]

    fig, axes = st.plt.subplots(2, 2, figsize=(10, 7), sharey=True)
    for ax, T in zip(axes.flat, C3.FAN_ORIGINS, strict=True):
        g = b[b["origin"] == T].sort_values("h")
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
               st.plt.Line2D([], [], color=blue, linewidth=2, label="C3b median"),
               Patch(color=blue, alpha=0.30, label="C3b 50% interval"),
               Patch(color=blue, alpha=0.15, label="C3b 90% interval"),
               st.plt.Line2D([], [], color=st.MUTED, linewidth=1, linestyle="--",
                             label="C3 90% interval")]
    fig.legend(handles=handles, loc="lower center", ncol=3, fontsize=8,
               bbox_to_anchor=(0.5, 0.0))
    fig.suptitle("C3b backtest: five-year forecasts under the law held at the origin",
                 x=0.01, ha="left", fontsize=12, fontweight="bold", color=st.TEXT)
    fig.tight_layout(rect=(0, 0.08, 1, 0.97))
    fig.savefig(FIGURES / "c3b_backtest_fans.png", dpi=160)
    st.plt.close(fig)

    summ = pd.read_csv(OUT / "c3b_backtest_summary.csv")
    old = pd.read_csv(OUT / "c3_backtest_summary.csv")
    old = old[old["variant"] == "m"]
    fig, ax = st.plt.subplots(figsize=(10, 4.8))
    ax.axhline(0, color=st.MUTED, linewidth=0.8)
    rsc = pd.read_csv(OUT / "c3b_backtest_summary_rescored.csv")
    series = [(old, "C3", st.MUTED, -0.27),
              (summ[summ["variant"] == "full"], "C3b, registered scoring (decision)", blue,
               -0.09),
              (rsc[rsc["variant"] == "full"], "C3b, robust KDE in flagged cells", st.SERIES[3],
               0.09),
              (rsc[rsc["variant"] == "fixed_level"],
               "C3b without drifting level, robust KDE (attribution)", st.SERIES[2], 0.27)]
    for g, lab, color, dx in series:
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
    ax.set_title("Adoption rule: mean difference ± 2 SE (above zero: model better)",
                 fontsize=11)
    ax.legend(loc="lower left", fontsize=8)
    st.save(fig, FIGURES / "c3b_backtest_scores.png")

    # volatility from the fixed-level fit: the full C3b final fit did not converge
    paths = OUT / "c3b_paths_fixed_level.csv"
    if paths.exists():
        pt = pd.read_csv(paths)
        names = {"pi": "Inflation", "r": "Real wages", "q": "Base volume",
                 "v": "Expenditure volume"}
        fig, ax = st.plt.subplots(figsize=(10, 4.8))
        for (k, lab), color in zip(names.items(), st.SERIES, strict=True):
            ax.fill_between(pt["year"], pt[f"tau_{k}_q05"], pt[f"tau_{k}_q95"],
                            color=color, alpha=0.12, linewidth=0)
            ax.plot(pt["year"], pt[f"tau_{k}_q50"], color=color, linewidth=2, label=lab)
        ax.xaxis.set_major_locator(MaxNLocator(integer=True))
        ax.set_ylabel("Shock scale (pp), posterior median and 90%", fontsize=8)
        ax.set_title("Estimated volatility of the four component shocks, 1976–2025 "
                     "(C3b without drifting level)", fontsize=11)
        ax.legend(loc="upper right", fontsize=8)
        st.save(fig, FIGURES / "c3b_volatility.png")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    cmd = sys.argv[1]
    if cmd == "backtest":
        backtest(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1000)
    elif cmd == "final":
        print(final(sys.argv[2] if len(sys.argv) > 2 else "full").to_string(index=False))
    elif cmd == "summarize":
        summarize()
    elif cmd == "rescore":
        print(rescore().to_string(index=False))
    elif cmd == "figures":
        figures()
    else:
        raise SystemExit(f"unknown command {cmd}")


if __name__ == "__main__":
    main()
