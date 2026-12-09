"""Bayesian models for the reactive policy component (stage C1).

Requires the optional ``model`` extra (numpyro, jax). Design:
docs/research/reactive-policy-component.md.
"""

from __future__ import annotations

import jax
import jax.numpy as jnp
import numpy as np
import numpyro
import numpyro.distributions as dist
from numpyro.infer import MCMC, NUTS

SEED = 20261202
PRIOR_ALPHA = (-1.5, 1.5)
PRIOR_BETA = (0.0, 1.5)


def logistic(X, y=None, mask=None):
    """Bayesian logistic regression with the priors fixed in the design note."""
    alpha = numpyro.sample("alpha", dist.Normal(*PRIOR_ALPHA))
    k = X.shape[1]
    if k:
        beta = numpyro.sample("beta", dist.Normal(PRIOR_BETA[0], PRIOR_BETA[1])
                              .expand([k]).to_event(1))
        eta = alpha + X @ beta
    else:
        eta = alpha + jnp.zeros(X.shape[0])
    numpyro.deterministic("eta", eta)
    with numpyro.handlers.mask(mask=True if mask is None else mask):
        numpyro.sample("y", dist.Bernoulli(logits=eta), obs=y)


def fit(X: np.ndarray, y: np.ndarray, mask: np.ndarray | None = None,
        num_warmup: int = 1000, num_samples: int = 1000, num_chains: int = 4,
        seed: int = SEED) -> dict[str, np.ndarray]:
    """NUTS fit; returns posterior samples (chains stacked) and diagnostics."""
    mcmc = MCMC(NUTS(logistic), num_warmup=num_warmup, num_samples=num_samples,
                num_chains=num_chains, chain_method="sequential", progress_bar=False)
    mcmc.run(jax.random.PRNGKey(seed), jnp.asarray(X), jnp.asarray(y),
             None if mask is None else jnp.asarray(mask),
             extra_fields=("diverging",))
    samples = {k: np.asarray(v) for k, v in mcmc.get_samples(group_by_chain=True).items()}
    diverging = int(np.asarray(mcmc.get_extra_fields()["diverging"]).sum())
    return {"samples": samples, "diverging": diverging}


class Runner:
    """One compiled sampler per design matrix, re-run with different masks."""

    def __init__(self, X: np.ndarray, y: np.ndarray, num_warmup: int = 1000,
                 num_samples: int = 1000, num_chains: int = 4, seed: int = SEED):
        self.X, self.y, self.seed = jnp.asarray(X), jnp.asarray(y), seed
        self.mcmc = MCMC(NUTS(logistic), num_warmup=num_warmup, num_samples=num_samples,
                         num_chains=num_chains, chain_method="vectorized",
                         progress_bar=False, jit_model_args=True)

    def run(self, mask: np.ndarray) -> dict:
        self.mcmc.run(jax.random.PRNGKey(self.seed), self.X, self.y, jnp.asarray(mask),
                      extra_fields=("diverging",))
        samples = {k: np.asarray(v)
                   for k, v in self.mcmc.get_samples(group_by_chain=True).items()}
        diverging = int(np.asarray(self.mcmc.get_extra_fields()["diverging"]).sum())
        return {"samples": samples, "diverging": diverging}


def rhat(chains: np.ndarray) -> float:
    """Split R-hat for an array (chains, draws) or (chains, draws, k): max over k."""
    c = chains.reshape(chains.shape[0], chains.shape[1], -1)
    n = c.shape[1] // 2
    halves = np.concatenate([c[:, :n], c[:, n:2 * n]], axis=0)
    means = halves.mean(axis=1)
    within = halves.var(axis=1, ddof=1).mean(axis=0)
    between = n * means.var(axis=0, ddof=1)
    var_hat = (n - 1) / n * within + between / n
    return float(np.max(np.sqrt(var_hat / within)))


def flat(samples: dict[str, np.ndarray], name: str) -> np.ndarray:
    v = samples[name]
    return v.reshape(-1, *v.shape[2:])


def predictive_prob(samples: dict[str, np.ndarray], X_row: np.ndarray) -> float:
    """Posterior mean of P(y = 1) for one covariate row."""
    a = flat(samples, "alpha")
    eta = a + (flat(samples, "beta") @ X_row if X_row.size else 0.0)
    return float(np.mean(1.0 / (1.0 + np.exp(-eta))))


def pointwise_loglik(samples: dict[str, np.ndarray], X: np.ndarray,
                     y: np.ndarray) -> np.ndarray:
    """Matrix (draws, n) of log p(y_i | theta_s)."""
    a = flat(samples, "alpha")[:, None]
    eta = a + (flat(samples, "beta") @ X.T if X.shape[1] else 0.0)
    return y * -np.logaddexp(0, -eta) + (1 - y) * -np.logaddexp(0, eta)


def waic(ll: np.ndarray) -> tuple[float, float]:
    """WAIC on the log-score scale (higher is better): elpd and its SE."""
    lppd = np.log(np.mean(np.exp(ll), axis=0))
    p_waic = np.var(ll, axis=0, ddof=1)
    elpd_i = lppd - p_waic
    return float(elpd_i.sum()), float(np.sqrt(len(elpd_i) * np.var(elpd_i)))
