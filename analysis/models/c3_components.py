"""Stage C3: economic and demographic components, backtest and final fit.

Design fixed in docs/research/c3-components.md before fitting.

Run from the repository root (requires the ``bayesian`` extra), one job per process:
    python analysis/models/c3_components.py backtest m        # primary
    python analysis/models/c3_components.py backtest m_lag    # indexation sensitivity
    python analysis/models/c3_components.py returns
    python analysis/models/c3_components.py final
    python analysis/models/c3_components.py summarize
    python analysis/models/c3_components.py figures

Writes to data/reference/component_model/.
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import stats

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))
sys.path.insert(0, str(ROOT / "analysis/exploratory"))

from oasi_model import components as K  # noqa: E402

OUT = ROOT / "data/reference/component_model"
FIGURES = ROOT / "docs/research/figures"
FAN_ORIGINS = (1990, 1999, 2008, 2015)
PARTS = OUT / "backtest_parts"
ORIGINS = range(1985, 2021)
H = 5
N_SIM = 4000
RETURN_ORIGINS = range(2005, 2025)
K_EQS = ("pi", "r", "q", "v")
SEED = 20261202


def rhat_all(samples: dict) -> float:
    from oasi_model.policy_models import rhat

    vals = []
    for v in samples.values():
        c = v.reshape(v.shape[0], v.shape[1], -1)
        keep = c.std(axis=(0, 1)) > 1e-12
        if keep.any():
            vals.append(rhat(c[:, :, keep]))
    return float(max(vals))


def log_kde(draws: np.ndarray, x: float) -> float:
    return float(stats.gaussian_kde(draws).logpdf(x)[0])


def baselines(p: pd.DataFrame, origin: int, rng: np.random.Generator) -> dict:
    """Predictive draws/densities of B0 (random walk) and B1 (AR(1)) for h = 1..H."""
    u = p.loc[K.FIRST_TRAIN:origin, "u"].to_numpy()
    du = np.diff(u)
    n = du.size
    s0 = np.sqrt(np.mean(du ** 2))
    b0 = {h: stats.t(df=n, loc=u[-1], scale=s0 * np.sqrt(h)) for h in range(1, H + 1)}
    y, x = u[1:], u[:-1]
    X = np.column_stack([np.ones_like(x), x])
    xtx_inv = np.linalg.inv(X.T @ X)
    beta = xtx_inv @ X.T @ y
    df = y.size - 2
    s2 = float(np.sum((y - X @ beta) ** 2) / df)
    sig2 = df * s2 / rng.chisquare(df, N_SIM)
    chol = np.linalg.cholesky(xtx_inv)
    betas = beta + np.sqrt(sig2)[:, None] * (rng.standard_normal((N_SIM, 2)) @ chol.T)
    level = np.full(N_SIM, u[-1])
    b1 = {}
    for h in range(1, H + 1):
        level = betas[:, 0] + betas[:, 1] * level + np.sqrt(sig2) * rng.standard_normal(N_SIM)
        b1[h] = level.copy()
    return {"B0": b0, "B1": b1}


def backtest(variant: str) -> pd.DataFrame:
    from oasi_model import component_models as CM

    p = K.panel()
    runner = CM.JointRunner(p, variant=variant)
    rows, pit = [], []
    for T in ORIGINS:
        fit = runner.run(T)
        rh = rhat_all(fit["samples"])
        sim = CM.simulate(fit["samples"], p, T, H, variant=variant)
        rng = np.random.default_rng(SEED + T)
        base = baselines(p, T, rng)
        for h in range(1, H + 1):
            year = T + h
            obs = K.held_u(p, T, year)
            d = sim["u"][:, h - 1]
            q = np.percentile(d, [5, 25, 50, 75, 95])
            common = {"variant": variant, "origin": T, "h": h, "year": year,
                      "u_held_obs": round(obs, 6)}
            rows.append({**common, "model": "C3", "log_score": round(log_kde(d, obs), 6),
                         "q05": q[0], "q25": q[1], "median": q[2], "q75": q[3], "q95": q[4],
                         "rhat": round(rh, 4), "diverging": fit["diverging"]})
            rows.append({**common, "model": "B0",
                         "log_score": round(float(base["B0"][h].logpdf(obs)), 6)})
            rows.append({**common, "model": "B1",
                         "log_score": round(log_kde(base["B1"][h], obs), 6)})
        nxt = p.loc[T + 1]
        for k in ("pi", "r", "q", "v"):
            pit.append({"variant": variant, "origin": T, "component": k,
                        "pit": float(np.mean(sim[k][:, 0] <= nxt[k]))})
        if bool(nxt["adjust"]) and np.any(sim["gM"][:, 0] != 0):
            pit.append({"variant": variant, "origin": T, "component": "gM",
                        "pit": float(np.mean(sim["gM"][:, 0] <= nxt["gM"]))})
        print(T, round(rh, 3), fit["diverging"], flush=True)
    PARTS.mkdir(parents=True, exist_ok=True)
    out = pd.DataFrame(rows).round(6)
    out.to_csv(PARTS / f"scores_{variant}.csv", index=False)
    pd.DataFrame(pit).round(6).to_csv(PARTS / f"pit_{variant}.csv", index=False)
    return out


def returns_backtest() -> pd.DataFrame:
    from oasi_model import component_models as CM

    p = K.panel()
    years = p.loc[K.FIRST_RETURN:K.LAST].index.to_numpy()
    rho = p.loc[years, "rho"].to_numpy()
    rows = []
    for T in RETURN_ORIGINS:
        mask = years <= T
        obs = float(p.loc[T + 1, "rho"])
        for student in (True, False):
            s = CM.fit_returns(rho, mask, student)
            mu, sig = CM.flat(s, "mu_rho"), CM.flat(s, "sigma_rho")
            if student:
                dens = stats.t.pdf(obs, df=CM.flat(s, "nu"), loc=mu, scale=sig)
            else:
                dens = stats.norm.pdf(obs, loc=mu, scale=sig)
            rows.append({"origin": T, "year": T + 1, "model": "student" if student else "normal",
                         "rho_obs": round(obs, 6),
                         "log_score": round(float(np.log(np.mean(dens))), 6)})
    out = pd.DataFrame(rows)
    out.to_csv(OUT / "c3_return_scores.csv", index=False)
    s = CM.fit_returns(rho, np.ones_like(years, dtype=bool), True, 1000, 1000)
    summ = []
    for k in ("mu_rho", "sigma_rho", "nu"):
        f = CM.flat(s, k)
        summ.append({"parameter": k, "mean": f.mean(), "q05": np.percentile(f, 5),
                     "q50": np.percentile(f, 50), "q95": np.percentile(f, 95)})
    from oasi_model.policy_models import rhat
    pd.DataFrame(summ).round(4).assign(
        rhat=round(max(rhat(s[k]) for k in s), 4), sample=f"{years[0]}-{years[-1]}"
    ).to_csv(OUT / "c3_return_posterior.csv", index=False)
    return out


def final() -> pd.DataFrame:
    from oasi_model import component_models as CM

    p = K.panel()
    runner = CM.JointRunner(p, num_warmup=1000, num_samples=1000)
    fit = runner.run(K.LAST)
    s = fit["samples"]
    rows = []
    for k in ("mu_pi", "phi_pi", "mu_r", "phi_r", "a_q", "b_q", "phi_q", "a_v", "b_v",
              "lam", "s5", "s_vat"):
        f = CM.flat(s, k)
        rows.append({"parameter": k, "mean": f.mean(), "q05": np.percentile(f, 5),
                     "q50": np.percentile(f, 50), "q95": np.percentile(f, 95)})
    tau = CM.flat(s, "tau")
    for i, name in enumerate(K_EQS):
        f = tau[:, i]
        rows.append({"parameter": f"tau_{name}", "mean": f.mean(),
                     "q05": np.percentile(f, 5), "q50": np.percentile(f, 50),
                     "q95": np.percentile(f, 95)})
    chol = CM.flat(s, "L_omega")
    corr = np.einsum("nij,nkj->nik", chol, chol)
    for i in range(4):
        for j in range(i):
            f = corr[:, i, j]
            rows.append({"parameter": f"corr_{K_EQS[i]}_{K_EQS[j]}", "mean": f.mean(),
                         "q05": np.percentile(f, 5), "q50": np.percentile(f, 50),
                         "q95": np.percentile(f, 95)})
    out = pd.DataFrame(rows).round(4)
    out["rhat"] = round(rhat_all(s), 4)
    out["diverging"] = fit["diverging"]
    out["sample"] = f"{K.FIRST_TRAIN}-{K.LAST}"
    out.to_csv(OUT / "c3_posterior.csv", index=False)
    return out



def newey_west_se(x: np.ndarray, lag: int) -> float:
    x = x - x.mean()
    n = x.size
    var = float(np.sum(x * x) / n)
    for ell in range(1, lag + 1):
        var += 2 * (1 - ell / (lag + 1)) * float(np.sum(x[ell:] * x[:-ell]) / n)
    return float(np.sqrt(max(var, 0.0) / n))


def summary_tables(scores: pd.DataFrame, pit: pd.DataFrame) -> tuple[pd.DataFrame, ...]:
    """Adoption summary, calibration and component PIT from the per-origin outputs."""
    summary, cal, pits = [], [], []
    for variant, s in scores.groupby("variant", sort=False):
        wide = s.pivot_table(index=["origin", "h"], columns="model", values="log_score")
        for h in range(1, H + 1):
            w = wide.xs(h, level="h").sort_index()
            means = w.mean()
            best = "B0" if means["B0"] >= means["B1"] else "B1"
            diff = (w["C3"] - w[best]).to_numpy()
            se = newey_west_se(diff, h - 1)
            summary.append({"variant": variant, "h": h, "n": len(w),
                            "mean_C3": means["C3"], "mean_B0": means["B0"],
                            "mean_B1": means["B1"], "best_baseline": best,
                            "diff_vs_best": diff.mean(), "se_nw": se,
                            "z": diff.mean() / se,
                            "non_inferior": diff.mean() > -2 * se,
                            "superior": diff.mean() > 2 * se})
            c = s[(s["model"] == "C3") & (s["h"] == h)]
            o = c["u_held_obs"]
            cal.append({"variant": variant, "h": h, "n": len(c),
                        "cover50": ((o >= c["q25"]) & (o <= c["q75"])).mean(),
                        "cover90": ((o >= c["q05"]) & (o <= c["q95"])).mean(),
                        "mean_error_median": (c["median"] - o).mean(),
                        "width90": (c["q95"] - c["q05"]).mean(),
                        "max_rhat": c["rhat"].max(),
                        "divergences": int(c.drop_duplicates("origin")["diverging"].sum())})
    for (variant, comp), g in pit.groupby(["variant", "component"], sort=False):
        x = g["pit"]
        pits.append({"variant": variant, "component": comp, "n": len(x),
                     "cover50": ((x >= 0.25) & (x <= 0.75)).mean(),
                     "cover90": ((x >= 0.05) & (x <= 0.95)).mean(),
                     "mean_pit": x.mean()})
    return (pd.DataFrame(summary).round(4), pd.DataFrame(cal).round(4),
            pd.DataFrame(pits).round(4))


def summarize() -> None:
    p = K.panel()
    cols = ["u", "s", "k", "c", "B", "E", "vat", "pi", "w", "r", "q", "v", "gM", "adjust",
            "m", "o", "d", "e_vat", "rho"]
    p[cols].round(6).to_csv(OUT / "c3_panel.csv")
    variants = [v for v in ("m", "m_lag") if (PARTS / f"scores_{v}.csv").exists()]
    scores = pd.concat([pd.read_csv(PARTS / f"scores_{v}.csv") for v in variants])
    pit = pd.concat([pd.read_csv(PARTS / f"pit_{v}.csv") for v in variants])
    scores.to_csv(OUT / "c3_backtest_scores.csv", index=False)
    pit.to_csv(OUT / "c3_component_pit_by_origin.csv", index=False)
    summ, cal, pits = summary_tables(scores, pit)
    summ.to_csv(OUT / "c3_backtest_summary.csv", index=False)
    cal.to_csv(OUT / "c3_calibration.csv", index=False)
    pits.to_csv(OUT / "c3_component_pit.csv", index=False)
    rs = pd.read_csv(OUT / "c3_return_scores.csv").pivot_table(
        index="origin", columns="model", values="log_score")
    d = (rs["student"] - rs["normal"]).to_numpy()
    with pd.option_context("display.width", 200):
        print(summ.to_string(index=False))
        print(cal.round(3).to_string(index=False))
        print(pits.round(3).to_string(index=False))
        print(f"returns student - normal: {d.mean():.3f} "
              f"(SE {d.std(ddof=1) / np.sqrt(d.size):.3f})")


def figures() -> None:
    """c3_backtest_fans.png and c3_backtest_scores.png from the committed outputs."""
    import _style as st
    from matplotlib.patches import Patch
    from matplotlib.ticker import MaxNLocator

    st.apply()
    p = K.panel()
    scores = pd.read_csv(OUT / "c3_backtest_scores.csv")
    c = scores[(scores["variant"] == "m") & (scores["model"] == "C3")]
    blue, orange, green = st.SERIES[0], st.SERIES[1], st.SERIES[2]

    fig, axes = st.plt.subplots(2, 2, figsize=(10, 7), sharey=True)
    for ax, T in zip(axes.flat, FAN_ORIGINS, strict=True):
        g = c[c["origin"] == T].sort_values("h")
        hist = p.loc[T - 6:T, "u"]
        ax.axhline(0, color=st.MUTED, linewidth=0.8)
        ax.axvline(T, color=st.MUTED, linewidth=0.8, linestyle=":")
        xs = [T, *g["year"]]
        u_t = p.loc[T, "u"]
        ax.fill_between(xs, [u_t, *g["q05"]], [u_t, *g["q95"]], color=blue, alpha=0.15,
                        linewidth=0)
        ax.fill_between(xs, [u_t, *g["q25"]], [u_t, *g["q75"]], color=blue, alpha=0.30,
                        linewidth=0)
        ax.plot(xs, [u_t, *g["median"]], color=blue, linewidth=2)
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
               st.plt.Line2D([], [], color=blue, linewidth=2, label="C3 median"),
               Patch(color=blue, alpha=0.30, label="C3 50% interval"),
               Patch(color=blue, alpha=0.15, label="C3 90% interval")]
    fig.legend(handles=handles, loc="lower center", ncol=3, fontsize=8,
               bbox_to_anchor=(0.5, 0.0))
    fig.suptitle("C3 backtest: five-year forecasts under the law held at the origin",
                 x=0.01, ha="left", fontsize=12, fontweight="bold", color=st.TEXT)
    fig.tight_layout(rect=(0, 0.08, 1, 0.97))
    FIGURES.mkdir(parents=True, exist_ok=True)
    fig.savefig(FIGURES / "c3_backtest_fans.png", dpi=160)
    st.plt.close(fig)

    summ = pd.read_csv(OUT / "c3_backtest_summary.csv")
    summ = summ[summ["variant"] == "m"]
    wide = scores[scores["variant"] == "m"].pivot_table(
        index=["origin", "h"], columns="model", values="log_score").reset_index()
    fig, axes = st.plt.subplots(2, 1, figsize=(10, 7.5))
    ax = axes[0]
    ax.axhline(0, color=st.MUTED, linewidth=0.8)
    ok = summ["non_inferior"].to_numpy()
    for flag, color, lab in ((True, st.TEXT, "Non-inferior (above −2 SE)"),
                             (False, orange, "Inferior (below −2 SE)")):
        g = summ[ok == flag]
        ax.errorbar(g["h"], g["diff_vs_best"], yerr=2 * g["se_nw"], fmt="o", color=color,
                    markersize=7, capsize=4, linewidth=1.5, label=lab)
    for r in summ.itertuples():
        ax.annotate(r.best_baseline, (r.h, r.diff_vs_best), xytext=(8, 0),
                    textcoords="offset points", va="center", fontsize=8, color=st.MUTED)
    ax.set_xticks(range(1, H + 1))
    ax.set_xlabel("Years ahead", fontsize=8)
    ax.set_ylabel("C3 minus best baseline, log score", fontsize=8)
    ax.set_title("Adoption rule: mean difference ± 2 SE (above zero: C3 better)", fontsize=11)
    ax.legend(loc="lower left", fontsize=8)
    ax = axes[1]
    ax.axhline(0, color=st.MUTED, linewidth=0.8)
    for h, color in ((1, blue), (5, green)):
        g = wide[wide["h"] == h].sort_values("origin")
        best = summ.set_index("h").loc[h, "best_baseline"]
        ax.plot(g["origin"], g["C3"] - g[best], color=color, linewidth=2, marker="o",
                markersize=4, label=f"{h} year{'s' if h > 1 else ''} ahead (vs {best})")
    ax.xaxis.set_major_locator(MaxNLocator(integer=True))
    ax.set_xlabel("Origin", fontsize=8)
    ax.set_ylabel("C3 minus baseline, log score", fontsize=8)
    ax.set_title("By origin: the losses concentrate in 1990 and 1992", fontsize=11)
    ax.legend(loc="lower right", fontsize=8)
    ax.text(0, -0.2, "Baselines: B0 random walk, B1 AR(1), both fitted on the realised "
            "result. SE: Newey-West, lag h-1. 36 origins 1985-2020.",
            transform=ax.transAxes, fontsize=8, color=st.MUTED, va="top")
    st.save(fig, FIGURES / "c3_backtest_scores.png")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    cmd = sys.argv[1]
    if cmd == "backtest":
        backtest(sys.argv[2])
    elif cmd == "returns":
        returns_backtest()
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
