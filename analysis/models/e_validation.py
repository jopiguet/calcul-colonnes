"""Stage E: historical validation of the joint fund simulation (design §5).

Design fixed in docs/research/e-joint-simulation.md before any joint path was scored.

Run from the repository root, one member per process stream:
    scripts/run_component_backtests.sh e full        # C3c with regime
    scripts/run_component_backtests.sh e no_regime   # C3c without regime
    python analysis/models/e_validation.py summarize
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
sys.path.insert(0, str(ROOT / "analysis/models"))

import c3_components as C3  # noqa: E402
import c3b_components as C3B  # noqa: E402

from oasi_model import components as K  # noqa: E402
from oasi_model import simulation as S  # noqa: E402

OUT = ROOT / "data/reference/simulation"
PARTS = OUT / "validation_parts"
FIGURES = ROOT / "docs/research/figures"
ORIGINS = range(1985, 2021)
H = 10
SEED = 20261202
RHAT_MAX = 1.01
MEMBERS = {"full": {"regime": True}, "no_regime": {"regime": False}}
MODES = ("P0", "P1", "P2")


def return_window(origin: int) -> tuple[int, int]:
    return (1976, origin) if origin < 2005 else (2000, origin)


def return_draws(p: pd.DataFrame, origin: int, n: int, horizon: int,
                 rng: np.random.Generator) -> np.ndarray:
    from oasi_model import component_models as CM

    lo, hi = return_window(origin)
    years = p.loc[lo:K.LAST].index.to_numpy()
    rho = p.loc[years, "rho"].to_numpy()
    s = CM.fit_returns(rho, years <= hi, True)
    mu, sig, nu = (CM.flat(s, k) for k in ("mu_rho", "sigma_rho", "nu"))
    idx = rng.integers(0, mu.size, n)
    return mu[idx, None] + sig[idx, None] * rng.standard_t(nu[idx, None], (n, horizon))


def rw_baseline(p: pd.DataFrame, origin: int, h: int):
    r = (100 * p.loc[K.FIRST_TRAIN:origin, "F"] / p.loc[K.FIRST_TRAIN:origin, "E"])
    d = np.diff(r.to_numpy())
    n = d.size
    return stats.t(df=n - 1, loc=r.iloc[-1] + h * d.mean(),
                   scale=d.std(ddof=1) * np.sqrt(h + h * h / n))


def validate(member: str, max_origins: int = 1000, first: int | None = None) -> None:
    """first: optional split for a second process (origins >= first, own part file)."""
    from oasi_model import component_models as CM

    flags = MEMBERS[member]
    p = K.panel()
    runner = CM.JointRunnerC(p, flags)
    PARTS.mkdir(parents=True, exist_ok=True)
    f_out = PARTS / f"e_validation_{member}{'' if first is None else f'_from{first}'}.csv"
    other = (PARTS / f"e_validation_{member}.csv", *PARTS.glob(f"e_validation_{member}_from*"))
    done = set()
    for f in {f_out, *other}:
        if f.exists():
            done |= set(pd.read_csv(f)["origin"])
    todo = [T for T in ORIGINS if T not in done and (first is None or T >= first)]
    todo = todo[:max_origins]
    for T in todo:
        fit = runner.run(T)
        rh, refit = C3.rhat_all(fit["samples"]), False
        if rh >= RHAT_MAX:
            fit, refit = runner.run_long(T), True
            rh = C3.rhat_all(fit["samples"])
        sim = CM.simulate_c(fit["samples"], p, T, flags, H)
        n = sim["u"].shape[0]
        rng = np.random.default_rng(SEED + T)
        rho = return_draws(p, T, n, H, rng)
        years = list(range(T + 1, T + H + 1))
        pp = S.policy_params(T)
        v1 = S.realised_fund_ratio(p, T, H)
        v2 = S.held_fund_ratio(p, T, H)
        rows = []
        for mode in MODES:
            fp = S.fund_paths(float(p.loc[T, "F"]), sim["u"], sim["E"], rho, years, mode,
                              pp, np.random.default_rng(SEED + T + 7))
            for j, year in enumerate(years):
                d = fp["R"][:, j]
                q = np.percentile(d, [5, 25, 50, 75, 95])
                row = {"member": member, "origin": T, "h": j + 1, "year": year,
                       "mode": mode, "q05": q[0], "q25": q[1], "median": q[2],
                       "q75": q[3], "q95": q[4], "p_below_100": float(np.mean(d < 100)),
                       "attempt_rate": float(fp["attempts"][:, j].mean()),
                       "rhat": round(rh, 4), "refit": refit,
                       "failed": rh >= RHAT_MAX}
                for name, target in (("v1", v1), ("v2", v2)):
                    if year in target:
                        obs = float(target[year])
                        row[f"{name}_obs"] = obs
                        row[f"{name}_pit"] = float(np.mean(d <= obs))
                        row[f"{name}_log_score"] = C3B.log_kde_robust(d, obs)
                if year in v1:
                    row["rw_log_score_v1"] = float(rw_baseline(p, T, j + 1).logpdf(v1[year]))
                rows.append(row)
        out = pd.DataFrame(rows).round(6)
        out.to_csv(f_out, mode="a", index=False, header=not f_out.exists())
        print(T, round(rh, 3), "refit" if refit else "", flush=True)
    if first is None and len(set(pd.read_csv(f_out)["origin"])) == len(ORIGINS):
        pd.read_csv(f_out).sort_values(["origin", "mode", "h"], kind="stable").to_csv(
            f_out, index=False)


def coverage_table(v: pd.DataFrame) -> pd.DataFrame:
    rows = []
    for (member, mode, target), g in (
            v.melt(id_vars=["member", "mode", "origin", "h", "q05", "q25", "q75", "q95"],
                   value_vars=["v1_obs", "v2_obs"], var_name="target", value_name="obs")
            .dropna(subset=["obs"]).groupby(["member", "mode", "target"], sort=False)):
        for h in (5, 10):
            x = g[g["h"] == h]
            if x.empty:
                continue
            o = x["obs"]
            rows.append({"member": member, "mode": mode, "target": target[:2], "h": h,
                         "n": len(x),
                         "cover50": ((o >= x["q25"]) & (o <= x["q75"])).mean(),
                         "cover90": ((o >= x["q05"]) & (o <= x["q95"])).mean(),
                         "width90": (x["q95"] - x["q05"]).mean()})
    return pd.DataFrame(rows).round(4)


def summarize() -> None:
    files = sorted(PARTS.glob("e_validation_*.csv"))
    v = (pd.concat([pd.read_csv(f) for f in files])
         .drop_duplicates(["member", "origin", "mode", "h"])
         .sort_values(["member", "origin", "mode", "h"], kind="stable"))
    pooled = v.copy()
    v.to_csv(OUT / "e_validation_paths.csv", index=False)
    cov = coverage_table(v)
    cov.to_csv(OUT / "e_validation_coverage.csv", index=False)
    crit = cov[((cov["mode"] == "P1") & (cov["target"] == "v1"))
               | ((cov["mode"] == "P0") & (cov["target"] == "v2"))]
    sc = []
    for (member, mode), g in pooled.groupby(["member", "mode"], sort=False):
        for h in (5, 10):
            x = g[(g["h"] == h)].dropna(subset=["v1_obs"])
            sc.append({"member": member, "mode": mode, "h": h, "n": len(x),
                       "log_score_v1": x["v1_log_score"].mean(),
                       "rw_log_score_v1": x["rw_log_score_v1"].mean(),
                       "diff_vs_rw": (x["v1_log_score"] - x["rw_log_score_v1"]).mean(),
                       "se_nw": C3.newey_west_se(
                           (x["v1_log_score"] - x["rw_log_score_v1"]).to_numpy(), h - 1),
                       "log_score_v2": x["v2_log_score"].mean()})
    pd.DataFrame(sc).round(4).to_csv(OUT / "e_validation_scores.csv", index=False)
    with pd.option_context("display.width", 200):
        print(crit.to_string(index=False))
        print(cov.to_string(index=False))
        print(pd.DataFrame(sc).round(3).to_string(index=False))


def figures() -> None:
    """e_validation_fans.png: ten-year fund-ratio forecasts from four origins."""
    import _style as st
    from matplotlib.patches import Patch
    from matplotlib.ticker import MaxNLocator

    st.apply()
    p = K.panel()
    v = pd.read_csv(OUT / "e_validation_paths.csv")
    v = v[v["member"] == "full"]
    blue, orange, green = st.SERIES[0], st.SERIES[1], st.SERIES[2]
    fig, axes = st.plt.subplots(2, 2, figsize=(10, 7), sharey=True)
    ratio = 100 * p["F"] / p["E"]
    for ax, T in zip(axes.flat, (1990, 1999, 2005, 2015), strict=True):
        g = v[(v["origin"] == T) & (v["mode"] == "P1")].sort_values("h")
        g0 = v[(v["origin"] == T) & (v["mode"] == "P0")].sort_values("h")
        xs = [T, *g["year"]]
        r_t = ratio.loc[T]
        ax.axhline(100, color=st.MUTED, linewidth=0.8)
        ax.axvline(T, color=st.MUTED, linewidth=0.8, linestyle=":")
        ax.fill_between(xs, [r_t, *g["q05"]], [r_t, *g["q95"]], color=blue, alpha=0.15,
                        linewidth=0)
        ax.fill_between(xs, [r_t, *g["q25"]], [r_t, *g["q75"]], color=blue, alpha=0.30,
                        linewidth=0)
        ax.plot(xs, [r_t, *g["median"]], color=blue, linewidth=2)
        ax.plot(xs, [r_t, *g0["median"]], color=st.MUTED, linewidth=1.5, linestyle="--")
        hist = ratio.loc[T - 6:T]
        ax.plot(hist.index, hist.values, color=st.TEXT, linewidth=2)
        obs = g.dropna(subset=["v1_obs"])
        ax.plot(obs["year"], obs["v1_obs"], color=orange, linewidth=2, marker="o",
                markersize=4)
        held = g0.dropna(subset=["v2_obs"])
        ax.plot(held["year"], held["v2_obs"], color=green, linewidth=1.5, marker="o",
                markersize=3)
        ax.set_title(f"Forecast from {T}", fontsize=11)
        ax.xaxis.set_major_locator(MaxNLocator(integer=True))
    for ax in axes[:, 0]:
        ax.set_ylabel("Fund, % of annual expenditure", fontsize=8)
    handles = [st.plt.Line2D([], [], color=st.TEXT, linewidth=2, label="Realised, to origin"),
               st.plt.Line2D([], [], color=orange, linewidth=2, marker="o", markersize=4,
                             label="Realised (capital transfers removed)"),
               st.plt.Line2D([], [], color=green, linewidth=1.5, marker="o", markersize=3,
                             label="Realised with financing rules of the origin"),
               st.plt.Line2D([], [], color=blue, linewidth=2,
                             label="Reactive policy (P1): median"),
               Patch(color=blue, alpha=0.30, label="P1 50% interval"),
               Patch(color=blue, alpha=0.15, label="P1 90% interval"),
               st.plt.Line2D([], [], color=st.MUTED, linewidth=1.5, linestyle="--",
                             label="No further policy (P0): median")]
    fig.legend(handles=handles, loc="lower center", ncol=3, fontsize=8,
               bbox_to_anchor=(0.5, 0.0))
    fig.suptitle("Joint simulation, historical validation: ten-year fund forecasts",
                 x=0.01, ha="left", fontsize=12, fontweight="bold", color=st.TEXT)
    fig.tight_layout(rect=(0, 0.1, 1, 0.97))
    fig.savefig(FIGURES / "e_validation_fans.png", dpi=160)
    st.plt.close(fig)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    cmd = sys.argv[1]
    if cmd == "backtest":     # name used by scripts/run_component_backtests.sh
        validate(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1000,
                 int(sys.argv[4]) if len(sys.argv) > 4 else None)
    elif cmd == "summarize":
        summarize()
    elif cmd == "figures":
        figures()
    else:
        raise SystemExit(f"unknown command {cmd}")


if __name__ == "__main__":
    main()
