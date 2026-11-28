"""CPU-only consumer digital-twin and market-simulation helpers."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Mapping, Sequence

import numpy as np

from .clogit import probabilities
from .features import EncoderSpec, encode_alternatives


@dataclass(frozen=True)
class SimulationSummary:
    mean_share: float
    lower_share: float
    upper_share: float


def market_simulation(model_params: np.ndarray,
                      spec: EncoderSpec,
                      alternatives: Sequence[Mapping],
                      n_sims: int = 1000,
                      coefficient_uncertainty: float = 0.10,
                      seed: int = 42) -> dict[str, list[SimulationSummary]]:
    """Approximate market uncertainty by sampling coefficient perturbations.

    This is an uncertainty-sensitivity demonstration, not a Bayesian posterior.
    The coefficient scale is deliberately transparent and should be replaced
    by respondent bootstrap covariance or a fitted mixed-logit covariance
    before real business decisions.
    """
    if n_sims < 100:
        raise ValueError("n_sims must be at least 100.")
    if not 0 <= coefficient_uncertainty <= 1:
        raise ValueError("coefficient_uncertainty must be between 0 and 1.")

    rng = np.random.default_rng(seed)
    X = encode_alternatives(spec, alternatives)[None, :, :]
    mask = np.ones((1, len(alternatives)), dtype=bool)
    shares = np.zeros((n_sims, len(alternatives) + 1), dtype=float)

    for i in range(n_sims):
        scale = 1.0 + rng.normal(0.0, coefficient_uncertainty, size=model_params.shape)
        # Keep the uncertainty around the fitted utility, including the none constant.
        perturbed = model_params * scale
        shares[i] = probabilities(perturbed, X, mask)[0]

    summaries = []
    for j in range(len(alternatives) + 1):
        low, mid, high = np.quantile(shares[:, j], [0.025, 0.50, 0.975])
        summaries.append(SimulationSummary(float(mid), float(low), float(high)))
    return {"shares": summaries}


def segment_choice_profiles(tasks: Sequence[Mapping],
                            spec: EncoderSpec,
                            k: int = 3,
                            seed: int = 42) -> dict:
    """Cluster respondents by the alternatives they selected.

    Uses only observable choice-task data and the existing encoder.  Requires
    at least k respondents.  The result is a descriptive simulation segment,
    not a demographic identity or a causal consumer persona.
    """
    from sklearn.cluster import KMeans
    from sklearn.preprocessing import StandardScaler

    if k < 2:
        raise ValueError("k must be at least 2.")
    respondent_rows = {}
    for task in tasks:
        respondent = str(task["respondent"])
        selected = task["selected"]
        alts = task["alternatives"]
        if selected is None:
            vector = np.zeros(spec.n_features, dtype=float)
        else:
            vector = encode_alternatives(spec, [alts[int(selected)]])[0]
        respondent_rows.setdefault(respondent, []).append(vector)

    if len(respondent_rows) < k:
        raise ValueError(f"Need at least {k} respondents; found {len(respondent_rows)}.")

    ids = list(sorted(respondent_rows))
    profiles = np.vstack([np.mean(respondent_rows[r], axis=0) for r in ids])
    scaled = StandardScaler().fit_transform(profiles)
    labels = KMeans(n_clusters=k, n_init=20, random_state=seed).fit_predict(scaled)

    segments = []
    for segment in range(k):
        member_ids = [ids[i] for i, label in enumerate(labels) if label == segment]
        member_profiles = profiles[labels == segment]
        segments.append({
            "segment": segment,
            "n_respondents": len(member_ids),
            "share": len(member_ids) / len(ids),
            "mean_profile": {
                name: float(value)
                for name, value in zip(spec.feature_names(), member_profiles.mean(axis=0))
            },
        })
    return {"method": "KMeans on selected-alternative feature profiles",
            "n_respondents": len(ids),
            "k": k,
            "segments": segments}


def bootstrap_choice_shares(tasks: Sequence[Mapping],
                            spec: EncoderSpec,
                            alternatives: Sequence[Mapping],
                            n_bootstrap: int = 200,
                            seed: int = 42,
                            lam: float = 0.1) -> dict:
    """Bootstrap complete respondents and refit the conditional logit."""
    from .clogit import probabilities, fit
    from .data_prep import build_choice_data

    if n_bootstrap < 100:
        raise ValueError("n_bootstrap must be at least 100.")
    data, respondent_array = build_choice_data(spec, tasks)
    respondent_ids = np.asarray(sorted(set(respondent_array.tolist())))
    X = encode_alternatives(spec, alternatives)[None, :, :]
    mask = np.ones((1, len(alternatives)), dtype=bool)
    rng = np.random.default_rng(seed)
    boot = np.zeros((n_bootstrap, len(alternatives) + 1), dtype=float)

    for b in range(n_bootstrap):
        sampled = rng.choice(respondent_ids, size=len(respondent_ids), replace=True)
        counts = {respondent: int((sampled == respondent).sum()) for respondent in set(sampled)}
        selected_indices = []
        repeated_X = []
        repeated_mask = []
        repeated_y = []
        for respondent, count in counts.items():
            idx = np.where(respondent_array == respondent)[0]
            for _ in range(count):
                repeated_X.extend(data.X[idx])
                repeated_mask.extend(data.mask[idx])
                repeated_y.extend(data.y[idx])
        resampled = type(data)(
            np.asarray(repeated_X),
            np.asarray(repeated_mask),
            np.asarray(repeated_y),
        )
        fitted = fit(resampled, lam=lam)
        boot[b] = probabilities(fitted.params, X, mask)[0]

    summaries = []
    names = [str(a.get("name", f"Concept {i + 1}")) for i, a in enumerate(alternatives)] + ["none"]
    for i, name in enumerate(names):
        low, median, high = np.quantile(boot[:, i], [0.025, 0.50, 0.975])
        summaries.append({
            "name": name,
            "adoption_probability": float(median),
            "lower_95": float(low),
            "upper_95": float(high),
        })
    return {
        "method": "respondent bootstrap with conditional-logit refit",
        "n_bootstrap": n_bootstrap,
        "seed": seed,
        "shares": summaries,
    }
