"""Evaluation utilities for choice-model alternatives and option-level baselines."""

from __future__ import annotations

from time import perf_counter
from typing import Any, Callable

import numpy as np
from sklearn.metrics import (accuracy_score, confusion_matrix, f1_score,
                             precision_score, recall_score, roc_auc_score)


def task_metrics(y_true: np.ndarray, y_pred: np.ndarray,
                 probabilities: np.ndarray | None = None) -> dict[str, Any]:
    labels = np.unique(np.concatenate([y_true, y_pred]))
    out: dict[str, Any] = {
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "precision_macro": float(precision_score(y_true, y_pred, average="macro", zero_division=0)),
        "recall_macro": float(recall_score(y_true, y_pred, average="macro", zero_division=0)),
        "f1_macro": float(f1_score(y_true, y_pred, average="macro", zero_division=0)),
        "confusion_matrix": confusion_matrix(y_true, y_pred, labels=labels).tolist(),
    }
    if probabilities is not None and probabilities.shape[1] == 2:
        try:
            out["roc_auc"] = float(roc_auc_score(y_true, probabilities[:, 1]))
        except ValueError:
            out["roc_auc"] = None
    return out


def timed_fit_predict(model: Any, X_train: np.ndarray, y_train: np.ndarray,
                      X_test: np.ndarray) -> tuple[np.ndarray, np.ndarray | None, float, float]:
    start = perf_counter()
    model.fit(X_train, y_train)
    training_time = perf_counter() - start
    start = perf_counter()
    predictions = model.predict(X_test)
    probabilities = model.predict_proba(X_test) if hasattr(model, "predict_proba") else None
    inference_time = perf_counter() - start
    return predictions, probabilities, training_time, inference_time
