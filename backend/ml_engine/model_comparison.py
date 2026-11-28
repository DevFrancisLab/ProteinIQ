"""Classical model benchmark for the choice-survey rows."""

from __future__ import annotations

import json
import time
from pathlib import Path

import numpy as np
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.neighbors import KNeighborsClassifier
from sklearn.neural_network import MLPClassifier

from .evaluate import grouped_holdout
from .evaluation import task_metrics, timed_fit_predict
from .synthetic import generate_responses
from .design import load_design


def build_tasks(n=120, seed=42):
    rows = generate_responses(n_respondents=n, seed=seed)
    design = load_design()
    tasks = []
    respondents = []
    for row in rows:
        for task_no in range(1, 9):
            answer = row[f"task_{task_no}"]
            tasks.append({
                "alternatives": design[(row["block"], task_no)],
                "selected": None if answer == "none" else "AB".index(answer),
            })
            respondents.append(row["respondent_code"])
    return tasks, np.asarray(respondents)


def option_rows(tasks, respondents):
    features = []
    labels = []
    task_labels = []
    respondent_rows = []
    for task_id, task in enumerate(tasks):
        alts = task["alternatives"]
        chosen = task["selected"]
        for alt_id, alt in enumerate(alts):
            features.append([
                alt["flavour"] == "tomato_onion",
                alt["flavour"] == "pilau_spice",
                alt["texture"] == "coarse",
                alt["pack_size_g"] == 500,
                alt["price_per_100g_kes"],
            ])
            labels.append(1 if chosen == alt_id else 0)
            respondent_rows.append(respondents[task_id])
        features.append([0, 0, 0, 0, 0])
        labels.append(1 if chosen is None else 0)
        respondent_rows.append(respondents[task_id])
        task_labels.append(chosen if chosen is not None else len(alts))
    return (np.asarray(features, dtype=float), np.asarray(labels),
            np.asarray(task_labels), np.asarray(respondent_rows))


def run():
    tasks, respondents = build_tasks()
    X, y_binary, y_task, respondents_expanded = option_rows(tasks, respondents)
    unique = np.array(sorted(set(respondents_expanded.tolist())))
    rng = np.random.default_rng(42)
    perm = rng.permutation(len(unique))
    test_resp = set(unique[perm[:24]])
    test_task = np.array([r in test_resp for r in respondents_expanded])
    train_task = ~test_task

    models = {
        "KNN": KNeighborsClassifier(n_neighbors=15, weights="distance"),
        "Random Forest": RandomForestClassifier(n_estimators=200, max_depth=8, random_state=42, n_jobs=-1),
        "XGBoost": None,
        "LightGBM": None,
        "Gradient Boosting": GradientBoostingClassifier(n_estimators=100, random_state=42),
        "Logistic Regression": LogisticRegression(max_iter=1000, C=1.0),
        "Simple MLP": MLPClassifier(hidden_layer_sizes=(32, 16), max_iter=300, random_state=42),
    }
    try:
        from xgboost import XGBClassifier
        models["XGBoost"] = XGBClassifier(n_estimators=100, max_depth=4, random_state=42,
                                           eval_metric="logloss", n_jobs=-1)
    except Exception:
        pass
    try:
        from lightgbm import LGBMClassifier
        models["LightGBM"] = LGBMClassifier(n_estimators=100, max_depth=-1, random_state=42,
                                             verbose=-1, n_jobs=-1)
    except Exception:
        pass

    results = {}
    for name, model in models.items():
        if model is None:
            continue
        pred, prob, train_s, infer_s = timed_fit_predict(
            model, X[train_task], y_binary[train_task], X[test_task])
        metrics = task_metrics(y_binary[test_task], pred, prob)
        metrics.update({"training_seconds": round(train_s, 6),
                        "inference_seconds": round(infer_s, 6)})
        results[name] = metrics
    return results


if __name__ == "__main__":
    print(json.dumps(run(), indent=2))
