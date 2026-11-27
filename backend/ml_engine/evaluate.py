"""Respondent-grouped evaluation. Train and test respondents never overlap."""

from __future__ import annotations

from typing import Any

import numpy as np

from . import clogit
from .baselines import BinaryLogisticComparison, FrequencyBaseline, UniformBaseline
from .clogit import ChoiceData

HOLDOUT_MIN_RESPONDENTS = 60
TEST_FRACTION = 0.2
N_FOLDS = 5
EPS = 1e-15


def grouped_holdout(respondents: np.ndarray, test_fraction: float = TEST_FRACTION,
                    seed: int = 0) -> tuple[np.ndarray, np.ndarray]:
    """Return (train_task_idx, test_task_idx) with disjoint respondent sets."""
    unique = np.array(sorted(set(respondents.tolist())), dtype=object)
    if len(unique) < 2:
        raise ValueError("Need at least two respondents for a grouped split.")
    rng = np.random.default_rng(seed)
    perm = rng.permutation(len(unique))
    n_test = max(1, int(round(len(unique) * test_fraction)))
    test_resp = set(unique[perm[:n_test]].tolist())
    is_test = np.array([r in test_resp for r in respondents])
    return np.where(~is_test)[0], np.where(is_test)[0]


def grouped_kfold(respondents: np.ndarray, k: int = N_FOLDS, seed: int = 0) -> list[tuple[np.ndarray, np.ndarray]]:
    unique = np.array(sorted(set(respondents.tolist())), dtype=object)
    if len(unique) < k:
        raise ValueError(f"Need at least {k} respondents for {k}-fold grouped CV.")
    rng = np.random.default_rng(seed)
    folds = np.array_split(unique[rng.permutation(len(unique))], k)
    out = []
    for fold in folds:
        test_resp = set(fold.tolist())
        is_test = np.array([r in test_resp for r in respondents])
        out.append((np.where(~is_test)[0], np.where(is_test)[0]))
    return out


def log_loss(P: np.ndarray, y: np.ndarray) -> float:
    return float(-np.mean(np.log(np.clip(P[np.arange(len(y)), y], EPS, 1.0))))


def top1_accuracy(P: np.ndarray, y: np.ndarray) -> float:
    return float(np.mean(np.argmax(P, axis=1) == y))


def _score_fold(train: ChoiceData, test: ChoiceData, lam: float) -> dict[str, dict[str, float]]:
    out: dict[str, dict[str, float]] = {}
    uniform_P = UniformBaseline().fit(train).predict_proba(test)
    uniform_ll = log_loss(uniform_P, test.y)
    model = clogit.fit(train, lam=lam)
    P = model.predict_proba(test.X, test.mask)
    ll = log_loss(P, test.y)
    out["clogit"] = {"log_loss": ll, "top1_accuracy": top1_accuracy(P, test.y),
                     "pseudo_r2": 1.0 - ll / uniform_ll}
    try:
        comp_P = BinaryLogisticComparison().fit(train).predict_proba(test)
        out["binary_logistic_comparison"] = {"log_loss": log_loss(comp_P, test.y),
                                             "top1_accuracy": top1_accuracy(comp_P, test.y)}
    except ImportError:
        pass  # scikit-learn not installed: comparison is optional
    out["baseline_uniform"] = {"log_loss": uniform_ll, "top1_accuracy": top1_accuracy(uniform_P, test.y)}
    freq_P = FrequencyBaseline().fit(train).predict_proba(test)
    out["baseline_frequency"] = {"log_loss": log_loss(freq_P, test.y),
                                 "top1_accuracy": top1_accuracy(freq_P, test.y)}
    return out


def evaluate(data: ChoiceData, respondents: np.ndarray, lam: float = 0.1, seed: int = 0) -> dict[str, Any]:
    n_resp = len(set(respondents.tolist()))
    if n_resp >= HOLDOUT_MIN_RESPONDENTS:
        tr, te = grouped_holdout(respondents, seed=seed)
        metrics = _score_fold(data.subset(tr), data.subset(te), lam)
        split = {
            "method": "grouped_holdout",
            "test_fraction": TEST_FRACTION,
            "train_respondents": len(set(respondents[tr].tolist())),
            "test_respondents": len(set(respondents[te].tolist())),
            "train_tasks": int(len(tr)),
            "test_tasks": int(len(te)),
        }
        return {"split": split, "metrics": metrics}

    folds = grouped_kfold(respondents, seed=seed)
    per_fold = [_score_fold(data.subset(tr), data.subset(te), lam) for tr, te in folds]
    metrics: dict[str, dict[str, float]] = {}
    for model_name in per_fold[0]:
        metrics[model_name] = {}
        for metric in per_fold[0][model_name]:
            vals = np.array([f[model_name][metric] for f in per_fold])
            metrics[model_name][metric] = float(vals.mean())
            metrics[model_name][f"{metric}_sd"] = float(vals.std(ddof=1))
    split = {
        "method": "grouped_kfold",
        "folds": N_FOLDS,
        "respondents": n_resp,
        "tasks": data.n_tasks,
    }
    return {"split": split, "metrics": metrics}
