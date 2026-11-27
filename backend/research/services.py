"""Dataset queries shared by the research and analysis apps."""

from __future__ import annotations

from typing import Any

from ml_engine.features import SOY_MINCE_V1

from .models import ChoiceTask, ResearchDataset

MIN_RESPONDENTS = 30
MIN_LEVEL_OBSERVATIONS = 20
EXPLORATORY_BELOW = 100


def task_records(dataset: ResearchDataset) -> list[dict[str, Any]]:
    """Choice tasks in the ml_engine record format."""
    rows = (ChoiceTask.objects.filter(response__dataset=dataset)
            .select_related("response").order_by("response_id", "task_number"))
    return [
        {"respondent": t.response.respondent_code, "alternatives": t.alternatives,
         "selected": None if t.is_none else "AB".index(t.selected)}
        for t in rows
    ]


def level_counts(dataset: ResearchDataset) -> dict[str, dict[str, int]]:
    counts: dict[str, dict[str, int]] = {}
    for alts in ChoiceTask.objects.filter(response__dataset=dataset).values_list("alternatives", flat=True):
        for alt in alts:
            for k, v in alt.items():
                key = str(int(v)) if isinstance(v, float) else str(v)
                counts.setdefault(k, {})[key] = counts.setdefault(k, {}).get(key, 0) + 1
    return counts


def training_readiness(dataset: ResearchDataset | None) -> dict[str, Any]:
    if dataset is None:
        return {"ready": False, "checks": [{"name": "dataset_available", "passed": False,
                                            "message": "Import a research dataset first."}]}
    checks: list[dict[str, Any]] = []
    checks.append({
        "name": "trainable_data_type", "passed": dataset.data_type != "published",
        "message": "Published research is used for context only, not training."
        if dataset.data_type == "published" else f"Data type: {dataset.data_type}.",
    })
    checks.append({
        "name": "min_respondents", "required": MIN_RESPONDENTS, "actual": dataset.n_respondents,
        "passed": dataset.n_respondents >= MIN_RESPONDENTS,
        "message": f"{dataset.n_respondents} of at least {MIN_RESPONDENTS} respondents.",
    })
    counts = level_counts(dataset)
    spec_levels = {a.name: [str(lvl) for lvl in a.levels] for a in SOY_MINCE_V1.categorical}
    spec_levels["price_per_100g_kes"] = [str(int(p)) for p in SOY_MINCE_V1.price_levels]
    short = []
    for attr, levels in spec_levels.items():
        for lvl in levels:
            n = counts.get(attr, {}).get(lvl, 0)
            if n < MIN_LEVEL_OBSERVATIONS:
                short.append(f"{attr}={lvl} ({n})")
    checks.append({
        "name": "levels_observed", "required": MIN_LEVEL_OBSERVATIONS, "passed": not short,
        "message": "Every level shown at least 20 times." if not short
        else "Levels shown fewer than 20 times: " + ", ".join(short),
    })
    return {"ready": all(c["passed"] for c in checks), "checks": checks}


def data_source(dataset: ResearchDataset) -> dict[str, Any]:
    return {
        "data_type": dataset.data_type,
        "dataset_id": dataset.id,
        "dataset_name": dataset.name,
        "n_respondents": dataset.n_respondents,
        "source": dataset.source,
        "collection_method": dataset.collection_method,
    }
