"""Render docs/working-paper.md from docs/working-paper.template.md.

Run from the repository root after the analysis scripts:

    python scripts/build_working_paper.py

Every number in the working paper comes from a project data file through
``metrics()``; the template holds only text and ``{{placeholders}}``. Rendering fails
if a placeholder has no metric or a metric is not used, so the paper cannot drift
from the analysis. Edit the template, never the rendered file.
"""

from __future__ import annotations

import re
import tomllib
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
TEMPLATE = ROOT / "docs/working-paper.template.md"
OUTPUT = ROOT / "docs/working-paper.md"
REF = ROOT / "data/reference"
META = ROOT / "data/metadata"
PLACEHOLDER = re.compile(r"\{\{\s*([a-z0-9_]+)\s*\}\}")



def f1(x: float) -> str:
    return f"{x:,.1f}".replace(",", "\u2019")


def f2(x: float) -> str:
    return f"{x:.2f}"


def f0(x: float) -> str:
    return f"{x:,.0f}".replace(",", "\u2019")


def p3(x: float) -> str:
    return f"{x:.3f}"


def metrics() -> dict[str, str]:
    m: dict[str, str] = {}
    m["version"] = tomllib.loads((ROOT / "pyproject.toml").read_text())["project"]["version"]

    # Registers and checks
    summaries = {
        "demographic": pd.read_csv(META / "demographic_consistency_summary.csv"),
        "macro": pd.read_csv(META / "macro_consistency_summary.csv"),
        "system": pd.read_csv(META / "oasi_system_consistency_summary.csv"),
    }
    m["n_checks"] = str(sum(len(s) for s in summaries.values()))
    disc = pd.read_csv(META / "discrepancies.csv", keep_default_na=False)
    m["n_discrepancies"] = str(len(disc))
    m["n_discrepancies_open"] = str(int((disc["status"] == "open").sum()))
    m["n_events"] = str(len(pd.read_csv(META / "events.csv")))
    m["n_breaks"] = str(sum(len(pd.read_csv(META / f)) for f in (
        "demographic_breaks.csv", "macro_breaks.csv", "oasi_system_breaks.csv")))
    financial = set(re.findall(r"^## (S\d{2})\b",
                               (ROOT / "data/sources.md").read_text(encoding="utf-8"), re.M))
    n_src = (len(pd.read_csv(META / "macro_demographic_source_register.csv"))
             + len(pd.read_csv(META / "bsv_source_register.csv")) + len(financial))
    m["n_sources"] = str(n_src)

    # Joint indicators
    ind = pd.read_csv(REF / "oasi_joint_indicators_1948_2025.csv").set_index("year")
    for y in (1948, 1972, 1976, 1980, 2025):
        m[f"exp_pct_gdp_{y}"] = f2(ind.loc[y, "expenditure_pct_gdp"])
    m["exp_pct_gdp_min_since_1980"] = f1(ind.loc[1980:, "expenditure_pct_gdp"].min())
    m["exp_pct_gdp_max_since_1980"] = f1(ind.loc[1980:, "expenditure_pct_gdp"].max())
    m["contrib_pct_gdp_2025"] = f2(ind.loc[2025, "contributions_pct_gdp"])
    m["public_pct_gdp_1980"] = f2(ind.loc[1980, "public_contributions_pct_gdp"])
    m["public_pct_gdp_2025"] = f2(ind.loc[2025, "public_contributions_pct_gdp"])
    for d in ("cpi", "wages", "gdp"):
        s = ind[f"expenditure_2025_units_{d}"]
        m[f"exp_multiple_{d}"] = f0(s.loc[2025] / s.loc[1948])
    neg = ind["distribution_result_mio_chf"] < 0
    runs, start = [], None
    for year, flag in neg.items():
        if flag and start is None:
            start = year
        if not flag and start is not None:
            runs.append(f"{start}–{year - 1}" if year - 1 > start else str(start))
            start = None
    m["negative_runs"] = ", ".join(runs)
    m["n_negative_runs"] = str(len(runs))
    pw = ind["avg_pension_wage_units_2025_chf"]
    pc = ind["avg_pension_real_cpi_2025_chf"]
    m["avg_pension_vs_cpi_2025"] = f0(100 * pc.loc[2025] / pc.loc[1980])
    m["avg_pension_vs_wages_2025"] = f1(100 * pw.loc[2025] / pw.loc[1980])
    m["avg_pension_vs_wages_peak_year"] = str(int((pw / pw.loc[1980]).idxmax()))
    ratio = ind["old_age_beneficiaries_per_100_contributors"]
    for y in (1948, 1980, 2025):
        m[f"benef_per_100_contrib_{y}"] = f1(ratio.loc[y])

    # Deflator growth
    sys_path = ROOT / "src"
    import sys
    sys.path.insert(0, str(sys_path))
    from oasi_model import deflators as dfl
    idx = dfl.indices(REF / "macro")
    for d in ("cpi", "wages", "gdp"):
        g = 100 * ((idx[d].loc[2025] / idx[d].loc[1948]) ** (1 / 77) - 1)
        m[f"growth_{d}"] = f2(g)

    # Fund composition (S08 via 1948-2025 derived indicators)
    acc = pd.read_csv(REF / "oasi_annual_derived_indicators_1948_2025_bfs.csv").set_index("year")
    dec = acc.assign(decade=(acc.index // 10) * 10).groupby("decade")[
        "capital_value_changes_pct_expenditure"].agg(lambda s: s.abs().mean())
    m["cvc_1980s"] = f2(dec.loc[1980])
    m["cvc_2000s"] = f2(dec.loc[2000])
    cap = acc["closing_capital_to_expenditure"]
    m["cap_exp_peak"] = f1(cap.max())
    m["cap_exp_peak_year"] = str(int(cap.idxmax()))
    m["cap_exp_min_since_1978"] = f2(cap.loc[1978:].min())
    m["cap_exp_max_since_1978"] = f2(cap.loc[1978:].max())

    # 2024 bridge (B01 cell layer and S01)
    cells = pd.read_csv(REF / "bsv/bsv_cells_long.csv", keep_default_na=False,
                        dtype={"value": str})
    cells["value"] = pd.to_numeric(cells["value"], errors="coerce")
    b = cells[(cells["sheet"] == "AHV_AVS_2.2") & (cells["block"] == 1)]
    cap_old = b[(b["row"] == 51) & (b["period_label"] == "2024")]["value"].iloc[0]
    cap_ipsas = b[(b["row"] == 51) & (b["period_type"] == "opening_balance")]["value"].iloc[0]
    s01 = pd.read_csv(REF / "oasi_annual_accounts_2000_2025.csv").set_index("year")
    m["cap2024_old"] = f1(cap_old)
    m["cap2024_ipsas"] = f1(cap_ipsas)
    m["cap2024_compenswiss"] = f1(s01.loc[2024, "closing_capital_mio_chf"])
    y04 = pd.read_csv(META / "oasi_system_consistency_residuals.csv")
    y04 = y04[y04["check_id"] == "Y04"].set_index("key")["residual"]
    m["bridge_residual_investment"] = f1(y04.loc["investment_result"])
    m["bridge_residual_capital"] = f1(y04.loc["capital"])

    # Demography
    age = pd.read_csv(REF / "demographic/derived_age_structure_d01.csv").set_index("year")
    m["pop_1948"] = f2(age.loc[1948, "population_total"] / 1e6)
    m["pop_2025"] = f2(age.loc[2025, "population_total"] / 1e6)
    m["share_65_2025"] = f1(age.loc[2025, "share_65_plus_pct"])
    m["share_u20_2025"] = f1(age.loc[2025, "share_under_20_pct"])
    m["share_67_2025"] = f1(age.loc[2025, "share_67_plus_pct"])
    m["share_60_2025"] = f1(age.loc[2025, "share_60_plus_pct"])
    d03 = pd.read_csv(REF / "demographic/d03_long.csv")
    d03 = d03.pivot(index="Jahr", columns="Demografisches Merkmal und Indikator",
                    values="value")
    m["le65_women_2025"] = f1(d03.loc[2025, "Life expectancy at 65 - Female"])
    m["le65_men_2025"] = f1(d03.loc[2025, "Life expectancy at 65 - Male"])
    d02 = pd.read_csv(REF / "demographic/d02_long.csv")
    d02 = d02.pivot(index="Jahr", columns="Demografisches Merkmal und Indikator",
                    values="value")
    m["tfr_2025"] = f2(d02.loc[2025, "Total fertility rate"])

    # Residence mix
    mix = pd.read_csv(REF / "old_age_pensions_residence_mix_1948_2025.csv").set_index("year")
    m["share_abroad_1980"] = f1(mix.loc[1980, "share_abroad_pct"])
    m["share_abroad_2025"] = f1(mix.loc[2025, "share_abroad_pct"])
    m["avg_ch_2025"] = f0(mix.loc[2025, "avg_monthly_ch_chf"])
    m["avg_abroad_2025"] = f0(mix.loc[2025, "avg_monthly_abroad_chf"])
    m["avg_all_2025"] = f0(mix.loc[2025, "avg_monthly_all_chf"])
    m["avg_all_2025_at_1980_mix"] = f0(mix.loc[2025, "avg_monthly_all_at_1980_mix_chf"])

    # H001
    h = pd.read_csv(REF / "hypotheses/h001_permutation_results.csv")
    prim = h[h["primary"]].iloc[0]
    ends = h[h["anchor"] == "run_end"]
    m["h001_observed"] = str(int(prim["observed_hits"]))
    m["h001_expected"] = f1(prim["expected_hits_circular"])
    m["h001_p"] = p3(prim["p_circular_shift"])
    m["h001_p_uniform"] = p3(prim["p_uniform_anchor"])
    m["h001_n_specs"] = str(len(ends))
    m["h001_p_adjusted"] = f2(min(1.0, prim["p_circular_shift"] * len(ends)))
    m["h001_p_max"] = f2(ends["p_circular_shift"].max())
    start = h[(h["event_set"] == prim["event_set"]) & (h["window"] == prim["window"])
              & (h["anchor"] == "run_start")].iloc[0]
    m["h001_start_observed"] = str(int(start["observed_hits"]))
    m["h001_start_p"] = f2(start["p_circular_shift"])
    fl = h[(h["event_set"] == "financing_legal") & (h["window"] == "[-1,+1]")
           & (h["anchor"] == "run_end")].iloc[0]
    m["h001_fl_observed"] = str(int(fl["observed_hits"]))
    m["h001_fl_p"] = f2(fl["p_circular_shift"])
    m["h001_fl_coverage"] = f0(100 * fl["window_coverage_share"])

    # H001b: decision timing
    b = pd.read_csv(REF / "hypotheses/h001b_decision_timing_results.csv").set_index("timing")
    for key, timing in (("dec", "parliament_decision"), ("bind", "binding_decision"),
                        ("prop", "proposal"), ("eif", "entry_into_force"),
                        ("rej", "parliament_decision_incl_rejected")):
        r = b.loc[timing]
        m[f"h001b_{key}_k"] = str(int(r["in_deficit_year"]))
        m[f"h001b_{key}_n"] = str(int(r["n_measures"]))
        m[f"h001b_{key}_p"] = p3(r["p_circular_shift"])
    m["h001b_dec_expected"] = f1(b.loc["parliament_decision", "expected_circular"])
    m["h001b_dec_p_uniform"] = p3(b.loc["parliament_decision", "p_uniform"])
    m["h001b_share_deficit"] = f0(100 * b.loc["parliament_decision",
                                              "share_of_years_in_deficit"])
    # H001c: growth as common driver
    c = pd.read_csv(REF / "hypotheses/h001c_results.csv")
    gt = c[c["growth_measure"] == "gdp_t"].set_index("test")
    prim_c = c[c["primary"]].iloc[0]
    i3 = c[c["test"] == "I3"]
    i1 = c[(c["test"] == "I1") & c["growth_measure"].str.startswith("gdp")]
    m["h001c_i1_diff"] = f1(gt.loc["I1", "observed"])
    m["h001c_i1_p"] = p3(gt.loc["I1", "p_value"])
    m["h001c_i1_p_max_gdp"] = p3(i1["p_value"].max())
    m["h001c_i1_p_min_gdp"] = p3(i1["p_value"].min())
    m["h001c_i2_mean"] = f1(gt.loc["I2", "observed"])
    m["h001c_i2_null"] = f1(gt.loc["I2", "null_mean"])
    m["h001c_i2_p"] = f2(gt.loc["I2", "p_value"])
    m["h001c_i3_expected"] = f1(prim_c["null_mean"])
    m["h001c_i3_p"] = p3(prim_c["p_value"])
    m["h001c_i3_n_specs"] = str(len(i3))
    m["h001c_i3_p_min"] = p3(i3["p_value"].min())
    m["h001c_i3_p_max"] = p3(i3["p_value"].max())
    m["h001c_i4_p"] = f2(gt.loc["I4", "p_value"])
    pol = pd.read_csv(META / "policy_measures.csv", keep_default_na=False)
    m["n_policy_measures"] = str(len(pol))
    m["n_policy_rejected"] = str(int((pol["outcome"] != "adopted").sum()))
    ji = pd.read_csv(REF / "oasi_joint_indicators_1948_2025.csv").set_index("year")
    ratio = 100 * ji["closing_capital_mio_chf"] / ji["expenditure_mio_chf"]
    m["hist_min_ratio"] = f1(ratio.min())
    m["hist_min_year"] = str(int(ratio.idxmin()))
    m["years_below_norm"] = str(int((ratio.loc[1975:] < 100).sum()))
    m["years_since_1975"] = str(int(ratio.loc[1975:].size))
    # C1 reactive policy component
    PM = REF / "policy_model"
    dec = pd.read_csv(PM / "c1_decision.csv")
    prim = dec[dec["spec"] == "primary"].set_index("model")
    m["c1_chosen"] = str(prim["chosen_model"].iloc[0])
    m["c1_n_scored"] = str(int(prim.loc["M0", "n_scored"]))
    m["c1_m1_diff"] = f2(prim.loc["M1", "diff_vs_M0"])
    m["c1_m1_se"] = f2(prim.loc["M1", "se_diff_vs_M0"])
    s2 = dec[(dec["spec"] == "S2") & (dec["model"] == "M1")].iloc[0]
    m["c1_s2_diff"] = f2(s2["diff_vs_M0"])
    m["c1_s2_se"] = f2(s2["se_diff_vs_M0"])
    m["c1_n_beating"] = str(int(dec["beats_M0_by_2se"].sum()))
    m["c1_n_specs"] = str(dec["spec"].nunique())
    m["c1_n_candidates"] = str(int((dec["model"] != "M0").sum()))
    post = pd.read_csv(PM / "c1_posterior_summary.csv")
    a0 = post[(post["spec"] == "primary") & (post["model"] == "M0")
              & (post["parameter"] == "alpha")].iloc[0]
    m["c1_n_attempt_years"] = str(int(a0["n_attempts"]))
    m["c1_n_years"] = str(int(a0["n_years"]))
    bd = post[(post["spec"] == "S2") & (post["model"] == "M1")
              & (post["parameter"] == "beta_D")].iloc[0]
    m["c1_s2_beta"] = f2(bd["mean"])
    m["c1_s2_q05"] = f2(bd["q05"])
    m["c1_s2_q95"] = f2(bd["q95"])
    sc = pd.read_csv(PM / "c1_backtest_scores.csv")
    g = sc[(sc["spec"] == "primary") & (sc["model"] == "M0")]
    m["c1_m0_pred"] = f0(100 * g["p_attempt"].mean())
    m["c1_m0_obs"] = f0(100 * g["observed"].mean())
    bl = pd.read_csv(PM / "c1_ballot_lag.csv").set_index("quantity")
    m["c1_ballot_k"] = str(int(bl.loc["theta_adoption", "k"]))
    m["c1_ballot_n"] = str(int(bl.loc["theta_adoption", "n"]))
    m["c1_ballot_mean"] = f2(bl.loc["theta_adoption", "mean"])
    m["c1_ballot_q05"] = f2(bl.loc["theta_adoption", "q05"])
    m["c1_ballot_q95"] = f2(bl.loc["theta_adoption", "q95"])
    m["c1_lag_mean"] = f1(bl.loc["lambda_years", "mean"])
    # C1b forward-looking proxies
    d1b = pd.read_csv(PM / "c1b_decision.csv")
    fb = d1b[d1b["spec"] == "F"].set_index("model")
    m["c1b_e1_diff"] = f2(fb.loc["E1", "diff_vs_M0"])
    m["c1b_e1_se"] = f2(fb.loc["E1", "se_diff_vs_M0"])
    m["c1b_e2_diff"] = f2(fb.loc["E2", "diff_vs_M0"])
    m["c1b_e2_se"] = f2(fb.loc["E2", "se_diff_vs_M0"])
    m["c1b_n_adopted"] = str(int(d1b["adopted"].fillna(False).astype(bool).sum()))
    fa = d1b["fund_adds_nothing"].dropna().astype(bool)
    m["c1b_fund_nothing_k"] = str(int(fa.sum()))
    m["c1b_fund_nothing_n"] = str(len(fa))
    vint = pd.read_csv(META / "projection_vintages.csv")
    m["n_vintages"] = str(len(vint))
    m["n_vintages_located"] = str(int((vint["acquisition_status"] != "to_locate").sum()))
    # C1c official vintages
    tc = pd.read_csv(PM / "c1c_tests.csv").set_index("predictor")
    tp = pd.read_csv(PM / "c1c_tests_posthoc.csv").set_index("predictor")
    m["c1c_f_att"] = f2(tc.loc["F_mean_projected_u", "mean_attempt_years"])
    m["c1c_f_oth"] = f2(tc.loc["F_mean_projected_u", "mean_other_years"])
    m["c1c_f_p"] = f2(tc.loc["F_mean_projected_u", "p_exact"])
    m["c1c_u_p"] = f2(tc.loc["u_realised_lag", "p_exact"])
    m["c1c_r_p"] = f2(tc.loc["reserve_ratio_lag", "p_exact"])
    m["c1c_f_reading"] = str(tc.loc["F_mean_projected_u", "reading"])
    m["c1c_post_f_p"] = f2(tp.loc["F_mean_projected_u", "p_exact"])
    m["c1c_post_f_circ"] = f2(tp.loc["F_mean_projected_u", "p_circular"])
    m["c1c_post_r_p"] = f2(tp.loc["reserve_ratio_lag", "p_exact"])
    es = pd.read_csv(PM / "c1c_error_summary.csv").set_index("horizon")
    m["c1c_err_h1"] = f2(es.loc[1, "mean_error_pp"])
    m["c1c_err_h5"] = f2(es.loc[5, "mean_error_pp"])
    vs = pd.read_csv(REF / "projections/bsv_vintages_summary.csv")
    m["n_vintages_captured"] = str(len(vs))
    # C1d refractory, C2 size
    d1d = pd.read_csv(PM / "c1d_decision.csv").set_index("model")
    m["c1d_r1_diff"] = f2(d1d.loc["R1", "diff_vs_M0"])
    m["c1d_r1_se"] = f2(d1d.loc["R1", "se_diff_vs_M0"])
    m["c1d_chosen"] = str(d1d["chosen_model"].iloc[0])
    p1d = pd.read_csv(PM / "c1d_posterior_summary.csv")
    bf = p1d[(p1d["model"] == "R1") & (p1d["parameter"] == "beta_F")].iloc[0]
    m["c1d_beta"] = f2(bf["mean"])
    m["c1d_q05"] = f2(bf["q05"])
    m["c1d_q95"] = f2(bf["q95"])
    from oasi_model import policy as P

    m["n_refractory_years"] = str(len(P.refractory_years()))
    c2t = pd.read_csv(PM / "c2_measure_totals.csv").set_index("measure_id")
    m["c2_staf"] = f1(c2t.loc["V2019_STAF", "effect_pct"])
    m["c2_vat24"] = f1(c2t.loc["V2022_VAT", "effect_pct"])
    c2p = pd.read_csv(PM / "c2_size_posterior.csv").set_index("data")
    m["c2_median"] = f1(c2p.loc["primary_from_1975", "median_effect_pct"])
    m["c2_q05"] = f1(c2p.loc["primary_from_1975", "pred_q05"])
    m["c2_q95"] = f1(c2p.loc["primary_from_1975", "pred_q95"])
    c2e = pd.read_csv(PM / "c2_adjusted_errors.csv").set_index("horizon")
    m["c2_err5"] = f2(c2e.loc[5, "mean_error_pp"])
    m["c2_err5_adj"] = f2(c2e.loc[5, "mean_error_adjusted_pp"])
    m["c2_err5_adj_2020"] = f2(c2e.loc[5, "mean_adjusted_target_from_2020"])
    # C1c addendum: revision messages
    ms = pd.read_csv(PM / "c1c_message_error_summary.csv")
    me = pd.read_csv(PM / "c1c_message_errors.csv")
    m["msg_n_years"] = str(int(me["vintage"].isin(["PV2000", "PV2005"]).sum()))
    g = ms[ms["horizon_band"] == "3-5"].set_index("vintage")["mean_error_adjusted_pp"]
    m["msg_err35_2000"] = f1(g.loc["PV2000"])
    m["msg_err35_2005"] = f1(g.loc["PV2005"])
    g = ms[ms["horizon_band"] == "6-10"].set_index("vintage")["mean_error_adjusted_pp"]
    m["msg_err610_1990"] = f1(g.loc["PV1990"])
    m["msg_err610_2000"] = f1(g.loc["PV2000"])
    pv = me[(me["vintage"] == "PV1990") & me["year"].between(1993, 2005)]
    m["msg_1990_n_pos"] = f"{int((pv['error_adjusted_pp'] > 0).sum())}/{len(pv)}"
    md = pd.read_csv(PM / "c1c_message_decisions.csv").set_index("measure_id")
    m["msg_2003_proj"] = f1(md.loc["V2004_VAT", "projected_u_next5_mean"])
    m["msg_2003_real"] = f1(md.loc["V2004_VAT", "realised_u_previous_year"])
    m["n_decision_measures"] = str(len(pd.read_csv(META / "event_decision_dates.csv")))
    # C3 components
    cm = ROOT / "data/reference/component_model"
    cs = pd.read_csv(cm / "c3_backtest_summary.csv")
    cs = cs[cs["variant"] == "m"].set_index("h")
    m["c3_n_origins"] = str(int(cs.loc[1, "n"]))
    m["c3_diff5"] = f2(cs.loc[5, "diff_vs_best"])
    m["c3_z5"] = f1(cs.loc[5, "z"])
    cc = pd.read_csv(cm / "c3_calibration.csv")
    cc = cc[cc["variant"] == "m"].set_index("h")
    m["c3_cov90_1"] = f0(100 * cc.loc[1, "cover90"])
    m["c3_cov90_5"] = f0(100 * cc.loc[5, "cover90"])
    sc = pd.read_csv(cm / "c3_backtest_scores.csv")
    sc = sc[(sc["variant"] == "m") & (sc["model"] == "C3") & (sc["h"] == 5)
            & (sc["origin"] >= 2000)]
    m["c3_err5_post2000"] = f1((sc["median"] - sc["u_held_obs"]).mean())
    cp = pd.read_csv(cm / "c3_posterior.csv").set_index("parameter")
    m["c3_lam"] = f2(cp.loc["lam", "q50"])
    m["c3_corr_rpi"] = f2(cp.loc["corr_r_pi", "q50"])
    m["c3_bv"] = f2(cp.loc["b_v", "q50"])
    bs = pd.read_csv(cm / "c3b_backtest_summary.csv").set_index(["variant", "h"])
    m["c3b_diff5"] = f2(bs.loc[("full", 5), "diff_vs_best"])
    m["c3b_z5"] = f1(bs.loc[("full", 5), "z"])
    br = pd.read_csv(cm / "c3b_backtest_summary_rescored.csv").set_index(["variant", "h"])
    m["c3b_z5_rescored"] = "z = " + f1(br.loc[("full", 5), "z"])
    bsc = pd.read_csv(cm / "c3b_backtest_scores.csv")
    bsc = bsc[(bsc["variant"] == "full") & (bsc["model"] == "C3")]
    m["c3b_failed"] = str(int(bsc.drop_duplicates("origin")["failed"].astype(bool).sum()))
    cs3 = pd.read_csv(cm / "c3c_backtest_summary.csv").set_index(["variant", "h"])
    m["c3c_diff5"] = f2(cs3.loc[("full", 5), "diff_vs_best"])
    m["c3c_z5"] = f1(cs3.loc[("full", 5), "z"])
    cc3 = pd.read_csv(cm / "c3c_calibration.csv")
    cc3 = cc3[cc3["variant"] == "full"]
    m["c3c_cov90_min"] = f0(100 * cc3["cover90"].min())
    m["c3c_cov90_max"] = f0(100 * cc3["cover90"].max())
    pth = pd.read_csv(cm / "c3c_paths.csv").set_index("year")
    m["c3c_pc2025"] = f2(pth.loc[2025, "p_contraction_mean"])
    sm = ROOT / "data/reference/simulation"
    ec = pd.read_csv(sm / "e_validation_coverage.csv")
    ec = ec[((ec["mode"] == "P1") & (ec["target"] == "v1"))
            | ((ec["mode"] == "P0") & (ec["target"] == "v2"))]
    m["e_cov90_min"] = f0(100 * ec["cover90"].min())
    m["e_cov90_max"] = f0(100 * ec["cover90"].max())
    ev = pd.read_csv(sm / "e_validation_paths.csv")
    ev = ev[(ev["member"] == "full") & (ev["mode"] == "P1") & (ev["h"] == 10)].dropna(
        subset=["v1_obs"])
    m["e_bias10"] = f0((ev["median"] - ev["v1_obs"]).mean())
    rp = pd.read_csv(cm / "c3_return_posterior.csv").set_index("parameter")
    m["c3_ret_mu"] = f1(rp.loc["mu_rho", "q50"])
    assert not any(isinstance(v, float) or v in ("nan", "NaN") for v in m.values()), m
    assert np.isfinite(float(m["h001_p"]))
    return m


def render(template: str, values: dict[str, str]) -> str:
    used = set(PLACEHOLDER.findall(template))
    missing = used - values.keys()
    unused = values.keys() - used
    if missing:
        raise KeyError(f"placeholders without a metric: {sorted(missing)}")
    if unused:
        raise KeyError(f"metrics not used in the template: {sorted(unused)}")
    body = PLACEHOLDER.sub(lambda mt: values[mt.group(1)], template)
    header = ("<!-- Generated by scripts/build_working_paper.py from "
              "docs/working-paper.template.md. Edit the template, not this file. -->\n\n")
    return header + body


def main() -> None:
    OUTPUT.write_text(render(TEMPLATE.read_text(encoding="utf-8"), metrics()),
                      encoding="utf-8")
    print(f"wrote {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
