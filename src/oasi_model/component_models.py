"""Bayesian component models (C3) and their forecast simulation.

Requires the optional ``model`` extra (numpyro, jax). Design:
docs/research/c3-components.md.
"""

from __future__ import annotations

import functools

import jax
import jax.numpy as jnp
import numpy as np
import numpyro
import numpyro.distributions as dist
import pandas as pd
from numpyro.infer import MCMC, NUTS, init_to_uniform

from oasi_model import components as K

SEED = 20261202
EQS = ("pi", "r", "q", "v")


def _phi(name: str):
    return 2.0 * numpyro.sample(name, dist.Beta(2.0, 2.0)) - 1.0


def joint(data: dict, mask: jnp.ndarray, adj_mask: jnp.ndarray, vat_mask: jnp.ndarray):
    """Four-equation block with correlated errors, indexation and VAT equations."""
    mu_pi = numpyro.sample("mu_pi", dist.Normal(2.0, 2.0))
    mu_r = numpyro.sample("mu_r", dist.Normal(1.0, 1.0))
    a_q = numpyro.sample("a_q", dist.Normal(0.5, 1.0))
    b_q = numpyro.sample("b_q", dist.Normal(1.0, 0.5))
    a_v = numpyro.sample("a_v", dist.Normal(0.5, 1.0))
    b_v = numpyro.sample("b_v", dist.Normal(1.0, 0.5))
    phi_pi, phi_r, phi_q = _phi("phi_pi_raw"), _phi("phi_r_raw"), _phi("phi_q_raw")
    numpyro.deterministic("phi_pi", phi_pi)
    numpyro.deterministic("phi_r", phi_r)
    numpyro.deterministic("phi_q", phi_q)
    tau = numpyro.sample("tau", dist.HalfNormal(2.0).expand([4]).to_event(1))
    chol = numpyro.sample("L_omega", dist.LKJCholesky(4, 2.0))
    e1 = data["pi"] - mu_pi - phi_pi * (data["pi_l"] - mu_pi)
    e2 = data["r"] - mu_r - phi_r * (data["r_l"] - mu_r)
    e3 = (data["q"] - a_q - b_q * data["d"]
          - phi_q * (data["q_l"] - a_q - b_q * data["d_l"]))
    e4 = data["v"] - a_v - b_v * data["o"]
    resid = jnp.stack([e1, e2, e3, e4], axis=-1)
    scale_tril = tau[:, None] * chol
    with numpyro.handlers.mask(mask=mask):
        numpyro.sample("e", dist.MultivariateNormal(jnp.zeros(4), scale_tril=scale_tril),
                       obs=resid)
    lam = numpyro.sample("lam", dist.Normal(1.0, 0.25))
    s5 = numpyro.sample("s5", dist.HalfNormal(1.0))
    with numpyro.handlers.mask(mask=adj_mask):
        numpyro.sample("adj", dist.Normal(lam * data["m"], s5), obs=data["gM"])
    s_vat = numpyro.sample("s_vat", dist.HalfNormal(2.0))
    with numpyro.handlers.mask(mask=vat_mask):
        numpyro.sample("vat", dist.Normal(0.0, s_vat), obs=data["e_vat"])


def returns(rho: jnp.ndarray, mask: jnp.ndarray, student: bool = True):
    mu = numpyro.sample("mu_rho", dist.Normal(3.0, 3.0))
    sigma = numpyro.sample("sigma_rho", dist.HalfNormal(5.0))
    if student:
        nu = numpyro.sample("nu", dist.Gamma(2.0, 0.1))
        d = dist.StudentT(nu, mu, sigma)
    else:
        d = dist.Normal(mu, sigma)
    with numpyro.handlers.mask(mask=mask):
        numpyro.sample("rho", d, obs=rho)


def training_arrays(p: pd.DataFrame, variant: str = "m") -> tuple[dict, np.ndarray]:
    """Arrays over years FIRST_TRAIN..LAST (NaN replaced by 0 where masked out)."""
    t = p.loc[K.FIRST_TRAIN:K.LAST]
    lag = p.shift().loc[K.FIRST_TRAIN:K.LAST]
    data = {"pi": t["pi"], "r": t["r"], "q": t["q"], "v": t["v"], "d": t["d"],
            "o": t["o"], "pi_l": lag["pi"], "r_l": lag["r"], "q_l": lag["q"],
            "d_l": lag["d"], "m": t[variant], "gM": t["gM"], "e_vat": t["e_vat"]}
    arr = {k: jnp.asarray(np.nan_to_num(v.to_numpy(float))) for k, v in data.items()}
    return arr, t.index.to_numpy()


def masks(p: pd.DataFrame, years: np.ndarray, origin: int) -> tuple:
    t = p.loc[years]
    upto = years <= origin
    adj = upto & (years >= K.FIRST_INDEX_RULE) & t["adjust"].to_numpy()
    vat = upto & t["e_vat"].notna().to_numpy()
    return jnp.asarray(upto), jnp.asarray(adj), jnp.asarray(vat)


class JointRunner:
    """One compiled sampler, re-run per origin with masks."""

    def __init__(self, p: pd.DataFrame, num_warmup: int = 500, num_samples: int = 500,
                 num_chains: int = 4, seed: int = SEED, variant: str = "m"):
        self.p, self.seed = p, seed
        self.data, self.years = training_arrays(p, variant)
        self.mcmc = MCMC(NUTS(joint, target_accept_prob=0.9), num_warmup=num_warmup,
                         num_samples=num_samples, num_chains=num_chains,
                         chain_method="vectorized", progress_bar=False, jit_model_args=True)

    def run(self, origin: int) -> dict:
        m, a, v = masks(self.p, self.years, origin)
        self.mcmc.run(jax.random.PRNGKey(self.seed), self.data, m, a, v,
                      extra_fields=("diverging",))
        samples = {k: np.asarray(x)
                   for k, x in self.mcmc.get_samples(group_by_chain=True).items()}
        div = int(np.asarray(self.mcmc.get_extra_fields()["diverging"]).sum())
        return {"samples": samples, "diverging": div}


def fit_returns(rho: np.ndarray, mask: np.ndarray, student: bool, num_warmup: int = 500,
                num_samples: int = 500, seed: int = SEED) -> dict:
    mcmc = MCMC(NUTS(returns), num_warmup=num_warmup, num_samples=num_samples,
                num_chains=4, chain_method="vectorized", progress_bar=False)
    mcmc.run(jax.random.PRNGKey(seed), jnp.asarray(np.nan_to_num(rho)),
             jnp.asarray(mask), student)
    return {k: np.asarray(v) for k, v in mcmc.get_samples(group_by_chain=True).items()}


def flat(samples: dict, name: str) -> np.ndarray:
    v = samples[name]
    return v.reshape(-1, *v.shape[2:])


def simulate(samples: dict, p: pd.DataFrame, origin: int, horizon: int = 5,
             paths_per_draw: int = 2, seed: int = SEED, demo: pd.DataFrame | None = None,
             variant: str = "m") -> dict[str, np.ndarray]:
    """Simulate component paths for origin+1..origin+horizon under the law of origin.

    Returns arrays (paths, horizon) for u, pi, r, q, v, gM and the VAT share.
    """
    rng = np.random.default_rng(seed + origin)
    par = {k: np.repeat(flat(samples, k), paths_per_draw, axis=0)
           for k in ("mu_pi", "mu_r", "a_q", "b_q", "a_v", "b_v", "phi_pi", "phi_r",
                     "phi_q", "tau", "L_omega", "lam", "s5", "s_vat")}
    n = par["mu_pi"].shape[0]
    demo = K.demographic_forecast(origin, horizon) if demo is None else demo
    st = p.loc[origin]
    last_adj = K.last_adjustment(p, origin)
    pi_l, r_l, q_l = np.full(n, st["pi"]), np.full(n, st["r"]), np.full(n, st["q"])
    d_l = st["d"]
    w_l = np.full(n, st["w"])
    w_l2 = np.full(n, p.loc[origin - 1, "w"])
    pi_l2 = np.full(n, p.loc[origin - 1, "pi"])
    log_b, log_e = np.full(n, np.log(st["B"])), np.full(n, np.log(st["E"]))
    log_vat = np.full(n, np.log(st["vat"])) if st["vat"] > 0 else None
    scale_tril = par["tau"][:, :, None] * par["L_omega"]
    out = {k: np.empty((n, horizon)) for k in ("u", "pi", "r", "q", "v", "gM", "vat_share")}
    for j, year in enumerate(range(origin + 1, origin + horizon + 1)):
        z = rng.standard_normal((n, 4))
        e = np.einsum("nij,nj->ni", scale_tril, z)
        d, o = demo.loc[year, "d"], demo.loc[year, "o"]
        pi = par["mu_pi"] + par["phi_pi"] * (pi_l - par["mu_pi"]) + e[:, 0]
        r = par["mu_r"] + par["phi_r"] * (r_l - par["mu_r"]) + e[:, 1]
        q = (par["a_q"] + par["b_q"] * d
             + par["phi_q"] * (q_l - par["a_q"] - par["b_q"] * d_l) + e[:, 2])
        v = par["a_v"] + par["b_v"] * o + e[:, 3]
        w = pi + r
        if year == last_adj + 2:
            if variant == "m":
                m = 0.5 * (w_l + w + pi_l + pi)
            else:   # sensitivity: the two years before the adjustment year
                m = 0.5 * (w_l2 + w_l + pi_l2 + pi_l)
            g_m = par["lam"] * m + par["s5"] * rng.standard_normal(n)
            last_adj = year
        else:
            g_m = np.zeros(n)
        log_b = log_b + (w + q) / 100
        log_e = log_e + (g_m + v) / 100
        b, ex = np.exp(log_b), np.exp(log_e)
        if log_vat is not None:
            log_vat = log_vat + (w + q + par["s_vat"] * rng.standard_normal(n)) / 100
            vat = np.exp(log_vat)
        else:
            vat = np.zeros(n)
        u = 100 * (st["c"] * b + st["s"] / 100 * ex + vat - ex) / ex
        for k, val in (("u", u), ("pi", pi), ("r", r), ("q", q), ("v", v), ("gM", g_m),
                       ("vat_share", 100 * vat / ex)):
            out[k][:, j] = val
        w_l2, pi_l2 = w_l, pi_l
        pi_l, r_l, q_l, d_l, w_l = pi, r, q, d, w
    return out


# --------------------------------------------------------------------------------------
# C3b: local level for base volume, stochastic volatility, indexation discretion.
# Design: docs/research/c3b-components-revision.md. Flags switch off one revision each
# for the attribution runs (sv, level, disc).

FULL = {"sv": True, "level": True, "disc": True}


def _rw(name: str, n: int, init_loc, init_scale, scale_prior: float, shape=()):
    """Non-centred random walk of length n starting at a free initial value."""
    x0 = numpyro.sample(f"{name}0", dist.Normal(init_loc, init_scale).expand(shape)
                        .to_event(len(shape)))
    sig = numpyro.sample(f"sig_{name}", dist.HalfNormal(scale_prior).expand(shape)
                         .to_event(len(shape)))
    z = numpyro.sample(f"z_{name}", dist.Normal(0.0, 1.0).expand((n - 1, *shape))
                       .to_event(1 + len(shape)))
    steps = jnp.concatenate([jnp.zeros((1, *shape)), jnp.cumsum(z * sig, axis=0)], axis=0)
    return x0 + steps


def joint_b(data: dict, mask, adj_mask, vat_mask, cal_mask, flags: dict):
    n = data["pi"].shape[0]
    mu_pi = numpyro.sample("mu_pi", dist.Normal(2.0, 2.0))
    mu_r = numpyro.sample("mu_r", dist.Normal(1.0, 1.0))
    b_q = numpyro.sample("b_q", dist.Normal(1.0, 0.5))
    a_v = numpyro.sample("a_v", dist.Normal(0.5, 1.0))
    b_v = numpyro.sample("b_v", dist.Normal(1.0, 0.5))
    phi_pi, phi_r, phi_q = _phi("phi_pi_raw"), _phi("phi_r_raw"), _phi("phi_q_raw")
    numpyro.deterministic("phi_pi", phi_pi)
    numpyro.deterministic("phi_r", phi_r)
    numpyro.deterministic("phi_q", phi_q)
    if flags["sv"]:
        h = _rw("h", n, 0.5, 1.0, 0.2, shape=(4,))
    else:
        h0 = numpyro.sample("h0", dist.Normal(0.5, 1.0).expand([4]).to_event(1))
        h = jnp.broadcast_to(h0, (n, 4))
    numpyro.deterministic("h", h)
    if flags["level"]:
        ell = _rw("ell", n, 0.5, 1.0, 0.3)
    else:
        ell0 = numpyro.sample("ell0", dist.Normal(0.5, 1.0))
        ell = jnp.full((n,), ell0)
    numpyro.deterministic("ell", ell)
    ell_l = jnp.concatenate([ell[:1], ell[:-1]])
    chol = numpyro.sample("L_omega", dist.LKJCholesky(4, 2.0))
    e1 = data["pi"] - mu_pi - phi_pi * (data["pi_l"] - mu_pi)
    e2 = data["r"] - mu_r - phi_r * (data["r_l"] - mu_r)
    e3 = (data["q"] - ell - b_q * data["d"]
          - phi_q * (data["q_l"] - ell_l - b_q * data["d_l"]))
    e4 = data["v"] - a_v - b_v * data["o"]
    resid = jnp.stack([e1, e2, e3, e4], axis=-1)
    scale_tril = jnp.exp(h)[:, :, None] * chol[None, :, :]
    with numpyro.handlers.mask(mask=mask):
        numpyro.sample("e", dist.MultivariateNormal(jnp.zeros(4), scale_tril=scale_tril),
                       obs=resid)
    lam = numpyro.sample("lam", dist.Normal(1.0, 0.25))
    s5 = numpyro.sample("s5", dist.HalfNormal(1.0))
    m = data["m_acc"] if flags["disc"] else data["m"]
    with numpyro.handlers.mask(mask=adj_mask):
        numpyro.sample("adj", dist.Normal(lam * m, s5), obs=data["gM"])
    if flags["disc"]:
        p_skip = numpyro.sample("p_skip", dist.Beta(1.0, 9.0))
        p_extra = numpyro.sample("p_extra", dist.Beta(1.0, 9.0))
        prob = jnp.where(data["sched"] > 0, 1.0 - p_skip, p_extra)
        with numpyro.handlers.mask(mask=cal_mask):
            numpyro.sample("cal", dist.Bernoulli(probs=prob), obs=data["adjusted"])
    s_vat = numpyro.sample("s_vat", dist.HalfNormal(2.0))
    with numpyro.handlers.mask(mask=vat_mask):
        numpyro.sample("vat", dist.Normal(0.0, s_vat), obs=data["e_vat"])


def training_arrays_b(p: pd.DataFrame) -> tuple[dict, np.ndarray]:
    data, years = training_arrays(p, "m")
    t = p.loc[K.FIRST_TRAIN:K.LAST]
    data["m_acc"] = jnp.asarray(np.nan_to_num(t["m_acc"].to_numpy(float)))
    data["sched"] = jnp.asarray(t["scheduled"].to_numpy(float))
    data["adjusted"] = jnp.asarray(t["adjust"].to_numpy(float))
    return data, years


class JointRunnerB:
    """C3b sampler, compiled once per flag set, re-run per origin with masks."""

    def __init__(self, p: pd.DataFrame, flags: dict | None = None, num_warmup: int = 500,
                 num_samples: int = 500, num_chains: int = 4, seed: int = SEED):
        self.p, self.seed = p, seed
        self.flags = dict(FULL if flags is None else flags)
        self.data, self.years = training_arrays_b(p)
        self.kw = {"num_warmup": num_warmup, "num_samples": num_samples,
                   "num_chains": num_chains}
        self.mcmc = self._mcmc(**self.kw)
        self.mcmc_long = None   # built once on first refit; rebuilding leaks compiled code

    def _mcmc(self, num_warmup, num_samples, num_chains):
        model = functools.partial(joint_b, flags=self.flags)   # static, not traced
        # narrow random initialisation: with the default radius of 2 a chain can start
        # (and stay) in an implausible corner of the random-walk scales
        # scale and level parameters of the random walks share one dense mass block:
        # their posterior is strongly correlated (funnel between scales and paths)
        dense = [("sig_h", "h0", "sig_ell", "ell0", "phi_q_raw", "b_q")] \
            if self.flags["sv"] and self.flags["level"] else False
        kernel = NUTS(model, target_accept_prob=0.98, dense_mass=dense,
                      init_strategy=init_to_uniform(radius=0.5))
        return MCMC(kernel, num_warmup=num_warmup,
                    num_samples=num_samples, num_chains=num_chains,
                    chain_method="vectorized", progress_bar=False, jit_model_args=True)

    def masks(self, origin: int) -> tuple:
        m, a, v = masks(self.p, self.years, origin)
        upto = self.years <= origin
        cal = upto & (self.years > K.FIRST_INDEX_RULE)
        if self.flags["disc"]:
            a = jnp.asarray(np.asarray(a) & (self.years > K.FIRST_INDEX_RULE))
        return m, a, v, jnp.asarray(cal)

    def run(self, origin: int, mcmc: MCMC | None = None, seed_offset: int = 0) -> dict:
        mc = self.mcmc if mcmc is None else mcmc
        m, a, v, c = self.masks(origin)
        mc.run(jax.random.PRNGKey(self.seed + seed_offset), self.data, m, a, v, c,
               extra_fields=("diverging",))
        samples = {k: np.asarray(x) for k, x in mc.get_samples(group_by_chain=True).items()
                   if not k.startswith("z_")}
        div = int(np.asarray(mc.get_extra_fields()["diverging"]).sum())
        return {"samples": samples, "diverging": div}

    def run_long(self, origin: int) -> dict:
        """Refit once with 1000/1000 draws and a new seed (C3b design §4)."""
        if self.mcmc_long is None:
            self.mcmc_long = self._mcmc(1000, 1000, self.kw["num_chains"])
        return self.run(origin, self.mcmc_long, seed_offset=1)


def simulate_b(samples: dict, p: pd.DataFrame, origin: int, flags: dict | None = None,
               horizon: int = 5, paths_per_draw: int = 2, seed: int = SEED,
               demo: pd.DataFrame | None = None) -> dict[str, np.ndarray]:
    """C3b forecast paths for origin+1..origin+horizon under the law of origin."""
    flags = dict(FULL if flags is None else flags)
    rng = np.random.default_rng(seed + origin)
    idx = origin - K.FIRST_TRAIN
    names = ["mu_pi", "mu_r", "b_q", "a_v", "b_v", "phi_pi", "phi_r", "phi_q",
             "L_omega", "lam", "s5", "s_vat"]
    par = {k: np.repeat(flat(samples, k), paths_per_draw, axis=0) for k in names}
    h_t = np.repeat(flat(samples, "h")[:, idx, :], paths_per_draw, axis=0)
    ell_t = np.repeat(flat(samples, "ell")[:, idx], paths_per_draw, axis=0)
    n = h_t.shape[0]
    sig_h = (np.repeat(flat(samples, "sig_h"), paths_per_draw, axis=0) if flags["sv"]
             else np.zeros((n, 4)))
    sig_ell = (np.repeat(flat(samples, "sig_ell"), paths_per_draw, axis=0)
               if flags["level"] else np.zeros(n))
    if flags["disc"]:
        p_skip = np.repeat(flat(samples, "p_skip"), paths_per_draw, axis=0)
        p_extra = np.repeat(flat(samples, "p_extra"), paths_per_draw, axis=0)
    demo = K.demographic_forecast(origin, horizon) if demo is None else demo
    st = p.loc[origin]
    last = np.full(n, K.last_adjustment(p, origin))
    span = p.loc[int(last[0]) + 1:origin]
    m_acc = np.full(n, 0.5 * float((span["w"] + span["pi"]).sum()))
    pi_l, r_l, q_l = np.full(n, st["pi"]), np.full(n, st["r"]), np.full(n, st["q"])
    d_l, w_l = st["d"], np.full(n, st["w"])
    log_b, log_e = np.full(n, np.log(st["B"])), np.full(n, np.log(st["E"]))
    log_vat = np.full(n, np.log(st["vat"])) if st["vat"] > 0 else None
    keys = ("u", "pi", "r", "q", "v", "gM", "vat_share", "adjusted")
    out = {k: np.empty((n, horizon)) for k in keys}
    for j, year in enumerate(range(origin + 1, origin + horizon + 1)):
        h_t = h_t + sig_h * rng.standard_normal((n, 4))
        ell_new = ell_t + sig_ell * rng.standard_normal(n)
        scale_tril = np.exp(h_t)[:, :, None] * par["L_omega"]
        e = np.einsum("nij,nj->ni", scale_tril, rng.standard_normal((n, 4)))
        d, o = demo.loc[year, "d"], demo.loc[year, "o"]
        pi = par["mu_pi"] + par["phi_pi"] * (pi_l - par["mu_pi"]) + e[:, 0]
        r = par["mu_r"] + par["phi_r"] * (r_l - par["mu_r"]) + e[:, 1]
        q = (ell_new + par["b_q"] * d
             + par["phi_q"] * (q_l - ell_t - par["b_q"] * d_l) + e[:, 2])
        v = par["a_v"] + par["b_v"] * o + e[:, 3]
        w = pi + r
        gap = year - last
        sched = (gap >= 2) & (gap % 2 == 0)
        if flags["disc"]:
            m_acc = m_acc + 0.5 * (w + pi)
            prob = np.where(sched, 1.0 - p_skip, p_extra)
            adj = rng.random(n) < prob
            size = par["lam"] * m_acc
        else:   # C3 rule: fixed biennial calendar, mixed index over two years
            adj = gap == 2
            size = par["lam"] * 0.5 * (w_l + w + pi_l + pi)
        g_m = np.where(adj, size + par["s5"] * rng.standard_normal(n), 0.0)
        if flags["disc"]:
            m_acc = np.where(adj, 0.0, m_acc)
        last = np.where(adj, year, last)
        log_b = log_b + (w + q) / 100
        log_e = log_e + (g_m + v) / 100
        b, ex = np.exp(log_b), np.exp(log_e)
        if log_vat is not None:
            log_vat = log_vat + (w + q + par["s_vat"] * rng.standard_normal(n)) / 100
            vat = np.exp(log_vat)
        else:
            vat = np.zeros(n)
        u = 100 * (st["c"] * b + st["s"] / 100 * ex + vat - ex) / ex
        for k, val in (("u", u), ("pi", pi), ("r", r), ("q", q), ("v", v), ("gM", g_m),
                       ("vat_share", 100 * vat / ex), ("adjusted", adj.astype(float))):
            out[k][:, j] = val
        pi_l, r_l, q_l, d_l, w_l, ell_t = pi, r, q, d, w, ell_new
    return out


# --------------------------------------------------------------------------------------
# C3c: stationary log volatility, fixed base level with a contraction regime, C3b
# calendar. Design: docs/research/c3c-components-revision.md.

FULL_C = {"regime": True}


def _sv_ar(n: int):
    mu = numpyro.sample("mu_h", dist.Normal(0.3, 1.0).expand([4]).to_event(1))
    phi = numpyro.sample("phi_h", dist.Beta(5.0, 2.0).expand([4]).to_event(1))
    sig = numpyro.sample("sig_h", dist.HalfNormal(0.2).expand([4]).to_event(1))
    z = numpyro.sample("z_h", dist.Normal(0.0, 1.0).expand([n, 4]).to_event(2))
    h0 = mu + sig / jnp.sqrt(1.0 - phi ** 2) * z[0]

    def step(h_prev, z_t):
        h_t = mu + phi * (h_prev - mu) + sig * z_t
        return h_t, h_t

    _, rest = jax.lax.scan(step, h0, z[1:])
    return jnp.concatenate([h0[None, :], rest], axis=0)


def joint_c(data: dict, mask, adj_mask, vat_mask, cal_mask, flags: dict):
    n = data["pi"].shape[0]
    mu_pi = numpyro.sample("mu_pi", dist.Normal(2.0, 2.0))
    mu_r = numpyro.sample("mu_r", dist.Normal(1.0, 1.0))
    a_q = numpyro.sample("a_q", dist.Normal(0.5, 1.0))
    b_q = numpyro.sample("b_q", dist.Normal(1.0, 0.5))
    a_v = numpyro.sample("a_v", dist.Normal(0.5, 1.0))
    b_v = numpyro.sample("b_v", dist.Normal(1.0, 0.5))
    phi_pi, phi_r, phi_q = _phi("phi_pi_raw"), _phi("phi_r_raw"), _phi("phi_q_raw")
    numpyro.deterministic("phi_pi", phi_pi)
    numpyro.deterministic("phi_r", phi_r)
    numpyro.deterministic("phi_q", phi_q)
    h = _sv_ar(n)
    numpyro.deterministic("h", h)
    chol = numpyro.sample("L_omega", dist.LKJCholesky(4, 2.0))
    scale_tril = jnp.exp(h)[:, :, None] * chol[None, :, :]
    e1 = data["pi"] - mu_pi - phi_pi * (data["pi_l"] - mu_pi)
    e2 = data["r"] - mu_r - phi_r * (data["r_l"] - mu_r)
    e4 = data["v"] - a_v - b_v * data["o"]
    base = data["q"] - a_q - b_q * data["d"] - phi_q * (data["q_l"] - a_q - b_q * data["d_l"])
    if flags["regime"]:
        delta = numpyro.sample("delta", dist.TruncatedNormal(-2.0, 1.0, high=0.0))
        p_in = numpyro.sample("p_in", dist.Beta(1.0, 9.0))
        p_stay = numpyro.sample("p_stay", dist.Beta(4.0, 2.0))
        s = jnp.array([0.0, 1.0])
        # e3 for (previous state i, current state j)
        e3 = base[:, None, None] - delta * s[None, None, :] + phi_q * delta * s[None, :, None]
        resid = jnp.stack([jnp.broadcast_to(e1[:, None, None], e3.shape),
                           jnp.broadcast_to(e2[:, None, None], e3.shape), e3,
                           jnp.broadcast_to(e4[:, None, None], e3.shape)], axis=-1)
        lp = dist.MultivariateNormal(jnp.zeros(4), scale_tril=scale_tril[:, None, None]) \
            .log_prob(resid)                                       # (n, 2, 2)
        lp = jnp.where(mask[:, None, None], lp, 0.0)
        log_p = jnp.log(jnp.array([[1.0 - p_in, p_in], [1.0 - p_stay, p_stay]]))
        stat1 = p_in / (p_in + 1.0 - p_stay)
        log_a0 = jnp.log(jnp.array([1.0 - stat1, stat1]))       # state in 1975

        def fwd(log_a, lp_t):
            la = jax.scipy.special.logsumexp(log_a[:, None] + log_p + lp_t, axis=0)
            return la, la

        _, la = jax.lax.scan(fwd, log_a0, lp)
        numpyro.factor("regime_lik", jax.scipy.special.logsumexp(la[-1]))
        numpyro.deterministic("p_contr", jnp.exp(la[:, 1] - jax.scipy.special.logsumexp(
            la, axis=1)))
    else:
        resid = jnp.stack([e1, e2, base, e4], axis=-1)
        with numpyro.handlers.mask(mask=mask):
            numpyro.sample("e", dist.MultivariateNormal(jnp.zeros(4),
                                                        scale_tril=scale_tril), obs=resid)
    lam = numpyro.sample("lam", dist.Normal(1.0, 0.25))
    s5 = numpyro.sample("s5", dist.HalfNormal(1.0))
    with numpyro.handlers.mask(mask=adj_mask):
        numpyro.sample("adj", dist.Normal(lam * data["m_acc"], s5), obs=data["gM"])
    p_skip = numpyro.sample("p_skip", dist.Beta(1.0, 9.0))
    p_extra = numpyro.sample("p_extra", dist.Beta(1.0, 9.0))
    prob = jnp.where(data["sched"] > 0, 1.0 - p_skip, p_extra)
    with numpyro.handlers.mask(mask=cal_mask):
        numpyro.sample("cal", dist.Bernoulli(probs=prob), obs=data["adjusted"])
    s_vat = numpyro.sample("s_vat", dist.HalfNormal(2.0))
    with numpyro.handlers.mask(mask=vat_mask):
        numpyro.sample("vat", dist.Normal(0.0, s_vat), obs=data["e_vat"])


class JointRunnerC(JointRunnerB):
    """C3c sampler; masks, refit and batching as in C3b."""

    def __init__(self, p: pd.DataFrame, flags: dict | None = None, **kw):
        flags_c = dict(FULL_C if flags is None else flags)
        self.flags_c = flags_c
        super().__init__(p, {"sv": True, "level": False, "disc": True}, **kw)

    def _mcmc(self, num_warmup, num_samples, num_chains):
        model = functools.partial(joint_c, flags=self.flags_c)
        block = ["mu_h", "phi_h", "sig_h", "a_q", "b_q", "phi_q_raw"]
        if self.flags_c["regime"]:
            block += ["delta", "p_in", "p_stay"]
        kernel = NUTS(model, target_accept_prob=0.98, dense_mass=[tuple(block)],
                      init_strategy=init_to_uniform(radius=0.5))
        return MCMC(kernel, num_warmup=num_warmup, num_samples=num_samples,
                    num_chains=num_chains, chain_method="vectorized", progress_bar=False,
                    jit_model_args=True)


def simulate_c(samples: dict, p: pd.DataFrame, origin: int, flags: dict | None = None,
               horizon: int = 5, paths_per_draw: int = 2, seed: int = SEED,
               demo: pd.DataFrame | None = None) -> dict[str, np.ndarray]:
    """C3c forecast paths for origin+1..origin+horizon under the law of origin."""
    flags = dict(FULL_C if flags is None else flags)
    rng = np.random.default_rng(seed + origin)
    idx = origin - K.FIRST_TRAIN

    def rep(name):
        return np.repeat(flat(samples, name), paths_per_draw, axis=0)

    par = {k: rep(k) for k in ("mu_pi", "mu_r", "a_q", "b_q", "a_v", "b_v", "phi_pi",
                               "phi_r", "phi_q", "L_omega", "lam", "s5", "s_vat",
                               "p_skip", "p_extra", "mu_h", "phi_h", "sig_h")}
    h_t = np.repeat(flat(samples, "h")[:, idx, :], paths_per_draw, axis=0)
    n = h_t.shape[0]
    if flags["regime"]:
        delta, p_in, p_stay = rep("delta"), rep("p_in"), rep("p_stay")
        p_c = np.repeat(flat(samples, "p_contr")[:, idx], paths_per_draw, axis=0)
        state = (rng.random(n) < p_c).astype(float)
    else:
        delta, state = np.zeros(n), np.zeros(n)
    demo = K.demographic_forecast(origin, horizon) if demo is None else demo
    st = p.loc[origin]
    last = np.full(n, K.last_adjustment(p, origin))
    span = p.loc[int(last[0]) + 1:origin]
    m_acc = np.full(n, 0.5 * float((span["w"] + span["pi"]).sum()))
    pi_l, r_l, q_l = np.full(n, st["pi"]), np.full(n, st["r"]), np.full(n, st["q"])
    d_l = st["d"]
    log_b, log_e = np.full(n, np.log(st["B"])), np.full(n, np.log(st["E"]))
    log_vat = np.full(n, np.log(st["vat"])) if st["vat"] > 0 else None
    keys = ("u", "pi", "r", "q", "v", "gM", "vat_share", "adjusted", "contraction",
            "B", "E", "vat")
    out = {k: np.empty((n, horizon)) for k in keys}
    for j, year in enumerate(range(origin + 1, origin + horizon + 1)):
        h_t = (par["mu_h"] + par["phi_h"] * (h_t - par["mu_h"])
               + par["sig_h"] * rng.standard_normal((n, 4)))
        scale_tril = np.exp(h_t)[:, :, None] * par["L_omega"]
        e = np.einsum("nij,nj->ni", scale_tril, rng.standard_normal((n, 4)))
        if flags["regime"]:
            new = (rng.random(n) < np.where(state > 0, p_stay, p_in)).astype(float)
        else:
            new = state
        d, o = demo.loc[year, "d"], demo.loc[year, "o"]
        pi = par["mu_pi"] + par["phi_pi"] * (pi_l - par["mu_pi"]) + e[:, 0]
        r = par["mu_r"] + par["phi_r"] * (r_l - par["mu_r"]) + e[:, 1]
        q = (par["a_q"] + delta * new + par["b_q"] * d
             + par["phi_q"] * (q_l - par["a_q"] - delta * state - par["b_q"] * d_l)
             + e[:, 2])
        v = par["a_v"] + par["b_v"] * o + e[:, 3]
        w = pi + r
        gap = year - last
        sched = (gap >= 2) & (gap % 2 == 0)
        m_acc = m_acc + 0.5 * (w + pi)
        adj = rng.random(n) < np.where(sched, 1.0 - par["p_skip"], par["p_extra"])
        g_m = np.where(adj, par["lam"] * m_acc + par["s5"] * rng.standard_normal(n), 0.0)
        m_acc = np.where(adj, 0.0, m_acc)
        last = np.where(adj, year, last)
        log_b = log_b + (w + q) / 100
        log_e = log_e + (g_m + v) / 100
        b, ex = np.exp(log_b), np.exp(log_e)
        if log_vat is not None:
            log_vat = log_vat + (w + q + par["s_vat"] * rng.standard_normal(n)) / 100
            vat = np.exp(log_vat)
        else:
            vat = np.zeros(n)
        u = 100 * (st["c"] * b + st["s"] / 100 * ex + vat - ex) / ex
        for k, val in (("u", u), ("pi", pi), ("r", r), ("q", q), ("v", v), ("gM", g_m),
                       ("vat_share", 100 * vat / ex), ("adjusted", adj.astype(float)),
                       ("contraction", new), ("B", b), ("E", ex), ("vat", vat)):
            out[k][:, j] = val
        pi_l, r_l, q_l, d_l, state = pi, r, q, d, new
    return out
