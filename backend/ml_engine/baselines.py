"""Baselines and the scikit-learn comparison model."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from .clogit import ChoiceData


def _renormalise(P: np.ndarray, mask_with_none: np.ndarray) -> np.ndarray:
    P = np.where(mask_with_none, P, 0.0)
    return P / P.sum(axis=1, keepdims=True)


def _mask_with_none(data: ChoiceData) -> np.ndarray:
    return np.concatenate([data.mask, np.ones((data.n_tasks, 1), dtype=bool)], axis=1)


class UniformBaseline:
    """Equal probability for each option shown in the task, including none."""

    name = "baseline_uniform"

    def fit(self, data: ChoiceData) -> "UniformBaseline":
        return self

    def predict_proba(self, data: ChoiceData) -> np.ndarray:
        m = _mask_with_none(data).astype(float)
        return m / m.sum(axis=1, keepdims=True)


class FrequencyBaseline:
    """Probability of each position (A, B, ..., none) as seen in training data."""

    name = "baseline_frequency"

    def fit(self, data: ChoiceData) -> "FrequencyBaseline":
        counts = np.bincount(data.y, minlength=data.n_alts + 1).astype(float) + 1.0  # Laplace
        self.shares_ = counts / counts.sum()
        self.n_alts_ = data.n_alts
        return self

    def predict_proba(self, data: ChoiceData) -> np.ndarray:
        if data.n_alts != self.n_alts_:
            raise ValueError("Frequency baseline needs the same number of alternatives as training.")
        P = np.tile(self.shares_, (data.n_tasks, 1))
        return _renormalise(P, _mask_with_none(data))


@dataclass
class BinaryLogisticComparison:
    """Pooled binary logistic regression on one row per option (comparison only).

    Each product alternative and the none option become a row labelled chosen
    or not chosen. This does NOT enforce one choice per task, so it is not a
    conditional logit. Probabilities are renormalised within each task.
    """

    C: float = 1.0
    name: str = "binary_logistic_comparison"

    def _rows(self, data: ChoiceData) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        T, J, K = data.X.shape
        feats = np.zeros((T, J + 1, K + 1))
        feats[:, :J, :K] = data.X
        feats[:, J, K] = 1.0  # none indicator
        labels = np.zeros((T, J + 1))
        labels[np.arange(T), data.y] = 1.0
        keep = _mask_with_none(data)
        return feats.reshape(-1, K + 1), labels.reshape(-1), keep.reshape(-1)

    def fit(self, data: ChoiceData) -> "BinaryLogisticComparison":
        from sklearn.linear_model import LogisticRegression

        F, labels, keep = self._rows(data)
        self.model_ = LogisticRegression(C=self.C, max_iter=1000)
        self.model_.fit(F[keep], labels[keep])
        return self

    def predict_proba(self, data: ChoiceData) -> np.ndarray:
        T, J, _ = data.X.shape
        F, _, _ = self._rows(data)
        p = self.model_.predict_proba(F)[:, 1].reshape(T, J + 1)
        return _renormalise(p, _mask_with_none(data))
