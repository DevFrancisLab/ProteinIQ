"""Assemble bounded, model-derived evidence for the LLM insights adapter."""

from __future__ import annotations

from typing import Any

from ml_engine.digital_twin import bootstrap_choice_shares, market_simulation, segment_choice_profiles
from ml_engine.pipeline import model_explanation
from research.services import data_source, task_records

from . import services
from .models import AnalysisRun


def build_insight_evidence() -> tuple[dict[str, Any], list[str]]:
    """Combine the active ML model and its latest persisted analysis without retraining."""
    try:
        model_version, trained = services.active_model()
    except services.NoActiveModel:
        return {
            "model": None,
            "latest_analysis": None,
            "segments": None,
            "digital_twin": None,
            "respondent_bootstrap": None,
            "caveats": ["Train a choice model and compare concepts to provide model-specific insights."],
        }, []

    explanation = model_explanation(trained)
    evidence: dict[str, Any] = {
        "model": {
            "version": model_version.version,
            "type": model_version.model_type,
            "data_source": data_source(model_version.dataset),
            "evaluation": model_version.evaluation,
            "coefficients": trained.coefficients(),
            "attribute_importance": explanation["attribute_importance"],
            "part_worths": explanation["part_worths"],
            "caveats": services.caveats(model_version.dataset, explanation["untested_attributes"]),
        },
        "latest_analysis": None,
        "segments": None,
        "digital_twin": None,
        "respondent_bootstrap": None,
    }
    sources = [f"active model {model_version.version}"]

    respondent_count = model_version.dataset.n_respondents
    tasks = task_records(model_version.dataset) if respondent_count >= 2 else []
    if respondent_count >= 2:
        evidence["segments"] = segment_choice_profiles(
            tasks,
            trained.spec,
            k=min(3, respondent_count),
            seed=42,
        )
        sources.append(f"consumer segments derived from dataset {model_version.dataset.id}")

    latest = AnalysisRun.objects.filter(model_version=model_version).first()
    if latest is not None:
        prediction = latest.prediction_output
        evidence["latest_analysis"] = {
            "analysis_id": latest.id,
            "created_at": latest.created_at.isoformat(),
            "concepts": [
                {"name": concept["name"], "attributes": concept}
                for concept in latest.concept_snapshot
            ],
            "results": [
                {
                    "name": result["name"],
                    "choice_probability": result["choice_probability"],
                    "contributions": result["contributions"],
                }
                for result in prediction["results"]
            ],
            "none_probability": prediction["none_probability"],
            "recommendations": prediction["recommendations"],
            "caveats": prediction["caveats"],
        }
        sources.append(f"analysis run {latest.id}")

        alternatives = [
            {
                "name": concept["name"],
                "flavour": concept["flavour"],
                "texture": concept["texture"],
                "pack_size_g": concept["pack_size_g"],
                "price_per_100g_kes": concept["price_per_100g_kes"],
            }
            for concept in latest.concept_snapshot
        ]
        simulation = market_simulation(
            trained.params,
            trained.spec,
            alternatives,
            n_sims=250,
            coefficient_uncertainty=0.10,
            seed=42,
        )
        evidence["digital_twin"] = {
            "method": "coefficient perturbation sensitivity",
            "n_sims": 250,
            "shares": [
                {
                    "name": alternatives[index]["name"] if index < len(alternatives) else "none",
                    "median_share": share.mean_share,
                    "lower_95": share.lower_share,
                    "upper_95": share.upper_share,
                }
                for index, share in enumerate(simulation["shares"])
            ],
            "caveat": "Approximate sensitivity, not a Bayesian posterior or real market forecast.",
        }
        sources.append("digital-twin sensitivity derived from the active model")

        evidence["respondent_bootstrap"] = bootstrap_choice_shares(
            tasks,
            trained.spec,
            alternatives,
            n_bootstrap=100,
            seed=42,
        )
        sources.append("100-iteration respondent bootstrap with conditional-logit refit")

    model_caveats = evidence["model"]["caveats"]
    evidence["caveats"] = model_caveats + [
        "Segments are descriptive clusters, not demographic identities.",
        "Digital-twin sensitivity is not a forecast or Bayesian confidence interval.",
    ]
    return evidence, sources
