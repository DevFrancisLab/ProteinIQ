"""Training and comparison services. Request handlers stay thin and call these."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from django.db import transaction

from ml_engine.features import SOY_MINCE_V1
from ml_engine.pipeline import MODEL_TYPE, TrainedModel, model_explanation, predict, train_model
from research.models import ResearchDataset
from research.services import EXPLORATORY_BELOW, data_source, task_records, training_readiness

from .models import AnalysisRun, ModelVersion
from .recommendations import recommend

NOT_A_FORECAST = ("Estimated choice share in a survey task. It is not a sales forecast and does not "
                  "guarantee that anyone will purchase the product.")
SHARED_PREFERENCES = ("The model assumes respondents share one set of preferences. Differences between "
                      "consumer groups are not estimated.")


class NotReady(Exception):
    def __init__(self, readiness: dict[str, Any]):
        super().__init__("Dataset is not ready for training.")
        self.readiness = readiness


class NoActiveModel(Exception):
    pass


def caveats(dataset: ResearchDataset, untested: list[str]) -> list[str]:
    out = [NOT_A_FORECAST]
    if dataset.data_type == "synthetic":
        out.append("This model was trained on SYNTHETIC data simulated from assumed preferences. The results "
                   "demonstrate the method only and are not consumer findings.")
    else:
        method = dataset.collection_method or "sampling method not recorded"
        out.append(f"Based on {dataset.n_respondents} respondents ({method}). A convenience sample does not "
                   "represent Kenyan consumers as a whole.")
        if dataset.n_respondents < EXPLORATORY_BELOW:
            out.append(f"Fewer than {EXPLORATORY_BELOW} respondents: treat these results as exploratory.")
    out.append("Only attribute levels tested in the survey can be estimated. Price is limited to the tested "
               f"range of KES {SOY_MINCE_V1.price_min:.0f}-{SOY_MINCE_V1.price_max:.0f} per 100 g.")
    if "prep_time_min" in untested:
        out.append("Preparation time was not tested in the survey, so it does not change the estimate.")
    out.append(SHARED_PREFERENCES)
    return out


@transaction.atomic
def train(dataset: ResearchDataset) -> ModelVersion:
    readiness = training_readiness(dataset)
    if not readiness["ready"]:
        raise NotReady(readiness)
    trained = train_model(SOY_MINCE_V1, task_records(dataset))
    existing = ModelVersion.objects.filter(version=trained.version).first()
    ModelVersion.objects.filter(is_active=True).update(is_active=False)
    if existing:  # identical data on the same day: reactivate rather than duplicate
        existing.is_active = True
        existing.save(update_fields=["is_active"])
        return existing
    return ModelVersion.objects.create(
        version=trained.version, model_type=MODEL_TYPE, dataset=dataset, artifact=trained.to_dict(),
        evaluation=trained.evaluation, data_hash=trained.data_hash,
        trained_at=datetime.fromisoformat(trained.trained_at), is_active=True,
    )


def active_model() -> tuple[ModelVersion, TrainedModel]:
    mv = ModelVersion.objects.filter(is_active=True).select_related("dataset").first()
    if mv is None:
        raise NoActiveModel()
    return mv, TrainedModel.from_dict(mv.artifact)


def model_summary(mv: ModelVersion, trained: TrainedModel) -> dict[str, Any]:
    expl = model_explanation(trained)
    return {
        "model_version": mv.version, "model_type": mv.model_type, "trained_at": mv.trained_at,
        "data_source": data_source(mv.dataset), "evaluation": mv.evaluation,
        "coefficients": trained.coefficients(), "fit_info": trained.fit_info,
        **expl,
        "caveats": caveats(mv.dataset, expl["untested_attributes"]),
    }


def compare(concepts: list[dict[str, Any]], product_idea=None, saved_concepts=()) -> AnalysisRun:
    """``concepts`` are dicts with name, concept_id and model attributes (validated upstream)."""
    mv, trained = active_model()
    alternatives = [{k: c[k] for k in ("flavour", "texture", "pack_size_g", "price_per_100g_kes")}
                    for c in concepts]
    out = predict(trained, alternatives)
    expl = model_explanation(trained)
    results = []
    for c, r in zip(concepts, out["results"]):
        results.append({
            "name": c["name"], "concept_id": c.get("concept_id"),
            "attributes": {k: c[k] for k in ("flavour", "texture", "pack_size_g", "price_kes",
                                             "prep_time_min", "price_per_100g_kes")},
            **r,
        })
    body = {
        "model_version": mv.version, "model_type": mv.model_type,
        "data_source": data_source(mv.dataset), "evaluation": mv.evaluation,
        "results": results, "none_probability": out["none_probability"],
        "none_utility": out["none_utility"],
        "attribute_importance": expl["attribute_importance"],
        "part_worths": expl["part_worths"],
        "untested_attributes": expl["untested_attributes"],
    }
    recs = recommend(body, data_type=mv.dataset.data_type, coefficients=trained.coefficients())
    body["recommendation"] = recs[0]
    body["recommendations"] = recs
    body["caveats"] = caveats(mv.dataset, expl["untested_attributes"])
    run = AnalysisRun.objects.create(
        product_idea=product_idea, concept_snapshot=[r["attributes"] | {"name": r["name"],
                                                                         "concept_id": r["concept_id"]}
                                                     for r in results],
        model_version=mv, prediction_output=body, data_type=mv.dataset.data_type,
        data_source=body["data_source"],
    )
    if saved_concepts:
        run.concepts.set(saved_concepts)
    return run
