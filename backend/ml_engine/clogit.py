"""L2-regularised conditional logit with a "none of these" option.

For task t with product alternatives j = 1..J_t and a none option:

    U_tj    = x_tj . beta
    U_tnone = asc_none
    P(j|t)  = exp(U_tj) / sum_k exp(U_tk)

The objective is the summed negative log-likelihood plus lam * ||beta||^2.
The none constant is not penalised. Fitted with SciPy L-BFGS-B using the
analytic gradient.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np
from scipy.optimize import minimize
from scipy.special import logsumexp


@dataclass
class ChoiceData:
    """Padded choice-task arrays.

    X:    (T, J, K) product features. Padded slots are zeros.
    mask: (T, J) True where an alternative is present.
    y:    (T,) chosen index in 0..J-1, or J for "none".
    """

    X: np.ndarray
    mask: np.ndarray
    y: np.ndarray

    @property
    def n_tasks(self) -> int:
        return int(self.X.shape[0])

    @property
    def n_alts(self) -> int:
        return int(self.X.shape[1])

    @property
    def n_features(self) -> int:
        return int(self.X.shape[2])

    def subset(self, idx: np.ndarray) -> "ChoiceData":
        return ChoiceData(self.X[idx], self.mask[idx], self.y[idx])


def utilities(params: np.ndarray, X: np.ndarray, mask: np.ndarray) -> np.ndarray:
    """Return (T, J+1) utilities; last column is none. Absent alternatives get -inf."""
    beta, asc_none = params[:-1], params[-1]
    U = X @ beta
    U = np.where(mask, U, -np.inf)
    none = np.full((X.shape[0], 1), asc_none)
    return np.concatenate([U, none], axis=1)


def probabilities(params: np.ndarray, X: np.ndarray, mask: np.ndarray) -> np.ndarray:
    U = utilities(params, X, mask)
    return np.exp(U - logsumexp(U, axis=1, keepdims=True))


def neg_log_likelihood(params: np.ndarray, data: ChoiceData, lam: float) -> tuple[float, np.ndarray]:
    U = utilities(params, data.X, data.mask)
    lse = logsumexp(U, axis=1)
    chosen_u = U[np.arange(data.n_tasks), data.y]
    nll = float(np.sum(lse - chosen_u))

    P = np.exp(U - lse[:, None])  # (T, J+1)
    P_alts = P[:, :-1]
    # Expected features minus chosen features. None has zero features.
    expected_x = np.einsum("tj,tjk->tk", P_alts, data.X)
    chosen_x = np.zeros((data.n_tasks, data.n_features))
    not_none = data.y < data.n_alts
    chosen_x[not_none] = data.X[np.where(not_none)[0], data.y[not_none]]
    grad_beta = np.sum(expected_x - chosen_x, axis=0)
    grad_asc = float(np.sum(P[:, -1] - (data.y == data.n_alts)))

    beta = params[:-1]
    nll += lam * float(beta @ beta)
    grad_beta = grad_beta + 2.0 * lam * beta
    return nll, np.concatenate([grad_beta, [grad_asc]])


@dataclass
class ConditionalLogit:
    coef: np.ndarray  # (K,)
    asc_none: float
    lam: float
    converged: bool
    n_iter: int

    @property
    def params(self) -> np.ndarray:
        return np.concatenate([self.coef, [self.asc_none]])

    def predict_proba(self, X: np.ndarray, mask: np.ndarray) -> np.ndarray:
        return probabilities(self.params, X, mask)


def fit(data: ChoiceData, lam: float = 0.1, max_iter: int = 500) -> ConditionalLogit:
    if data.n_tasks == 0:
        raise ValueError("Cannot fit a model on zero choice tasks.")
    x0 = np.zeros(data.n_features + 1)
    res = minimize(
        neg_log_likelihood, x0, args=(data, lam), jac=True, method="L-BFGS-B",
        options={"maxiter": max_iter, "gtol": 1e-8},
    )
    return ConditionalLogit(
        coef=res.x[:-1].copy(), asc_none=float(res.x[-1]), lam=lam,
        converged=bool(res.success), n_iter=int(res.nit),
    )
