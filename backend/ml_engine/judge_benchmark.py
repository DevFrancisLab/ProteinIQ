"""Publication-quality CPU benchmark, feature importance and SHAP runner."""

from __future__ import annotations

import json
from pathlib import Path
from time import perf_counter

import matplotlib.pyplot as plt
import numpy as np
import shap
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import (accuracy_score, f1_score, precision_score,
                             recall_score, roc_auc_score, confusion_matrix)
from xgboost import XGBClassifier

from .design import load_design
from .synthetic import generate_responses

FEATURE_NAMES = [
    "tomato_onion flavour",
    "pilau_spice flavour",
    "coarse texture",
    "500 g pack",
    "price per 100 g",
]
ROOT = Path(__file__).resolve().parents[2]
IMAGE_DIR = ROOT / "docs" / "images"


def build_option_dataset(n=120, seed=42):
    rows = generate_responses(n_respondents=n, seed=seed)
    design = load_design()
    X, y, respondents = [], [], []
    for row in rows:
        respondent = row["respondent_code"]
        for task_number in range(1, 9):
            answer = row[f"task_{task_number}"]
            alternatives = design[(row["block"], task_number)]
            selected = None if answer == "none" else "AB".index(answer)
            for index, alt in enumerate(alternatives):
                X.append([
                    float(alt["flavour"] == "tomato_onion"),
                    float(alt["flavour"] == "pilau_spice"),
                    float(alt["texture"] == "coarse"),
                    float(alt["pack_size_g"] == 500),
                    float(alt["price_per_100g_kes"]),
                ])
                y.append(int(selected == index))
                respondents.append(respondent)
            X.append([0.0, 0.0, 0.0, 0.0, 0.0])
            y.append(int(selected is None))
            respondents.append(respondent)
    return np.asarray(X), np.asarray(y), np.asarray(respondents)


def split_by_respondent(X, y, respondents, test_fraction=0.20, seed=42):
    unique = np.asarray(sorted(set(respondents.tolist())))
    rng = np.random.default_rng(seed)
    test_ids = set(unique[rng.permutation(len(unique))[:max(1, round(len(unique) * test_fraction))]].tolist())
    test = np.asarray([r in test_ids for r in respondents])
    return X[~test], X[test], y[~test], y[test], ~test, test


def run():
    IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    X, y, respondents = build_option_dataset()
    X_train, X_test, y_train, y_test, train_mask, test_mask = split_by_respondent(X, y, respondents)

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    models = {
        "Logistic Regression": LogisticRegression(max_iter=1000, random_state=42),
        "Random Forest": RandomForestClassifier(n_estimators=300, max_depth=8, min_samples_leaf=2,
                                                random_state=42, n_jobs=-1),
        "XGBoost": XGBClassifier(n_estimators=200, max_depth=4, learning_rate=0.05,
                                 subsample=0.9, colsample_bytree=0.9, random_state=42,
                                 eval_metric="logloss", n_jobs=-1),
        "Gradient Boosting": GradientBoostingClassifier(n_estimators=150, learning_rate=0.05,
                                                         max_depth=3, random_state=42),
    }
    results = {}
    for name, model in models.items():
        start = perf_counter()
        model.fit(X_train_scaled, y_train)
        training_seconds = perf_counter() - start
        start = perf_counter()
        pred = model.predict(X_test_scaled)
        prob = model.predict_proba(X_test_scaled)[:, 1]
        prediction_seconds = perf_counter() - start
        results[name] = {
            "accuracy": float(accuracy_score(y_test, pred)),
            "precision": float(precision_score(y_test, pred, zero_division=0)),
            "recall": float(recall_score(y_test, pred, zero_division=0)),
            "f1": float(f1_score(y_test, pred, zero_division=0)),
            "roc_auc": float(roc_auc_score(y_test, prob)),
            "training_seconds": training_seconds,
            "prediction_seconds": prediction_seconds,
            "confusion_matrix": confusion_matrix(y_test, pred).tolist(),
        }

    ranked = sorted(results, key=lambda name: (results[name]["f1"], results[name]["roc_auc"]), reverse=True)
    winner = ranked[0]
    benchmark_summary = {"split": {"train_rows": len(y_train), "test_rows": len(y_test),
                                   "train_respondents": len(set(respondents[train_mask].tolist())),
                                   "test_respondents": len(set(respondents[test_mask].tolist())),
                                   "seed": 42, "method": "respondent-held-out"},
                          "feature_names": FEATURE_NAMES,
                          "models": results,
                          "winner": winner,
                          "ranking": ranked}
    (IMAGE_DIR.parent / "model_benchmark.json").write_text(
        json.dumps(benchmark_summary, indent=2), encoding="utf-8")

    names = list(results)
    metrics = ["accuracy", "precision", "recall", "f1", "roc_auc"]
    fig, axes = plt.subplots(1, len(metrics), figsize=(16, 4))
    for ax, metric in zip(axes, metrics):
        values = [results[name][metric] for name in names]
        ax.barh(names, values, color=["#1D3557", "#457B9D", "#2A9D8F", "#E9C46A"])
        ax.set_xlim(0, 1)
        ax.set_title(metric.replace("_", " ").upper())
        ax.grid(axis="x", alpha=0.2)
    fig.suptitle("CPU Model Benchmark - Synthetic Respondent-Held-Out Split")
    fig.tight_layout()
    fig.savefig(IMAGE_DIR / "model_comparison.png", dpi=180, bbox_inches="tight")
    plt.close(fig)

    rf = models["Random Forest"]
    xgb = models["XGBoost"]
    native = {}
    for name, model in (("Random Forest", rf), ("XGBoost", xgb)):
        values = model.feature_importances_
        native[name] = sorted(
            [{"feature": feature, "importance": float(value)}
             for feature, value in zip(FEATURE_NAMES, values)],
            key=lambda row: row["importance"], reverse=True)

        order = np.argsort(values)
        fig, ax = plt.subplots(figsize=(9, 5))
        ax.barh(np.asarray(FEATURE_NAMES)[order], values[order], color="#2A9D8F")
        ax.set_title(f"{name} Feature Importance")
        ax.set_xlabel("Normalized importance")
        ax.grid(axis="x", alpha=0.2)
        fig.tight_layout()
        fig.savefig(IMAGE_DIR / f"{name.lower().replace(' ', '_')}_feature_importance.png",
                    dpi=180, bbox_inches="tight")
        plt.close(fig)

    background = shap.sample(X_train_scaled, min(100, len(X_train_scaled)), random_state=42)
    explainer = shap.TreeExplainer(xgb)
    shap_values = explainer.shap_values(background)
    if isinstance(shap_values, list):
        shap_values = shap_values[1]
    shap_values = np.asarray(shap_values)
    fig = plt.figure(figsize=(9, 5))
    shap.summary_plot(shap_values, background, feature_names=FEATURE_NAMES,
                      show=False, plot_size=None)
    plt.title("XGBoost SHAP Global Feature Impact")
    plt.tight_layout()
    plt.savefig(IMAGE_DIR / "shap_summary.png", dpi=180, bbox_inches="tight")
    plt.close(fig)

    local_indices = []
    probs = xgb.predict_proba(X_test_scaled)[:, 1]
    local_indices.append(int(np.argmax(probs)))
    local_indices.append(int(np.argmin(probs)))

    local_payload = []
    for label, index in (("accepted", local_indices[0]), ("rejected", local_indices[1])):
        contribution = explainer.shap_values(X_test_scaled[index:index + 1])
        if isinstance(contribution, list):
            contribution = contribution[1]
        values = np.asarray(contribution)[0]
        order = np.argsort(np.abs(values))[::-1][:10]
        local_payload.append({
            "type": label,
            "predicted_probability": float(probs[index]),
            "features": {FEATURE_NAMES[i]: float(X_test_scaled[index, i]) for i in range(len(FEATURE_NAMES))},
            "top_shap_drivers": [{"feature": FEATURE_NAMES[i], "shap": float(values[i])} for i in order],
        })

    output = {"models": benchmark_summary, "native_feature_importance": native,
              "local_explanations": local_payload}
    (IMAGE_DIR.parent / "judge_benchmark.json").write_text(
        json.dumps(output, indent=2), encoding="utf-8")
    print(json.dumps(output, indent=2))


if __name__ == "__main__":
    run()
